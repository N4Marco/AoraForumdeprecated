import {
  ID,
  Permission,
  Query,
  Role,
  databaseId,
  executePostsFunction,
  logAppwriteCall,
  postsPublicCollectionId,
  storage,
  storageId,
  tablesDB,
  topicsPublicCollectionId
} from '../lib/appwrite.client'
import { getContentRawBlocks, parseContentRaw } from '../lib/contentRaw'
import { getAccount } from './user.service'

const buildPublishedPostsQueries = ({
  limit,
  offset,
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
  queries.push(Query.offset(offset))

  return queries
}

const buildPendingPostsQueries = ({
  limit,
  offset,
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
  offset,
  extraQueries = [],
  options = {}
} = {}) => {
  const { logAction = true } = options

  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries: buildPublishedPostsQueries({
        limit,
        offset,
        extraQueries
      })
    })

    if (logAction) {
      logAppwriteCall('posts.listPublishedPosts', {
        length: response.rows.length
      })
    }

    return response.rows
  } catch (error) {
    if (logAction) {
      logAppwriteCall('posts.listPublishedPosts', {
        error: error.message
      })
    }
    throw new Error('Failed to load posts')
  }
}

const listPendingPosts = async ({
  limit,
  offset,
  extraQueries = [],
  options = {}
} = {}) => {
  const { logAction = true } = options

  try {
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
      logAppwriteCall('posts.getPendingPosts', {
        length: response.rows.length
      })
    }

    return response.rows
  } catch (error) {
    if (logAction) {
      logAppwriteCall('posts.getPendingPosts', {
        error: error.message
      })
    }
    throw new Error('Failed to load pending posts')
  }
}

export const getPostsInHome = async (limit, offset) => {
  try {
    const posts = await listPublishedPosts({
      limit,
      offset,
      options: { logAction: false }
    })

    logAppwriteCall('posts.getPostsInHome', {
      length: posts.length
    })

    return posts
  } catch (error) {
    logAppwriteCall('posts.getPostsInHome', {
      error: error.message
    })
    throw new Error('Failed to load posts')
  }
}

export const getPostsInProfile = async (userId, limit, offset) => {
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
    Query.limit(limit),
    Query.offset(offset)
  ]

  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries
    })

    logAppwriteCall('posts.getPostsInProfile', {
      length: response.rows.length
    })

    return response.rows
  } catch (error) {
    logAppwriteCall('posts.getPostsInProfile', {
      error: error.message
    })
    throw new Error('Failed to load user posts')
  }
}

export const getPendingPosts = async ({ limit, offset } = {}) => {
  try {
    const posts = await listPendingPosts({
      limit,
      offset
    })

    logAppwriteCall('posts.getPendingPosts', {
      length: posts.length
    })

    return posts
  } catch (error) {
    logAppwriteCall('posts.getPendingPosts', {
      error: error.message
    })
    throw new Error('Failed to get pending posts')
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

    logAppwriteCall('posts.reviewPost', {
      postId,
      action
    })

    return payload.message
  } catch (error) {
    logAppwriteCall('posts.reviewPost', {
      error: error.message
    })
    throw new Error('Failed to review post')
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

    logAppwriteCall('posts.deletePost', {
      postId
    })

    return payload.message
  } catch (error) {
    logAppwriteCall('posts.deletePost', {
      error: error.message
    })
    throw new Error('Failed to delete post')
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

    logAppwriteCall('posts.votePost', {
      postId,
      action
    })

    return payload.message
  } catch (error) {
    logAppwriteCall('posts.votePost', {
      error: error.message
    })
    throw new Error('Failed to vote post')
  }
}

export const searchPosts = async (key) => {
  try {
    const posts = await listPublishedPosts({
      limit: 100,
      extraQueries: [Query.search('title', key)]
    })

    logAppwriteCall('posts.searchPosts', {
      length: posts.length
    })

    return posts
  } catch (error) {
    logAppwriteCall('posts.searchPosts', {
      error: error.message
    })
    throw new Error('Failed to search posts')
  }
}

export const getTopics = async () => {
  try {
    const topics = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: topicsPublicCollectionId
    })
    logAppwriteCall('posts.getTopics', {
      length: topics.rows.length
    })

    return topics.rows
  } catch (error) {
    logAppwriteCall('posts.getTopics', {
      error: error.message
    })
    throw new Error('Failed to fetch topics')
  }
}

//#region Hard Posts

const getContentRawMeta = (contentRaw = '') => {
  const blocks = getContentRawBlocks(contentRaw)
  const paragraphBlocksQty = blocks.filter(
    (block) => block.type === 'paragraph'
  ).length
  const imageBlocksQty = blocks.filter((block) => block.type === 'image').length
  const videoBlocksQty = blocks.filter((block) => block.type === 'video').length

  return {
    blocksQty: blocks.length,
    textBlocksQty: paragraphBlocksQty,
    paragraphBlocksQty,
    imageBlocksQty,
    videoBlocksQty,
    mediaBlocksQty: imageBlocksQty + videoBlocksQty
  }
}

const mimeByExtension = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v'
}

const allowedPostMediaExtensions = new Set([
  'jpg',
  'jpeg',
  'png',
  'mp4',
  'mov',
  'm4v'
])
const allowedPostMediaMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'video/mp4',
  'video/quicktime',
  'video/x-m4v',
  'video/mov'
])

const getFileExtension = (value = '') => {
  if (typeof value !== 'string') return ''
  const sanitized = value.split('?')[0]
  const dotIndex = sanitized.lastIndexOf('.')
  if (dotIndex < 0) return ''
  return sanitized.slice(dotIndex + 1).toLowerCase()
}

