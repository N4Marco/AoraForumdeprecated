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
import {
  assertOnlineConnection,
  resolveErrorMessage,
  withNetworkRetry
} from '../lib/netinfo'

const runWithNetworkRetry = (operation, options = {}) =>
  withNetworkRetry(operation, {
    ...options,
    onRetry: ({ action, attempt, delayMs, reason }) => {
      logAppwriteCall('users.networkRetry', {
        action,
        attempt,
        delayMs,
        reason
      })
    }
  })

export const signUp = async (email, password, username) => {
  try {
    await assertOnlineConnection()

    const functionPayload = await executeUsersFunction(
      {
        email,
        password,
        username
      },
      'POST',
      '/create',
      { logInternal: false, requireAuth: false }
    )
    const createdUser = functionPayload?.user
    if (!createdUser || createdUser === undefined) {
      throw new Error('No valid information response.')
    }

    await createClientSession(email, password)

    logAppwriteCall('users.signUp', {
      accountId: createdUser.accountId,
      ...createdUser
    })
    return createdUser
  } catch (error) {
    console.log(error)
    throw new Error(resolveErrorMessage(error, 'Failed to create new user.'))
  }
}

const createClientSession = async (email, password) => {
  try {
    return await runWithNetworkRetry(
      () =>
        account.createEmailPasswordSession({
          email: email,
          password: password
        }),
      { action: 'users.createClientSession' }
    )
  } catch (error) {
    console.log(error)
    throw new Error(resolveErrorMessage(error, 'Failed to create new session.'))
  }
}

export const signIn = async (email, password) => {
  try {
    const session = await createClientSession(email, password)
    logAppwriteCall('users.signIn', {
      sessionId: session?.$id,
      userId: session?.userId
    })
    return session
  } catch (error) {
    console.log(error.message)
    throw new Error(
      resolveErrorMessage(error, 'Failed to sign in, please try again')
    )
  }
}

export const signOut = async () => {
  try {
    const session = await runWithNetworkRetry(
      () =>
        account.deleteSession({
          sessionId: 'current'
        }),
      { action: 'users.signOut', maxRetries: 1 }
    )
    logAppwriteCall('users.signOut', { sessionId: 'current' })

    return session
  } catch (error) {
    throw new Error(resolveErrorMessage(error, 'Failed to sign out'))
  }
}

export async function getAccount(options = {}) {
  const { logAction = true } = options

  try {
    const currentAccount = await runWithNetworkRetry(() => account.get(), {
      action: 'users.getAccount'
    })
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
    throw new Error(resolveErrorMessage(error, 'Failed to get account'))
  }
}

export const getCurrentUser = async (options = {}) => {
  const { logAction = true } = options

  try {
    const currentAccount = await getAccount({ logAction: false })
    if (!currentAccount) {
      return null
    }

    const users = await runWithNetworkRetry(
      () =>
        tablesDB.listRows({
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
        }),
      { action: 'users.getCurrentUser' }
    )

    if (!users?.rows?.length) {
      throw new Error('Current user profile not found')
    }

    const currentUser = users.rows[0]
    const profile = {
      $id: currentUser.$id,
      accountId: currentUser.accountId,
      username: currentUser.username,
      avatar: currentUser.avatar,
      bio: currentUser.bio,
      phone: currentUser.phone,
      dateOfBirth: currentUser.dateOfBirth,
      sex: currentUser.sex,
      gameAccountID: currentUser.gameAccountID,
      totalPosts: currentUser.totalPosts,
      publishedPostsQty: currentUser.publishedPostsQty,
      publishedUpVoteQty: currentUser.publishedUpVoteQty,
      publishedDownVoteQty: currentUser.publishedDownVoteQty,
      role: {
        joinedAt: currentUser.userRole?.$createdAt,
        roleName: currentUser.userRole?.role.name ?? 'CUSTOMER',
        description:
          currentUser.userRole?.role.name === 'CUSTOMER'
            ? ''
            : (currentUser.userRole.role.description ?? '')
      }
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
    throw new Error(resolveErrorMessage(error, 'Failed to get current user'))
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
  typeof value === 'string' && /^https?:\/\//i.test(value.trim())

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
  const uploadedFile = await runWithNetworkRetry(
    () =>
      storage.createFile({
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
      }),
    { action: 'users.uploadAvatarAsset' }
  )

  const avatarUrl = storage
    .getFileViewURL(storageId, uploadedFile.$id)
    .toString()
  return {
    fileId: uploadedFile.$id,
    url: avatarUrl
  }
}

const updatableProfileFields = [
  'avatar',
  'email',
  'phone',
  'dateOfBirth',
  'sex',
  'gameAccountID',
  'bio'
]

const pickProfilePatch = (source = {}) => {
  const patch = {}
  for (const key of updatableProfileFields) {
    if (source[key] !== undefined) {
      patch[key] = source[key]
    }
  }

  return patch
}

export const updateProfile = async ({
  avatar,
  email,
  phone,
  dateOfBirth,
  sex,
  gameAccountID,
  bio,
  password
} = {}) => {
  let uploadedAvatarFileId = null

  try {
    const payload = {}

    if (email !== undefined && email !== null) {
      payload.email = String(email)
    }
    if (phone !== undefined && phone !== null) {
      payload.phone = String(phone)
    }
    if (dateOfBirth !== undefined && dateOfBirth !== null) {
      payload.dateOfBirth = String(dateOfBirth)
    }
    if (sex !== undefined && sex !== null) {
      payload.sex = String(sex)
    }
    if (gameAccountID !== undefined && gameAccountID !== null) {
      payload.gameAccountID = String(gameAccountID)
    }
    if (bio !== undefined && bio !== null) {
      payload.bio = String(bio)
    }
    if (password !== undefined && password !== null) {
      payload.password = String(password)
    }

    if (typeof avatar === 'string') {
      const normalizedAvatarUrl = avatar.trim()
      if (normalizedAvatarUrl) {
        payload.avatar = normalizedAvatarUrl
      }
    } else if (avatar?.uri) {
      if (isHttpUrl(avatar.uri)) {
        payload.avatar = avatar.uri
      } else {
        const uploadedAvatar = await uploadAvatarAsset(avatar)
        payload.avatar = uploadedAvatar.url
        uploadedAvatarFileId = uploadedAvatar.fileId
      }
    }

    if (Object.keys(payload).length === 0) {
      return {}
    }

    const functionPayload = await runWithNetworkRetry(
      () =>
        executeUsersFunction(payload, 'PATCH', '/update', {
          logInternal: false
        }),
      { action: 'users.updateProfile' }
    )
    const profilePatch = pickProfilePatch(functionPayload?.user)

    logAppwriteCall('users.updateProfile', {
      ...profilePatch
    })

    return profilePatch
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
    console.log(error)
    throw new Error(
      resolveErrorMessage(
        error,
        'Some thing wrong happened when updating profile'
      )
    )
  }
}
