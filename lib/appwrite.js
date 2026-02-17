import {
  ID,
  Account,
  Client,
  Avatars,
  Query,
  Storage,
  TablesDB,
  Functions
} from 'react-native-appwrite'

export const config = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  platform: process.env.EXPO_PUBLIC_APPWRITE_PLATFORM,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,
  userCollectionId: process.env.EXPO_PUBLIC_APPWRITE_USER_COLLECTION_ID,
  userRoleCollectionId: process.env.EXPO_PUBLIC_APPWRITE_USERROLE_COLLECTION_ID,
  roleCollectionId: process.env.EXPO_PUBLIC_APPWRITE_ROLE_COLLECTION_ID,
  postCollectionId: process.env.EXPO_PUBLIC_APPWRITE_POST_COLLECTION_ID,
  storageId: process.env.EXPO_PUBLIC_APPWRITE_STORAGE_ID,
  postsFunctionId: process.env.EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID,
  requireLog: process.env.EXPO_PUBLIC_APPWRITE_REQUIRE_LOG
}

const {
  endpoint,
  platform,
  projectId,
  databaseId,
  userCollectionId,
  userRoleCollectionId,
  roleCollectionId,
  storageId,
  postsFunctionId,
  requireLog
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
  if (next.authorization) next.authorization = redactValue(next.authorization)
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

const extractPosts = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.posts)) return payload.posts
  if (Array.isArray(payload?.rows)) return payload.rows
  return []
}

