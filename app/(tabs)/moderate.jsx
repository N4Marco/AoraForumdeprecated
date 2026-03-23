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

import { getPendingPosts } from '../../lib/appwrite'
import ModerationCard from '../../components/ModerationCard'
import useAppwrite from '../../lib/useAppwrite'
import Toast from 'react-native-toast-message'
import { Ionicons } from '@expo/vector-icons'

const Moderation = () => {
  const {
    data: serverPendingPosts,
    isLoading: isLoadingPendingPosts,
    error: serverPendingPostsError,
    refetch: refetchPendingPosts
  } = useAppwrite(() => getPendingPosts({ limit: 10, offset: 0 }))

  const [localPendingPosts, setLocalPendingPosts] = useState([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    if (!serverPendingPostsError?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: serverPendingPostsError.message
    })
  }, [serverPendingPostsError])

  useEffect(() => {
    setLocalPendingPosts(serverPendingPosts ?? [])
  }, [serverPendingPosts])

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'moderation:reviewed',
      (payload) => {
        setLocalPendingPosts((prev) =>
          prev.filter((post) => post.$id !== payload.postId)
        )
      }
    )

    return () => {
      subscription.remove()
    }
  }, [])

  const onRefresh = async () => {
    setIsRefreshing(true)
    await refetchPendingPosts().finally(() => setIsRefreshing(false))
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={localPendingPosts}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 30
          }}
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
            <View className='flex-row items-end px-3 pb-2'>
              <View className='w-10 h-10 rounded-xl bg-secondary items-center justify-center mr-3'>
                <Ionicons name='cut' size={19} color='#161622' />
              </View>
              <Text className='text-2xl text-white font-psemibold underline'>
                Moderation
              </Text>
            </View>
          )}
          ListEmptyComponent={() => (
            <View className='px-4 pb-12 justify-center'>
              {isLoadingPendingPosts ? (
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
          // ListFooterComponent={
          // <></>
          // isLoadingMore ? (
          //   <View className='px-4 pb-8'>
          //     <View className='h-16 rounded-2xl bg-black-200' />
          //   </View>
          // ) : !isLoading && !hasMore && serverPendingPosts.length > 0 ? (
          //   <View className='px-4 pb-8'>
          //     <Text className='text-xs text-gray-200'>
          //       No more pending posts. Pull to refresh.
          //     </Text>
          //   </View>
          // ) : null
          // }
          // onEndReached={() => {
          //   if (!hasMore || isLoading || refreshing) return
          //   fetchPendingPosts()
          // }}
          // onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Moderation
