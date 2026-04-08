import { useCallback, useState } from 'react'
import { createComment, getComments } from '../services/comment.service'
import useInfiniteScroll from './useInfiniteScroll'

/**
 * Manages paginated comments for a post with sort-order control.
 *
 * @param {string} postId - ID of the post to load comments for.
 * @returns {{
 *   comments: import('react-native-appwrite').Models.Document[],
 *   isLoading: boolean,
 *   isFetchingMore: boolean,
 *   hasMore: boolean,
 *   loadMore: () => void,
 *   sortOrder: 'newest'|'oldest'|'relevant',
 *   setSortOrder: (order: 'newest'|'oldest'|'relevant') => void
 * }}
 */
const useCommentList = (postId) => {
  const [sortOrder, setSortOrder] = useState('newest')

  const fetchFn = useCallback(
    ({ cursor, pageSize }) => getComments({ postId, cursor, pageSize, sortOrder }),
    [postId, sortOrder]
  )

  const {
    posts: comments,
    isLoading,
    isFetchingMore,
    hasMore,
    loadMore,
    prependItem
  } = useInfiniteScroll(fetchFn, { pageSize: 10, deps: [postId, sortOrder] })

  /**
   * Submit a new comment and optimistically prepend it to the list.
   *
   * @param {string} content - Plain-text comment body.
   * @param {{ $id: string, username: string, avatar: string }} user - Current user (for optimistic UI).
   */
  const addComment = useCallback(
    async (content, user) => {
      const created = await createComment({ content, postId })
      const optimistic = {
        ...created,
        creator: { $id: user.$id, username: user.username, avatar: user.avatar }
      }
      prependItem(optimistic)
      return optimistic
    },
    [postId, prependItem]
  )

  return { comments, isLoading, isFetchingMore, hasMore, loadMore, sortOrder, setSortOrder, addComment }
}

export default useCommentList
