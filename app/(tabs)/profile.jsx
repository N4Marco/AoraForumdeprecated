import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import Feather from '@expo/vector-icons/Feather'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'

import { icons, images } from '../../constants'

import EmptyState from '../../components/EmptyState'
import PostCard from '../../components/PostCard'
import CustomButton from '../../components/CustomButton'
import ProfileEditModal from '../../components/ProfileEditModal'

import {
  getCurrentUser,
  getPostsInProfile,
  signOut,
  updateProfile
} from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useEffect, useRef, useState } from 'react'
import { setStringAsync } from 'expo-clipboard'
import useNetworkStatus from '../../hooks/useNetworkStatus'

const isHttpUrl = (value = '') => /^https?:\/\/\S+$/i.test(value.trim())

const Profile = () => {
  const router = useRouter()
  const { user, setUser, setIsLoggedIn } = useGlobalContext()
  const { data: posts, refetch: refetchPosts } = useAppwrite(
    () => (user?.$id ? getPostsInProfile(user.$id) : Promise.resolve([])),
    {
      autoFetch: Boolean(user?.$id),
      deps: [user?.$id]
    }
  )

  const { isOnline, isCheckingConnection } = useNetworkStatus()
  const isOffline = !isCheckingConnection && !isOnline

  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false)
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false)
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false)
  const [avatarUrlModalVisible, setAvatarUrlModalVisible] = useState(false)
  const [avatarUrlInput, setAvatarUrlInput] = useState('')
  const [isAvatarUpdating, setIsAvatarUpdating] = useState(false)
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false)
  const [submittingProfileField, setSubmittingProfileField] = useState(null)
  const [roleInfoStep, setRoleInfoStep] = useState(0)
  const roleInfoOpacity = useRef(new Animated.Value(1)).current
  const roleInfoTranslateY = useRef(new Animated.Value(0)).current
  const isRoleInfoAnimatingRef = useRef(false)
  const roleInfoItems = [
    { type: 'badge', value: user?.role.roleName },
    {
      type: 'text',
      value: user?.role?.description || 'No role description'
    },
    {
      type: 'text',
      value: `Joined at ${(() => {
        if (!user?.role.joinedAt) return '-'

        const date = new Date(user.role.joinedAt)
        if (Number.isNaN(date.getTime())) return '-'

        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = date.getFullYear()
        return `${day}/${month}/${year}`
      })()}`
    }
  ]
  const currentRoleInfo = roleInfoItems[roleInfoStep]
  const hasBio = user?.bio

  const ensureOnlineOrNotify = (actionLabel = 'continue') => {
    if (!isOffline) {
      return true
    }

    Toast.show({
      type: 'info',
      text1: 'Offline',
      text2: `No internet connection. Please reconnect to ${actionLabel}.`
    })
    return false
  }

  const handleToggleRoleInfo = () => {
    if (user?.role?.roleName === 'CUSTOMER' || isRoleInfoAnimatingRef.current) {
      return
    }

    const nextRoleInfoStep = (roleInfoStep + 1) % roleInfoItems.length
    const isWrapAround = nextRoleInfoStep === 0
    const exitOffset = isWrapAround ? 10 : -10
    const entryOffset = isWrapAround ? -10 : 10

    isRoleInfoAnimatingRef.current = true
    Animated.parallel([
      Animated.timing(roleInfoOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true
      }),
      Animated.timing(roleInfoTranslateY, {
        toValue: exitOffset,
        duration: 120,
        useNativeDriver: true
      })
    ]).start(() => {
      roleInfoOpacity.setValue(0)
      roleInfoTranslateY.setValue(entryOffset)
      setRoleInfoStep(nextRoleInfoStep)

      requestAnimationFrame(() => {
        Animated.parallel([
          Animated.timing(roleInfoOpacity, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true
          }),
          Animated.timing(roleInfoTranslateY, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true
          })
        ]).start(() => {
          isRoleInfoAnimatingRef.current = false
        })
      })
    })
  }

  useEffect(() => {
    setRoleInfoStep(0)
    roleInfoOpacity.setValue(1)
    roleInfoTranslateY.setValue(0)
    isRoleInfoAnimatingRef.current = false
  }, [
    user?.role?.roleName,
    user?.role?.description,
    user?.role?.joinedAt,
    roleInfoOpacity,
    roleInfoTranslateY
  ])

  if (!user) {
    return (
      <SafeAreaProvider>
        <SafeAreaView className='bg-primary h-full'>
          <View className='flex-1 items-center justify-center'>
            <ActivityIndicator size='small' color='#FFFFFF' />
            <Text className='text-gray-100 text-sm mt-3'>
              Loading profile...
            </Text>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  const userDetails = [
    {
      key: 'date-of-birth',
      label: 'Date of birth',
      value:
        user.dateOfBirth && /^\d{4}-\d{2}-\d{2}/.test(user.dateOfBirth)
          ? user.dateOfBirth.slice(0, 10).split('-').reverse().join('-')
          : user.dateOfBirth || '-'
    },
    {
      key: 'sex',
      label: 'Sex',
      value: user.sex || '-'
    },
    {
      key: 'game-account-id',
      label: 'Game account ID',
      value: user.gameAccountID || '-'
    }
  ]
  const userStats = [
    {
      key: 'total-posts',
      value: user.totalPosts,
      label: 'Total'
    },
    {
      key: 'published-posts',
      value: user.publishedPostsQty,
      label: 'Published'
    },
    {
      key: 'published-upvotes',
      value: user.publishedUpVoteQty,
      label: 'Upvotes'
    },
    {
      key: 'published-downvotes',
      value: user.publishedDownVoteQty,
      label: 'Downvotes'
    }
  ]

  const reloadCurrentUser = async () => {
    try {
      const latestUser = await getCurrentUser()
      if (latestUser) {
        setUser(latestUser)
      }
      return latestUser
    } catch {
      // no-op: profile refresh can fail silently and recover on next screen refresh
      return null
    }
  }

  const applyProfilePatch = (profilePatch = {}) => {
    if (!profilePatch || Object.keys(profilePatch).length === 0) {
      return
    }
    setUser((current) =>
      current
        ? {
            ...current,
            ...profilePatch
          }
        : current
    )
  }

  const handleAvatarUpdate = async ({ avatarInput, optimisticAvatar }) => {
    if (!ensureOnlineOrNotify('update avatar')) {
      return false
    }

    const previousAvatar = user.avatar ?? null
    setIsAvatarUpdating(true)
    setUser((current) =>
      current
        ? {
            ...current,
            avatar: optimisticAvatar
          }
        : current
    )

    Toast.show({
      type: 'info',
      text1: 'Info',
      text2: 'Updating avatar...'
    })

    try {
      const updatedProfile = await updateProfile({ avatar: avatarInput })
      if (updatedProfile && Object.keys(updatedProfile).length > 0) {
        applyProfilePatch(updatedProfile)
      }
      onRefresh()
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Avatar updated'
      })
      return true
    } catch (error) {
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
      return false
    } finally {
      setIsAvatarUpdating(false)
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

    const avatarAsset = result.assets[0]
    await handleAvatarUpdate({
      avatarInput: avatarAsset,
      optimisticAvatar: avatarAsset.uri
    })
  }

  const handleOpenAvatarUrlModal = () => {
    setAvatarModalVisible(false)
    setAvatarUrlModalVisible(true)
  }

  const handleUpdateAvatarByUrl = async () => {
    const normalizedAvatarUrl = avatarUrlInput.trim()
    if (!isHttpUrl(normalizedAvatarUrl)) {
      Toast.show({
        type: 'info',
        text1: 'Invalid URL',
        text2: 'Please enter a valid http(s) image URL'
      })
      return
    }

    setAvatarUrlModalVisible(false)
    const isSuccess = await handleAvatarUpdate({
      avatarInput: normalizedAvatarUrl,
      optimisticAvatar: normalizedAvatarUrl
    })
    if (isSuccess) {
      setAvatarUrlInput('')
    }
  }

  const handleViewAvatar = () => {
    setAvatarModalVisible(false)
    setAvatarViewerVisible(true)
  }

  const handleSubmitProfileField = async (fieldKey, nextValue) => {
    if (!ensureOnlineOrNotify('update profile')) {
      return false
    }

    setSubmittingProfileField(fieldKey)
    try {
      const payload =
        fieldKey === 'password'
          ? { password: nextValue }
          : { [fieldKey]: nextValue }
      const updatedProfile = await updateProfile(payload)
      if (fieldKey !== 'password') {
        if (updatedProfile && Object.keys(updatedProfile).length > 0) {
          applyProfilePatch(updatedProfile)
        }
        onRefresh()
      }

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2:
          fieldKey === 'password'
            ? 'Password updated'
            : `${fieldKey} updated successfully`
      })
      return true
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
      return false
    } finally {
      setSubmittingProfileField(null)
    }
  }

  const handleCopyGameAccountID = async () => {
    if (!user.gameAccountID) {
      return
    }

    await setStringAsync(String(user.gameAccountID))
    Toast.show({
      type: 'success',
      text1: 'Success',
      text2: 'Game account ID copied'
    })
  }

  const onRefresh = () => {
    if (!ensureOnlineOrNotify('refresh profile')) {
      return
    }

    setIsRefreshingProfile(true)
    setIsRefreshingPosts(true)

    reloadCurrentUser().finally(() => {
      setIsRefreshingProfile(false)
    })

    refetchPosts().finally(() => {
      setIsRefreshingPosts(false)
    })
  }

  const refreshing = isRefreshingProfile || isRefreshingPosts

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
            <View className='w-full my-6 px-4'>
              {isOffline ? (
                <View className='w-full mb-4 bg-red-500/10 border border-red-500 rounded-xl px-3 py-3'>
                  <Text className='text-red-300 font-psemibold text-xs'>
                    You are offline
                  </Text>
                  <Text className='text-red-200 text-[11px] mt-1'>
                    Profile updates are disabled until internet reconnects.
                  </Text>
                  <Pressable
                    onPress={onRefresh}
                    className='mt-2 self-start border border-red-400 rounded-lg px-3 py-1.5'
                  >
                    <Text className='text-red-200 text-[11px] font-psemibold'>
                      {refreshing ? 'Checking...' : 'Retry connection'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <View className='w-full flex-row items-center mb-8'>
                <TouchableOpacity
                  className='w-10 h-10 items-center justify-center'
                  activeOpacity={0.7}
                  onPress={() => setIsEditProfileVisible(true)}
                >
                  <Feather name='edit-2' size={20} color='#CDCDE0' />
                </TouchableOpacity>

                {user.role.roleName !== 'CUSTOMER' ? (
                  <Pressable
                    onPress={handleToggleRoleInfo}
                    className='flex-1 mx-3 bg-black-100 border border-black-200 rounded-xl px-3 py-2 min-h-[44px] justify-center'
                  >
                    <Animated.View
                      style={{
                        opacity: roleInfoOpacity,
                        transform: [{ translateY: roleInfoTranslateY }]
                      }}
                    >
                      {currentRoleInfo.type === 'badge' ? (
                        <View className='self-center bg-black-200 border border-secondary rounded-full px-3 py-1'>
                          <Text className='text-xs text-secondary font-psemibold'>
                            {currentRoleInfo.value}
                          </Text>
                        </View>
                      ) : (
                        <Text
                          className='text-xs text-gray-100 text-center'
                          numberOfLines={2}
                        >
                          {currentRoleInfo.value}
                        </Text>
                      )}
                    </Animated.View>
                  </Pressable>
                ) : (
                  <View className='flex-1 mx-3' />
                )}

                <TouchableOpacity
                  className='w-10 h-10 items-center justify-center'
                  activeOpacity={0.7}
                  onPress={logout}
                >
                  <Image
                    source={icons.logout}
                    resizeMode='contain'
                    className='w-6 h-6'
                  />
                </TouchableOpacity>
              </View>

              <View className='w-full flex-row items-center bg-black-100 border border-black-200 rounded-2xl p-4'>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    if (!ensureOnlineOrNotify('update avatar')) return
                    setAvatarModalVisible(true)
                  }}
                >
                  <View className='w-24 h-24 border border-secondary rounded-xl justify-center items-center overflow-hidden'>
                    <Image
                      source={
                        user.avatar ? { uri: user.avatar } : images.profile
                      }
                      className='w-full h-full rounded-xl'
                      resizeMode='cover'
                    />
                    {isAvatarUpdating ? (
                      <View className='absolute inset-0 bg-black/60 justify-center items-center'>
                        <ActivityIndicator size='small' color='#FFFFFF' />
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
                <View className='self-stretch w-px bg-black-200 mx-4' />
                <View className='flex-1'>
                  <Text className='text-white font-psemibold text-lg'>
                    {user.username}
                  </Text>

                  <View className='mt-2'>
                    {userDetails.map((detail) => (
                      <View key={detail.key}>
                        {detail.key === 'date-of-birth' && user.dateOfBirth ? (
                          <View className='flex-row items-center'>
                            <Text className='text-[11px] text-white font-pregular mr-2'>
                              {detail.label}:
                            </Text>
                            <View className='flex-row items-center border border-black-200 rounded-lg px-2 py-1'>
                              <Feather
                                name='calendar'
                                size={12}
                                color='#CDCDE0'
                              />
                              <Text className='text-[11px] text-gray-100 font-psemibold ml-1'>
                                {detail.value}
                              </Text>
                            </View>
                          </View>
                        ) : detail.key === 'sex' ? (
                          <View className='flex-row items-center'>
                            <Text className='text-[11px] text-white font-pregular mr-2'>
                              {detail.label}:
                            </Text>
                            <View className='flex-row items-center border border-black-200 rounded-lg px-2 py-1'>
                              <MaterialCommunityIcons
                                name={
                                  user.sex === 'MALE'
                                    ? 'gender-male'
                                    : user.sex === 'FEMALE'
                                      ? 'gender-female'
                                      : 'incognito'
                                }
                                size={12}
                                color={
                                  user.sex === 'MALE'
                                    ? '#60A5FA'
                                    : user.sex === 'FEMALE'
                                      ? '#F472B6'
                                      : '#A1A1AA'
                                }
                              />
                              <Text
                                className='text-[11px] font-psemibold ml-1'
                                style={{
                                  color:
                                    user.sex === 'MALE'
                                      ? '#60A5FA'
                                      : user.sex === 'FEMALE'
                                        ? '#F472B6'
                                        : '#A1A1AA'
                                }}
                              >
                                {detail.value}
                              </Text>
                            </View>
                          </View>
                        ) : detail.key === 'game-account-id' &&
                          user.gameAccountID ? (
                          <View className='flex-row items-center'>
                            <Text className='text-[11px] text-white font-pregular mr-2'>
                              {detail.label}:
                            </Text>
                            <Pressable
                              onPress={handleCopyGameAccountID}
                              className='flex-row items-center border border-secondary rounded-lg px-2 py-1'
                            >
                              <Text className='text-[11px] text-secondary font-psemibold mr-2'>
                                {detail.value}
                              </Text>
                              <Feather name='copy' size={12} color='#CDCDE0' />
                            </Pressable>
                          </View>
                        ) : (
                          <Text className='text-[11px] text-white font-pregular'>
                            {detail.label}: {detail.value}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* {(user.bio || user.medals) && ( */}
              <View className='w-full mt-4 bg-black-100 border border-black-200 rounded-2xl p-4'>
                {/* <View className='flex-row items-center justify-between'>
                  <Text className='text-white font-psemibold text-sm'>
                    Medal
                  </Text>
                  <View className='bg-black-200 border border-secondary rounded-full px-3 py-1'>
                    <Text className='text-xs text-secondary font-psemibold'>
                      Coming soon
                    </Text>
                  </View>
                </View>
                <Text className='text-[11px] text-gray-100 mt-2'>
                  This feature is under development.
                </Text> */}

                {/* {user.bio && ( */}
                <View className='border-black-200 items-center'>
                  <Text
                    className={
                      hasBio
                        ? 'text-xs text-gray-100 text-center'
                        : 'text-xs text-gray-100/60 text-center'
                    }
                    numberOfLines={4}
                  >
                    {hasBio
                      ? user.bio
                      : 'No bio yet. Tap the edit button to add one.'}
                  </Text>
                </View>
                {/* )} */}
              </View>
              {/* )} */}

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
            <View className='px-4'>
              <EmptyState
                title='No video'
                subtitle='You have no video created yet'
              />
              <CustomButton
                title='Create post'
                handlePress={() => router.push('/create')}
                containerStyles='w-full my-5'
              />
            </View>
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
                Choose image in your device or update directly by URL.
              </Text>
              <CustomButton
                title='View image'
                handlePress={handleViewAvatar}
                containerStyles='mt-5 bg-black-200'
                textStyles='text-white'
              />
              <CustomButton
                title='Choose image in your device'
                handlePress={handlePickAvatar}
                containerStyles='mt-3'
                isLoading={isAvatarUpdating}
              />
              <CustomButton
                title='Update with image URL'
                handlePress={handleOpenAvatarUrlModal}
                containerStyles='mt-3 bg-black-200'
                textStyles='text-white'
                isLoading={isAvatarUpdating}
              />
            </Pressable>
          </Pressable>
        </Modal>

        <Modal
          visible={avatarUrlModalVisible}
          transparent
          animationType='fade'
          onRequestClose={() => setAvatarUrlModalVisible(false)}
        >
          <Pressable
            className='flex-1 bg-black/70 justify-end'
            onPress={() => setAvatarUrlModalVisible(false)}
          >
            <Pressable
              className='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
              onPress={() => {}}
            >
              <View className='items-center mb-4'>
                <View className='w-10 h-1.5 rounded-full bg-black-200' />
              </View>
              <Text className='text-white font-psemibold text-lg'>
                Update avatar by URL
              </Text>
              <Text className='text-gray-100 text-sm mt-2'>
                Paste a public http(s) image URL.
              </Text>
              <TextInput
                value={avatarUrlInput}
                onChangeText={setAvatarUrlInput}
                placeholder='https://example.com/avatar.jpg'
                placeholderTextColor='#7B7B8B'
                autoCapitalize='none'
                autoCorrect={false}
                className='mt-4 border border-black-200 rounded-xl bg-black-200 text-white px-3 py-3 text-sm'
              />
              <CustomButton
                title='Submit URL'
                handlePress={handleUpdateAvatarByUrl}
                containerStyles='mt-4'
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

        <ProfileEditModal
          visible={isEditProfileVisible}
          onClose={() => setIsEditProfileVisible(false)}
          user={user}
          onSubmitField={handleSubmitProfileField}
          submittingField={submittingProfileField}
          isOffline={isOffline}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Profile
