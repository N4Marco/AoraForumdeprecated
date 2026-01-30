import { ID, Account, Client, Avatars, Databases, Query, Storage } from 'appwrite'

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

const client = new Client();

client
  .setEndpoint(endpoint)
  .setProject(projectId)

if (client.setPlatform && platform) {
  client.setPlatform(platform)
}
    
const account = new Account(client)
const storage = new Storage(client);
const avatars = new Avatars(client)
const databases = new Databases(client)

export async function createUser(email, password, username) {
  try {
    const newAccount = await account.create(
      ID.unique(),
      email,
      password,
      username
    )
    if (!newAccount) throw Error

    const avatarUrl = avatars.getInitials(username)

    await signIn(email, password)

    const newUser = await databases.createDocument(
      databaseId,
      userCollectionId,
      ID.unique(),
      {
        accountId: newAccount.$id,
        email: email,
        username: username,
        avatar: avatarUrl
      }
    )

    return newUser
  } catch (error) {
    throw new Error(error)
  }
}

export const signIn = async (email, password) => {
  try {
    const session = await account.createEmailPasswordSession(email, password)

    return session;
  } catch (error) {
    throw new Error(error);
  }
}

export async function getAccount() {
  try {
    const currentAccount = await account.get();

    return currentAccount;
  } catch (error) {
    if (error?.code === 401 || error?.type === 'user_unauthorized') {
      return null
    }
    throw new Error(error);
  }
}

export const getCurrentUser = async () => {
  try {
    const currentAccount = await getAccount()
    if (!currentAccount) return null
    const currentUser = await databases.listDocuments(
      databaseId,
      userCollectionId,
      [
        Query.equal('accountId', currentAccount.$id)
      ]
    )
    if (!currentUser) throw Error
    return currentUser.documents[0]
  } catch (error) {
    return null
  }
}

export const getAllPosts = async () => {
  try {
    const posts = await databases.listDocuments(
      databaseId,
      postCollectionId
    )

    return posts.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const getNewestPosts = async () => {
  try {
    const posts = await databases.listDocuments(
      databaseId,
      postCollectionId,
      [
        Query.orderDesc('$createdAt'), 
        Query.limit(3)
      ]
    )

    return posts.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const getPendingPosts = async () => {
  try {
    const posts = await databases.listDocuments(
      databaseId,
      postCollectionId,
      [
        Query.equal('status', 'pending'),
        Query.orderDesc('$createdAt')
      ]
    )

    return posts.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const approvePost = async (postId) => {
  try {
    const updatedPost = await databases.updateDocument(
      databaseId,
      postCollectionId,
      postId,
      {
        status: 'approved'
      }
    )

    return updatedPost
  } catch (error) {
    throw new Error(error)
  }
}

export const searchPosts = async (query) => {
  try {
    const posts = await databases.listDocuments(
      databaseId,
      postCollectionId,
      [
        Query.search("title", query)
      ]
    )

    return posts.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const getUserPosts = async (userId) => {
  try {
    const posts = await databases.listDocuments(
      databaseId,
      postCollectionId,
      [
        Query.equal('creator', userId)
      ]
    )

    return posts.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const signOut = async () => {
  try {
    const session = await account.deleteSession('current')

    return session
  } catch(error) {
    throw new Error(error)
  }
}

export const getFilePreview = async (fileId, type) => {
  let fileUrl

  try {
    if (type === 'video') {
      fileUrl = storage.getFileView(storageId, fileId)
    } else if (type === 'image') {
      fileUrl = storage.getFilePreview(storageId, fileId, 2000, 2000, 'top', 100)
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
  const {mineType, ...rest} = file
  const asset = {
    name: file.fileName,
    type: file.mineType,
    size: file.fileSize,
    uri: file.uri
  }

  try {
    const uploadedFile = await storage.createFile(
      storageId,
      ID.unique(),
      asset
    )
    const fileUrl = await getFilePreview(uploadedFile.$id, type)
    return fileUrl
  } catch (error) {
    throw new Error(error)
  }
}

export const createPost = async (form) => {
  try {
    const [thumbnailUrl, videoUrl] = await Promise.all([
      uploadFile(form.thumbnail, 'image'),
      uploadFile(form.video, 'video')
    ])

    const newPost = await databases.createDocument(databaseId, postCollectionId, ID.unique(), {
      title: form.title,
      thumbnail: thumbnailUrl,
      video: videoUrl,
      prompt: form.prompt,
      creator: form.userId
    })

    return newPost
  } catch (error) {
    throw new Error(error)
  }
}
