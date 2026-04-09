import { registerForPushNotificationsAsync } from '../hooks/useNotification'
import { createLogger } from '../utils/logger'
import {
  ID,
  Permission,
  Query,
  Role,
  account,
  databaseId,
  executeUsersFunction,
  storage,
  storageId,
  tablesDB,
  usersPublicCollectionId
} from '../lib/appwrite.client'

const logger = createLogger('services/user.service')

export const signUp = async (email, password, username) => {
  try {
    const payload = await executeUsersFunction(
      {
        email,
        password,
        username
      },
      'POST',
      '/create',
      { logInternal: false, requireAuth: false }
    )

    await createClientSession(email, password)

    logger.info('signUp', { user: payload.user })
    return payload.user
  } catch (error) {
    logger.error('signUp', { error: error.message })
    throw error
  }
}

const registerDeviceForPushNotifications = async () => {
  try {
    // Lấy devoce token
    const deviceToken = await registerForPushNotificationsAsync()
    if (deviceToken) {
      // Đăng ký thiết bị lên Appwrite
      await account.createPushTarget({ 
        targetId: ID.unique(), 
        identifier: deviceToken
      })
    }

  } catch (error) {
    logger.error('registerDeviceForPushNotifications', { error: error.message })
    throw error
  }
}

const createClientSession = async (email, password) => {
  try {
    const session = await account.createEmailPasswordSession({
      email: email,
      password: password
    })

    await registerDeviceForPushNotifications()

    logger.info('createClientSession', { message: 'session created' })

    return session
  } catch (error) {
    logger.error('createClientSession', { error: error.message })
    throw error
  }
}

export const signIn = async (email, password) => {
  try {
    const session = await createClientSession(email, password)

    logger.info('signIn', { sessionId: session.$id })

    return session
  } catch (error) {
    logger.error('signIn', { error: error.message })
    throw error
  }
}

export const signOut = async () => {
  try {
    const session = await account.deleteSession({ sessionId: 'current' })

    logger.info('signOut', { message: 'signed out' })

    return session
  } catch (error) {
    logger.error('signOut', { error: error.message })
    throw error
  }
}

export async function getAccount(options = {}) {
  const { logAction = true } = options

  try {
    const currentAccount = await account.get()

    if (logAction) {
      logger.info('getAccount', { accountId: currentAccount.$id })
    }

    return currentAccount
  } catch (error) {
    if (error.code === 401) {
      if (logAction) {
        logger.info('getAccount', 'no active session')
      }

      return null
    }

    if (logAction) {
      logger.error('getAccount', { error: error.message })
    }
    throw error
  }
}

export const getCurrentUser = async (options = {}) => {
  const { logAction = true } = options

  try {
    const currentAccount = await getAccount({ logAction: false })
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
          'userRole.$createdAt',
          'userRole.role.name',
          'userRole.role.description'
        ]),
        Query.limit(1)
      ]
    })

    if (users.rows.length === 0) {
      return null
    }

    const currentUser = users.rows[0]

    if (currentUser.userRole === null) {
      currentUser.userRole = {
        role: {
          name: 'USER',
          description: 'Normal user',
          $createdAt: null
        }
      }
    }

    if (logAction) {
      logger.info('getCurrentUser', { userId: currentUser.$id })
    }

    return currentUser
  } catch (error) {
    if (logAction) {
      logger.error('getCurrentUser', { error: error.message })
    }
    throw error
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
  if (typeof asset.size === 'number' && asset.size > 0) {
    return asset.size
  }

  return 1
}

const isHttpUrl = (value = '') =>
  typeof value === 'string' && /^https?:\/\//i.test(value)

const uploadAvatarAsset = async (asset = {}) => {
  if (!asset?.uri) {
    throw new Error('Avatar image is invalid')
  }

  const currentAccount = await getAccount({ logAction: false })
  if (!currentAccount) {
    throw new Error('You need to sign in before uploading avatar')
  }

  const fileName = getAvatarFileName(asset)
  const mimeType = getAvatarMimeType(asset, fileName)
  const size = getAvatarSize(asset)
  const uploadedFile = await storage.createFile({
    bucketId: storageId,
    fileId: ID.unique(),
    file: {
      name: fileName,
      type: mimeType,
      size: size,
      uri: asset.uri
    },
    permissions: [
      Permission.read(Role.any()),
      Permission.update(Role.user(currentAccount.$id)),
      Permission.delete(Role.user(currentAccount.$id))
    ]
  })

  const avatarUrl = storage
    .getFileViewURL(storageId, uploadedFile.$id)
    .toString()
  return {
    fileId: uploadedFile.$id,
    url: avatarUrl
  }
}

export const updateProfile = async (input = {}) => {
  let uploadedAvatarFileId = null

  try {
    const payload = {}
    Object.entries(input).forEach(([key, value]) => {
      if (value !== undefined) {
        payload[key] = value
      }
    })

    if (typeof input.avatar === 'string') {
      if (input.avatar) {
        payload.avatar = input.avatar
      }
    } else if (input.avatar?.uri) {
      if (isHttpUrl(input.avatar.uri)) {
        payload.avatar = input.avatar.uri
      } else {
        const uploadedAvatar = await uploadAvatarAsset(input.avatar)
        payload.avatar = uploadedAvatar.url
        uploadedAvatarFileId = uploadedAvatar.fileId
      }
    }

    const functionPayload = await executeUsersFunction(
      payload,
      'PATCH',
      '/update',
      {
        logInternal: false
      }
    )
    const updatedUser = functionPayload?.user ?? null

    logger.info('updateProfile', { user: updatedUser })

    return updatedUser
  } catch (error) {
    if (uploadedAvatarFileId) {
      try {
        await storage.deleteFile({
          bucketId: storageId,
          fileId: uploadedAvatarFileId
        })
      } catch (_cleanupError) {
        // no-op: failed cleanup should not hide original update error
      }
    }
    logger.error('updateProfile', { error: error.message })
    throw error
  }
}