const getPostMediaFileName = (asset = {}, index = 0) => {
  if (asset.fileName) return asset.fileName
  if (asset.name) return asset.name

  const extension = getFileExtension(asset.uri) || 'jpg'
  return `post-media-${Date.now()}-${index}.${extension}`
}

const getPostMediaMimeType = (asset = {}, fileName = '') => {
  if (asset.mimeType) return asset.mimeType
  if (asset.type && typeof asset.type === 'string') return asset.type

  const extension = getFileExtension(fileName) || getFileExtension(asset.uri)
  return mimeByExtension[extension] || 'application/octet-stream'
}

const isAllowedPostMedia = (asset = {}, fileName = '') => {
  const extension =
    getFileExtension(fileName) ||
    getFileExtension(asset.fileName) ||
    getFileExtension(asset.name) ||
    getFileExtension(asset.uri)
  if (allowedPostMediaExtensions.has(extension)) return true

  const mimeType = String(getPostMediaMimeType(asset, fileName)).toLowerCase()
  return allowedPostMediaMimeTypes.has(mimeType)
}

const getPostMediaSize = (asset = {}) => {
  if (typeof asset.fileSize === 'number' && asset.fileSize > 0) {
    return asset.fileSize
  }
  if (typeof asset.size === 'number' && asset.size > 0) {
    return asset.size
  }

  return 1
}

const getMediaUrl = (media) => {
  if (typeof media === 'string') return media
  if (typeof media?.url === 'string') return media.url
  if (typeof media?.uri === 'string' && /^https?:\/\//.test(media.uri)) {
    return media.uri
  }
  return null
}

const coerceContentRawString = (contentRaw = '') => {
  if (typeof contentRaw === 'string') return contentRaw
  if (
    contentRaw &&
    typeof contentRaw === 'object' &&
    !Array.isArray(contentRaw)
  ) {
    return JSON.stringify(contentRaw)
  }
  return ''
}

const applyUploadedMediaFileIds = (contentRaw = '', uploadedMedias = []) => {
  const parsed = parseContentRaw(contentRaw)
  const sourceBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : []
  const uploadedList = Array.isArray(uploadedMedias) ? uploadedMedias : []
  let mediaIndex = 0

  const blocks = sourceBlocks.map((block) => {
    if (!block || typeof block !== 'object') return block
    if (block.type !== 'image' && block.type !== 'video') return block

    const uploaded = uploadedList[mediaIndex]
    mediaIndex += 1

    if (!uploaded?.fileId) return block
    return {
      ...block,
      fileId: uploaded.fileId
    }
  })

  return JSON.stringify({ blocks })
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

//#region abc
const uploadPostMedias = async (medias = [], option = {}) => {
  const { logAction = true } = option

  if (medias.length === 0) return []

  const currentAccount = await getAccount({ logAction: false })
  if (!currentAccount) {
    throw new Error('You need to sign in before uploading media')
  }

  const uploadedUrls = []

  try {
    for (const [index, media] of medias.entries()) {
      const fileName = getPostMediaFileName(media, index)
      if (!isAllowedPostMedia(media, fileName)) {
        throw new Error(
          'Only jpg, jpeg, png, mp4, mov, and m4v files are allowed'
        )
      }
      const fileType = getPostMediaMimeType(media, fileName)
      const fileSize = getPostMediaSize(media)

      const uploadedFile = await storage.createFile({
        bucketId: storageId,
        fileId: ID.unique(),
        file: {
          name: fileName,
          type: fileType,
          size: fileSize,
          uri: media.uri
        },
        permissions: [
          Permission.read(Role.any()),
          Permission.update(Role.user(currentAccount.$id)),
          Permission.delete(Role.user(currentAccount.$id))
        ]
      })

      const fileUrl = storage
        .getFileViewURL(storageId, uploadedFile.$id)
        .toString()
      const normalizedType = String(fileType).toLowerCase().startsWith('image/')
        ? 'image'
        : String(fileType).toLowerCase().startsWith('video/')
          ? 'video'
          : 'file'

      uploadedUrls.push({
        fileId: uploadedFile.$id,
        url: fileUrl,
        type: normalizedType,
        mimeType: fileType
      })
    }

    if (logAction) {
      logAppwriteCall('posts.uploadPostMedias', {
        length: uploadedUrls.length
      })
    }

    return uploadedUrls
  } catch (error) {
    if (logAction) {
      logAppwriteCall('posts.uploadPostMedias', {
        error: error.message
      })
    }
    await cleanupUploadedPostMedias(uploadedUrls)
    throw new Error('Failed to upload media')
  }
}

export const submitPostForReview = async (
  title,
  contentRaw,
  topicId,
  medias = []
) => {
  const normalizedContentRaw = coerceContentRawString(contentRaw)

  let uploadedMedias = []

  try {
    uploadedMedias = await uploadPostMedias(medias, { logAction: false })

    const mediaUrls = Array.isArray(uploadedMedias)
      ? uploadedMedias.map((media) => getMediaUrl(media)).filter(Boolean)
      : []
    const contentRawWithMediaFileIds = applyUploadedMediaFileIds(
      normalizedContentRaw,
      uploadedMedias
    )

    const payload = await executePostsFunction(
      {
        title,
        contentRaw: contentRawWithMediaFileIds,
        topic: topicId,
        ...(mediaUrls.length ? { medias: mediaUrls } : {})
      },
      'POST',
      '/create',
      { logInternal: false }
    )
    logAppwriteCall('posts.submitPostForReview', {
      message: payload.message
    })

    return payload.message
  } catch (error) {
    logAppwriteCall('posts.submitPostForReview', {
      error: error.message
    })
    await cleanupUploadedPostMedias(uploadedMedias)
    throw new Error('Failed to submit post for review')
  }
}
