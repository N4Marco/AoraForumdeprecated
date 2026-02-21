import { Account, Client, Functions, ID } from 'react-native-appwrite'

export const config = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  platform: process.env.EXPO_PUBLIC_APPWRITE_PLATFORM,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  postsFunctionId: process.env.EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID,
  userFunctionId: process.env.EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID,
  requireLog: process.env.EXPO_PUBLIC_APPWRITE_REQUIRE_LOG
}

const {
  endpoint,
  platform,
  projectId,
  postsFunctionId,
  userFunctionId,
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

const executeUserFunction = async (
  requestBody = {},
  { requiresAuth = true, rawBody, contentType = 'application/json' } = {}
) => {
  if (!userFunctionId) {
    throw new Error('Users function id is not configured')
  }

  const payload =
    typeof rawBody === 'string' ? rawBody : JSON.stringify(requestBody)
  const executionHeaders = {
    'Content-Type': contentType
  }

  if (requiresAuth) {
    logAppwriteCall('account.createJWT')
    const { jwt } = await account.createJWT()
    executionHeaders.Authorization = `Bearer ${jwt}`
  }

  logAppwriteCall('functions.createExecution', {
    functionId: userFunctionId,
    body: contentType.startsWith('multipart/form-data')
      ? '<multipart body>'
      : payload,
    method: 'POST',
    path: '/',
    async: false,
    headers: redactHeaders(executionHeaders)
  })
  const execution = await functions.createExecution({
    functionId: userFunctionId,
    body: payload,
    method: 'POST',
    path: '/',
    async: false,
    headers: executionHeaders
  })
  logAppwriteCall('functions.createExecution.response', {
    functionId: userFunctionId,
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

const mimeByExtension = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif'
}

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

const buildProfileUpdateBody = ({ avatarUri, avatarName, avatarType }) => {
  const normalizedAvatarType = String(avatarType || '').toLowerCase()
  return {
    action: 'update',
    exts: {
      user: {
        avatar: {
          fileName: avatarName,
          filePath: avatarUri,
          mimeType: normalizedAvatarType
        }
      }
    }
  }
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

export const signUp = async (email, password, username) => {
  const newAccount = await account.create({
    userId: ID.unique(),
    email: email,
    password: password,
    name: username
  })
  if (!newAccount) throw Error
  await signIn(email, password)

  try {
    const payload = await executeUserFunction(
      {
        action: 'create'
      },
      { requiresAuth: false }
    )

    return payload.user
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

export const updateProfile = async ({ avatar } = {}) => {
  if (!avatar?.uri) {
    throw new Error('Avatar file is required')
  }

  const avatarName = getAvatarFileName(avatar)
  const avatarType = getAvatarMimeType(avatar, avatarName)
  const payload = buildProfileUpdateBody({
    avatarUri: avatar.uri,
    avatarName,
    avatarType
  })

  return executeUserFunction(payload)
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
    logAppwriteCall('user.current')
    const payload = await executeUserFunction({
      action: 'get'
    })

    return payload.user
  } catch (error) {
    if (error?.code === 401 || error?.type === 'user_unauthorized') {
      return null
    }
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
    return payload.posts
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for user')
  }
}

export const getPostsInHome = async () => {
  try {
    const payload = await executePostsFunction({
      page: 'home'
    })
    return payload.posts
  } catch (error) {
    throw new Error(error.message ?? 'Failed to fetch posts for guest')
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

    const payload = await executePostsFunction({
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
  // {
  //   postId: '',
  //   action: 'review'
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
    postId,
    action: 'review',
    exts: {
      postId,
      action
    }
  })
}

export const searchPosts = async (key) => {
  // {
  //   page: 'search'
  //   exts: {
  //     key: ''
  //   }
  // }
  try {
    const payload = await executePostsFunction({
      page: 'search',
      exts: {
        key
      }
    })
    return payload.posts
  } catch (error) {
    throw new Error(error.message ?? 'Failed to search posts')
  }
}

export const createPost = async (form) => {
  // {
  //   action: 'create',
  //   exts: {
  //     post: {
  //       title: '',
  //       prompt: ''
  //       ... (video, ảnh gửi qua dạng multipart/form-data)
  //     }
  //   }
  // }
  try {
    const payload = await executePostsFunction({
      action: 'create',
      exts: {
        post: {
          title: form.title,
          prompt: form.prompt,
          image: form.image,
          video: form.video,
          thumbnail: form.thumbnail
        }
      }
    })

    return payload.posts
  } catch (error) {
    throw new Error(error.message ?? 'Failed to create post')
  }
}
