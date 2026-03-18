import {
  ActivityIndicator,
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
import AnimatedBottomSheetModal from '../../components/AnimatedBottomSheetModal'
import ProfileRoleInfoCard from '../../components/ProfileRoleInfoCard'

import {
  deletePost,
  getCurrentUser,
  getPostsInProfile,
  signOut,
  updateProfile
} from '../../lib/appwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useEffect, useState } from 'react'
import { setStringAsync } from 'expo-clipboard'
import useBottomSheetMotion from '../../hooks/useBottomSheetMotion'
import usePostVote from '../../hooks/usePostVote'
import useAppwrite from '../../lib/useAppwrite'

const isHttpUrl = (value = '') => /^https?:\/\/\S+$/i.test(value.trim())

const Profile = () => {
  const router = useRouter()
  const { serverUser, setServerUser, setIsLoggedIn } = useGlobalContext()
  const {
    serverData: serverPosts,
    refetch: refetchPosts,
    error: serverPostsError,
    isLoading: isPostsLoading
  } = useAppwrite(
    () =>
      serverUser?.$id ? getPostsInProfile(serverUser.$id) : Promise.resolve([]),
    {
      autoFetch: Boolean(serverUser?.$id),
      deps: [serverUser?.$id]
    }
  )

  const { localPosts, setLocalPosts, votingPostId, handleVotePost } =
    usePostVote(serverPosts)

  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false)
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false)
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false)
  const [avatarUrlModalVisible, setAvatarUrlModalVisible] = useState(false)
  const [localAvatarUrlInput, setLocalAvatarUrlInput] = useState('')
  const [isAvatarUpdating, setIsAvatarUpdating] = useState(false)
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false)
  const [deletingPostId, setDeletingPostId] = useState(null)
  const [submittingProfileField, setSubmittingProfileField] = useState(null)
  const {
    mounted: avatarSheetMounted,
    translateY: avatarSheetTranslateY,
    backdropOpacity: avatarSheetBackdropOpacity,
    open: openAvatarSheet,
    close: closeAvatarSheetMotion
  } = useBottomSheetMotion()
  const {
    mounted: avatarUrlSheetMounted,
    translateY: avatarUrlSheetTranslateY,
    backdropOpacity: avatarUrlSheetBackdropOpacity,
    open: openAvatarUrlSheet,
    close: closeAvatarUrlSheetMotion
  } = useBottomSheetMotion()
  const hasBio = serverUser?.bio

  useEffect(() => {
    refetchPosts()
  }, [refetchPosts])

  useEffect(() => {
    if (!serverPostsError?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: serverPostsError.message
    })
  }, [serverPostsError])

  useEffect(() => {
    if (avatarModalVisible) {
      openAvatarSheet()
      return
    }

    closeAvatarSheetMotion()
  }, [avatarModalVisible, closeAvatarSheetMotion, openAvatarSheet])

  useEffect(() => {
    if (avatarUrlModalVisible) {
      openAvatarUrlSheet()
      return
    }

    closeAvatarUrlSheetMotion()
  }, [avatarUrlModalVisible, closeAvatarUrlSheetMotion, openAvatarUrlSheet])

  if (!serverUser) {
    return (
      <SafeAreaProvider>
        <SafeAreaView className='bg-primary h-full'>
          <View className='flex-1 px-4 pt-6'>
            <View className='h-10 rounded-xl bg-black-200 mb-4' />
            <View className='h-40 rounded-2xl bg-black-200 mb-4' />
            <View className='h-24 rounded-2xl bg-black-200 mb-4' />
            <View className='h-24 rounded-2xl bg-black-200 mb-4' />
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
        serverUser.dateOfBirth &&
        /^\d{4}-\d{2}-\d{2}/.test(serverUser.dateOfBirth)
          ? serverUser.dateOfBirth.slice(0, 10).split('-').reverse().join('-')
          : serverUser.dateOfBirth || '-'
    },
    {
      key: 'sex',
      label: 'Sex',
      value: serverUser.sex || '-'
    },
    {
      key: 'game-account-id',
      label: 'Game account ID',
      value: serverUser.gameAccountID || '-'
    }
  ]
  const userStats = [
    {
      key: 'total-posts',
      value: serverUser.totalPosts,
      label: 'Total'
    },
    {
      key: 'published-posts',
      value: serverUser.publishedPostsQty,
      label: 'Published'
    },
    {
      key: 'published-upvotes',
      value: serverUser.publishedUpVoteQty,
      label: 'Upvotes'
    },
    {
      key: 'published-downvotes',
      value: serverUser.publishedDownVoteQty,
      label: 'Downvotes'
    }
  ]

  const reloadCurrentUser = async () => {
    try {
      const latestUser = await getCurrentUser()
      if (latestUser) {
        setServerUser(latestUser)
      }
      return latestUser
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
      return null
    }
  }

  const applyProfilePatch = (profilePatch = {}) => {
    if (!profilePatch || Object.keys(profilePatch).length === 0) {
      return
    }
    setServerUser((current) =>
      current
        ? {
            ...current,
            ...profilePatch
          }
        : current
    )
  }

  const handleAvatarUpdate = async ({ avatarInput, optimisticAvatar }) => {
    const previousAvatar = serverUser.avatar ?? null
    setIsAvatarUpdating(true)
    setServerUser((current) =>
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
      setServerUser((current) =>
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

  const closeAvatarSheet = (onClosed) => {
    closeAvatarSheetMotion(() => {
      setAvatarModalVisible(false)
      if (typeof onClosed === 'function') {
        onClosed()
      }
    })
  }

  const closeAvatarUrlSheet = (onClosed) => {
    closeAvatarUrlSheetMotion(() => {
      setAvatarUrlModalVisible(false)
      if (typeof onClosed === 'function') {
        onClosed()
      }
    })
  }

  const handlePickAvatar = async () => {
    closeAvatarSheet(async () => {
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
    })
  }

  const handleOpenAvatarUrlModal = () => {
    closeAvatarSheet(() => {
      setAvatarUrlModalVisible(true)
    })
  }

  const handleUpdateAvatarByUrl = async () => {
    const formattedAvatarUrl = localAvatarUrlInput.trim()

    if (formattedAvatarUrl !== localAvatarUrlInput) {
      Toast.show({
        type: 'info',
        text1: 'Formatted value',
        text2: 'Avatar URL spacing has been cleaned.'
      })
      setLocalAvatarUrlInput(formattedAvatarUrl)
    }

    if (!isHttpUrl(formattedAvatarUrl)) {
      Toast.show({
        type: 'info',
        text1: 'Invalid URL',
        text2: 'Please enter a valid http(s) image URL'
      })
      return
    }

    closeAvatarUrlSheet(async () => {
      const isSuccess = await handleAvatarUpdate({
        avatarInput: formattedAvatarUrl,
        optimisticAvatar: formattedAvatarUrl
      })
      if (isSuccess) {
        setLocalAvatarUrlInput('')
      }
    })
  }

  const handleViewAvatar = () => {
    closeAvatarSheet(() => {
      setAvatarViewerVisible(true)
    })
  }

  const handleSubmitProfileField = async (fieldKey, nextValue) => {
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
    if (!serverUser.gameAccountID) {
      return
    }

    await setStringAsync(String(serverUser.gameAccountID))
    Toast.show({
      type: 'success',
      text1: 'Success',
      text2: 'Game account ID copied'
    })
  }

  const onRefresh = () => {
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

  const handleDeletePost = async (postId) => {
    const previousLocalPosts = localPosts
    setLocalPosts((current) => current.filter((post) => post?.$id !== postId))

    setDeletingPostId(postId)
    try {
      await deletePost({ postId })
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Post deleted successfully'
      })

      await Promise.all([refetchPosts(), reloadCurrentUser()])
    } catch (error) {
      setLocalPosts(previousLocalPosts)
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setDeletingPostId(null)
    }
  }

  const logout = async () => {
    await signOut()

    setServerUser(null)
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
          data={localPosts}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              showStatus={true}
              showOptions={true}
              onDeletePost={handleDeletePost}
              isDeleting={deletingPostId === item.$id}
              onVotePost={handleVotePost}
              isVoting={votingPostId === item.$id}
            />
          )}
          ListHeaderComponent={() => (
            <View className='w-full my-6 px-4'>
              <View className='w-full flex-row items-center mb-8'>
                <TouchableOpacity
                  className='w-10 h-10 items-center justify-center'
                  activeOpacity={0.7}
                  onPress={() => setIsEditProfileVisible(true)}
                >
                  <Feather name='edit-2' size={20} color='#CDCDE0' />
                </TouchableOpacity>

                <ProfileRoleInfoCard role={serverUser.role} />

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
                    setAvatarModalVisible(true)
                  }}
                >
                  <View className='w-24 h-24 border border-secondary rounded-xl justify-center items-center overflow-hidden'>
                    <Image
                      source={
                        serverUser.avatar
                          ? { uri: serverUser.avatar }
                          : images.profile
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
                    {serverUser.username}
                  </Text>

                  <View className='mt-2'>
                    {userDetails.map((detail) => (
                      <View key={detail.key}>
                        {detail.key === 'date-of-birth' &&
                        serverUser.dateOfBirth ? (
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
                                  serverUser.sex === 'MALE'
                                    ? 'gender-male'
                                    : serverUser.sex === 'FEMALE'
                                      ? 'gender-female'
                                      : 'incognito'
                                }
                                size={12}
                                color={
                                  serverUser.sex === 'MALE'
                                    ? '#60A5FA'
                                    : serverUser.sex === 'FEMALE'
                                      ? '#F472B6'
                                      : '#A1A1AA'
                                }
                              />
                              <Text
                                className='text-[11px] font-psemibold ml-1'
                                style={{
                                  color:
                                    serverUser.sex === 'MALE'
                                      ? '#60A5FA'
                                      : serverUser.sex === 'FEMALE'
                                        ? '#F472B6'
                                        : '#A1A1AA'
                                }}
                              >
                                {detail.value}
                              </Text>
                            </View>
                          </View>
                        ) : detail.key === 'game-account-id' &&
                          serverUser.gameAccountID ? (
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

              {/* {(serverUser.bio || serverUser.medals) && ( */}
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

                {/* {serverUser.bio && ( */}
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
                      ? serverUser.bio
                      : 'No bio yet. Tap the edit button to add one.'}
                  </Text>
                </View>
                {/* )} */}
              </View>
              {/* )} */}

              {isPostsLoading ? (
                <View className='w-full mt-4'>
                  <View className='h-28 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-28 rounded-2xl bg-black-200' />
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
            <View className='px-4'>
              {isPostsLoading ? (
                <View>
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                </View>
              ) : (
                <>
                  <EmptyState
                    title='No video'
                    subtitle='You have no video created yet'
                  />
                  <CustomButton
                    title='Create post'
                    handlePress={() => router.push('/create')}
                    containerStyles='w-full my-5'
                  />
                </>
              )}
            </View>
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />

        <AnimatedBottomSheetModal
          visible={avatarSheetMounted}
          onRequestClose={() => closeAvatarSheet()}
          onBackdropPress={() => closeAvatarSheet()}
          backdropOpacity={avatarSheetBackdropOpacity}
          sheetTranslateY={avatarSheetTranslateY}
          contentClassName='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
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
        </AnimatedBottomSheetModal>

        <AnimatedBottomSheetModal
          visible={avatarUrlSheetMounted}
          onRequestClose={() => closeAvatarUrlSheet()}
          onBackdropPress={() => closeAvatarUrlSheet()}
          backdropOpacity={avatarUrlSheetBackdropOpacity}
          sheetTranslateY={avatarUrlSheetTranslateY}
          contentClassName='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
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
            value={localAvatarUrlInput}
            onChangeText={setLocalAvatarUrlInput}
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
        </AnimatedBottomSheetModal>

        <Modal
          visible={avatarViewerVisible}
          transparent
          animationType='fade'
          onRequestClose={() => setAvatarViewerVisible(false)}
        >
          <View className='flex-1 justify-center items-center px-5'>
            <Pressable
              className='absolute inset-0 bg-black/90'
              onPress={() => setAvatarViewerVisible(false)}
            />
            <View className='w-full items-center'>
              <Image
                source={
                  serverUser.avatar
                    ? { uri: serverUser.avatar }
                    : images.profile
                }
                className='w-full h-80'
                resizeMode='contain'
              />
              <Text className='text-gray-100 text-xs mt-4 text-center'>
                Tap outside the image to close
              </Text>
            </View>
          </View>
        </Modal>

        <ProfileEditModal
          visible={isEditProfileVisible}
          onClose={() => setIsEditProfileVisible(false)}
          user={serverUser}
          onSubmitField={handleSubmitProfileField}
          submittingField={submittingProfileField}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Profile
