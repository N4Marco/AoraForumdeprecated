import {
  Account,
  Avatars,
  Client,
  Functions,
  ID,
  Permission,
  Query,
  Role,
  Storage,
  TablesDB,
  Teams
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
  path = '/'
) => {
  logAppwriteCall('account.createJWT')
  const { jwt } = await account.createJWT()

  const payload = JSON.stringify(requestBody)
  const executionHeaders = {
    Authorization: `Bearer ${jwt}`,
    'Content-Type': 'application/json'
  }

  logAppwriteCall('functions.createExecution', {
    functionId: postsFunctionId,
    body: payload,
    method,
    path,
    async: false,
    headers: redactHeaders(executionHeaders)
  })
  const execution = await functions.createExecution({
    functionId: postsFunctionId,
    body: payload,
    method,
    path,
    async: false,
    headers: executionHeaders
  })
  logAppwriteCall('functions.createExecution.response', {
    functionId: postsFunctionId,
    statusCode: execution.responseStatusCode,
    responseBody: execution.responseBody
  })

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
const avatars = new Avatars(client)
const functions = new Functions(client)
const tablesDB = new TablesDB(client)
const teams = new Teams(client)
const storage = new Storage(client)

//#region -----------------------Users services----------------------------------

// export const signUp = async (email, password, username) => {
//   const newAccount = await account.create({
//     userId: ID.unique(),
//     email: email,
//     password: password,
//     name: username
//   })
//   if (!newAccount) throw Error

//   try {
//     await createClientSession(email, password)
//     const payload = await executeUserFunction({}, 'POST', '/users')
//     return payload.user
//   } catch (error) {
//     throw new Error(error.message ?? 'Failed to create new user')
//   }
// }

export const signUp = async (email, password, username) => {
  const newAccount = await account.create({
    userId: ID.unique(),
    email: email,
    password: password,
    name: username
  })
  if (!newAccount) throw Error

  try {
    await createClientSession(email, password)
    const createdUser = await tablesDB.createRow({
      databaseId: databaseId,
      tableId: usersPublicCollectionId,
      rowId: ID.unique(),
      data: {
        accountId: newAccount.$id,
        avatar: avatars.getInitialsURL(username).toString()
      },
      permissions: [
        Permission.read(Role.any()),
        Permission.update(Role.user(newAccount.$id))
      ]
    })

    let profile = null
    try {
      profile = await getCurrentUser()
    } catch (_error) {
      profile = null
    }
    if (profile) return profile

    return {
      ...createdUser,
      username: newAccount.name || '',
      email: newAccount.email || '',
      phone: newAccount.phone || '',
      roles: []
    }
  } catch (error) {
    throw new Error(error.message ?? 'Failed to create new user directly')
  }
}

const createClientSession = async (email, password) => {
  try {
    logAppwriteCall('account.createEmailPasswordSession', {
      email,
      password: redactValue(password)
    })
    await account.createEmailPasswordSession({
      email: email,
      password: password
    })
  } catch (error) {
    throw new Error(error.message ?? 'Failed to sign in')
  }
}

export const signIn = async (email, password) => {
  try {
    await createClientSession(email, password)
    return await getCurrentUser()
  } catch (error) {
    throw new Error(error.message ?? 'Failed to sign in')
  }
}

export const signOut = async () => {
  try {
    logAppwriteCall('account.deleteSession', { sessionId: 'current' })
    const session = await account.deleteSession({
      sessionId: 'current'
    })

    return session
  } catch (error) {
    throw new Error(error.message ?? 'Failed to sign out')
  }
}

export async function getAccount() {
  try {
    logAppwriteCall('account.get')
    const currentAccount = await account.get()

    return currentAccount
  } catch (error) {
    if (error?.code === 401 || error?.type === 'user_unauthorized') {
      return null
    }
    throw new Error(error.message ?? 'Failed to get account')
  }
}

export const getCurrentUser = async () => {
  try {
    logAppwriteCall('account.get.user')
    const currentAccount = await getAccount()
    if (!currentAccount) return null

    const users = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: usersPublicCollectionId,
      queries: [Query.equal('accountId', currentAccount.$id), Query.limit(1)]
    })
    const currentUser = users.rows[0]

    const teamResult = await teams.list()
    const membershipResults = await Promise.all(
      teamResult.teams.map((team) =>
        teams.listMemberships({
          teamId: team.$id,
          queries: [
            Query.equal('userId', currentAccount.$id),
            Query.equal('confirm', true),
            Query.limit(1)
          ]
        })
      )
    )

    const roles = []
    teamResult.teams.forEach((team, index) => {
      const membership = membershipResults[index].memberships[0]
      if (!membership) return
      membership.roles.forEach((roleName) => {
        roles.push({
          name: roleName,
          description:
            team?.prefs?.description && String(team.prefs.description).trim()
              ? String(team.prefs.description).trim()
              : team.name
        })
      })
    })

    return {
      ...currentUser,
      username: currentAccount.name ?? '',
      email: currentAccount.email ?? '',
      phone: currentAccount.phone ?? '',
      roles
    }
  } catch (error) {
    if (error?.code === 401 || error?.type === 'user_unauthorized') {
      return null
    }
    throw new Error(error.message ?? 'Failed to fetch current user')
  }
}

