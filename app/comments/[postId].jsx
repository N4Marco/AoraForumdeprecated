import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Ionicons from '@expo/vector-icons/Ionicons'
import PostCard from '../../components/PostCard'
import CommentCard from '../../components/CommentCard'
import useCommentList from '../../hooks/useComment'
import { useGlobalContext } from '../../hooks/GlobalProvider'
import { KeyboardAwareFlatList } from 'react-native-keyboard-aware-scroll-view'
import useBottomSheetMotion from '../../hooks/useBottomSheetMotion'
import usePostVote from '../../hooks/usePostVote'
import Toast from 'react-native-toast-message'

const SORT_OPTIONS = [
  { label: 'Mới nhất', value: 'newest' },
  { label: 'Muộn nhất', value: 'oldest' },
  { label: 'Liên quan nhất', value: 'relevant' }
]

const CommentsScreen = () => {
  const params = useLocalSearchParams()
  const postId = params.postId
  const post = params.post ? JSON.parse(params.post) : null
  const { serverUser } = useGlobalContext()

  const { comments, isLoading, isFetchingMore, hasMore, loadMore, sortOrder, setSortOrder, addComment } =
    useCommentList(postId)

  const postArray = useMemo(() => (post ? [post] : []), [])
  const { votablePosts, handleVotePost } = usePostVote(postArray)
  const displayPost = votablePosts[0] ?? post

  const [commentText, setCommentText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const inputRef = useRef(null)

  const { mounted, translateY, backdropOpacity, open, close } =
    useBottomSheetMotion({ initialOffset: 220 })

  const flatListRef = useRef(null)
  const [postCardHeight, setPostCardHeight] = useState(0)
  const hasAutoScrolled = useRef(false)

  useEffect(() => {
    if (postCardHeight > 0 && !hasAutoScrolled.current) {
      flatListRef.current?.scrollToPosition(0, postCardHeight, false)
      hasAutoScrolled.current = true
    }
  }, [postCardHeight])

  useEffect(() => {
    if (!mounted || Platform.OS !== 'android') return
    const show = Keyboard.addListener('keyboardDidShow', (e) =>
      setKeyboardHeight(e.endCoordinates.height)
    )
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [mounted])

  const openInputSheet = useCallback(() => {
    open()
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  const closeInputSheet = useCallback(() => {
    close(() => setCommentText(''))
  }, [close])

  const handleBackdropPress = useCallback(() => {
    if (Keyboard.isVisible()) {
      Keyboard.dismiss()
    } else {
      closeInputSheet()
    }
  }, [closeInputSheet])

  const renderComment = useCallback(({ item }) => <CommentCard comment={item} />, [])
  const keyExtractor = useCallback((item) => item.$id, [])

  const ListHeader = useCallback(
    () => (
      <>
        <View
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height
            if (h > 0) setPostCardHeight(h)
          }}
        >
          {post && <PostCard post={post} />}
        </View>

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

        {isLoading && (
          <View className='px-4 mt-1'>
            <View className='h-20 rounded-2xl bg-black-200 mb-3' />
            <View className='h-20 rounded-2xl bg-black-200 mb-3' />
          </View>
        )}
      </>
    ),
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

  const handleSubmit = useCallback(async () => {
    const trimmed = commentText.trim()
    if (!trimmed || !serverUser || isSubmitting) return
    setIsSubmitting(true)
    try {
      await addComment(trimmed, serverUser)
      closeInputSheet()
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Không thể thêm bình luận. Vui lòng thử lại.'
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [commentText, serverUser, isSubmitting, addComment, closeInputSheet])

  return (
    <SafeAreaProvider>
      <SafeAreaView className='flex-1 bg-primary'>
        <KeyboardAwareFlatList
          ref={flatListRef}
          data={comments}
          keyExtractor={keyExtractor}
          renderItem={renderComment}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={ListFooter}
          ListEmptyComponent={ListEmpty}
          onEndReached={hasMore && !isFetchingMore ? loadMore : null}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
          enableOnAndroid={true}
          style={{ flex: 1 }}
        />

        <View
          style={{ opacity: mounted ? 0 : 1 }}
          pointerEvents={mounted ? 'none' : 'auto'}
          className='flex-row items-center px-3 py-2 border-t border-black-200 bg-primary'
        >
          <Pressable
            onPress={openInputSheet}
            className='flex-1 bg-black-100 border border-black-200 rounded-lg px-4 py-2.5'
          >
            <Text className='text-gray-100 font-pregular text-sm'>Viết bình luận...</Text>
          </Pressable>

          <Pressable
            onPress={() => handleVotePost(postId, 'upVote')}
            className={`ml-2 flex-row items-center h-10 px-3 rounded-lg border ${
              displayPost?.userVote === 'upVote' ? 'border-green-500' : 'border-black-200'
            }`}
          >
            <Ionicons
              name='arrow-up'
              size={14}
              color={displayPost?.userVote === 'upVote' ? '#4ADE80' : '#7B7B8B'}
            />
            <Text
              className={`ml-1 text-xs font-psemibold ${
                displayPost?.userVote === 'upVote' ? 'text-green-400' : 'text-white'
              }`}
            >
              {displayPost?.upVoteQty ?? 0}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleVotePost(postId, 'downVote')}
            className={`ml-2 flex-row items-center h-10 px-3 rounded-lg border ${
              displayPost?.userVote === 'downVote' ? 'border-red-400' : 'border-black-200'
            }`}
          >
            <Ionicons
              name='arrow-down'
              size={14}
              color={displayPost?.userVote === 'downVote' ? '#F87171' : '#7B7B8B'}
            />
            <Text
              className={`ml-1 text-xs font-psemibold ${
                displayPost?.userVote === 'downVote' ? 'text-red-400' : 'text-white'
              }`}
            >
              {displayPost?.downVoteQty ?? 0}
            </Text>
          </Pressable>
        </View>

        <Modal
          visible={mounted}
          transparent
          animationType='none'
          onRequestClose={handleBackdropPress}
        >
          <KeyboardAvoidingView
            style={{ flex: 1, justifyContent: 'flex-end' }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <Pressable className='absolute inset-0' onPress={handleBackdropPress}>
              <Animated.View
                style={{ flex: 1, backgroundColor: '#000000', opacity: backdropOpacity }}
              />
            </Pressable>

            <Animated.View
              className='bg-primary rounded-t-3xl px-4 pt-5 pb-8 max-h-[68%]'
              style={{ transform: [{ translateY }], marginBottom: keyboardHeight }}
            >
              <View className='items-center mb-4'>
                <View className='w-10 h-1.5 rounded-full bg-black-200' />
              </View>

              <View className='pb-2'>
                <View className='flex-row items-end'>
                  <TextInput
                    ref={inputRef}
                    value={commentText}
                    onChangeText={setCommentText}
                    placeholder='Viết bình luận...'
                    placeholderTextColor='#7B7B8B'
                    multiline
                    maxLength={500}
                    autoFocus
                    className='flex-1 bg-black-100 border border-black-200 rounded-lg px-4 py-2 text-white font-pregular text-sm'
                    style={{ maxHeight: 120 }}
                  />
                  <Pressable
                    onPress={handleSubmit}
                    disabled={!commentText.trim() || isSubmitting}
                    className='ml-2 w-10 h-10 rounded-lg bg-secondary items-center justify-center'
                    style={{ opacity: !commentText.trim() || isSubmitting ? 0.4 : 1 }}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size='small' color='#fff' />
                    ) : (
                      <Ionicons name='send' size={18} color='#fff' />
                    )}
                  </Pressable>
                </View>
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default CommentsScreen