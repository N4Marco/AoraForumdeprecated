import { useEffect, useState } from 'react'
import Toast from 'react-native-toast-message'

import { votePost } from '../lib/appwrite'

const usePostVote = (serverPosts) => {
  const [localPosts, setLocalPosts] = useState([])
  const [votingPostId, setVotingPostId] = useState(null)

  useEffect(() => {
    setLocalPosts(Array.isArray(serverPosts) ? serverPosts : [])
  }, [serverPosts])

  const handleVotePost = async (postId, action) => {
    const previousLocalPosts = localPosts
    const currentPost = localPosts.find((p) => p?.$id === postId)
    const nextUserVote = currentPost?.userVote === action ? null : action

    setLocalPosts((current) =>
      current.map((post) =>
        post?.$id === postId ? { ...post, userVote: nextUserVote } : post
      )
    )
    setVotingPostId(postId)

    try {
      const payload = await votePost({ postId, action })
      const serverPost = payload?.post || payload?.data?.post || null

      setLocalPosts((current) =>
        current.map((post) => {
          if (post?.$id !== postId) return post

          return {
            ...post,
            upVoteQty: serverPost?.upVoteQty ?? post.upVoteQty,
            downVoteQty: serverPost?.downVoteQty ?? post.downVoteQty,
            userVote:
              serverPost?.userVote !== undefined
                ? serverPost.userVote
                : nextUserVote
          }
        })
      )
    } catch (error) {
      setLocalPosts(previousLocalPosts)
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setVotingPostId(null)
    }
  }

  return { localPosts, setLocalPosts, votingPostId, handleVotePost }
}

export default usePostVote
