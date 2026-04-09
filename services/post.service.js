import {
  ID,
  Permission,
  Query,
  Role,
  databaseId,
  executePostsFunction,
  postsPublicCollectionId,
  storage,
  storageId,
  tablesDB,
  topicsPublicCollectionId,
  usersPublicCollectionId
} from '../lib/appwrite.client'
import { parseContentRaw } from '../utils/contentRaw'
import { getAccount } from './user.service'
import { createLogger } from '../utils/logger'

const logger = createLogger('services/post.service')

const getUserVotesMap = async (userId) => {
  if (!userId) return {}
  try {
    const response = await tablesDB.listRows({
      databaseId,
      tableId: usersPublicCollectionId,
      queries: [
        Query.equal('$id', userId),
        Query.select(['$id', 'votes.$id', 'votes.voteValue', 'votes.post']),
        Query.limit(1)
      ]
    })
    const votes = response.rows[0]?.votes
    if (!Array.isArray(votes)) return {}

    return votes.reduce((map, v) => {
      map[v.post] = v.voteValue === 1 ? 'upVote' : 'downVote'
      return map
    }, {})
  } catch {
    return {}
  }
}

const mergeUserVotes = (posts, votesMap) =>
  posts.map((p) => ({ ...p, userVote: votesMap[p.$id] ?? null }))

const buildPublishedPostsQueries = ({
  limit,
  cursor = null,
  extraQueries = []
} = {}) => {
  const queries = [
    Query.equal('status', 'PUBLISHED'),
    Query.select([
      '*',
      'creator.$id',
      'creator.username',
      'creator.avatar',
      'topic.$id',
      'topic.name'
    ]),
    Query.orderDesc('$createdAt'),
    ...extraQueries
  ]

  queries.push(Query.limit(limit))
  if (cursor) queries.push(Query.cursorAfter(cursor))
  return queries
}

const buildPendingPostsQueries = ({
  limit,
  offset = 0,
  extraQueries = []
} = {}) => {
  const queries = [
    Query.equal('status', 'PENDING'),
    Query.select([
      '*',
      'creator.$id',
      'creator.username',
      'creator.avatar',
      'topic.$id',
      'topic.name'
    ]),
    Query.orderDesc('$createdAt'),
    Query.limit(limit),
    Query.offset(offset),
    ...extraQueries
  ]

  return queries
}

const listPublishedPosts = async ({
  limit,
  cursor,
  currentUserId = null,
  extraQueries = [],
  options = {}
} = {}) => {
  const { logAction = true } = options

  const response = await tablesDB.listRows({
    databaseId: databaseId,
    tableId: postsPublicCollectionId,
    queries: buildPublishedPostsQueries({
      limit,
      cursor,
      extraQueries
    })
  })

  if (logAction) {
    logger.info('listPublishedPosts', { length: response.rows.length })
  }

  if (!currentUserId) return response.rows
  const votesMap = await getUserVotesMap(currentUserId)
  return mergeUserVotes(response.rows, votesMap)
}

const listPendingPosts = async ({
  limit,
  offset = 0,
  extraQueries = [],
  options = {}
} = {}) => {
  const { logAction = true } = options

  const response = await tablesDB.listRows({
    databaseId: databaseId,
    tableId: postsPublicCollectionId,
    queries: buildPendingPostsQueries({
      limit,
      offset,
      extraQueries
    })
  })

  if (logAction) {
    logger.info('listPendingPosts', { length: response.rows.length })
  }

  return { serverPosts: response.rows, total: response.total ?? 0 }
}

export const getPostsInHome = async ({ cursor, pageSize, currentUserId } = {}) => {
  try {
    const serverPosts = await listPublishedPosts({
      limit: pageSize,
      cursor,
      currentUserId,
      options: { logAction: false }
    })

    logger.info('getPostsInHome', { length: serverPosts.length })

    return serverPosts
  } catch (error) {
    logger.error('getPostsInHome', { error: error.message })
    throw error
  }
}

