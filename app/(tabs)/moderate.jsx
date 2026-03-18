import {
  DeviceEventEmitter,
  FlatList,
  RefreshControl,
  Text,
  View
} from 'react-native'
import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import { getPendingPosts } from '../../lib/appwrite'
import ModerationCard from '../../components/ModerationCard'

const PAGE_SIZE = 10

const Moderation = () => {
  const [serverPendingPosts, setServerPendingPosts] = useState([])
  const [localPendingPosts, setLocalPendingPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  const fetchPendingPosts = async ({ reset = false } = {}) => {
    if (!reset && (!hasMore || isLoading || refreshing || isLoadingMore)) {
      return
    }

    if (reset) {
      setIsLoading(true)
      setOffset(0)
      setHasMore(true)
    } else {
      setIsLoadingMore(true)
    }

    try {
      const requestOffset = reset ? 0 : offset
      const posts = await getPendingPosts({
        limit: PAGE_SIZE,
        offset: requestOffset
      })

      setServerPendingPosts((prev) => (reset ? posts : [...prev, ...posts]))
      setLocalPendingPosts((prev) => (reset ? posts : [...prev, ...posts]))

      const nextOffset = requestOffset + posts.length
      setOffset(nextOffset)
      if (posts.length < PAGE_SIZE) {
        setHasMore(false)
      }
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
    fetchPendingPosts({ reset: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'moderation:reviewed',
      (payload) => {
        const reviewedPostId = payload?.postId
        if (!reviewedPostId) return

        setServerPendingPosts((prev) =>
          prev.filter((post) => post?.$id !== reviewedPostId)
        )

        setLocalPendingPosts((prev) =>
          prev.filter((post) => post?.$id !== reviewedPostId)
        )
        setOffset((currentOffset) => Math.max(0, currentOffset - 1))
      }
    )

    return () => {
      subscription.remove()
    }
  }, [])

  const onRefresh = async () => {
    if (refreshing) return
    setRefreshing(true)
    await fetchPendingPosts({ reset: true })
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={localPendingPosts}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => (
            <ModerationCard
              item={item}
              onPress={(post) => {
                router.push({
                  pathname: '/moderation/[postId]',
                  params: {
                    post: JSON.stringify(post)
                  }
                })
              }}
            />
          )}
          ListHeaderComponent={() => (
            <View className='px-4 pt-6 pb-4'>
              <Text className='text-2xl text-white font-psemibold'>
                Moderation
              </Text>

              {isLoading && (
                <View className='mt-3'>
                  <View className='h-20 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-20 rounded-2xl bg-black-200' />
                </View>
              )}
            </View>
          )}
          ListEmptyComponent={() => (
            <View className='px-4 pb-12 justify-center'>
              {isLoading ? (
                <View>
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-24 rounded-2xl bg-black-200' />
                </View>
              ) : (
                <View className='bg-black-100 border border-black-200 rounded-2xl p-6 items-center'>
                  <Text className='text-white font-psemibold text-base'>
                    No pending posts
                  </Text>
                  <Text className='text-gray-100 text-sm mt-2 text-center'>
                    All posts have been approved.
                  </Text>
                </View>
              )}
            </View>
          )}
          ListFooterComponent={() =>
            isLoadingMore ? (
              <View className='px-4 pb-8'>
                <View className='h-16 rounded-2xl bg-black-200' />
              </View>
            ) : !isLoading && !hasMore && serverPendingPosts.length > 0 ? (
              <View className='px-4 pb-8'>
                <Text className='text-xs text-gray-200'>
                  No more pending posts. Pull to refresh.
                </Text>
              </View>
            ) : null
          }
          onEndReached={() => {
            if (!hasMore || isLoading || refreshing) return
            fetchPendingPosts()
          }}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Moderation
