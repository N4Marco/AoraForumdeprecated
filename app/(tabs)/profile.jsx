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
  getPostsInProfile,
  signOut,
  updateProfile
} from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useState } from 'react'

const Profile = () => {
  const router = useRouter()
  const { user, setUser, setIsLoggedIn } = useGlobalContext()
  const { data: posts, refetch } = useAppwrite(() =>
    getPostsInProfile(user.$id)
  )

  const [refreshing, setRefreshing] = useState(false)
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false)
  const [isAvatarUpdating, setIsAvatarUpdating] = useState(false)
  const shouldShowRole = user.role.length > 0 && user.role !== 'CUSTOMER'
  const roleDescription = shouldShowRole
    ? String(user.description ?? '').trim()
    : ''
  const safeNumber = (value) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  const totalPosts = safeNumber(user.totalPosts)
  const publishedPostsQty = safeNumber(user.publishedPostsQty)
  const publishedUpVoteQty = safeNumber(user.publishedUpVoteQty)
  const publishedDownVoteQty = safeNumber(
    user.publishedDownVoteQty ?? user.publishedDownvoteQty
  )
  const userStats = [
    {
      key: 'total-posts',
      value: totalPosts,
      label: 'Total'
    },
    {
      key: 'published-posts',
      value: publishedPostsQty,
      label: 'Published'
    },
    {
      key: 'published-upvotes',
      value: publishedUpVoteQty,
      label: 'Upvotes'
    },
    {
      key: 'published-downvotes',
      value: publishedDownVoteQty,
      label: 'Downvotes'
    }
  ]

  const reloadCurrentUser = async () => {
    try {
      const latestUser = await getCurrentUser()
      if (latestUser) {
        setUser(latestUser)
      }
    } catch {
      // no-op: avatar refresh can fail silently and recover on next screen refresh
    }
  }

  const handlePickAvatar = async () => {
    setAvatarModalVisible(false)
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1
    })
    if (result.canceled || !result.assets?.length) {
      return
    }

    const avatar = result.assets[0]
    const previousAvatar = user.avatar ?? null
    setIsAvatarUpdating(true)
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

    updateProfile({ avatar })
      .then((updatedProfile) => {
        if (updatedProfile) {
          setUser(updatedProfile)
        }
      })
      .catch((error) => {
        setUser((current) =>
          current
            ? {
                ...current,
                avatar: previousAvatar
              }
            : current
        )
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message
        })
      })
      .finally(() => {
        setIsAvatarUpdating(false)
      })
  }

  const handleViewAvatar = () => {
    setAvatarModalVisible(false)
    setAvatarViewerVisible(true)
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
                    source={user.avatar ? { uri: user.avatar } : images.profile}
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

              <InforBox
                title={user.username}
                containerStyles='mt-2'
                titleStyles='text-lg'
              />

              {shouldShowRole ? (
                <View className='mt-3 items-center'>
                  <Text className='text-xs text-gray-100 mb-2'>Role</Text>
                  <View className='mr-2 mb-2'>
                    <View className='bg-black-100 border border-secondary rounded-full px-3 py-1'>
                      <Text className='text-xs text-secondary font-psemibold'>
                        {user.role}
                      </Text>
                    </View>
                  </View>
                  {roleDescription ? (
                    <Text className='text-xs text-gray-100 mt-1 text-center'>
                      {roleDescription}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <View className='w-full mt-5 flex-row'>
                {userStats.map((stat, index) => (
                  <View
                    key={stat.key}
                    className={`flex-1 bg-black-100 border border-black-200 rounded-xl px-1 py-3 ${index < userStats.length - 1 ? 'mr-2' : ''}`}
                  >
                    <Text className='text-white text-center font-psemibold text-base'>
                      {stat.value}
                    </Text>
                    <Text className='text-[10px] text-gray-100 text-center font-pregular mt-1'>
                      {stat.label}
                    </Text>
                  </View>
                ))}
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
                View current avatar or choose a new image.
              </Text>
              <CustomButton
                title='View image'
                handlePress={handleViewAvatar}
                containerStyles='mt-5 bg-black-200'
                textStyles='text-white'
              />
              <CustomButton
                title='Choose image'
                handlePress={handlePickAvatar}
                containerStyles='mt-3'
                isLoading={isAvatarUpdating}
              />
            </Pressable>
          </Pressable>
        </Modal>
        <Modal
          visible={avatarViewerVisible}
          transparent
          animationType='fade'
          onRequestClose={() => setAvatarViewerVisible(false)}
        >
          <Pressable
            className='flex-1 bg-black/90 justify-center items-center px-5'
            onPress={() => setAvatarViewerVisible(false)}
          >
            <Pressable className='w-full items-center' onPress={() => {}}>
              <Image
                source={user.avatar ? { uri: user.avatar } : images.profile}
                className='w-full h-80'
                resizeMode='contain'
              />
              <Text className='text-gray-100 text-xs mt-4 text-center'>
                Tap outside the image to close
              </Text>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Profile
