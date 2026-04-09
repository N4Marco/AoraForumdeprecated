import { useState, useCallback } from 'react'
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/notification.service'
import { useGlobalContext } from './GlobalProvider'
import useInfiniteScroll from './useInfiniteScroll'
import { createLogger } from '../utils/logger'

const logger = createLogger('hooks/useNotificationFeed')

const FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'follow', label: 'Đang theo dõi' },
  { key: 'podcaster', label: 'Podcaster' },
  { key: 'system', label: 'Hệ thống' },
]

const useNotificationFeed = () => {
  const { serverUser } = useGlobalContext()
  const userId = serverUser?.$id
  const authUserId = serverUser?.accountId

  const [activeFilter, setActiveFilter] = useState('all')
  // Optimistic read overrides: { [notificationId]: true | false }
  // Applied on top of server data without mutating useInfiniteScroll state
  const [readOverrides, setReadOverrides] = useState({})

  const fetchFn = useCallback(
    ({ cursor, pageSize }) => {
      if (!userId) return Promise.resolve([])
      return getNotifications({ userId, filter: activeFilter, cursor, pageSize })
    },
    [userId, activeFilter]
  )

  const {
    posts: rawNotifications,
    isLoading,
    isFetchingMore,
    hasMore,
    loadMore,
    reset,
  } = useInfiniteScroll(fetchFn, { pageSize: 10, deps: [userId, activeFilter] })

  const notifications = rawNotifications.map((n) =>
    readOverrides[n.$id] !== undefined ? { ...n, isRead: readOverrides[n.$id] } : n
  )

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const handleMarkRead = useCallback(async (notificationId) => {
    setReadOverrides((prev) => ({ ...prev, [notificationId]: true }))
    try {
      await markNotificationAsRead(notificationId, authUserId)
    } catch (err) {
      logger.error('handleMarkRead', err)
      setReadOverrides((prev) => ({ ...prev, [notificationId]: false }))
    }
  }, [])

  const handleMarkAllRead = useCallback(async () => {
    const allOverrides = rawNotifications.reduce((acc, n) => ({ ...acc, [n.$id]: true }), {})
    setReadOverrides((prev) => ({ ...prev, ...allOverrides }))
    try {
      await markAllNotificationsAsRead(userId, authUserId)
    } catch (err) {
      logger.error('handleMarkAllRead', err)
      setReadOverrides((prev) => {
        const next = { ...prev }
        rawNotifications.forEach((n) => { delete next[n.$id] })
        return next
      })
    }
  }, [userId, rawNotifications])

  const changeFilter = useCallback((filter) => {
    setActiveFilter(filter)
    setReadOverrides({})
  }, [])

  return {
    notifications,
    isLoading,
    isFetchingMore,
    hasMore,
    activeFilter,
    unreadCount,
    filters: FILTERS,
    handleMarkRead,
    handleMarkAllRead,
    changeFilter,
    refresh: reset,
    loadMore,
  }
}

export default useNotificationFeed

