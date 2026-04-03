import {
  Animated,
  Image,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { VideoView, useVideoPlayer } from 'expo-video'
import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'

import { getContentRawBlocks } from '../utils/contentRaw'
import { formatDate } from '../utils/datetime'
import useBottomSheetMotion from '../hooks/useBottomSheetMotion'
import {
  getFilePreviewUrl,
  getPostMediaViewUrl
} from '../services/post.service'

const TEXT_BLOCK_TYPES = new Set(['paragraph'])
const MEDIA_BLOCK_TYPES = new Set(['image', 'video'])
const VOTE_BUTTON_COOLDOWN_MS = 400

const getTextFromBlock = (block = {}) => {
  if (!TEXT_BLOCK_TYPES.has(block?.type)) return ''
  if (!Array.isArray(block.content)) return ''
  return block.content
    .map((segment) => (typeof segment?.text === 'string' ? segment.text : ''))
    .join('')
}

const buildRenderableBlocks = (post = {}) => {
  const blocks = getContentRawBlocks(post.contentRaw)
  const mediaUrls = Array.isArray(post?.medias) ? post.medias : []

  let mediaIndex = 0
  return blocks
    .map((block, index) => {
      if (TEXT_BLOCK_TYPES.has(block?.type)) {
        const text = getTextFromBlock(block)

        return {
          key: `text-${index}`,
          type: 'paragraph',
          text
        }
      }

      if (MEDIA_BLOCK_TYPES.has(block?.type)) {
        const getUrl =
          block.type === 'video' ? getPostMediaViewUrl : getFilePreviewUrl
        const url = block.fileId
          ? getUrl(block.fileId)
          : (mediaUrls[mediaIndex] ?? null)
        mediaIndex += 1

        return {
          key: `media-${index}`,
          type: block.type,
          url
        }
      }

      return null
    })
    .filter(Boolean)
}

const InlineVideoBlock = ({ url }) => {
  const player = useVideoPlayer(url)

  useEffect(() => {
    if (url) {
      player.pause()
      player.currentTime = 0
    }
  }, [player, url])

  return (
    <View className='relative w-full aspect-video rounded-xl mt-2 overflow-hidden bg-black-200 border border-black-200'>
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        fullscreenOptions={{ enable: true }}
        contentFit='contain'
        surfaceType='textureView'
        allowsPictureInPicture
      />
    </View>
  )
}

const InlineImageBlock = ({ url }) => {
  const [isViewerVisible, setIsViewerVisible] = useState(false)

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.85}
        className='w-full aspect-square rounded-xl mt-2 overflow-hidden bg-black-200 border border-black-200'
        onPress={() => setIsViewerVisible(true)}
      >
        <Image
          source={{ uri: url }}
          className='w-full h-full'
          resizeMode='cover'
        />
      </TouchableOpacity>

      <Modal
        visible={isViewerVisible}
        transparent
        animationType='fade'
        onRequestClose={() => setIsViewerVisible(false)}
      >
        <View className='flex-1 justify-center items-center px-5'>
          <Pressable
            className='absolute inset-0 bg-black/90'
            onPress={() => setIsViewerVisible(false)}
          />
          <View className='w-full items-center'>
            <Image
              source={{ uri: url }}
              className='w-full h-80'
              resizeMode='contain'
            />
            <Text className='text-gray-100 text-xs mt-4 text-center'>
              Tap outside the image to close
            </Text>
          </View>
        </View>
      </Modal>
    </>
  )
}

