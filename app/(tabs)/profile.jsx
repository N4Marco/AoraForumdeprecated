import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'

import { icons, images } from '../../constants'

import EmptyState from '../../components/EmptyState'
import PostCard from '../../components/PostCard'
import InforBox from '../../components/InforBox'
import CustomButton from '../../components/CustomButton'

import {
  getCurrentUser,
  getProfileStats,
  getPostsForUserInProfile,
  signOut,
  updateProfile
} from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useState } from 'react'

const withAvatarCacheBuster = (avatar, cacheKey) => {
  if (!avatar) return null
  if (!avatar.startsWith('http://') && !avatar.startsWith('https://')) {
    return avatar
  }
  return `${avatar}${avatar.includes('?') ? '&' : '?'}v=${cacheKey}`
}

const Profile = () => {
  const router = useRouter()
  const { user, setUser, setIsLoggedIn } = useGlobalContext()
  const { data: posts, refetch } = useAppwrite(getPostsForUserInProfile)
  const { data: profileStats, refetch: refetchProfileStats } =
    useAppwrite(getProfileStats)

  const [refreshing, setRefreshing] = useState(false)
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarCacheKey, setAvatarCacheKey] = useState(Date.now())
  const [isAvatarUpdating, setIsAvatarUpdating] = useState(false)
  const [activeRoleKey, setActiveRoleKey] = useState(null)
  const avatarUri = withAvatarCacheBuster(user?.avatar, avatarCacheKey)
  const avatarSource = avatarUri ? { uri: avatarUri } : images.profile
  const roles = user && Array.isArray(user.roles) ? user.roles : []
  const safeNumber = (value) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  const postsQty =
    typeof profileStats === 'object' && profileStats
      ? safeNumber(profileStats.postsQty)
      : posts.length || 0
  const upVoteQty =
    typeof profileStats === 'object' && profileStats
      ? safeNumber(profileStats.upVoteQty)
      : 0
  const downVoteQty =
    typeof profileStats === 'object' && profileStats
      ? safeNumber(profileStats.downVoteQty)
      : 0

  const reloadCurrentUser = async () => {
    try {
      const latestUser = await getCurrentUser()
      if (latestUser) {
        setUser(latestUser)
        setAvatarCacheKey(Date.now())
      }
    } catch {
      // no-op: avatar refresh can fail silently and recover on next screen refresh
    }
  }

  const handlePickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1
    })
    if (result.canceled || !result.assets?.length) {
      setAvatarModalVisible(false)
      return
    }

    const avatar = result.assets[0]
    setAvatarModalVisible(false)
    setIsAvatarUpdating(true)
    setAvatarCacheKey(Date.now())
    setUser((current) =>
      current
        ? {
            ...current,
            avatar: avatar.uri
          }
        : current
    )

    Toast.show({
      type: 'info',
      text1: 'Info',
      text2: 'Uploading avatar...'
    })

    const uploadPromise = updateProfile({ avatar })
    setTimeout(() => {
      void reloadCurrentUser()
    }, 1200)
    uploadPromise
      .catch((error) => {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message
        })
      })
      .finally(() => {
        setIsAvatarUpdating(false)
        void reloadCurrentUser()
      })
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await refetch()
    await refetchProfileStats()
    await reloadCurrentUser()
    setRefreshing(false)
  }

  const logout = async () => {
    await signOut()

    setUser(null)
    setIsLoggedIn(false)

    router.replace('/sign-in')

    Toast.show({
      type: 'success',
      text1: 'Success',
      text2: 'Logout'
    })
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={posts}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => <PostCard post={item} />}
          ListHeaderComponent={() => (
            <View className='w-full justify-end items-center mt-6 mb-2 px-4'>
              <TouchableOpacity
                className='w-full items-end mb-10'
                onPress={logout}
              >
                <Image
                  source={icons.logout}
                  resizeMode='contain'
                  className='w-6 h-6'
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setAvatarModalVisible(true)}
              >
                <View className='w-16 h-16 border border-secondary rounded-lg justify-center items-center overflow-hidden'>
                  <Image
                    source={avatarSource}
                    className='w-full h-full rounded-lg'
                    resizeMode='cover'
                  />
                  {isAvatarUpdating ? (
                    <View className='absolute inset-0 bg-black/60 justify-center items-center'>
                      <ActivityIndicator size='small' color='#FFFFFF' />
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>
              <Text className='text-xs text-gray-100 mt-2'>
                Tap avatar to change
              </Text>

              <InforBox
                title={user?.username}
                containerStyles='mt-5'
                titleStyles='text-lg'
              />

              {roles.length > 0 ? (
                <View className='mt-3 items-center'>
                  <Text className='text-xs text-gray-100 mb-2'>Role</Text>
                  <View className='flex-row flex-wrap justify-center'>
                    {roles.map((role, index) => {
                      const roleName = String(role.name)
                      const roleDescription = String(
                        role.description || 'No description'
                      )
                      const roleKey = `${roleName}-${index}`
                      const isActive = activeRoleKey === roleKey

                      return (
                        <View key={roleKey} className='relative mr-2 mb-2'>
                          {isActive ? (
                            <View
                              className='absolute bg-black-100 border border-secondary rounded-lg px-3 py-2 z-20'
                              style={{
                                bottom: '100%',
                                left: 0,
                                marginBottom: 6,
                                minWidth: 170
                              }}
                            >
                              <Text className='text-xs text-gray-100 font-pregular'>
                                {roleDescription}
                              </Text>
                            </View>
                          ) : null}
                          <TouchableOpacity
                            activeOpacity={0.8}
                            className='bg-black-100 border border-secondary rounded-full px-3 py-1'
                            onPress={() =>
                              setActiveRoleKey((current) =>
                                current === roleKey ? null : roleKey
                              )
                            }
                          >
                            <Text className='text-xs text-secondary font-psemibold'>
                              {roleName}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )
                    })}
                  </View>
                </View>
              ) : null}

              <View className='mt-5 flex-row'>
                <InforBox
                  title={postsQty}
                  subTitle='Posts'
                  containerStyles='mr-10'
                  titleStyles='text-xl'
                />
                <InforBox
                  title={`${upVoteQty}/${downVoteQty}`}
                  subTitle='Upvote/Downvote'
                  titleStyles='text-xl'
                />
              </View>
            </View>
          )}
          ListEmptyComponent={() => (
            <EmptyState
              title='No video'
              subtitle='You have no video created yet'
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
        <Modal
          visible={avatarModalVisible}
          transparent
          animationType='fade'
          onRequestClose={() => setAvatarModalVisible(false)}
        >
          <Pressable
            className='flex-1 bg-black/70 justify-end'
            onPress={() => setAvatarModalVisible(false)}
          >
            <Pressable
              className='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
              onPress={() => {}}
            >
              <View className='items-center mb-4'>
                <View className='w-10 h-1.5 rounded-full bg-black-200' />
              </View>
              <Text className='text-white font-psemibold text-lg'>
                Update avatar
              </Text>
              <Text className='text-gray-100 text-sm mt-2'>
                Choose an image from your device.
              </Text>
              <CustomButton
                title='Choose image'
                handlePress={handlePickAvatar}
                containerStyles='mt-5'
                isLoading={isAvatarUpdating}
              />
              <CustomButton
                title='Cancel'
                handlePress={() => setAvatarModalVisible(false)}
                containerStyles='mt-3 bg-black-200'
                textStyles='text-white'
              />
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Profile