const mimeByExtension = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  mp4: 'video/mp4'
}

const allowedPostMediaExtensions = new Set(['jpg', 'jpeg', 'png', 'gif', 'mp4'])
const allowedPostMediaMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'video/mp4'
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
  if (!avatar?.uri) {
    throw new Error('Avatar file is required')
  }

  const currentAccount = await getAccount()
  if (!currentAccount) {
    throw new Error('You need to sign in before updating profile')
  }

  const users = await tablesDB.listRows({
    databaseId: databaseId,
    tableId: usersPublicCollectionId,
    queries: [Query.equal('accountId', currentAccount.$id), Query.limit(1)]
  })
  const currentUser = users.rows[0]
  const avatarName = getAvatarFileName(avatar)
  const avatarType = getAvatarMimeType(avatar, avatarName)
  const avatarSize = getAvatarSize(avatar)

  logAppwriteCall('storage.createFile.avatar', {
    bucketId: storageId,
    fileName: avatarName,
    fileType: avatarType
  })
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
      Permission.update(Role.user(currentAccount.$id)),
      Permission.delete(Role.user(currentAccount.$id))
    ]
  })

  const avatarUrl = storage
    .getFileViewURL(storageId, uploadedAvatar.$id)
    .toString()

  await tablesDB.updateRow({
    databaseId: databaseId,
    tableId: usersPublicCollectionId,
    rowId: currentUser.$id,
    data: {
      avatar: avatarUrl
    }
  })

  return getCurrentUser()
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

export const getPostsForUserInProfile = async () => {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser) return []

    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: postsPublicCollectionId,
      queries: [
        Query.equal('creator', currentUser.$id),
        Query.select(['*', 'creator.*', 'topic.*']),
        Query.orderDesc('$createdAt')
      ]
    })

    return response.rows
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for user')
  }
}

export const getProfileStats = async () => {
  try {
    const currentAccount = await getAccount()
    if (!currentAccount?.$id) {
      return {
        postsQty: 0,
        upVoteQty: 0,
        downVoteQty: 0
      }
    }

    const users = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: usersPublicCollectionId,
      queries: [
        Query.equal('accountId', currentAccount.$id),
        Query.select([
          '$id',
          'posts.$id',
          'posts.upVoteQty',
          'posts.downVoteQty'
        ]),
        Query.limit(1)
      ]
    })
    const userRow = users.rows[0]
    const relationPosts = Array.isArray(userRow?.posts) ? userRow.posts : []
    const relationPostIds = relationPosts
      .map((post) => (typeof post === 'string' ? post : post?.$id))
      .filter(Boolean)
    const relationPostObjects = relationPosts.filter(
      (post) => post && typeof post === 'object'
    )

    const safeNumber = (value) => {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? parsed : 0
    }

    let postsForTotals = relationPostObjects
    if (
      relationPostIds.length > 0 &&
      relationPostObjects.length !== relationPostIds.length
    ) {
      const postsResponse = await tablesDB.listRows({
        databaseId: databaseId,
        tableId: postsPublicCollectionId,
        queries: [
          Query.equal('$id', relationPostIds),
          Query.select(['$id', 'upVoteQty', 'downVoteQty']),
          Query.limit(relationPostIds.length)
        ]
      })
      postsForTotals = postsResponse.rows
    }

    return {
      postsQty: relationPosts.length,
      upVoteQty: postsForTotals.reduce(
        (total, post) => total + safeNumber(post?.upVoteQty),
        0
      ),
      downVoteQty: postsForTotals.reduce(
        (total, post) => total + safeNumber(post?.downVoteQty),
        0
      )
    }
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch profile stats')
  }
}

