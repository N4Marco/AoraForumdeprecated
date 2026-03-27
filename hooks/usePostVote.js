import { useEffect, useRef, useState } from 'react'
import Toast from 'react-native-toast-message'

import { votePost } from '../lib/appwrite'

// ── Pure helpers (không phụ thuộc React) ──────────────────────────────────────

// Trích xuất vote state hiện tại của một post
const getVoteState = (post = {}) => ({
  userVote: post.userVote ?? null,
  upVoteQty: post.upVoteQty,
  downVoteQty: post.downVoteQty
})

// Tính toán số vote mới sau khi apply action (optimistic)
const applyVoteTransition = (post = {}, action) => {
  const nextUserVote = post.userVote === action ? null : action
  let upVoteQty = post.upVoteQty
  let downVoteQty = post.downVoteQty

  // Trừ vote cũ
  if (post.userVote === 'upVote') upVoteQty = Math.max(0, upVoteQty - 1)
  if (post.userVote === 'downVote') downVoteQty = Math.max(0, downVoteQty - 1)

  // Cộng vote mới
  if (nextUserVote === 'upVote') upVoteQty += 1
  if (nextUserVote === 'downVote') downVoteQty += 1

  return { ...post, userVote: nextUserVote, upVoteQty, downVoteQty }
}

// Xác định API action cần gửi tiếp theo dựa trên confirmed vs desired state
// - undefined: user chưa tương tác → null (không làm gì)
// - bằng confirmed: đã đúng rồi → null
// - null: user muốn bỏ vote → gửi action ngược lại (unvote)
// - khác: gửi action mới
const getNextVoteAction = (confirmedUserVote, desiredUserVote) => {
  if (desiredUserVote === undefined || desiredUserVote === confirmedUserVote)
    return null
  if (desiredUserVote === null) return confirmedUserVote || null
  return desiredUserVote
}

// ── Hook ───────────────────────────────────────────────────────────────────────

const usePostVote = (serverPosts) => {
  // ── UI state ────────────────────────────────────────────────────────────────
  const [votablePosts, setVotablePosts] = useState([])

  // ── Refs ─────────────────────────────────────────────────────────────────────
  const localPostsRef = useRef([]) // shadow của votablePosts để đọc sync trong callback
  const inFlightPostIdsRef = useRef(new Set()) // set các postId đang có request bay
  const desiredVotesRef = useRef({}) // { [postId]: userVote } — ý muốn cuối cùng của user
  const confirmedVotesRef = useRef({}) // { [postId]: voteState } — state đã được server xác nhận

  // ── Helpers cập nhật local list ──────────────────────────────────────────────

  // Cập nhật toàn bộ list, đồng thời giữ ref đồng bộ để các callback đọc sync
  const updateLocalPosts = (updater) => {
    setVotablePosts((current) => {
      const next =
        typeof updater === 'function' ? updater(current) : (updater ?? current)
      localPostsRef.current = next
      return next
    })
  }

  // Cập nhật một post nhất định trong list
  const patchLocalPost = (postId, updater) => {
    updateLocalPosts((current) =>
      current.map((post) => {
        if (post?.$id !== postId) return post
        return updater(post) ?? post
      })
    )
  }

  // ── Sync server → local khi serverPosts thay đổi ─────────────────────────────
  // Giữ lại optimistic state của những post đang có in-flight request
  useEffect(() => {
    const nextServerPosts = Array.isArray(serverPosts) ? serverPosts : []
    const nextConfirmedVotes = {}

    const nextLocalPosts = nextServerPosts.map((post) => {
      const confirmedVoteState = getVoteState(post)
      nextConfirmedVotes[post.$id] = confirmedVoteState

      const nextAction = getNextVoteAction(
        confirmedVoteState.userVote,
        desiredVotesRef.current[post.$id]
      )

      if (!nextAction) return post
      return applyVoteTransition({ ...post, ...confirmedVoteState }, nextAction)
    })

    confirmedVotesRef.current = nextConfirmedVotes
    localPostsRef.current = nextLocalPosts
    setVotablePosts(nextLocalPosts)
  }, [serverPosts])

  // ── Vòng lặp sync vote với server (retry tự động nếu desired thay đổi) ────────
  const syncPendingVote = async (postId) => {
    if (inFlightPostIdsRef.current.has(postId)) return
    inFlightPostIdsRef.current.add(postId)

    try {
      while (true) {
        const nextAction = getNextVoteAction(
          confirmedVotesRef.current[postId]?.userVote ?? null,
          desiredVotesRef.current[postId]
        )

        if (!nextAction) {
          delete desiredVotesRef.current[postId]
          break
        }

        // Tính state optimistic trước khi gọi API
        const optimisticState = applyVoteTransition(
          confirmedVotesRef.current[postId],
          nextAction
        )
        const serverPost = await votePost({ postId, action: nextAction })

        const nextConfirmedVoteState = {
          userVote: optimisticState.userVote,
          upVoteQty: serverPost.upVoteQty,
          downVoteQty: serverPost.downVoteQty
        }
        confirmedVotesRef.current[postId] = nextConfirmedVoteState

        // Chỉ cập nhật UI và xoá desired khi server đã bắt kịp ý muốn user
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
      // Rollback về confirmed state khi gặp lỗi
      const confirmedVoteState = confirmedVotesRef.current[postId]
      if (confirmedVoteState) {
        patchLocalPost(postId, (post) => ({
          ...post,
          ...confirmedVoteState
        }))
      }
      delete desiredVotesRef.current[postId]

      Toast.show({ type: 'error', text1: 'Error', text2: error.message })
    } finally {
      inFlightPostIdsRef.current.delete(postId)
    }

    // Nếu user vote thêm trong khi request đang bay → chạy lại ngay
    const stillPending = getNextVoteAction(
      confirmedVotesRef.current[postId]?.userVote ?? null,
      desiredVotesRef.current[postId]
    )
    if (stillPending) void syncPendingVote(postId)
  }

  // ── Xử lý vote từ UI ──────────────────────────────────────────────────────────
  const handleVotePost = (postId, action) => {
    const currentPost = localPostsRef.current.find(
      (post) => post?.$id === postId
    )
    if (!currentPost) return

    const nextPost = applyVoteTransition(currentPost, action)
    desiredVotesRef.current[postId] = nextPost.userVote

    // Optimistic update UI ngay lập tức
    patchLocalPost(postId, () => nextPost)

    if (!inFlightPostIdsRef.current.has(postId)) {
      void syncPendingVote(postId)
    }
  }

  return { votablePosts, handleVotePost }
}

export default usePostVote
