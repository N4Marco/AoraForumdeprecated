import { useState, useEffect, useCallback } from 'react'
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/notification.service'
import { createLogger } from '../utils/logger'

const logger = createLogger('hooks/useNotificationFeed')

const FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'follow', label: 'Đang theo dõi' },
  { key: 'podcaster', label: 'Podcaster' },
  { key: 'system', label: 'Hệ thống' },
]

const useNotificationFeed = () => {
  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const loadNotifications = useCallback(async (filter = 'all') => {
    setIsLoading(true)
    try {
      const data = await getNotifications({ filter })
      setNotifications(data)
    } catch (err) {
      logger.error('loadNotifications', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications(activeFilter)
  }, [activeFilter, loadNotifications])

  const handleMarkRead = useCallback(async (notificationId) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.$id === notificationId ? { ...n, isRead: true } : n))
    )
    try {
      await markNotificationAsRead(notificationId)
    } catch (err) {
      logger.error('handleMarkRead', err)
      // Rollback on failure
      setNotifications((prev) =>
        prev.map((n) => (n.$id === notificationId ? { ...n, isRead: false } : n))
      )
    }
  }, [])

  const handleMarkAllRead = useCallback(async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    try {
      await markAllNotificationsAsRead()
    } catch (err) {
      logger.error('handleMarkAllRead', err)
      // Reload from source on failure
      loadNotifications(activeFilter)
    }
  }, [activeFilter, loadNotifications])

  const changeFilter = useCallback((filter) => {
    setActiveFilter(filter)
  }, [])

  const refresh = useCallback(() => {
    loadNotifications(activeFilter)
  }, [activeFilter, loadNotifications])

  return {
    notifications,
    isLoading,
    activeFilter,
    unreadCount,
    filters: FILTERS,
    handleMarkRead,
    handleMarkAllRead,
    changeFilter,
    refresh,
  }
}

export default useNotificationFeed