export const getPostsInHome = async (limit, offset) => {
  try {
    return await listPublishedPosts({
      limit,
      offset
    })
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for guest')
  }
}

export const getNewestPosts = async () => {
  try {
    return await listPublishedPosts({
      limit: 5
    })
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch newest posts')
  }
}

export const getPendingPosts = async ({ limit, offset } = {}) => {
  try {
    const payload = await executePostsFunction({
      action: 'get',
      page: 'mod',
      limit,
      offset
    })

    return payload.posts
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch pending posts')
  }
}

export const reviewPost = async ({ postId, action }) => {
  if (!postId) {
    throw new Error('Post id is required')
  }
  if (action !== 'accept' && action !== 'deny') {
    throw new Error('Invalid review action')
  }

  return executePostsFunction({
    postId,
    action: 'review',
    exts: {
      postId,
      action
    }
  })
}

export const searchPosts = async (key) => {
  try {
    const normalizedKey =
      typeof key === 'string' ? key.trim().toLowerCase() : ''
    const posts = await listPublishedPosts({ limit: 100 })

    if (!normalizedKey) {
      return posts
    }

    return posts.filter((post) => {
      const title = String(post.title || '').toLowerCase()
      const contentRaw = getContentRawPlainText(post.contentRaw).toLowerCase()
      const topicName = String(post.topic?.name || '').toLowerCase()

      return (
        title.includes(normalizedKey) ||
        contentRaw.includes(normalizedKey) ||
        topicName.includes(normalizedKey)
      )
    })
  } catch (error) {
    throw new Error(error.message ?? 'Failed to search posts')
  }
}

export const getTopics = async () => {
  if (!topicsPublicCollectionId) {
    throw new Error('Topics collection id is not configured')
  }

  try {
    const response = await tablesDB.listRows({
      databaseId: databaseId,
      tableId: topicsPublicCollectionId,
      queries: [Query.limit(100)]
    })

    return response.rows.map((row) => ({
      $id: row.$id,
      name: row.name,
      description: row.description,
      icon: row.icon
    }))
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch topics')
  }
}

const trimText = (value) =>
  typeof value === 'string' ? value.trim() : String(value ?? '').trim()

