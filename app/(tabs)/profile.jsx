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
import useInfiniteScroll from '../../hooks/useInfiniteScroll'
import useAppwrite from '../../lib/useAppwrite'

const Profile = () => {
  const { serverUser, setServerUser, setIsLoggedIn, isLoggedIn } = useGlobalContext()
  const { error: profileError, refetch: refetchProfileData } = useAppwrite(
    () => getCurrentUser(),
    {
      autoFetch: false,
      initialData: null
    }
  )
  const {
    posts,
    error: serverPostsError,
    isLoading: isPostsLoading,
    isFetchingMore: isPostsFetchingMore,
    loadMore: loadMorePosts,
    reset: resetPosts
  } = useInfiniteScroll(
    ({ cursor, pageSize }) =>
      serverUser?.$id
        ? getPostsInProfile(serverUser.$id, {
            cursor,
            pageSize,
            currentUserId: serverUser.$id
          })
        : Promise.resolve([]),
    { pageSize: 10, deps: [serverUser?.$id] }
  )

  const { votablePosts, handleVotePost } = usePostVote(posts)

  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false)
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false)

  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false)
  const [deletingPostId, setDeletingPostId] = useState(null)
  const [pendingDeletedPostIds, setPendingDeletedPostIds] = useState(
    () => new Set()
  )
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

  if (!isLoggedIn) {
    return (
      <SafeAreaProvider>
        <SafeAreaView className='bg-primary h-full'>
          <View className='flex-1 items-center justify-center px-8'>
            <Text className='text-white font-psemibold text-xl text-center mb-2'>
              Bạn chưa đăng nhập
            </Text>
            <Text className='text-gray-100 font-pregular text-sm text-center mb-8'>
              Đăng nhập để xem hồ sơ cá nhân, quản lý bài viết và nhiều tính năng khác.
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/sign-in')}
              className='bg-secondary rounded-2xl px-8 py-4 w-full items-center'
            >
              <Text className='text-primary font-psemibold text-base'>Đăng nhập</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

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

  const refetchProfile = async () => {
    const latestUser = await refetchProfileData()

    if (!latestUser) {
      return null
    }

    setServerUser(latestUser)
    return latestUser
  }

  const markPostPendingDeletion = (postId) => {
    setPendingDeletedPostIds((current) => {
      const next = new Set(current)
      next.add(postId)
      return next
    })
  }

  const handleAvatarUpdate = async ({ avatarInput }) => {
    try {
      const updatedProfile = await updateProfile({ avatar: avatarInput })
      setServerUser(updatedProfile)

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Avatar updated'
      })
      return true
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
      return false
    }
  }

  const handleSubmitProfileField = async ({ fieldKey, nextValue }) => {
    setSubmittingProfileField(fieldKey)
    try {
      const payload = { [fieldKey]: nextValue }
      const updatedProfile = await updateProfile(payload)
      setServerUser(updatedProfile)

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

    resetPosts().finally(() => {
      setIsRefreshingPosts(false)
    })
  }

  const handleDeletePost = async (postId) => {
    if (deletingPostId) return

    setDeletingPostId(postId)
    try {
      await deletePost({ postId })
      markPostPendingDeletion(postId)
      // resetPosts()
      await refetchProfile()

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
    try {
      await signOut()

      setServerUser(null)
      setIsLoggedIn(false)

      router.replace('/home')

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Logout'
      })
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={votablePosts}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 30
          }}
          keyExtractor={(item) => item.$id}
          onEndReached={loadMorePosts}
          onEndReachedThreshold={0.5}
          renderItem={({ item }) =>
            pendingDeletedPostIds.has(item.$id) ? (
              <View className='mb-6'>
                <View className='bg-black-100 border border-black-200 rounded-xl px-3 py-3'>
                  <Text className='text-[11px] text-gray-100 leading-4'>
                    {
                      "Bài viết sẽ được xóa trong vòng 1 ngày kể từ bây giờ, có thể hoàn tác thông qua 'Kho lưu trữ' trong cài đặt."
                    }
                  </Text>
                </View>
              </View>
            ) : (
              <PostCard
                post={item}
                showStatus
                showVote
                showComment
                showOptions
                onDeletePost={handleDeletePost}
                isDeleting={deletingPostId === item.$id}
                isDeleteDisabled={Boolean(deletingPostId)}
                onVotePost={handleVotePost}
              />
            )
          }
          ListHeaderComponent={() => (
            <View className='w-full mb-6'>
              <View className='w-full flex-row items-center mb-4'>
                <TouchableOpacity
                  className='w-10 h-10 items-center justify-center'
                  activeOpacity={0.7}
                  onPress={() => setIsEditProfileVisible(true)}
                >
                  <Feather name='edit-2' size={20} color='#CDCDE0' />
                </TouchableOpacity>

                <ProfileRoleInfoCard
                  role={serverUser?.userRole?.role ?? null}
                />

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
                <View className='self-stretch w-px px-2 bg-black-200' />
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
          ListFooterComponent={() =>
            isPostsFetchingMore ? (
              <View className='pb-2'>
                <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                <View className='h-24 rounded-2xl bg-black-200' />
              </View>
            ) : null
          }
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
            <RefreshControl
              refreshing={isRefreshingProfile || isRefreshingPosts}
              onRefresh={onRefresh}
            />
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
