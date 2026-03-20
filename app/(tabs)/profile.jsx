import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Feather from '@expo/vector-icons/Feather'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'

import { icons } from '../../constants'

import EmptyState from '../../components/EmptyState'
import PostCard from '../../components/PostCard'
import CustomButton from '../../components/CustomButton'
import ProfileEditModal from '../../components/ProfileEditModal'
import ProfileAvatarModal from '../../components/ProfileAvatarModal'
import ProfileRoleInfoCard from '../../components/ProfileRoleInfoCard'

import {
  deletePost,
  getCurrentUser,
  getPostsInProfile,
  signOut,
  updateProfile
} from '../../lib/appwrite'
import { useGlobalContext } from '../../hooks/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useEffect, useState } from 'react'
import { setStringAsync } from 'expo-clipboard'
import usePostVote from '../../hooks/usePostVote'
import useAppwrite from '../../lib/useAppwrite'

const isPublishedPost = (post = {}) => post?.status === 'PUBLISHED'
const clampCount = (value) => Math.max(0, Number(value) || 0)

const Profile = () => {
  const { serverUser, setServerUser, setIsLoggedIn } = useGlobalContext()
  const { error: profileError, refetch: refetchProfileData } = useAppwrite(
    () => getCurrentUser(),
    {
      autoFetch: false,
      initialData: null
    }
  )
  const {
    data: serverPosts,
    error: serverPostsError,
    isLoading: isPostsLoading,
    refetch: refetchPosts
  } = useAppwrite(
    () =>
      serverUser?.$id ? getPostsInProfile(serverUser.$id) : Promise.resolve([]),
    {
      autoFetch: Boolean(serverUser?.$id),
      deps: [serverUser?.$id]
    }
  )

  const { localPosts, updateLocalPosts, handleVotePost } =
    usePostVote(serverPosts)

  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false)
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false)
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false)
  const [deletingPostId, setDeletingPostId] = useState(null)
  const [submittingProfileField, setSubmittingProfileField] = useState(null)
  const hasBio = serverUser?.bio

  useEffect(() => {
    if (!profileError?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: profileError.message
    })
  }, [profileError])
  useEffect(() => {
    if (!serverPostsError?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: serverPostsError.message
    })
  }, [serverPostsError])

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

  const applyDeletedPostStats = (post = {}) => {
    setServerUser((current) => {
      if (!current) return current

      const nextProfile = {
        ...current,
        totalPosts: clampCount(current.totalPosts) - 1
      }

      if (isPublishedPost(post)) {
        nextProfile.publishedPostsQty =
          clampCount(current.publishedPostsQty) - 1
        nextProfile.publishedUpVoteQty =
          clampCount(current.publishedUpVoteQty) - clampCount(post.upVoteQty)
        nextProfile.publishedDownVoteQty =
          clampCount(current.publishedDownVoteQty) -
          clampCount(post.downVoteQty)
      }

      return {
        ...nextProfile,
        totalPosts: clampCount(nextProfile.totalPosts),
        publishedPostsQty: clampCount(nextProfile.publishedPostsQty),
        publishedUpVoteQty: clampCount(nextProfile.publishedUpVoteQty),
        publishedDownVoteQty: clampCount(nextProfile.publishedDownVoteQty)
      }
    })
  }

  const refetchProfile = async () => {
    const latestUser = await refetchProfileData()

    if (!latestUser) {
      return null
    }

    setServerUser(latestUser)
    return latestUser
  }

  const handleAvatarUpdate = async ({ avatarInput, optimisticAvatar }) => {
    const previousAvatar = serverUser.avatar ?? null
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
    }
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

    refetchProfile().finally(() => {
      setIsRefreshingProfile(false)
    })

    if (!serverUser?.$id) {
      setIsRefreshingPosts(false)
      return
    }

    refetchPosts().finally(() => {
      setIsRefreshingPosts(false)
    })
  }

  const handleDeletePost = async (postId) => {
    if (deletingPostId) return

    const deletingPost = localPosts.find((post) => post?.$id === postId)
    if (!deletingPost) return

    setDeletingPostId(postId)
    try {
      await deletePost({ postId })
      updateLocalPosts((current) =>
        current.filter((post) => post?.$id !== postId)
      )
      applyDeletedPostStats(deletingPost)

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Post deleted successfully'
      })
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setDeletingPostId(null)
    }
  }

  const handleLogout = async () => {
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

  const refreshing = isRefreshingProfile || isRefreshingPosts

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
              isDeleteDisabled={Boolean(deletingPostId)}
              onVotePost={handleVotePost}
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
                  onPress={handleLogout}
                >
                  <Image
                    source={icons.logout}
                    resizeMode='contain'
                    className='w-6 h-6'
                  />
                </TouchableOpacity>
              </View>

              <View className='w-full flex-row items-center bg-black-100 border border-black-200 rounded-2xl p-4'>
                <ProfileAvatarModal
                  user={serverUser}
                  onSubmitAvatar={handleAvatarUpdate}
                />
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