export const getPostsInProfile = async (
  userId,
  { cursor = null, pageSize = 10, currentUserId = null } = {}
) => {
  const queries = [
    Query.equal('creator', userId),
    Query.select([
      '*',
      'creator.$id',
      'creator.username',
      'creator.avatar',
      'topic.$id',
      'topic.name'
    ]),
    Query.orderDesc('$createdAt'),
    Query.limit(pageSize)
  ]

  if (cursor) queries.push(Query.cursorAfter(cursor))

  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries
    })

    logger.info('getPostsInProfile', { length: response.rows.length })

    if (!currentUserId) return response.rows
    const votesMap = await getUserVotesMap(currentUserId)
    logger.debug('getPostsInProfile', 'Merged:', mergeUserVotes(response.rows, votesMap))
    return mergeUserVotes(response.rows, votesMap)
  } catch (error) {
    logger.error('getPostsInProfile', { error: error.message })
    throw error
  }
}

export const getPendingPosts = async ({ offset = 0, pageSize = 7 } = {}) => {
  try {
    const { serverPosts, total } = await listPendingPosts({
      limit: pageSize,
      offset,
      options: { logAction: false }
    })

    logger.info('getPendingPosts', { length: serverPosts.length })

    return { serverPosts, total }
  } catch (error) {
    logger.error('getPendingPosts', { error: error.message })
    throw error
  }
}

export const getPostById = async (postId) => {
  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries: [
        Query.equal('$id', postId),
        Query.limit(1),
        Query.select([
          '*',
          'creator.$id',
          'creator.username',
          'creator.avatar',
          'topic.$id',
          'topic.name'
        ])
      ]
    })

    const row = response.rows[0]
    if (!row) {
      throw new Error('Post not found')
    }

    logger.info('getPostById', { postId })

    return row
  } catch (error) {
    logger.error('getPostById', { error: error.message })
    throw error
  }
}

export const reviewPost = async ({ postId, action }) => {
  try {
    const payload = await executePostsFunction(
      {
        postId,
        action
      },
      'POST',
      '/review',
      {
        logInternal: false
      }
    )

    logger.info('reviewPost', { message: payload.message })

    return payload.message
  } catch (error) {
    logger.error('reviewPost', { error: error.message })
    throw error
  }
}

export const deletePost = async ({ postId }) => {
  try {
    const payload = await executePostsFunction(
      { postId },
      'POST',
      '/post/delete',
      { logInternal: false }
    )

    logger.info('deletePost', { message: payload.message })

    return payload.message
  } catch (error) {
    logger.error('deletePost', { error: error.message })
    throw error
  }
}

export const votePost = async ({ postId, action }) => {
  try {
    const payload = await executePostsFunction(
      {
        postId,
        action
      },
      'POST',
      '/vote',
      { logInternal: false }
    )

    logger.info('votePost', { post: payload.post })

    return payload.post
  } catch (error) {
    logger.error('votePost', { error: error.message })
    throw error
  }
}

export const searchPosts = async (key, { currentUserId = null } = {}) => {
  try {
    const serverPosts = await listPublishedPosts({
      limit: 100,
      currentUserId,
      extraQueries: [Query.search('title', key)],
      options: { logAction: false }
    })

    logger.info('searchPosts', { length: serverPosts.length })

    return serverPosts
  } catch (error) {
    logger.error('searchPosts', { error: error.message })
    throw error
  }
}

export const getTopics = async () => {
  try {
    const topics = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: topicsPublicCollectionId
    })
    logger.info('getTopics', { length: topics.rows.length })

    return topics.rows
  } catch (error) {
    logger.error('getTopics', { error: error.message })
    throw error
  }
}

//#region Hard Posts

const allowedPostMediaMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'video/mp4',
  'video/quicktime',
  'video/x-m4v',
  'video/mov'
])

const getPostMediaFileName = (asset) => asset.fileName

const getPostMediaMimeType = (asset) => asset.mimeType

const isAllowedPostMedia = (asset) =>
  allowedPostMediaMimeTypes.has(asset.mimeType)

const getPostMediaSize = (asset) => asset.fileSize

const isPostMediaBlock = (block = {}) =>
  block?.type === 'image' || block?.type === 'video'

