import { useCallback, useEffect, useRef, useState } from 'react'

const usePagination = (fetchFn, options = {}) => {
  const { pageSize = 10, deps = [] } = options

  // ── UI state ──────────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1)
  const [posts, setPosts] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)

  // ── Refs ───────────────────────────────────────────────────────────────────
  const fetchFnRef = useRef(fetchFn) // luôn trỏ tới fn mới nhất mà không gây re-render
  const pageSizeRef = useRef(pageSize)
  const isFetchingRef = useRef(false) // lock tránh gọi chồng
  const isMountedRef = useRef(true) // tránh setState sau khi unmount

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

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSizeRef.current))

  // ── Fetch một trang cụ thể ────────────────────────────────────────────────
  // Chỉ dùng refs bên trong → không phụ thuộc vào fetchFn identity
  const fetchPage = useCallback(
    async (page) => {
      if (isFetchingRef.current) return
      isFetchingRef.current = true

      if (isMountedRef.current) {
        setIsLoading(true)
        setError(null)
      }

      try {
        const { serverPosts, total } = await fetchFnRef.current({
          offset: (page - 1) * pageSizeRef.current,
          pageSize: pageSizeRef.current
        })
        if (!isMountedRef.current) return

        setPosts(Array.isArray(serverPosts) ? serverPosts : [])
        setTotalCount(total ?? 0)
      } catch (err) {
        if (isMountedRef.current) setError(err)
      } finally {
        if (isMountedRef.current) setIsLoading(false)
        isFetchingRef.current = false
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...deps]
  )

  useEffect(() => {
    fetchPage(currentPage)
  }, [currentPage, fetchPage])

  // ── Đổi trang ─────────────────────────────────────────────────────────────
  const goToPage = useCallback(
    (page) => {
      if (
        page < 1 ||
        page > totalPages ||
        page === currentPage ||
        isFetchingRef.current
      )
        return
      setCurrentPage(page)
    },
    [currentPage, totalPages]
  )

  // ── Pull-to-refresh: reset về trang 1 ─────────────────────────────────────
  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    setCurrentPage(1)
    await fetchPage(1)
    setIsRefreshing(false)
  }, [fetchPage])

  // ── Xoá một bài khỏi local list (không gọi API lại) ──────────────────────
  const removePost = useCallback((id) => {
    setPosts((prev) => prev.filter((p) => p.$id !== id))
  }, [])

  return {
    posts,
    totalCount,
    totalPages,
    currentPage,
    isLoading,
    isRefreshing,
    error,
    goToPage,
    refresh,
    removePost
  }
}

export default usePagination
