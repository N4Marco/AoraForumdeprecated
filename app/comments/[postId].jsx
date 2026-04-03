import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Ionicons from '@expo/vector-icons/Ionicons'
import PostCard from '../../components/PostCard'
import CommentCard from '../../components/CommentCard'
import useCommentList from '../../hooks/useComment'

// ---------------------------------------------------------------------------
// Sort filter config
// ---------------------------------------------------------------------------

/** @type {{ label: string, value: 'newest'|'oldest'|'relevant' }[]} */
const SORT_OPTIONS = [
  { label: 'Mới nhất', value: 'newest' },
  { label: 'Muộn nhất', value: 'oldest' },
  { label: 'Liên quan nhất', value: 'relevant' }
]

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

const CommentsScreen = () => {
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams()
  const postId = params.postId
  const post = params.post ? JSON.parse(params.post) : null

  const { comments, isLoading, isFetchingMore, hasMore, loadMore, sortOrder, setSortOrder } =
    useCommentList(postId)

  // Auto-scroll to comments once PostCard height is known
  const flatListRef = useRef(null)
  const [postCardHeight, setPostCardHeight] = useState(0)
  const hasAutoScrolled = useRef(false)

  useEffect(() => {
    if (postCardHeight > 0 && !hasAutoScrolled.current) {
      flatListRef.current?.scrollToOffset({ offset: postCardHeight, animated: false })
      hasAutoScrolled.current = true
    }
  }, [postCardHeight])

  // ── Render helpers ────────────────────────────────────────────────────────

  const renderComment = useCallback(
    ({ item }) => <CommentCard comment={item} />,
    []
  )

  const keyExtractor = useCallback((item) => item.$id, [])

  const ListHeader = useCallback(
    () => (
      <>
        {/* Post original */}
        <View
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height
            if (h > 0) setPostCardHeight(h)
          }}
        >
          {post && <PostCard post={post} />}
        </View>

        {/* Sort filter bar */}
        <View className='flex-row gap-x-2 px-4 py-3 border-t border-black-200'>
          {SORT_OPTIONS.map((opt) => {
            const isActive = sortOrder === opt.value
            return (
              <Pressable
                key={opt.value}
                onPress={() => setSortOrder(opt.value)}
                className={`flex-1 items-center rounded-lg py-2 border ${
                  isActive ? 'border-secondary' : 'border-black-200'
                }`}
              >
                <Text
                  className={`text-xs font-psemibold ${
                    isActive ? 'text-secondary' : 'text-gray-100'
                  }`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {/* Loading skeleton */}
        {isLoading && (
          <View className='px-4 mt-1'>
            <View className='h-20 rounded-2xl bg-black-200 mb-3' />
            <View className='h-20 rounded-2xl bg-black-200 mb-3' />
          </View>
        )}
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [post, sortOrder, isLoading]
  )

  const ListFooter = useCallback(
    () =>
      isFetchingMore ? (
        <View className='px-4 mb-4'>
          <View className='h-20 rounded-2xl bg-black-200' />
        </View>
      ) : !hasMore && comments.length > 0 ? (
        <Text className='text-center text-gray-100 font-pregular text-xs pb-6'>
          Đã hiển thị tất cả bình luận
        </Text>
      ) : null,
    [isFetchingMore, hasMore, comments.length]
  )

  const ListEmpty = useCallback(
    () =>
      !isLoading ? (
        <View className='items-center py-10 px-4'>
          <Text className='text-gray-100 font-pregular text-sm text-center'>
            Chưa có bình luận nào. Hãy là người đầu tiên!
          </Text>
        </View>
      ) : null,
    [isLoading]
  )

  // ── Layout ────────────────────────────────────────────────────────────────

  return (
    <View className='flex-1 bg-primary'>
      {/* Full-screen header — back button floating above content */}
      <View
        style={{ position: 'absolute', top: insets.top + 8, left: 12, zIndex: 10 }}
      >
        <Pressable
          onPress={() => router.back()}
          className='w-9 h-9 rounded-full bg-black-100 border border-black-200 items-center justify-center'
          hitSlop={8}
        >
          <Ionicons name='chevron-back' size={20} color='#CDCDE0' />
        </Pressable>
      </View>

      <FlatList
        ref={flatListRef}
        data={comments}
        keyExtractor={keyExtractor}
        renderItem={renderComment}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={ListEmpty}
        onEndReached={hasMore && !isFetchingMore ? loadMore : null}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

export default CommentsScreen
