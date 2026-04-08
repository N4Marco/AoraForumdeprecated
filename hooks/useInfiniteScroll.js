import { useCallback, useEffect, useRef, useState } from 'react'

// Tính cursor tiếp theo dựa trên độ dài page — null nghĩa là hết data
const getNextCursor = (posts, pageSize) =>
  Array.isArray(posts) && posts.length === pageSize
    ? (posts[posts.length - 1]?.$id ?? null)
    : null

const useInfiniteScroll = (fetchFn, options = {}) => {
  const { pageSize = 10, deps = [] } = options

  // ── UI state ──────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState([])
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [error, setError] = useState(null)

  // ── Refs ───────────────────────────────────────────────────────────────────
  const fetchFnRef = useRef(fetchFn) // luôn trỏ tới fn mới nhất mà không gây re-render
  const cursorRef = useRef(null) // cursor không cần gây re-render
  const isFetchingRef = useRef(false) // lock tránh gọi chồng
  const isMountedRef = useRef(true) // tránh setState sau khi unmount
  const pageSizeRef = useRef(pageSize)

  useEffect(() => {
    fetchFnRef.current = fetchFn
  }, [fetchFn])

  useEffect(() => {
    pageSizeRef.current = pageSize
  }, [pageSize])

  // Cleanup khi unmount
  useEffect(
    () => () => {
      isMountedRef.current = false
    },
    []
  )

  // ── Fetch lần đầu (reset toàn bộ state) ───────────────────────────────────
  // Chỉ dùng refs bên trong → không phụ thuộc vào fetchFn identity
  const loadInitial = useCallback(async () => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true

    setIsLoading(true)
    setError(null)
    setPosts([])
    setHasMore(true)
    cursorRef.current = null

    try {
      const serverPosts = await fetchFnRef.current({
        cursor: null,
        pageSize: pageSizeRef.current
      })
      if (!isMountedRef.current) return

      const nextCursor = getNextCursor(serverPosts, pageSizeRef.current)
      setPosts(Array.isArray(serverPosts) ? serverPosts : [])
      cursorRef.current = nextCursor
      setHasMore(nextCursor !== null)
    } catch (err) {
      if (isMountedRef.current) setError(err)
    } finally {
      if (isMountedRef.current) setIsLoading(false)
      isFetchingRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps])

  // ── Fetch trang tiếp theo ─────────────────────────────────────────────────
  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore || cursorRef.current === null) return
    isFetchingRef.current = true
    setIsFetchingMore(true)
    setError(null)

    try {
      const serverPosts = await fetchFnRef.current({
        cursor: cursorRef.current,
        pageSize: pageSizeRef.current
      })
      if (!isMountedRef.current) return

      if (!Array.isArray(serverPosts) || serverPosts.length === 0) {
        setHasMore(false)
        cursorRef.current = null
        return
      }

      const nextCursor = getNextCursor(serverPosts, pageSizeRef.current)
      setPosts((prev) => [...prev, ...serverPosts])
      cursorRef.current = nextCursor
      setHasMore(nextCursor !== null)
    } catch (err) {
      if (isMountedRef.current) setError(err)
    } finally {
      if (isMountedRef.current) setIsFetchingMore(false)
      isFetchingRef.current = false
    }
  }, [hasMore])

  // ── Trigger load khi deps thay đổi ────────────────────────────────────────
  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  return {
    posts,
    isLoading,
    isFetchingMore,
    hasMore,
    error,
    loadMore,
    reset: loadInitial,
    prependItem: (item) => setPosts((prev) => [item, ...prev])
  }
}

export default useInfiniteScroll
