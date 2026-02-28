import {
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View
} from 'react-native'
import { useEffect, useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'
import { router } from 'expo-router'

import { getPendingPosts, reviewPost } from '../../lib/appwrite'
import ModerationCard from '../../components/ModerationCard'
import CustomButton from '../../components/CustomButton'
import { useGlobalContext } from '../../context/GlobalProvider'

const PAGE_SIZE = 10

const Moderation = () => {
  const { user, isLoading: isUserLoading } = useGlobalContext()
  const roleName = String(user?.role ?? '')
    .trim()
    .toUpperCase()
  const canModerate = roleName === 'MODERATOR' || roleName === 'SUPERADMIN'

  const [pendingPosts, setPendingPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)

  const [refreshing, setRefreshing] = useState(false)
  const [selectedPost, setSelectedPost] = useState(null)
  const [actionState, setActionState] = useState({ postId: null, action: null })

  const fetchPendingPosts = async ({ reset = false } = {}) => {
    if (!canModerate || isUserLoading) return
    if (!reset && (isLoading || refreshing || !hasMore || isLoadingMore)) return

    if (reset) {
      setIsLoading(true)
      setOffset(0)
      setHasMore(true)
    } else {
      setIsLoadingMore(true)
    }

    try {
      const requestOffset = reset ? 0 : offset
      const payload = await getPendingPosts({
        limit: PAGE_SIZE,
        offset: requestOffset
      })
      const rows = Array.isArray(payload?.posts) ? payload.posts : []

      setPendingPosts((prev) => (reset ? rows : [...prev, ...rows]))

      const total =
        typeof payload?.pageInfo?.total === 'number'
          ? payload.pageInfo.total
          : null
      const nextOffset = requestOffset + rows.length
      setOffset(nextOffset)
      const hasNextPage =
        typeof total === 'number'
          ? nextOffset < total
          : rows.length === PAGE_SIZE
      setHasMore(hasNextPage)
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (isUserLoading || canModerate) return
    router.replace('/home')
  }, [canModerate, isUserLoading])

  useEffect(() => {
    if (!canModerate || isUserLoading) return
    fetchPendingPosts({ reset: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canModerate, isUserLoading])

  const onRefresh = async () => {
    if (!canModerate || isUserLoading) return
    if (refreshing) return
    setRefreshing(true)
    await fetchPendingPosts({ reset: true })
  }

  const handleReview = async (postId, action) => {
    if (!canModerate || isUserLoading) return
    setActionState({ postId: postId, action })
    try {
      await reviewPost({ postId, action })
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2:
          action === 'accept'
            ? 'Post approved successfully'
            : 'Post denied successfully'
      })
      await fetchPendingPosts({ reset: true })
      setSelectedPost(null)
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setActionState({ postId: null, action: null })
    }
  }

  if (!canModerate) return null

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={pendingPosts}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => (
            <ModerationCard item={item} onPress={setSelectedPost} />
          )}
          ListHeaderComponent={() => (
            <View className='px-4 pt-6 pb-4'>
              <Text className='text-2xl text-white font-psemibold'>
                Moderation
              </Text>
              {isLoading && (
                <Text className='text-xs text-gray-200 mt-3'>
                  Loading pending posts...
                </Text>
              )}
            </View>
          )}
          ListEmptyComponent={() => (
            <View className='px-4 pb-12'>
              <View className='bg-black-100 border border-black-200 rounded-2xl p-6 items-center'>
                <Text className='text-white font-psemibold text-base'>
                  No pending posts
                </Text>
                <Text className='text-gray-100 text-sm mt-2 text-center'>
                  All posts have been approved.
                </Text>
              </View>
            </View>
          )}
          ListFooterComponent={() =>
            isLoadingMore ? (
              <View className='px-4 pb-8'>
                <Text className='text-xs text-gray-200'>Loading more...</Text>
              </View>
            ) : null
          }
          onEndReached={() => {
            if (isLoading || refreshing) return
            fetchPendingPosts()
          }}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />

        <Modal
          visible={!!selectedPost}
          transparent
          animationType='fade'
          onRequestClose={() => setSelectedPost(null)}
        >
          <Pressable
            className='flex-1 bg-black/70 justify-end'
            onPress={() => setSelectedPost(null)}
          >
            <Pressable
              className='bg-primary rounded-t-3xl px-4 pt-5 pb-8 max-h-[85%]'
              onPress={() => {}}
            >
              <View className='items-center mb-4'>
                <View className='w-10 h-1.5 rounded-full bg-black-200' />
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedPost?.thumbnail ? (
                  <Image
                    source={{ uri: selectedPost.thumbnail }}
                    className='w-full h-48 rounded-2xl'
                    resizeMode='cover'
                  />
                ) : (
                  <View className='w-full h-48 rounded-2xl bg-black-200' />
                )}

                <Text className='text-white font-psemibold text-xl mt-4'>
                  {selectedPost?.title || 'Untitled post'}
                </Text>

                {!!selectedPost?.prompt && (
                  <Text className='text-gray-100 text-sm mt-3 leading-5'>
                    {selectedPost.prompt}
                  </Text>
                )}
              </ScrollView>

              <View className='mt-5'>
                <CustomButton
                  title={
                    actionState.action === 'accept' &&
                    actionState.postId === selectedPost?.$id
                      ? 'Approving...'
                      : 'Approve'
                  }
                  handlePress={() => handleReview(selectedPost.$id, 'accept')}
                  isLoading={
                    actionState.action === 'accept' &&
                    actionState.postId === selectedPost?.$id
                  }
                />
                <CustomButton
                  title={
                    actionState.action === 'deny' &&
                    actionState.postId === selectedPost?.$id
                      ? 'Denying...'
                      : 'Deny'
                  }
                  handlePress={() => handleReview(selectedPost.$id, 'deny')}
                  containerStyles='mt-3 bg-black-200'
                  textStyles='text-white'
                  isLoading={
                    actionState.action === 'deny' &&
                    actionState.postId === selectedPost?.$id
                  }
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Moderation
