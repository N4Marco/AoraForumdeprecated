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
import { getAccount } from './user.service'

const trimText = (value) =>
  typeof value === 'string' ? value.trim() : String(value ?? '').trim()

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

  if (typeof limit === 'number') {
    queries.push(Query.limit(limit))
  }
  if (typeof offset === 'number') {
    queries.push(Query.offset(offset))
  }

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
    ...extraQueries
  ]

  if (typeof limit === 'number') {
    queries.push(Query.limit(limit))
  }
  if (typeof offset === 'number') {
    queries.push(Query.offset(offset))
  }

  return queries
}

const listPublishedPosts = async ({
  limit,
  offset,
  extraQueries = []
} = {}) => {
  if (!postsPublicCollectionId) {
    throw new Error('Posts collection id is not configured')
  }

  const response = await tablesDB.listRows({
    databaseId: databaseId,
    tableId: postsPublicCollectionId,
    queries: buildPublishedPostsQueries({
      limit,
      offset,
      extraQueries
    })
  })

  return response.rows
}

const listPendingPosts = async ({ limit, offset, extraQueries = [] } = {}) => {
  if (!postsPublicCollectionId) {
    throw new Error('Posts collection id is not configured')
  }

  const response = await tablesDB.listRows({
    databaseId: databaseId,
    tableId: postsPublicCollectionId,
    queries: buildPendingPostsQueries({
      limit,
      offset,
      extraQueries
    })
  })

  return response.rows
}

export const getPostsInHome = async (limit, offset) => {
  try {
    const posts = await listPublishedPosts({
      limit,
      offset
    })
    logAppwriteCall('posts.getPostsInHome', {
      limit,
      offset,
      data: {
        ...posts
      }
    })
    return posts
  } catch (error) {
    logAppwriteCall('posts.getPostsInHome', {
      error: error.message
    })
    throw new Error('Something wrong when trying to get posts')
  }
}

export const getPostsInProfile = async (userId, limit, offset) => {
  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries: [
        Query.equal('creator', userId),
        Query.select([
          '*',
          'creator.$id',
          'creator.username',
          'creator.avatar',
          'topic.$id',
          'topic.name'
        ]),
        Query.orderDesc('$createdAt')
      ]
    })

    logAppwriteCall('posts.getPostsInProfile', {
      creatorId: userId,
      rowsQty: response.rows.length
    })

    return response.rows
  } catch (error) {
    logAppwriteCall('posts.getPostsInProfile', {
      error: error.message
    })
    throw new Error('Something wrong when trying to get posts')
  }
}