const applyUploadedMediaFileIds = (contentRaw = '', uploadedMedias = []) => {
  const parsed = parseContentRaw(contentRaw)

  const resContentRaw = parsed.blocks.map((block) => {
    if (!isPostMediaBlock(block)) return block

    const { mediaRefKey, ...rest } = {
      ...block,
      fileId: uploadedMedias.find(
        (media) => media.mediaRefKey === block.mediaRefKey
      )?.fileId
    }

    return rest
  })

  return {
    blocks: resContentRaw
  }
}

const cleanupUploadedPostMedias = async (uploadedMedias = []) => {
  const fileIds = (Array.isArray(uploadedMedias) ? uploadedMedias : [])
    .map((media) => media?.fileId)
    .filter(Boolean)

  if (fileIds.length === 0) return

  await Promise.allSettled(
    fileIds.map((fileId) =>
      storage.deleteFile({
        bucketId: storageId,
        fileId
      })
    )
  )
}

//#endregion

//#region File compute

// Một asset video đầy đủ khi pick được có dạng:
// {
//  "assetId":
//  "B7BBF3E1-8BD9-4F3D-94F9-B2A0756EEFCD/L0/001",
//  "base64": null,
//  "duration": 10233.333333333332,
//  "exif": null,
//  "fileName": "IMG_0797.MOV",
//  "fileSize": 71702217,
//  "height": 3840,
//  "mimeType": "video/quicktime",
//  "pairedVideoAsset": null,
//  "type": "video",
//  "uri": "file:///var/mobile/Containers/Data/Application/A136EE7A-D420-4F16-823B-50F06A40CC01/Library/Caches/ExponentExperienceData/@uni7mau/aorahomework/ImagePicker/F41FC06E-E767-4620-B35D-C7C0440C9901.MOV",
//  "width": 2160
// }

export const getPostMediaViewUrl = (fileId) =>
  storage.getFileViewURL(storageId, fileId).toString()

export const getFilePreviewUrl = (fileId) =>
  storage.getFilePreviewURL(storageId, fileId).toString()

const uploadPostMedias = async (medias = [], option = {}) => {
  const { logAction = true } = option

  if (medias.length === 0) return []

  const currentAccount = await getAccount({ logAction: false })
  if (!currentAccount) {
    throw new Error('You need to sign in before uploading media')
  }

  const uploadedUrls = []

  try {
    for (const media of medias) {
      const { mediaRefKey, type, asset } = media

      const fileName = getPostMediaFileName(asset)
      if (!isAllowedPostMedia(asset)) {
        throw new Error(
          'Only jpg, jpeg, png, mp4, mov, and m4v files are allowed'
        )
      }
      const fileType = getPostMediaMimeType(asset)
      const fileSize = getPostMediaSize(asset)

      const uploadedFile = await storage.createFile({
        bucketId: storageId,
        fileId: ID.unique(),
        file: {
          name: fileName,
          type: fileType,
          size: fileSize,
          uri: asset.uri
        },
        permissions: [
          Permission.read(Role.any()),
          Permission.update(Role.user(currentAccount.$id)),
          Permission.delete(Role.user(currentAccount.$id))
        ]
      })

      uploadedUrls.push({
        mediaRefKey,
        fileId: uploadedFile.$id,
        type,
        mimeType: fileType
      })
    }

    if (logAction) {
      logger.info('uploadPostMedias', { length: uploadedUrls.length })
    }

    return uploadedUrls
  } catch (error) {
    if (logAction) {
      logger.error('uploadPostMedias', { error: error.message })
    }
    await cleanupUploadedPostMedias(uploadedUrls)
    throw error
  }
}

export const submitPostForReview = async ({
  title,
  contentRaw,
  topicId,
  medias = []
}) => {
  let uploadedMedias = []
  try {
    uploadedMedias = await uploadPostMedias(medias, {
      logAction: false
    })

    const contentRawWithMediaFileIds = applyUploadedMediaFileIds(
      contentRaw,
      uploadedMedias
    )

    const payload = await executePostsFunction(
      {
        title,
        contentRaw: JSON.stringify(contentRawWithMediaFileIds),
        topic: topicId
      },
      'POST',
      '/create',
      { logInternal: false }
    )
    logger.info('submitPostForReview', { message: payload.message })

    return payload.message
  } catch (error) {
    logger.error('submitPostForReview', { error: error.message })
    await cleanupUploadedPostMedias(uploadedMedias)
    throw error
  }
}