const executePostsFunction = async (requestBody = {}) => {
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
    method: 'POST',
    path: '/',
    async: false,
    headers: redactHeaders(executionHeaders)
  })
  const execution = await functions.createExecution({
    functionId: postsFunctionId,
    body: payload,
    method: 'POST',
    path: '/',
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
const storage = new Storage(client)
const avatars = new Avatars(client)
const databases = new TablesDB(client)
const functions = new Functions(client)

export async function createUser(email, password, username) {
  try {
    const userId = ID.unique()
    logAppwriteCall('account.create', {
      userId,
      email,
      password: redactValue(password),
      name: username
    })
    const newAccount = await account.create({
      userId,
      email: email,
      password: password,
      name: username
    })
    if (!newAccount) throw Error

    const avatarUrl = avatars.getInitials(username)

    await signIn(email, password)

    const userRowId = ID.unique()
    logAppwriteCall('databases.createRow', {
      databaseId: databaseId,
      tableId: userCollectionId,
      rowId: userRowId,
      data: {
        accountId: newAccount.$id,
        email: email,
        username: username,
        avatar: avatarUrl
      }
    })
    const newUser = await databases.createRow({
      databaseId: databaseId,
      tableId: userCollectionId,
      rowId: userRowId,
      data: {
        accountId: newAccount.$id,
        email: email,
        username: username,
        avatar: avatarUrl
      }
    })

    return newUser
  } catch (error) {
    throw new Error(error.message ?? 'Failed to create new user')
  }
}

export const signIn = async (email, password) => {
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
    const currentAccount = await getAccount()
    if (!currentAccount) return null

    const userQueries = [
      Query.equal('accountId', currentAccount.$id),
      Query.limit(1)
    ]
    logAppwriteCall('databases.listRows', {
      databaseId: databaseId,
      tableId: userCollectionId,
      queries: userQueries
    })
    const users = await databases.listRows({
      databaseId: databaseId,
      tableId: userCollectionId,
      queries: userQueries
    })
    if (users.rows.length <= 0) throw new Error('User record not found')

    const user = users.rows[0]

    const userRoleQueries = [Query.equal('user', user.$id), Query.limit(1)]
    logAppwriteCall('databases.listRows', {
      databaseId: databaseId,
      tableId: userRoleCollectionId,
      queries: userRoleQueries
    })
    const userRoles = await databases.listRows({
      databaseId: databaseId,
      tableId: userRoleCollectionId,
      queries: userRoleQueries
    })
    if (userRoles.rows.length <= 0)
      throw new Error('User role record not found')

    const roleId = userRoles.rows[0].role

    const roleQueries = [Query.equal('$id', roleId), Query.limit(1)]
    logAppwriteCall('databases.listRows', {
      databaseId: databaseId,
      tableId: roleCollectionId,
      queries: roleQueries
    })
    const roles = await databases.listRows({
      databaseId: databaseId,
      tableId: roleCollectionId,
      queries: roleQueries
    })
    if (userRoles.rows.length <= 0) throw new Error('Role record not found')

    const role = roles.rows[0]

    return {
      ...user,
      role
    }
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch current user')
  }
}

export const getPostsForUserInProfile = async () => {
  // {
  //   page: 'profile'
  // }
  try {
    const payload = await executePostsFunction({
      page: 'profile'
    })
    return extractPosts(payload)
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for user')
  }
}

export const getPostsInHome = async () => {
  try {
    const payload = await executePostsFunction({
      page: 'home'
    })
    return extractPosts(payload)
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for guest')
  }
}

export const getNewestPosts = async () => {
  // Xoa
  try {
    const payload = await executePostsFunction({
      page: 'home',
      limit: 3,
      offset: 0
    })
    return extractPosts(payload).slice(0, 3)
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch newest posts')
  }
}

export const getPendingPosts = async ({ limit, offset } = {}) => {
  // {
  //   page: 'mod',
  //   limit: ,
  //   offset:
  // }
  try {
    const body = {
      page: 'mod'
    }
    if (typeof limit === 'number') body.limit = limit
    if (typeof offset === 'number') body.offset = offset

    const data = await executePostsFunction(body)
    if (Array.isArray(data)) return { posts: data }
    if (Array.isArray(data?.posts)) return data

    return {
      ...(data && typeof data === 'object' ? data : {}),
      posts: extractPosts(data)
    }
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch pending posts')
  }
}

export const reviewPost = async ({ postId, action }) => {
  // {
  //   postId: '',
  //   exts: {
  //     action: 'deny' | 'accept'
  //   }
  // }

  if (!postId) {
    throw new Error('Post id is required')
  }
  if (action !== 'accept' && action !== 'deny') {
    throw new Error('Invalid review action')
  }

  return executePostsFunction({
    action: 'review',
    postId,
    exts: {
      postId,
      action
    }
  })
}

export const searchPosts = async (query) => {
  try {
    const keyword = query?.trim()
    if (!keyword) return []

    const payload = await executePostsFunction({
      page: 'search',
      query: keyword
    })
    return extractPosts(payload)
  } catch (error) {
    throw new Error(error.message ?? 'Failed to search posts')
  }
}

export const getUserPosts = async (userId) => {
  // {
  //   page: 'profile'
  // }
  try {
    const payload = await executePostsFunction({
      page: 'profile',
      ...(userId ? { userId } : {})
    })
    return extractPosts(payload)
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts')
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

export const getFilePreview = async (fileId, type) => {
  // Xóa
  let fileUrl

  try {
    if (type === 'video') {
      logAppwriteCall('storage.getFileView', {
        bucketId: storageId,
        fileId: fileId
      })
      fileUrl = storage.getFileView({
        bucketId: storageId,
        fileId: fileId
      })
    } else if (type === 'image') {
      const previewParams = {
        bucketId: storageId,
        fileId: fileId,
        width: 2000,
        height: 2000,
        gravity: 'top',
        quality: 100
      }
      logAppwriteCall('storage.getFilePreview', previewParams)
      fileUrl = storage.getFilePreview(previewParams)
    } else {
      throw new Error('Invalid file type')
    }

    if (!fileUrl) throw Error
    return fileUrl
  } catch (error) {
    throw new Error(error.message ?? 'Failed to get file preview')
  }
}

export const uploadFile = async (file, type) => {
  // Xóa
  if (!file) return

  try {
    const fileId = ID.unique()
    logAppwriteCall('storage.createFile', {
      bucketId: storageId,
      fileId: fileId,
      file: {
        name: file.fileName,
        type: file.mimeType,
        size: file.fileSize
      }
    })
    const uploadedFile = await storage.createFile({
      bucketId: storageId,
      fileId: fileId,
      file: {
        name: file.fileName,
        type: file.mimeType,
        size: file.fileSize,
        uri: file.uri
      }
    })
    const fileUrl = await getFilePreview(uploadedFile.$id, type)
    return fileUrl
  } catch (error) {
    throw new Error(error.message ?? 'Failed to upload file')
  }
}

export const createPost = async (form) => {
  // {
  //   action: 'create',
  //   exts: {
  //     post: {
  //       title: '',
  //       prompt: ''
  //       ... (video, anh gui qua bang dang multipart/form-data)
  //     }
  //   }
  // }
  try {
    const [imageUrl, videoUrl, thumbnailUrl] = await Promise.all([
      uploadFile(form.image, 'image'),
      uploadFile(form.video, 'video'),
      uploadFile(form.thumbnail, 'image')
    ])

    const payload = await executePostsFunction({
      action: 'create',
      exts: {
        post: {
          title: form.title,
          prompt: form.prompt,
          image: imageUrl?.toString?.() ?? imageUrl,
          video: videoUrl?.toString?.() ?? videoUrl,
          thumbnail: thumbnailUrl?.toString?.() ?? thumbnailUrl,
          status: form.status
        }
      }
    })

    return payload?.post ?? payload
  } catch (error) {
    throw new Error(error.message ?? 'Failed to create post')
  }
}
