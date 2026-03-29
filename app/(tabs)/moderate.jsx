import {
  DeviceEventEmitter,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { useEffect } from 'react'
import { router } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { getPendingPosts } from '../../services/post.service'
import ModerationCard from '../../components/ModerationCard'
import usePagination from '../../hooks/usePagination'
import Toast from 'react-native-toast-message'
import { Ionicons } from '@expo/vector-icons'

const buildPageRange = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const delta = 2
  const inner = []
  for (
    let i = Math.max(1, currentPage - delta);
    i <= Math.min(totalPages, currentPage + delta);
    i++
  ) {
    inner.push(i)
  }
  const result = []
  if (inner[0] > 1) {
    result.push(1)
    if (inner[0] > 2) result.push('...')
  }
  inner.forEach((p) => result.push(p))
  if (inner[inner.length - 1] < totalPages) {
    if (inner[inner.length - 1] < totalPages - 1) result.push('...')
    result.push(totalPages)
  }
  return result
}

const Moderation = () => {
  const {
    posts,
    totalPages,
    currentPage,
    isLoading,
    isRefreshing,
    error,
    goToPage,
    refresh,
    removePost
  } = usePagination(
    ({ offset, pageSize }) => getPendingPosts({ offset, pageSize }),
    { pageSize: 7 }
  )

  useEffect(() => {
    if (!error?.message) return
    Toast.show({ type: 'error', text1: 'Error', text2: error.message })
  }, [error])

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'moderation:reviewed',
      (payload) => removePost(payload.postId)
    )
    return () => subscription.remove()
  }, [removePost])

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={posts}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 16,
            ...(posts.length === 0 && { flexGrow: 1 })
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
            <View className='flex-1 justify-center'>
              {isLoading ? (
                <View>
                  <View className='h-16 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-16 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-16 rounded-2xl bg-black-200' />
                </View>
              ) : (
                <View className='h-80 bg-black-100 border border-black-200 rounded-2xl p-6 items-center justify-center'>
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
          ListFooterComponent={() => {
            if (isLoading || totalPages <= 1) return null
            const pageRange = buildPageRange(currentPage, totalPages)
            return (
              <View className='flex-row items-center justify-center mt-6 mb-2'>
                <TouchableOpacity
                  onPress={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1 || isLoading}
                  activeOpacity={0.7}
                  className={`w-8 h-8 items-center justify-center rounded-lg border border-black-200 mr-1 ${
                    currentPage === 1 ? 'opacity-40' : ''
                  }`}
                >
                  <Ionicons name='chevron-back' size={16} color='#CDCDE0' />
                </TouchableOpacity>

                {pageRange.map((page, idx) =>
                  page === '...' ? (
                    <View
                      key={`ellipsis-${idx}`}
                      className='w-8 h-8 items-center justify-center mx-0.5'
                    >
                      <Text className='text-gray-100 text-xs'>…</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      key={page}
                      onPress={() => goToPage(page)}
                      disabled={isLoading}
                      activeOpacity={0.7}
                      className={`w-8 h-8 items-center justify-center rounded-lg border mx-0.5 ${
                        page === currentPage
                          ? 'border-secondary bg-secondary'
                          : 'border-black-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-psemibold ${
                          page === currentPage
                            ? 'text-primary'
                            : 'text-gray-100'
                        }`}
                      >
                        {page}
                      </Text>
                    </TouchableOpacity>
                  )
                )}

                <TouchableOpacity
                  onPress={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages || isLoading}
                  activeOpacity={0.7}
                  className={`w-8 h-8 items-center justify-center rounded-lg border border-black-200 ml-1 ${
                    currentPage === totalPages ? 'opacity-40' : ''
                  }`}
                >
                  <Ionicons name='chevron-forward' size={16} color='#CDCDE0' />
                </TouchableOpacity>
              </View>
            )
          }}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refresh} />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Moderation
