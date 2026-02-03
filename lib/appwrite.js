import {
  ID,
  Account,
  Client,
  Avatars,
  Query,
  Storage,
  TablesDB
} from 'react-native-appwrite'

export const config = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  platform: process.env.EXPO_PUBLIC_APPWRITE_PLATFORM,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,
  userCollectionId: process.env.EXPO_PUBLIC_APPWRITE_USER_COLLECTION_ID,
  postCollectionId: process.env.EXPO_PUBLIC_APPWRITE_POST_COLLECTION_ID,
  storageId: process.env.EXPO_PUBLIC_APPWRITE_STORAGE_ID
}

const {
  endpoint,
  platform,
  projectId,
  databaseId,
  userCollectionId,
  postCollectionId,
  storageId
} = config

const client = new Client().setEndpoint(endpoint).setProject(projectId)
if (client.setPlatform && platform) {
  client.setPlatform(platform)
}

const account = new Account(client)
const storage = new Storage(client)
const avatars = new Avatars(client)
const databases = new TablesDB(client)

export async function createUser(email, password, username) {
  try {
    const newAccount = await account.create({
      userId: ID.unique(),
      email: email,
      password: password,
      name: username
    })
    if (!newAccount) throw Error

    const avatarUrl = avatars.getInitials(username)

    await signIn(email, password)

    const newUser = await databases.createRow({
      databaseId: databaseId,
      tableId: postCollectionId,
      rowId: ID.unique(),
      data: {
        accountId: newAccount.$id,
        email: email,
        username: username,
        avatar: avatarUrl
      }
    })

    return newUser
  } catch (error) {
    throw new Error(error)
  }
}

export const signIn = async (email, password) => {
  try {
    await account.createEmailPasswordSession({
      email: email,
      password: password
    })
  } catch (error) {
    throw new Error(error)
  }
}

export async function getAccount() {
  try {
    const currentAccount = await account.get()

    return currentAccount
  } catch (error) {
    if (error?.code === 401 || error?.type === 'user_unauthorized') {
      return null
    }
    throw new Error(error)
  }
}

export const getCurrentUser = async () => {
  try {
    const currentAccount = await getAccount()
    if (!currentAccount) return null
    const currentUser = await databases.listRows({
      databaseId: databaseId,
      tableId: userCollectionId,
      queries: [Query.equal('accountId', currentAccount.$id)]
    })

    if (!currentUser) throw new Error('Không có user hiện tại, cần đăng nhập')
    return currentUser.rows[0]
  } catch (error) {
    throw error
  }
}

export const getAllPosts = async () => {
  try {
    const posts = await databases.listRows({
      databaseId: databaseId,
      tableId: postCollectionId
    })

    return posts.rows
  } catch (error) {
    throw new Error(error)
  }
}

export const getNewestPosts = async () => {
  try {
    const posts = await databases.listRows({
      databaseId: databaseId,
      tableId: postCollectionId,
      queries: [Query.orderDesc('$createdAt'), Query.limit(3)]
    })

    return posts.rows
  } catch (error) {
    throw new Error(error)
  }
}

export const getPendingPosts = async () => {
  try {
    const posts = await databases.listRows({
      databaseId: databaseId,
      tableId: postCollectionId,
      queries: [Query.equal('status', 'PENDING'), Query.orderDesc('$createdAt')]
    })

    return posts.rows
  } catch (error) {
    throw new Error(error)
  }
}

export const approvePost = async (postId) => {
  try {
    const updatedPost = await databases.updateRow({
      databaseId: databaseId,
      tableId: postCollectionId,
      rowId: postId,
      data: {
        status: 'PUBLISHED'
      }
    })

    return updatedPost
  } catch (error) {
    throw new Error(error)
  }
}

export const searchPosts = async (query) => {
  try {
    const posts = await databases.listRows({
      databaseId: databaseId,
      tableId: postCollectionId,
      queries: [Query.search('title', query)]
    })

    return posts.rows
  } catch (error) {
    throw new Error(error)
  }
}

export const getUserPosts = async (userId) => {
  try {
    const posts = await databases.listRows({
      databaseId: databaseId,
      tableId: postCollectionId,
      queries: [Query.equal('creator', userId)]
    })

    return posts.rows
  } catch (error) {
    throw new Error(error)
  }
}

export const signOut = async () => {
  try {
    const session = await account.deleteSession({
      sessionId: 'current'
    })

    return session
  } catch (error) {
    throw new Error(error)
  }
}

export const getFilePreview = async (fileId, type) => {
  let fileUrl

  try {
    if (type === 'video') {
      fileUrl = storage.getFileView(storageId, fileId)
    } else if (type === 'image') {
      fileUrl = storage.getFilePreview({
        bucketId: storageId,
        fileId: fileId,
        width: 2000,
        height: 2000,
        gravity: 'top',
        quality: 100
      })
    } else {
      throw new Error('Invalid file type')
    }

    if (!fileUrl) throw Error
    return fileUrl
  } catch (error) {
    throw new Error(error)
  }
}

export const uploadFile = async (file, type) => {
  if (!file) return

  try {
    const uploadedFile = await storage.createFile({
      bucketId: storageId,
      fileId: ID.unique(),
      file: {
        name: file.fileName,
        type: file.mimeType,
        size: file.fileSize,
        uri: file.uri
      }
    })
    const fileUrl = await getFilePreview({
      fileId: uploadedFile.$id,
      type: type
    })
    return fileUrl
  } catch (error) {
    throw new Error(error)
  }
}

export const createPost = async (form) => {
  try {
    const [imageUrl, videoUrl, thumbnailUrl] = await Promise.all([
      uploadFile(form.image, 'image'),
      uploadFile(form.video, 'video'),
      uploadFile(form.thumbnail, 'image')
    ])

    const newPost = await databases.createRow({
      databaseId: databaseId,
      tableId: postCollectionId,
      rowId: ID.unique(),
      data: {
        title: form.title,
        prompt: form.prompt,
        image: imageUrl,
        video: videoUrl,
        thumbnail: thumbnailUrl,
        creator: form.userId
      }
    })

    return newPost
  } catch (error) {
    throw new Error(error)
  }
}