export const getPendingPosts = async ({ limit, offset } = {}) => {
  try {
    const posts = await listPendingPosts({
      limit,
      offset
    })

    logAppwriteCall('posts.getPendingPosts', {
      limit,
      offset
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
  if (!postId) {
    throw new Error('Post id is required')
  }
  if (action !== 'accept' && action !== 'deny') {
    throw new Error('Invalid review action')
  }

  try {
    const method = 'POST'
    const path = `/review/${postId}`
    const payload = await executePostsFunction({}, method, path, {
      logInternal: false
    })
    logAppwriteCall('posts.reviewPost', {
      postId,
      action,
      method,
      path
    })

    return payload.message
  } catch (error) {
    logAppwriteCall('reviewPost', error.message)
    throw new Error('Some thing wrong when reviewing posts.')
  }
}

export const searchPosts = async (key) => {
  try {
    const normalizedKey = trimText(key)

    const filteredPosts = await listPublishedPosts({
      limit: 100,
      extraQueries: [Query.search('title', normalizedKey)]
    })
    logAppwriteCall('posts.searchPosts', {
      key: normalizedKey,
      response: filteredPosts
    })
    return filteredPosts
  } catch (error) {
    logAppwriteCall('posts.searchPosts', error.message)
    throw new Error('Failed to search posts')
  }
}

export const getTopics = async () => {
  if (!topicsPublicCollectionId) {
    throw new Error('Topics collection id is not configured')
  }

  try {
    const topics = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: topicsPublicCollectionId
    })
    logAppwriteCall('posts.getTopics', {
      response: topics
    })

    return topics.rows
  } catch (error) {
    logAppwriteCall('posts.getTopics', {
      error: error.message
    })
    throw new Error(error.message ?? 'Failed to fetch topics')
  }
}

const normalizeParagraphSegment = (segment) => {
  if (typeof segment === 'string') {
    return {
      text: segment,
      bold: false,
      italic: false,
      color: 'default'
    }
  }
  if (!segment || typeof segment !== 'object') {
    return {
      text: '',
      bold: false,
      italic: false,
      color: 'default'
    }
  }

  return {
    text: typeof segment.text === 'string' ? segment.text : '',
    bold: Boolean(segment.bold),
    italic: Boolean(segment.italic),
    color: typeof segment.color === 'string' ? segment.color : 'default'
  }
}

const textBlockTypes = new Set(['paragraph', 'quote', 'code'])
const mediaBlockTypes = new Set(['image', 'video'])

const getParagraphText = (content = []) =>
  content
    .map((segment) => normalizeParagraphSegment(segment).text)
    .join('')
    .trim()

const normalizeContentRaw = (contentRaw = '') => {
  if (
    contentRaw &&
    typeof contentRaw === 'object' &&
    !Array.isArray(contentRaw)
  ) {
    const sourceBlocks = Array.isArray(contentRaw.blocks)
      ? contentRaw.blocks
      : []
    const blocks = sourceBlocks
      .map((block) => {
        if (!block || typeof block !== 'object') return null
        const blockType = trimText(block.type).toLowerCase()

        if (textBlockTypes.has(blockType)) {
          const sourceContent = Array.isArray(block.content)
            ? block.content
            : []
          const content = sourceContent
            .map((segment) => normalizeParagraphSegment(segment))
            .filter((segment) => segment.text)
          if (content.length === 0) return null
          return {
            type: blockType,
            content
          }
        }
        if (mediaBlockTypes.has(blockType)) {
          const fileId = trimText(block.fileId)
          if (!fileId) return null
          return {
            type: blockType,
            fileId
          }
        }
        return null
      })
      .filter(Boolean)

    return { blocks }
  }

  const normalizedText = trimText(contentRaw).replaceAll('\r\n', '\n')
  if (!normalizedText) {
    return { blocks: [] }
  }

  return {
    blocks: normalizedText.split('\n\n').map((paragraph) => ({
      type: 'paragraph',
      content: [
        {
          text: paragraph
        }
      ]
    }))
  }
}

const getContentRawMeta = (contentRaw = '') => {
  const normalized = normalizeContentRaw(contentRaw)
  const paragraphBlocksQty = normalized.blocks.filter(
    (block) => block.type === 'paragraph'
  ).length
  const quoteBlocksQty = normalized.blocks.filter(
    (block) => block.type === 'quote'
  ).length
  const codeBlocksQty = normalized.blocks.filter(
    (block) => block.type === 'code'
  ).length
  const imageBlocksQty = normalized.blocks.filter(
    (block) => block.type === 'image'
  ).length
  const videoBlocksQty = normalized.blocks.filter(
    (block) => block.type === 'video'
  ).length

  return {
    blocksQty: normalized.blocks.length,
    textBlocksQty: paragraphBlocksQty + quoteBlocksQty + codeBlocksQty,
    paragraphBlocksQty,
    quoteBlocksQty,
    codeBlocksQty,
    imageBlocksQty,
    videoBlocksQty,
    mediaBlocksQty: imageBlocksQty + videoBlocksQty
  }
}

const mimeByExtension = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v'
}

const allowedPostMediaExtensions = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'mp4',
  'mov',
  'm4v'
])
const allowedPostMediaMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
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

