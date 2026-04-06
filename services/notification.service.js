import {
  Query,
  databaseId,
  logAppwriteCall,
  notificationsCollectionId,
  tablesDB,
} from '../lib/appwrite.client'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

// Maps filter chip keys → type prefix (use startsWith for matching)
// 'system' covers SYSTEM_POST_APPROVED, SYSTEM_POST_REJECTED, SYSTEM_MAINTENANCE
const FILTER_TYPE_MAP = {
  all: null,
  follow: 'FOLLOW_POST',
  podcaster: 'PODCASTER_POST',
  system: 'SYSTEM_',
}

// ---------------------------------------------------------------------------
// Service methods
// ---------------------------------------------------------------------------

export async function getNotifications({ userId, filter = 'all', cursor = null, pageSize = 10 } = {}) {
  try {
    const typeFilter = FILTER_TYPE_MAP[filter] ?? null

    const queries = [
      Query.equal('recipient', userId),
      Query.select([
        '$id', '$updatedAt', '$createdAt',
        'type', 'isRead', 'readAt', 'content', 'count', 'lastActors', 'groupKey',
        'actor.$id', 'actor.username', 'actor.avatar',
        'post.$id', 'post.title',
        'comment.$id',
      ]),
      Query.orderDesc('$updatedAt'),
      Query.limit(pageSize),
    ]

    if (typeFilter) {
      queries.push(Query.startsWith('type', typeFilter))
    }

    if (cursor) {
      queries.push(Query.cursorAfter(cursor))
    }

    const response = await tablesDB.listRows({
      databaseId,
      tableId: notificationsCollectionId,
      queries,
    })

    logAppwriteCall('notifications.getNotifications', { length: response.rows.length })

    return response.rows
  } catch (error) {
    logAppwriteCall('notifications.getNotifications', { error: error.message })
    throw new Error('Failed to load notifications')
  }
}

export async function markNotificationAsRead(notificationId) {
  try {
    await tablesDB.updateRow({
      databaseId,
      tableId: notificationsCollectionId,
      rowId: notificationId,
      data: { isRead: true, readAt: new Date().toISOString() },
    })

    logAppwriteCall('notifications.markNotificationAsRead', { notificationId })
  } catch (error) {
    logAppwriteCall('notifications.markNotificationAsRead', { error: error.message })
    throw new Error('Failed to mark notification as read')
  }
}

export async function markAllNotificationsAsRead(userId) {
  try {
    const unread = await tablesDB.listRows({
      databaseId,
      tableId: notificationsCollectionId,
      queries: [
        Query.equal('recipient', userId),
        Query.equal('isRead', false),
        Query.limit(200),
      ],
    })

    if (unread.rows.length === 0) return

    const now = new Date().toISOString()
    await Promise.all(
      unread.rows.map((n) =>
        tablesDB.updateRow({ databaseId, tableId: notificationsCollectionId, rowId: n.$id, data: { isRead: true, readAt: now } })
      )
    )

    logAppwriteCall('notifications.markAllNotificationsAsRead', { length: unread.rows.length })
  } catch (error) {
    logAppwriteCall('notifications.markAllNotificationsAsRead', { error: error.message })
    throw new Error('Failed to mark all notifications as read')
  }
}