const PostCard = ({
  post,
  showStatus = false,
  showOptions = false,
  showVote = false,
  showComment = false,
  onDeletePost,
  isDeleting = false,
  isDeleteDisabled = false,
  onVotePost,
  isVoting = false
}) => {
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] = useState(false)
  const [isVoteCoolingDown, setIsVoteCoolingDown] = useState(false)
  const voteCooldownRef = useRef(false)
  const voteCooldownTimeoutRef = useRef(null)
  const {
    mounted: isActionSheetMounted,
    translateY: actionSheetTranslateY,
    backdropOpacity: actionSheetBackdropOpacity,
    open: openActionSheet,
    close: closeActionSheet
  } = useBottomSheetMotion()

  const renderableBlocks = useMemo(() => buildRenderableBlocks(post), [post])
  const isVoteDisabled = isVoting || isVoteCoolingDown

  useEffect(() => {
    return () => {
      if (voteCooldownTimeoutRef.current) {
        clearTimeout(voteCooldownTimeoutRef.current)
      }
      voteCooldownRef.current = false
    }
  }, [])

  const closeAllDeleteModals = () => {
    setIsDeleteConfirmVisible(false)
    closeActionSheet()
  }

  const handleConfirmDelete = async () => {
    setIsDeleteConfirmVisible(false)
    if (typeof onDeletePost === 'function') {
      await onDeletePost(post?.$id)
    }
  }

  const startVoteCooldown = () => {
    if (voteCooldownTimeoutRef.current) {
      clearTimeout(voteCooldownTimeoutRef.current)
    }

    voteCooldownRef.current = true
    setIsVoteCoolingDown(true)

    voteCooldownTimeoutRef.current = setTimeout(() => {
      voteCooldownTimeoutRef.current = null
      voteCooldownRef.current = false
      setIsVoteCoolingDown(false)
    }, VOTE_BUTTON_COOLDOWN_MS)
  }

  const handleVote = async (action) => {
    startVoteCooldown()
    await onVotePost(post.$id, action)
  }

  return (
    <View className='mb-6'>
      <View className='bg-black-100 rounded-2xl p-6 border border-black-200'>
        <View className='flex-row items-center'>
          <View className='w-10 h-10 rounded-lg border border-secondary justify-center items-center p-0.5'>
            {post.creator?.avatar ? (
              <Image
                source={{ uri: post.creator.avatar }}
                className='w-full h-full rounded-lg'
                resizeMode='cover'
              />
            ) : (
              <View className='w-full h-full rounded-lg bg-black-200' />
            )}
          </View>
          <View className='ml-3 flex-1'>
            <Text
              className='text-white font-psemibold text-sm'
              numberOfLines={1}
            >
              {post.creator?.username}
            </Text>
            <Text
              className='text-xs text-gray-100 font-pregular'
              numberOfLines={1}
            >
              {formatDate(post.$createdAt)}
            </Text>
          </View>
          <View className='flex-row items-center'>
            {post.topic?.name ? (
              <View className='px-2.5 py-1 rounded-full bg-black-200 border border-black-200'>
                <Text className='text-[10px] text-gray-100 font-pmedium'>
                  {post.topic.name}
                </Text>
              </View>
            ) : null}

            {showStatus && (
              <View
                className={`px-2.5 py-1 rounded-full border border-white ml-2
                ${post.status === 'PENDING' ? 'bg-orange-400' : post.status === 'PUBLISHED' ? 'bg-green-500' : ''}`}
              >
                <Text className='text-[10px] text-white font-pmedium'>
                  {post.status}
                </Text>
              </View>
            )}

            {showOptions ? (
              <TouchableOpacity
                className='w-8 h-8 items-center justify-center ml-2'
                activeOpacity={0.7}
                onPress={openActionSheet}
                disabled={isDeleting || isDeleteDisabled}
              >
                <Ionicons
                  name='ellipsis-horizontal'
                  size={18}
                  color='#CDCDE0'
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <Text
          className='text-white font-psemibold text-base mt-3'
          numberOfLines={2}
        >
          {post.title}
        </Text>
        {renderableBlocks.map((block, index) => {
          if (block.type === 'paragraph') {
            return (
              <Text
                key={block.key}
                className={`text-xs text-gray-100 font-pregular ${index === 0 ? 'mt-1' : 'mt-2'}`}
              >
                {block.text}
              </Text>
            )
          }

          if (block.type === 'image') {
            return <InlineImageBlock key={block.key} url={block.url} />
          }

          if (block.type === 'video') {
            return <InlineVideoBlock key={block.key} url={block.url} />
          }

          return null
        })}

        {showVote && (
          <View className='flex-row items-center justify-between mt-4 pt-3 border-t border-black-200'>
            <TouchableOpacity
              className={`flex-row items-center rounded-lg px-3 py-2 border ${
                isVoteDisabled
                  ? 'opacity-50 border-black-200'
                  : post.userVote === 'upVote'
                    ? 'border-green-500'
                    : 'border-black-200'
              }`}
              activeOpacity={0.7}
              onPress={() => handleVote('upVote')}
              disabled={isVoteDisabled || typeof onVotePost !== 'function'}
            >
              <Ionicons
                name='arrow-up'
                size={14}
                color={
                  post.userVote === 'upVote' && !isVoteDisabled
                    ? '#4ADE80'
                    : '#7B7B8B'
                }
              />
              <Text className='text-xs text-gray-100 font-pregular ml-2'>
                <Text
                  className={`font-psemibold ${
                    post.userVote === 'upVote' && !isVoteDisabled
                      ? 'text-green-400'
                      : 'text-white'
                  }`}
                >
                  {post.upVoteQty}
                </Text>
                {' upvote'}
              </Text>
            </TouchableOpacity>

            {showComment && (
              <TouchableOpacity
                className='flex-row items-center rounded-lg px-3 py-2 border border-black-200'
                activeOpacity={0.7}
                onPress={() =>
                  router.push({
                    pathname: '/comments/[postId]',
                    params: { postId: post.$id, post: JSON.stringify(post) }
                  })
                }
              >
                <Ionicons name='chatbubble-outline' size={14} color='#7B7B8B' />
                <Text className='text-xs text-gray-100 font-pregular ml-2'>comment</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className={`flex-row items-center rounded-lg px-3 py-2 border ${
                isVoteDisabled
                  ? 'opacity-50 border-black-200'
                  : post.userVote === 'downVote'
                    ? 'border-red-400'
                    : 'border-black-200'
              }`}
              activeOpacity={0.7}
              onPress={() => handleVote('downVote')}
              disabled={isVoteDisabled}
            >
              <Ionicons
                name='arrow-down'
                size={14}
                color={
                  post.userVote === 'downVote' && !isVoteDisabled
                    ? '#F87171'
                    : '#7B7B8B'
                }
              />
              <Text className='text-xs text-gray-100 font-pregular ml-2'>
                <Text
                  className={`font-psemibold ${
                    post.userVote === 'downVote' && !isVoteDisabled
                      ? 'text-red-400'
                      : 'text-white'
                  }`}
                >
                  {post.downVoteQty}
                </Text>
                {' downvote'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal
        visible={isActionSheetMounted}
        transparent
        animationType='none'
        onRequestClose={() => closeActionSheet()}
      >
        <View className='flex-1 justify-end'>
          <Pressable
            className='absolute inset-0'
            onPress={() => closeActionSheet()}
          >
            <Animated.View
              style={{
                flex: 1,
                backgroundColor: '#000000',
                opacity: actionSheetBackdropOpacity
              }}
            />
          </Pressable>

          <Animated.View
            className='bg-primary rounded-t-3xl px-4 pt-5 pb-8 border-t border-black-200'
            style={{ transform: [{ translateY: actionSheetTranslateY }] }}
          >
            <View className='items-center mb-4'>
              <View className='w-10 h-1.5 rounded-full bg-black-200' />
            </View>

            <TouchableOpacity
              className='w-full flex-row items-center bg-black-100 border border-black-200 rounded-xl px-4 py-4'
              activeOpacity={0.7}
              onPress={() => {
                closeActionSheet(() => {
                  setIsDeleteConfirmVisible(true)
                })
              }}
              disabled={isDeleting || isDeleteDisabled}
            >
              <Ionicons name='trash-outline' size={18} color='#FF7B7B' />
              <Text className='text-[#FF7B7B] font-psemibold text-base ml-3'>
                Xóa bài viết
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={isDeleteConfirmVisible}
        transparent
        animationType='fade'
        onRequestClose={closeAllDeleteModals}
      >
        <View className='flex-1 justify-center items-center px-5'>
          <Pressable
            className='absolute inset-0 bg-black/70'
            onPress={closeAllDeleteModals}
          />
          <View className='w-full bg-black-100 border border-black-200 rounded-2xl p-5'>
            <Text className='text-white font-psemibold text-lg'>
              Xóa bài viết?
            </Text>
            <Text className='text-gray-100 text-sm mt-2'>
              Bạn có chắc muốn xóa bài viết này không?
            </Text>

            <View className='flex-row mt-5'>
              <TouchableOpacity
                className='flex-1 min-h-[50px] rounded-xl border border-black-200 items-center justify-center mr-2'
                activeOpacity={0.7}
                onPress={closeAllDeleteModals}
                disabled={isDeleting || isDeleteDisabled}
              >
                <Text className='text-gray-100 font-pmedium'>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 min-h-[50px] rounded-xl items-center justify-center ml-2 ${isDeleting ? 'bg-red-400/70' : 'bg-red-500'}`}
                activeOpacity={0.7}
                onPress={handleConfirmDelete}
                disabled={isDeleting || isDeleteDisabled}
              >
                <Text className='text-white font-psemibold'>
                  {isDeleting ? 'Đang xóa...' : 'Xóa'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

export default PostCard