const escapeHtml = (value = '') =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const colorToHex = (value = '') => {
  const color = String(value).trim().toLowerCase()
  if (!color || color === 'default') return ''
  if (color === 'blue') return '#3B82F6'
  if (color === 'red') return '#EF4444'
  if (color === 'purple') return '#A855F7'
  if (color === 'yellow') return '#FACC15'
  if (color.startsWith('#')) return color
  return ''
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
        if (block.type === 'paragraph') {
          const sourceContent = Array.isArray(block.content)
            ? block.content
            : []
          const content = sourceContent
            .map((segment) => normalizeParagraphSegment(segment))
            .filter((segment) => segment.text)
          if (content.length === 0) return null
          return {
            type: 'paragraph',
            content
          }
        }
        if (block.type === 'image') {
          const fileId = trimText(block.fileId)
          if (!fileId) return null
          return {
            type: 'image',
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

const getContentRawPlainText = (contentRaw = '') => {
  const normalized = normalizeContentRaw(contentRaw)
  return normalized.blocks
    .map((block) => {
      if (block.type !== 'paragraph') return ''
      return getParagraphText(block.content)
    })
    .filter(Boolean)
    .join('\n')
}

export const buildPostContentHTML = (contentRaw = '') => {
  const normalized = normalizeContentRaw(contentRaw)
  if (normalized.blocks.length === 0) return '<p></p>'

  return normalized.blocks
    .map((block) => {
      if (block.type === 'paragraph') {
        const paragraphContent = Array.isArray(block.content)
          ? block.content
          : []
        const paragraphHtml = paragraphContent
          .map((segment) => {
            const normalizedSegment = normalizeParagraphSegment(segment)
            if (!normalizedSegment.text) return ''

            let segmentHtml = escapeHtml(normalizedSegment.text).replaceAll(
              '\n',
              '<br />'
            )
            if (normalizedSegment.bold) {
              segmentHtml = `<strong>${segmentHtml}</strong>`
            }
            if (normalizedSegment.italic) {
              segmentHtml = `<em>${segmentHtml}</em>`
            }
            const hexColor = colorToHex(normalizedSegment.color)
            if (hexColor) {
              segmentHtml = `<span style="color:${hexColor};">${segmentHtml}</span>`
            }
            return segmentHtml
          })
          .join('')

        return `<p>${paragraphHtml}</p>`
      }

      if (block.type === 'image') {
        const safeFileId = escapeHtml(block.fileId)
        let imageUrl = ''
        try {
          imageUrl = storage.getFileViewURL(storageId, block.fileId).toString()
        } catch {
          imageUrl = ''
        }
        if (!imageUrl)
          return `<p><img data-file-id="${safeFileId}" alt="" /></p>`

        return `<p><img src="${escapeHtml(imageUrl)}" data-file-id="${safeFileId}" alt="" /></p>`
      }

      return ''
    })
    .join('')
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

  const currentAccount = await getAccount()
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
        throw new Error('Only jpg, jpeg, png, gif, and mp4 files are allowed')
      }
      const fileType = getPostMediaMimeType(media, fileName)
      const fileSize = getPostMediaSize(media)

      logAppwriteCall('storage.createFile.postMedia', {
        bucketId: storageId,
        fileName,
        fileType
      })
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

export const submitPostForReview = async ({
  title,
  contentRaw,
  contentHTML,
  topicId,
  medias = []
} = {}) => {
  const normalizedTitle = trimText(title)
  const normalizedContentRaw = normalizeContentRaw(contentRaw)
  const normalizedTopicId = trimText(topicId)
  const normalizedContentHTML =
    trimText(contentHTML) || buildPostContentHTML(normalizedContentRaw)

  if (!normalizedTopicId) {
    throw new Error('Topic is required')
  }
  if (!normalizedTitle) {
    throw new Error('Title is required')
  }
  if (!Array.isArray(normalizedContentRaw.blocks)) {
    throw new Error('Content is invalid')
  }

  const hasParagraphText = normalizedContentRaw.blocks.some(
    (block) => block.type === 'paragraph' && getParagraphText(block.content)
  )
  const hasImageBlock = normalizedContentRaw.blocks.some(
    (block) => block.type === 'image'
  )
  if (!hasParagraphText && !hasImageBlock) {
    throw new Error('Content is required')
  }

  const normalizedMedias = Array.isArray(medias)
    ? medias.map((media) => normalizeMediaUrl(media)).filter(Boolean)
    : []

  try {
    const payload = await executePostsFunction({
      title: normalizedTitle,
      contentRaw: normalizedContentRaw,
      contentHTML: normalizedContentHTML,
      topicId: normalizedTopicId,
      medias: normalizedMedias
    })

    return payload
  } catch (error) {
    throw new Error(error.message ?? 'Failed to submit post for review')
  }
}

export const createPostForReview = async ({
  title,
  contentRaw,
  contentHTML,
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

  return submitPostForReview({
    title,
    contentRaw,
    contentHTML,
    topicId,
    medias: [...mediaUrls, ...uploadedUrls]
  })
}
