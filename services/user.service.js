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
  logAppwriteCall,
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

    logAppwriteCall('users.signUp', {
      message: 'Create user Success'
    })
    return payload.user
  } catch (error) {
    logAppwriteCall('users.signUp', {
      error: error.message
    })
    throw new Error('Failed to create new user.')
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
    logAppwriteCall('users.registerDeviceForPushNotifications', {
      error: error.message
    })
    throw new Error('Failed to register device for push notifications.')
  }
}

const createClientSession = async (email, password) => {
  try {
    const session = await account.createEmailPasswordSession({
      email: email,
      password: password
    })

    await registerDeviceForPushNotifications()

    logAppwriteCall('users.createClientSession', {
      message: 'Create client session success'
    })

    return session
  } catch (error) {
    logAppwriteCall('users.createClientSession', {
      error: error.message
    })
    throw new Error('Failed to create new session.')
  }
}

export const signIn = async (email, password) => {
  try {
    const session = await createClientSession(email, password)

    logAppwriteCall('users.signIn', {
      message: 'Sign in success'
    })

    return session
  } catch (error) {
    logAppwriteCall('users.signIn', {
      error: error.message
    })
    throw new Error('Failed to sign in, please try again')
  }
}

export const signOut = async () => {
  try {
    const session = await account.deleteSession({ sessionId: 'current' })

    logAppwriteCall('users.signOut', {
      message: 'Sign out success'
    })

    return session
  } catch (error) {
    logAppwriteCall('users.signOut', {
      error: error.message
    })
    throw new Error('Failed to sign out')
  }
}

export async function getAccount(options = {}) {
  const { logAction = true } = options

  try {
    const currentAccount = await account.get()

    if (logAction) {
      logAppwriteCall('users.getAccount', {
        message: 'Get account success'
      })
    }

    return currentAccount
  } catch (error) {
    if (error.code === 401) {
      if (logAction) {
        logAppwriteCall('users.getAccount', {
          message: 'No active session'
        })
      }

      return null
    }

    if (logAction) {
      logAppwriteCall('users.getAccount', {
        error: error.message
      })
    }
    throw new Error('Failed to get account')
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
      logAppwriteCall('users.getCurrentUser', {
        message: 'Get current user success'
      })
    }

    return currentUser
  } catch (error) {
    if (logAction) {
      logAppwriteCall('users.getCurrentUser', {
        error: error.message
      })
    }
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

    logAppwriteCall('users.updateProfile', {
      message: 'Update profile success'
    })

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
    logger.error('updateProfile', error)
    throw new Error('Failed to update profile')
  }
}
