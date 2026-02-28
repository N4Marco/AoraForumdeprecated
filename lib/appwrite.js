import {
  Account,
  Client,
  Functions,
  ID,
  Permission,
  Query,
  Role,
  Storage,
  TablesDB
} from 'react-native-appwrite'

export const config = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  platform: process.env.EXPO_PUBLIC_APPWRITE_PLATFORM,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  storageId: process.env.EXPO_PUBLIC_APPWRITE_STORAGE_ID,
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,

  requireLog: process.env.EXPO_PUBLIC_APPWRITE_REQUIRE_LOG,

  usersFunctionId: process.env.EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID,
  postsFunctionId: process.env.EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID,

  usersPublicCollectionId: process.env.EXPO_PUBLIC_USERS_COLLECTION_ID,
  postsPublicCollectionId: process.env.EXPO_PUBLIC_POSTS_COLLECTION_ID,
  topicsPublicCollectionId: process.env.EXPO_PUBLIC_TOPICS_COLLECTION_ID
}

const {
  endpoint,
  platform,
  projectId,
  storageId,
  databaseId,
  requireLog,
  usersFunctionId,
  postsFunctionId,
  usersPublicCollectionId,
  postsPublicCollectionId,
  topicsPublicCollectionId
} = config
const logAppwriteCall = (name, payload) => {
  if (!requireLog) return
  try {
    console.log(`[Appwrite] ${name}`, payload ?? {})
  } catch (_error) {
    // no-op: logging should never break app flow
  }
}

const redactValue = (value) => (value ? '<redacted>' : value)

const redactHeaders = (headers = {}) => {
  const next = { ...headers }
  if (next.Authorization) next.Authorization = redactValue(next.Authorization)
  return next
}

const parseFunctionResponseBody = (responseBody) => {
  if (!responseBody) return {}
  if (typeof responseBody !== 'string') return responseBody
  try {
    return JSON.parse(responseBody)
  } catch {
    return { message: responseBody }
  }
}

const getFunctionErrorMessage = (data, fallback) => {
  if (typeof data?.error === 'string' && data.error.trim()) return data.error
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message
  }
  return fallback
}

const executePostsFunction = async (
  requestBody = {},
  method = 'POST',
  path = '/',
  options = {}
) => {
  const { logInternal = true } = options

  if (logInternal) {
    logAppwriteCall('account.createJWT')
  }
  const { jwt } = await account.createJWT()

  const payload = JSON.stringify(requestBody)
  const executionHeaders = {
    Authorization: `Bearer ${jwt}`,
    'Content-Type': 'application/json'
  }

  if (logInternal) {
    logAppwriteCall('functions.createExecution', {
      functionId: postsFunctionId,
      body: payload,
      method,
      path,
      async: false,
      headers: redactHeaders(executionHeaders)
    })
  }
  const execution = await functions.createExecution({
    functionId: postsFunctionId,
    body: payload,
    method,
    path,
    async: false,
    headers: executionHeaders
  })
  if (logInternal) {
    logAppwriteCall('functions.createExecution.response', {
      functionId: postsFunctionId,
      statusCode: execution.responseStatusCode,
      responseBody: execution.responseBody
    })
  }

  const data = parseFunctionResponseBody(execution.responseBody)
  if (execution.responseStatusCode >= 400 || data?.error) {
    throw new Error(
      getFunctionErrorMessage(
        data,
        `Function failed: ${execution.responseStatusCode}`
      )
    )
  }

  return data
}

const executeUsersFunction = async (
  requestBody = {},
  method = 'POST',
  path = '/',
  options = {}
) => {
  const { logInternal = true } = options

  if (!usersFunctionId) {
    throw new Error('Users function id is not configured')
  }

  if (logInternal) {
    logAppwriteCall('account.createJWT')
  }
  const { jwt } = await account.createJWT()

  const payload = JSON.stringify(requestBody)
  const executionHeaders = {
    Authorization: `Bearer ${jwt}`,
    'Content-Type': 'application/json'
  }

  if (logInternal) {
    logAppwriteCall('functions.createExecution', {
      functionId: usersFunctionId,
      body: payload,
      method,
      path,
      async: false,
      headers: redactHeaders(executionHeaders)
    })
  }

  const execution = await functions.createExecution({
    functionId: usersFunctionId,
    body: payload,
    method,
    path,
    async: false,
    headers: executionHeaders
  })
  if (logInternal) {
    logAppwriteCall('functions.createExecution.response', {
      functionId: usersFunctionId,
      statusCode: execution.responseStatusCode,
      responseBody: execution.responseBody
    })
  }

  const data = parseFunctionResponseBody(execution.responseBody)
  if (execution.responseStatusCode >= 400 || data?.error) {
    throw new Error(
      getFunctionErrorMessage(
        data,
        `Function failed: ${execution.responseStatusCode}`
      )
    )
  }

  return data
}

const client = new Client()
logAppwriteCall('client.setEndpoint', { endpoint })
client.setEndpoint(endpoint)
logAppwriteCall('client.setProject', { projectId })
client.setProject(projectId)
if (client.setPlatform && platform) {
  logAppwriteCall('client.setPlatform', { platform })
  client.setPlatform(platform)
}

const account = new Account(client)
const functions = new Functions(client)
const tablesDB = new TablesDB(client)
const storage = new Storage(client)

//#region -----------------------Users services----------------------------------

export const signUp = async (email, password, username) => {
  try {
    const functionPayload = await executeUsersFunction(
      {
        email,
        password,
        username
      },
      'POST',
      '/create',
      { logInternal: false }
    )
    const createdUser = functionPayload?.user
    if (!createdUser || typeof createdUser !== 'object') {
      throw new Error('Users function must return { user: {...} }')
    }

    await createClientSession(email, password)

    logAppwriteCall('users.signUp', {
      accountId: createdUser.accountId,
      ...createdUser
    })
    return createdUser
  } catch (error) {
    console.log(error)
    throw new Error('Failed to create new user.')
  }
}

