import {
  Query,
  databaseId,
  executePostsFunction,
  tablesDB,
  commentsPublicCollectionId
} from '../lib/appwrite.client'
import { createLogger } from '../utils/logger'

const logger = createLogger('services/comment.service')

// ---------------------------------------------------------------------------
// Sort order helpers
// ---------------------------------------------------------------------------

/** @type {Record<string, () => ReturnType<typeof Query.orderDesc>>} */
const SORT_QUERY = {
  newest: () => Query.orderDesc('$createdAt'),
  oldest: () => Query.orderAsc('$createdAt'),
  relevant: () => Query.orderDesc('upVoteQty')
}

// ---------------------------------------------------------------------------
// getComments
// ---------------------------------------------------------------------------

/**
 * Fetch a paginated list of comments for a post (all comments, flat — includes replies).
 *
 * @param {object}  options
 * @param {string}  options.postId      - ID of the post whose comments to load.
 * @param {string|null} [options.cursor=null]
 *   - Last item's `$id` from the previous page; omit or pass `null` for the first page.
 * @param {number}  [options.pageSize=10]
 *   - Number of comments to return per page.
 * @param {'newest'|'oldest'|'relevant'} [options.sortOrder='newest']
 *   - Sort strategy:
 *     - `'newest'`   – most recently created first (`$createdAt` desc)
 *     - `'oldest'`   – earliest created first (`$createdAt` asc)
 *     - `'relevant'` – highest upvote count first (`upVoteQty` desc)
 *
 * @returns {Promise<import('react-native-appwrite').Models.Document[]>}
 *   Resolves to a flat array of comment documents (both top-level and replies),
 *   each including the expanded `creator` relation fields (`$id`, `username`, `avatar`).
 *   `parentId` is included so the client can group replies if needed.
 *
 * @throws {Error} Re-throws any Appwrite SDK or network error with a logged trace.
 */
/**
 * Create a new top-level comment on a post via the posts Appwrite Function.
 *
 * @param {object} options
 * @param {string} options.content  - Plain-text comment body.
 * @param {string} options.postId  - ID of the post to comment on.
 * @returns {Promise<import('react-native-appwrite').Models.Document>}
 */
export const createComment = async ({ content, postId }) => {
  logger.info('createComment', { postId })
  try {
    const payload = await executePostsFunction(
      { content, postId },
      'POST',
      '/comment/create',
      { logInternal: false }
    )
    logger.info('createComment', 'comment created', { commentId: payload.comment?.$id })
    return payload.comment
  } catch (error) {
    logger.error('createComment', 'failed to create comment', { postId, error })
    throw error
  }
}

export const getComments = async ({
  postId,
  cursor = null,
  pageSize = 10,
  sortOrder = 'newest'
}) => {
  logger.info('getComments', { postId, cursor, pageSize, sortOrder })

  try {
    const sortFn = SORT_QUERY[sortOrder] ?? SORT_QUERY.newest
    const queries = [
      Query.equal('post', postId),
      sortFn(),
      Query.limit(pageSize),
      Query.select([
        '$id',
        '$createdAt',
        'content',
        'upVoteQty',
        'downVoteQty',
        'parentId',
        'creator.$id',
        'creator.username',
        'creator.avatar'
      ])
    ]

    if (cursor) {
      queries.push(Query.cursorAfter(cursor))
    }

    const response = await tablesDB.listRows({
      databaseId,
      tableId: commentsPublicCollectionId,
      queries
    })

    logger.info('getComments', `fetched ${response.rows.length} comments`, {
      postId,
      sortOrder,
      total: response.total
    })

    return response.rows
  } catch (error) {
    logger.error('getComments', 'failed to fetch comments', { postId, sortOrder, error })
    throw error
  }
}

