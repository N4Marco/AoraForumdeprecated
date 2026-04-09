import {
  Permission,
  Query,
  Role,
  databaseId,
  notificationsCollectionId,
  tablesDB,
} from '../lib/appwrite.client'
import { createLogger } from '../utils/logger'

const logger = createLogger('services/notification.service')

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

    logger.info('getNotifications', { length: response.rows.length })

    return response.rows
  } catch (error) {
    logger.error('getNotifications', { error: error.message })
    throw error
  }
}

export async function markNotificationAsRead(notificationId, authUserId) {
  try {
    await tablesDB.updateRow({
      databaseId,
      tableId: notificationsCollectionId,
      rowId: notificationId,
      data: { isRead: true, readAt: new Date().toISOString() },
      permissions: [
        Permission.read(Role.user(authUserId)),
        Permission.update(Role.user(authUserId)),
      ],
    })

    logger.info('markNotificationAsRead', { notificationId })
  } catch (error) {
    logger.error('markNotificationAsRead', { error: error.message })
    throw error
  }
}

export async function markAllNotificationsAsRead(userId, authUserId) {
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
        tablesDB.updateRow({ 
          databaseId, 
          tableId: notificationsCollectionId, 
          rowId: n.$id, 
          data: { isRead: true, readAt: now },
          permissions: [
            Permission.read(Role.user(authUserId)),
            Permission.update(Role.user(authUserId)),
          ],
        })
      )
    )

    logger.info('markAllNotificationsAsRead', { length: unread.rows.length })
  } catch (error) {
    logger.error('markAllNotificationsAsRead', { error: error.message })
    throw error
  }
}
