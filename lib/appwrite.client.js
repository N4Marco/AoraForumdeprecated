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
import { createLogger } from '../utils/logger'

export { ID, Permission, Query, Role }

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
  topicsPublicCollectionId: process.env.EXPO_PUBLIC_TOPICS_COLLECTION_ID,
  commentsPublicCollectionId: process.env.EXPO_PUBLIC_COMMENTS_COLLECTION_ID,
  notificationsCollectionId: process.env.EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID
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
  topicsPublicCollectionId,
  commentsPublicCollectionId,
  notificationsCollectionId
} = config

export {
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
  topicsPublicCollectionId,
  commentsPublicCollectionId,
  notificationsCollectionId
}

const logger = createLogger('lib/appwrite.client')

export const logAppwriteCall = (name, payload) => {
  if (!requireLog) return
  logger.log(name, payload ?? {})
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

export const executePostsFunction = async (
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
    xpath: path,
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

export const executeUsersFunction = async (
  requestBody = {},
  method = 'POST',
  path = '/',
  options = {}
) => {
  const { logInternal = true, requireAuth = true } = options

  if (!usersFunctionId) {
    throw new Error('Users function id is not configured')
  }

  const payload = JSON.stringify(requestBody)
  const executionHeaders = {
    'Content-Type': 'application/json'
  }

  if (requireAuth) {
    if (logInternal) {
      logAppwriteCall('account.createJWT')
    }
    const { jwt } = await account.createJWT()
    executionHeaders.Authorization = `Bearer ${jwt}`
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
    xpath: path,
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

export const account = new Account(client)
export const functions = new Functions(client)
export const tablesDB = new TablesDB(client)
export const storage = new Storage(client)
