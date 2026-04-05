/**
 * Notification Service
 *
 * Currently uses mock data for UI development.
 * Replace mock implementations with real Appwrite queries once
 * the `notifications` collection is set up in the console.
 *
 * Expected Appwrite collection schema:
 *   - userId       (string, required)  – notification recipient
 *   - type         (string, required)  – 'follow_post' | 'podcaster_post' | 'system'
 *   - systemType   (string, nullable)  – 'post_approved' | 'post_rejected'
 *   - isRead       (boolean, default: false)
 *   - actorUserId  (string, nullable)  – user who triggered the notification
 *   - postId       (string, nullable)  – related post
 *   - message      (string, nullable)  – optional system message override
 *
 * Joined/computed fields returned by the service (after fetching related docs):
 *   - actorUser: { $id, username, avatar }
 *   - post:      { $id, title }
 */

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

const now = Date.now()
const mins = (n) => new Date(now - n * 60 * 1000).toISOString()
const hrs = (n) => new Date(now - n * 60 * 60 * 1000).toISOString()
const days = (n) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString()

const MOCK_NOTIFICATIONS = [
  {
    $id: 'noti_001',
    type: 'follow_post',
    systemType: null,
    isRead: false,
    $createdAt: mins(5),
    actorUser: {
      $id: 'user_001',
      username: 'TrungKien99',
      avatar: null,
    },
    post: {
      $id: 'post_abc',
      title: 'Hướng dẫn tối ưu build ADC mùa 14 – chi tiết từng bước',
    },
    message: null,
  },
  {
    $id: 'noti_002',
    type: 'podcaster_post',
    systemType: null,
    isRead: false,
    $createdAt: hrs(1),
    actorUser: {
      $id: 'user_002',
      username: 'ProGamerVN',
      avatar: null,
    },
    post: {
      $id: 'post_def',
      title: 'Bản cập nhật 14.8 – tất cả tướng bị nerf mùa này',
    },
    message: null,
  },
  {
    $id: 'noti_003',
    type: 'system',
    systemType: 'post_approved',
    isRead: false,
    $createdAt: hrs(2),
    actorUser: null,
    post: {
      $id: 'post_ghi',
      title: 'Top 5 combo Jungle xuyên meta hiện tại',
    },
    message: null,
  },
  {
    $id: 'noti_004',
    type: 'follow_post',
    systemType: null,
    isRead: true,
    $createdAt: hrs(5),
    actorUser: {
      $id: 'user_003',
      username: 'NamAnh_LoL',
      avatar: null,
    },
    post: {
      $id: 'post_jkl',
      title: 'Tại sao Support Roam hiệu quả hơn bạn nghĩ?',
    },
    message: null,
  },
  {
    $id: 'noti_005',
    type: 'system',
    systemType: 'post_rejected',
    isRead: true,
    $createdAt: days(1),
    actorUser: null,
    post: {
      $id: 'post_mno',
      title: 'Spam meta – bài đăng thử nghiệm',
    },
    message: 'Bài viết không tuân thủ quy định cộng đồng.',
  },
  {
    $id: 'noti_006',
    type: 'podcaster_post',
    systemType: null,
    isRead: true,
    $createdAt: days(2),
    actorUser: {
      $id: 'user_004',
      username: 'VietCaster',
      avatar: null,
    },
    post: {
      $id: 'post_pqr',
      title: 'Phân tích chiến thuật team fight LCK Spring 2026',
    },
    message: null,
  },
  {
    $id: 'noti_007',
    type: 'system',
    systemType: 'post_approved',
    isRead: false,
    $createdAt: days(3),
    actorUser: null,
    post: {
      $id: 'post_stu',
      title: 'Review tất cả marksman sau patch 14.7',
    },
    message: null,
  },
  {
    $id: 'noti_008',
    type: 'follow_post',
    systemType: null,
    isRead: true,
    $createdAt: days(5),
    actorUser: {
      $id: 'user_005',
      username: 'DiamondMid',
      avatar: null,
    },
    post: {
      $id: 'post_vwx',
      title: 'Lộ trình leo rank từ Bạch Kim lên Kim Cương – kinh nghiệm thực chiến',
    },
    message: null,
  },
]

// ---------------------------------------------------------------------------
// Filter mapping
// ---------------------------------------------------------------------------

const FILTER_TYPE_MAP = {
  all: null,
  follow: 'follow_post',
  podcaster: 'podcaster_post',
  system: 'system',
}

// ---------------------------------------------------------------------------
// Service methods
// ---------------------------------------------------------------------------

/**
 * Fetch notifications for the current user.
 * @param {{ filter: 'all'|'follow'|'podcaster'|'system' }} options
 * @returns {Promise<Array>}
 */
export async function getNotifications({ filter = 'all' } = {}) {
  // TODO: replace with Appwrite query once collection is ready
  // e.g. databases.listDocuments(DATABASE_ID, NOTIFICATIONS_COLLECTION_ID, [
  //   Query.equal('userId', currentUserId),
  //   ...(typeFilter ? [Query.equal('type', typeFilter)] : []),
  //   Query.orderDesc('$createdAt'),
  //   Query.limit(30),
  // ])

  const typeFilter = FILTER_TYPE_MAP[filter] ?? null

  const result = typeFilter
    ? MOCK_NOTIFICATIONS.filter((n) => n.type === typeFilter)
    : [...MOCK_NOTIFICATIONS]

  return result
}

/**
 * Mark a single notification as read.
 * @param {string} notificationId
 * @returns {Promise<boolean>}
 */
export async function markNotificationAsRead(notificationId) {
  // TODO: databases.updateDocument(DATABASE_ID, NOTIFICATIONS_COLLECTION_ID, notificationId, { isRead: true })
  return true
}

/**
 * Mark all notifications as read for the current user.
 * @returns {Promise<boolean>}
 */
export async function markAllNotificationsAsRead() {
  // TODO: batch update or a server function call
  return true
}
