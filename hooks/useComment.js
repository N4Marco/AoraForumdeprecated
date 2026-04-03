import { useCallback, useState } from 'react'
import { getComments } from '../services/comment.service'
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
    loadMore
  } = useInfiniteScroll(fetchFn, { pageSize: 10, deps: [postId, sortOrder] })

  return { comments, isLoading, isFetchingMore, hasMore, loadMore, sortOrder, setSortOrder }
}

export default useCommentList