const createClientSession = async (email, password) => {
  try {
    await account.createEmailPasswordSession({
      email: email,
      password: password
    })
  } catch (error) {
    console.log(error)
    throw new Error('Failed to create new session.')
  }
}

export const signIn = async (email, password) => {
  try {
    await createClientSession(email, password)
    const profile = await getCurrentUser({ logAction: false })
    logAppwriteCall('users.signIn', {
      ...profile
    })
    return profile
  } catch (error) {
    console.log(error.message)
    throw new Error('Failed to sign in, please try again')
  }
}

export const signOut = async () => {
  try {
    const session = await account.deleteSession({
      sessionId: 'current'
    })
    logAppwriteCall('users.signOut', { sessionId: 'current' })

    return session
  } catch (error) {
    throw new Error(error.message ?? 'Failed to sign out')
  }
}

export async function getAccount(options = {}) {
  const { logAction = true } = options

  try {
    const currentAccount = await account.get()
    if (logAction) {
      logAppwriteCall('users.getAccount', {
        ...currentAccount
      })
    }

    return currentAccount
  } catch (error) {
    if (error.code === 401) {
      if (logAction) {
        logAppwriteCall('users.getAccount', {
          hasAccount: false
        })
      }
      return null
    }
    console.log(error.message)
    throw new Error('Failed to get account')
  }
}

export const getCurrentUser = async (options = {}) => {
  const { logAction = true } = options

  try {
    const currentAccount = await getAccount({ logAction })
    if (!currentAccount) {
      return null
    }

    const users = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: usersPublicCollectionId,
      queries: [
        Query.equal('accountId', currentAccount.$id),
        Query.select([
          '*',
          'userRole.*',
          'userRole.role.*',
          'userRole.role.name',
          'userRole.role.description'
        ]),
        Query.limit(1)
      ]
    })
    const currentUser = users.rows[0]
    const userRoleRow = Array.isArray(currentUser?.userRole)
      ? currentUser.userRole[0]
      : (currentUser?.userRole ?? null)
    const roleValue = userRoleRow?.role
    const roleRow = Array.isArray(roleValue)
      ? (roleValue[0] ?? null)
      : (roleValue ?? null)

    const role = String(roleRow?.name ?? '').trim() || 'CUSTOMER'
    const description =
      role === 'CUSTOMER' ? '' : String(roleRow?.description ?? '').trim()

    const profile = {
      ...currentUser,
      role,
      description
    }
    if (logAction) {
      logAppwriteCall('users.getCurrentUser', {
        ...profile
      })
    }

    return profile
  } catch (error) {
    if (error.code === 401) {
      if (logAction) {
        logAppwriteCall('users.getCurrentUser', {
          hasUser: false
        })
      }
      return null
    }
    console.log(error.message)
    throw new Error('Failed to get current user')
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

const getAvatarFileName = (asset = {}) => {
  if (asset.fileName) return asset.fileName
  if (asset.name) return asset.name

  const extension = getFileExtension(asset.uri) || 'jpg'
  return `avatar-${Date.now()}.${extension}`
}

const getAvatarMimeType = (asset = {}, fileName = '') => {
  if (asset.mimeType) return asset.mimeType
  const extension = getFileExtension(fileName) || getFileExtension(asset.uri)
  return mimeByExtension[extension] || 'image/jpeg'
}

const getAvatarSize = (asset = {}) => {
  if (typeof asset.fileSize === 'number' && asset.fileSize > 0) {
    return asset.fileSize
  }

  return 1
}

export const updateProfile = async ({ avatar } = {}) => {
  try {
    const currentUser = await getCurrentUser({ logAction: false })
    if (!currentUser) {
      throw new Error('You need permission to do this action.')
    }

    const avatarName = getAvatarFileName(avatar)
    const avatarType = getAvatarMimeType(avatar, avatarName)
    const avatarSize = getAvatarSize(avatar)

    const uploadedAvatar = await storage.createFile({
      bucketId: storageId,
      fileId: ID.unique(),
      file: {
        name: avatarName,
        type: avatarType,
        size: avatarSize,
        uri: avatar.uri
      },
      permissions: [
        Permission.read(Role.any()),
        Permission.update(Role.user(currentUser.accountId)),
        Permission.delete(Role.user(currentUser.accountId))
      ]
    })

    const avatarUrl = storage.getFileViewURL(storageId, uploadedAvatar.$id)

    await tablesDB.updateRow({
      databaseId: databaseId,
      tableId: usersPublicCollectionId,
      rowId: currentUser.$id,
      data: {
        avatar: avatarUrl
      }
    })

    const profile = {
      ...currentUser,
      avatar: avatarUrl
    }
    logAppwriteCall('users.updateProfile', {
      ...profile
    })

    return profile
  } catch (error) {
    console.log(error)
    throw new Error('Some thing wrong happen when updating profile')
  }
}

// ----------------------------------------------------------------

//#region -----------------------Posts services----------------------------------

const buildPublishedPostsQueries = ({
  limit,
  offset,
  extraQueries = []
} = {}) => {
  const queries = [
    Query.equal('status', 'PUBLISHED'),
    Query.select(['*', 'creator.*', 'topic.*']),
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
    Query.select(['*', 'creator.*', 'topic.*']),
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
        Query.select(['*', 'creator.*', 'topic.*']),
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

const trimText = (value) =>
  typeof value === 'string' ? value.trim() : String(value ?? '').trim()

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
