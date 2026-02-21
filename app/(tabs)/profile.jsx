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

  const [refreshing, setRefreshing] = useState(false)
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarCacheKey, setAvatarCacheKey] = useState(Date.now())
  const [isAvatarUpdating, setIsAvatarUpdating] = useState(false)
  const avatarUri = withAvatarCacheBuster(user?.avatar, avatarCacheKey)
  const avatarSource = avatarUri ? { uri: avatarUri } : images.profile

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
          renderItem={({ item }) => <PostCard video={item} />}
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
              <View className='mt-5 flex-row'>
                <InforBox
                  title={posts.length || 0}
                  subTitle='Posts'
                  containerStyles='mr-10'
                  titleStyle='text-xl'
                />
                <InforBox
                  title='1.2k'
                  subTitle='Followers'
                  titleStyle='text-xl'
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
