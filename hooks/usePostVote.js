import { useEffect, useRef, useState } from 'react'
import Toast from 'react-native-toast-message'

import { votePost } from '../lib/appwrite'

const getVoteState = (post = {}) => ({
  userVote: post.userVote ?? null,
  upVoteQty: post.upVoteQty,
  downVoteQty: post.downVoteQty
})

const applyVoteTransition = (post = {}, action) => {
  const nextUserVote = post.userVote === action ? null : action
  let upVoteQty = post.upVoteQty
  let downVoteQty = post.downVoteQty

  if (post.userVote === 'upVote') upVoteQty = Math.max(0, upVoteQty - 1)
  if (post.userVote === 'downVote') {
    downVoteQty = Math.max(0, downVoteQty - 1)
  }

  if (nextUserVote === 'upVote') upVoteQty += 1
  if (nextUserVote === 'downVote') downVoteQty += 1

  return {
    ...post,
    userVote: nextUserVote,
    upVoteQty,
    downVoteQty
  }
}

const getNextVoteAction = (confirmedUserVote, desiredUserVote) => {
  if (desiredUserVote === undefined || desiredUserVote === confirmedUserVote) {
    return null
  }

  if (desiredUserVote === null) {
    return confirmedUserVote || null
  }

  return desiredUserVote
}

const usePostVote = (serverPosts) => {
  const [localPosts, setLocalPosts] = useState([])
  const localPostsRef = useRef([])
  const inFlightPostIdsRef = useRef(new Set())
  const desiredVotesRef = useRef({})
  const confirmedVotesRef = useRef({})

  const updateLocalPosts = (updater) => {
    setLocalPosts((current) => {
      const next =
        typeof updater === 'function' ? updater(current) : (updater ?? current)
      localPostsRef.current = next
      return next
    })
  }

  const patchLocalPost = (postId, updater) => {
    updateLocalPosts((current) =>
      current.map((post) => {
        if (post?.$id !== postId) return post
        const nextPost = updater(post)
        return nextPost ?? post
      })
    )
  }

  useEffect(() => {
    const nextServerPosts = Array.isArray(serverPosts) ? serverPosts : []
    const nextConfirmedVotes = {}

    const nextLocalPosts = nextServerPosts.map((post) => {
      const postId = post.$id
      const confirmedVoteState = getVoteState(post)
      nextConfirmedVotes[postId] = confirmedVoteState

      const desiredUserVote = desiredVotesRef.current[postId]
      const nextAction = getNextVoteAction(
        confirmedVoteState.userVote,
        desiredUserVote
      )

      if (!nextAction) return post

      return applyVoteTransition(
        {
          ...post,
          ...confirmedVoteState
        },
        nextAction
      )
    })

    confirmedVotesRef.current = nextConfirmedVotes
    localPostsRef.current = nextLocalPosts
    setLocalPosts(nextLocalPosts)
  }, [serverPosts])

  const syncPendingVote = async (postId) => {
    if (inFlightPostIdsRef.current.has(postId)) return

    inFlightPostIdsRef.current.add(postId)

    try {
      while (true) {
        const confirmedVoteState = confirmedVotesRef.current[postId]
        const desiredUserVote = desiredVotesRef.current[postId]
        const nextAction = getNextVoteAction(
          confirmedVoteState?.userVote ?? null,
          desiredUserVote
        )

        if (!nextAction) {
          delete desiredVotesRef.current[postId]
          break
        }

        const optimisticConfirmedState = applyVoteTransition(
          confirmedVoteState,
          nextAction
        )
        const serverPost = await votePost({ postId, action: nextAction })
        const nextConfirmedVoteState = {
          userVote: optimisticConfirmedState.userVote,
          upVoteQty: serverPost.upVoteQty,
          downVoteQty: serverPost.downVoteQty
        }

        confirmedVotesRef.current[postId] = nextConfirmedVoteState

        if (
          desiredVotesRef.current[postId] === nextConfirmedVoteState.userVote
        ) {
          patchLocalPost(postId, (post) => ({
            ...post,
            ...nextConfirmedVoteState
          }))
          delete desiredVotesRef.current[postId]
        }
      }
    } catch (error) {
      const confirmedVoteState = confirmedVotesRef.current[postId]

      if (confirmedVoteState) {
        patchLocalPost(postId, (post) => ({
          ...post,
          ...confirmedVoteState
        }))
      }

      delete desiredVotesRef.current[postId]

      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      inFlightPostIdsRef.current.delete(postId)
    }

    const confirmedVoteState = confirmedVotesRef.current[postId]
    const desiredUserVote = desiredVotesRef.current[postId]
    const nextAction = getNextVoteAction(
      confirmedVoteState?.userVote ?? null,
      desiredUserVote
    )

    if (nextAction) {
      void syncPendingVote(postId)
    }
  }

  const handleVotePost = async (postId, action) => {
    const currentPost = localPostsRef.current.find(
      (post) => post?.$id === postId
    )
    if (!currentPost) return

    const nextPost = applyVoteTransition(currentPost, action)

    desiredVotesRef.current[postId] = nextPost.userVote
    patchLocalPost(postId, () => nextPost)

    if (!inFlightPostIdsRef.current.has(postId)) {
      void syncPendingVote(postId)
    }
  }

  return {
    localPosts,
    updateLocalPosts,
    handleVotePost
  }
}

export default usePostVote