const normalizeMediaUrl = (media) => {
  if (typeof media === 'string') return media
  if (typeof media?.url === 'string') return media.url
  if (typeof media?.uri === 'string' && /^https?:\/\//.test(media.uri)) {
    return media.uri
  }
  return null
}

export const uploadPostMedias = async (medias = []) => {
  if (!Array.isArray(medias) || medias.length === 0) return []

  const currentAccount = await getAccount({ logAction: false })
  if (!currentAccount) {
    throw new Error('You need to sign in before uploading media')
  }

  const uploadedUrls = await Promise.all(
    medias.map(async (media, index) => {
      if (!media?.uri) {
        throw new Error(`Media at index ${index} is invalid`)
      }

      const fileName = getPostMediaFileName(media, index)
      if (!isAllowedPostMedia(media, fileName)) {
        throw new Error(
          'Only jpg, jpeg, png, gif, mp4, mov, and m4v files are allowed'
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

      return {
        fileId: uploadedFile.$id,
        url: fileUrl,
        type: normalizedType,
        mimeType: fileType
      }
    })
  )

  return uploadedUrls
}

export const submitPostForReview = async (
  { title, contentRaw, topicId, medias = [] } = {},
  options = {}
) => {
  const { logAction = true } = options
  const normalizedTitle = trimText(title)
  const normalizedContentRaw = normalizeContentRaw(contentRaw)
  const normalizedTopicId = trimText(topicId)

  if (!normalizedTopicId) {
    throw new Error('Topic is required')
  }
  if (!normalizedTitle) {
    throw new Error('Title is required')
  }
  if (!Array.isArray(normalizedContentRaw.blocks)) {
    throw new Error('Content is invalid')
  }

  const hasTextBlock = normalizedContentRaw.blocks.some(
    (block) => textBlockTypes.has(block.type) && getParagraphText(block.content)
  )
  const hasMediaBlock = normalizedContentRaw.blocks.some((block) =>
    mediaBlockTypes.has(block.type)
  )
  if (!hasTextBlock && !hasMediaBlock) {
    throw new Error('Content is required')
  }

  const normalizedMedias = Array.isArray(medias)
    ? medias.map((media) => normalizeMediaUrl(media)).filter(Boolean)
    : []

  try {
    const payload = await executePostsFunction(
      {
        title: normalizedTitle,
        contentRaw: normalizedContentRaw,
        topicId: normalizedTopicId,
        medias: normalizedMedias
      },
      'POST',
      '/',
      { logInternal: false }
    )
    if (logAction) {
      logAppwriteCall('posts.submitPostForReview', {
        titleLength: normalizedTitle.length,
        topicId: normalizedTopicId,
        mediasQty: normalizedMedias.length,
        ...getContentRawMeta(normalizedContentRaw),
        hasPayload: Boolean(payload)
      })
    }

    return payload
  } catch (error) {
    throw new Error(error.message ?? 'Failed to submit post for review')
  }
}

export const createPostForReview = async ({
  title,
  contentRaw,
  topicId,
  medias = []
} = {}) => {
  const safeMedias = Array.isArray(medias) ? medias : []
  const mediaAssets = safeMedias.filter(
    (media) =>
      media &&
      typeof media === 'object' &&
      typeof media.uri === 'string' &&
      !/^https?:\/\//.test(media.uri)
  )
  const mediaUrls = safeMedias
    .map((media) => normalizeMediaUrl(media))
    .filter(Boolean)

  const uploadedUrls =
    mediaAssets.length > 0 ? await uploadPostMedias(mediaAssets) : []

  const payload = await submitPostForReview(
    {
      title,
      contentRaw,
      topicId,
      medias: [...mediaUrls, ...uploadedUrls]
    },
    { logAction: false }
  )
  logAppwriteCall('posts.createPostForReview', {
    mediasQty: safeMedias.length,
    uploadedQty: uploadedUrls.length,
    remoteUrlsQty: mediaUrls.length,
    ...getContentRawMeta(contentRaw),
    hasPayload: Boolean(payload)
  })
  return payload
}
