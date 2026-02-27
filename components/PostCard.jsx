import { Image, Text, TouchableOpacity, View } from 'react-native'
import { useEffect, useMemo, useState } from 'react'
import { VideoView, useVideoPlayer } from 'expo-video'

import { icons, images } from '../constants'
import { formatDate } from '../utils/datetime'

const TEXT_BLOCK_TYPES = new Set(['paragraph', 'quote', 'code'])
const MEDIA_BLOCK_TYPES = new Set(['image', 'video'])

const getMediaExtension = (url = '') => {
  if (typeof url !== 'string') return ''
  const sanitized = url.split('?')[0]
  const dotIndex = sanitized.lastIndexOf('.')
  if (dotIndex < 0) return ''
  return sanitized.slice(dotIndex + 1).toLowerCase()
}

const isVideoMediaUrl = (url = '') => {
  const extension = getMediaExtension(url)
  return ['mp4', 'mov', 'm4v', 'webm'].includes(extension)
}

const normalizeMediaUrl = (media) => {
  if (typeof media === 'string') return media
  if (typeof media?.url === 'string') return media.url
  if (typeof media?.uri === 'string') return media.uri
  return ''
}

const normalizeContentBlocks = (contentRaw = '') => {
  if (
    contentRaw &&
    typeof contentRaw === 'object' &&
    !Array.isArray(contentRaw) &&
    Array.isArray(contentRaw.blocks)
  ) {
    return contentRaw.blocks
  }
  return []
}

const getTextFromBlock = (block = {}) => {
  if (!TEXT_BLOCK_TYPES.has(block?.type)) return ''
  if (!Array.isArray(block.content)) return ''
  return block.content
    .map((segment) => (typeof segment?.text === 'string' ? segment.text : ''))
    .join('')
}

const getContentPreview = (contentRaw = '', maxLength = 220) => {
  const text = normalizeContentBlocks(contentRaw)
    .map((block) => getTextFromBlock(block))
    .filter(Boolean)
    .join('\n')
    .trim()

  if (!text) return ''
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}...`
}

const getMediaEntries = (post = {}) => {
  const blocks = normalizeContentBlocks(post.contentRaw)
  const mediaBlocks = blocks.filter((block) =>
    MEDIA_BLOCK_TYPES.has(block?.type)
  )
  const mediaUrls = (Array.isArray(post?.medias) ? post.medias : [])
    .map((media) => normalizeMediaUrl(media))
    .filter(Boolean)

  let mediaIndex = 0
  const entriesFromBlocks = mediaBlocks.map((block) => {
    const url = mediaUrls[mediaIndex] || ''
    mediaIndex += 1
    return {
      type: block.type,
      fileId: block.fileId || '',
      url
    }
  })

  const mappedEntries = entriesFromBlocks.filter((entry) => entry.url)
  if (mappedEntries.length > 0) return mappedEntries

  const fallbackFromMedias = mediaUrls.map((url) => ({
    type: isVideoMediaUrl(url) ? 'video' : 'image',
    fileId: '',
    url
  }))
  if (fallbackFromMedias.length > 0) return fallbackFromMedias

  if (typeof post?.video === 'string' && post.video) {
    return [{ type: 'video', fileId: '', url: post.video }]
  }
  if (typeof post?.image === 'string' && post.image) {
    return [{ type: 'image', fileId: '', url: post.image }]
  }
  if (typeof post?.thumbnail === 'string' && post.thumbnail) {
    return [{ type: 'image', fileId: '', url: post.thumbnail }]
  }

  return []
}

const getTextBlockCount = (contentRaw = '') =>
  normalizeContentBlocks(contentRaw).filter((block) =>
    TEXT_BLOCK_TYPES.has(block?.type)
  ).length

const PostCard = ({ post }) => {
  const title = post?.title || 'Untitled post'
  const contentRaw = post?.contentRaw
  const creator = post?.creator || {}
  const topic = post?.topic || {}
  const username = creator?.username ?? creator?.name ?? 'Unknown'
  const avatar = creator?.avatar
  const topicName = typeof topic?.name === 'string' ? topic.name : ''
  const createdLabel = formatDate(post?.$createdAt)
  const avatarSource = avatar ? { uri: avatar } : images.profile

  const contentPreview = useMemo(
    () => getContentPreview(contentRaw),
    [contentRaw]
  )
  const textBlocksQty = useMemo(
    () => getTextBlockCount(contentRaw),
    [contentRaw]
  )
  const mediaEntries = useMemo(() => getMediaEntries(post), [post])
  const primaryMedia = mediaEntries[0] || null
  const isPrimaryVideo = primaryMedia?.type === 'video'
  const mediaQty = mediaEntries.length

  const voteScore =
    Number(post?.upVoteQty ?? post?.voteQty ?? 0) -
    Number(post?.downVoteQty ?? 0)

  const [play, setPlay] = useState(false)
  const player = useVideoPlayer(
    isPrimaryVideo ? (primaryMedia?.url ?? null) : null
  )

  useEffect(() => {
    if (!isPrimaryVideo) return undefined
    const subscription = player.addListener('playToEnd', () => {
      setPlay(false)
    })

    return () => subscription.remove()
  }, [isPrimaryVideo, player])

  useEffect(() => {
    if (!isPrimaryVideo) return
    if (play) {
      player.play()
      return
    }
    player.pause()
    player.currentTime = 0
  }, [isPrimaryVideo, play, player])

  return (
    <View className='px-4 mb-6'>
      <View className='bg-black-100 rounded-2xl p-4 border border-black-200'>
        <View className='flex-row items-center'>
          <View className='w-10 h-10 rounded-lg border border-secondary justify-center items-center p-0.5'>
            <Image
              source={avatarSource}
              className='w-full h-full rounded-lg'
              resizeMode='cover'
            />
          </View>
          <View className='ml-3 flex-1'>
            <Text
              className='text-white font-psemibold text-sm'
              numberOfLines={1}
            >
              {username}
            </Text>
            <Text
              className='text-xs text-gray-100 font-pregular'
              numberOfLines={1}
            >
              {createdLabel}
            </Text>
          </View>
          {topicName ? (
            <View className='px-2.5 py-1 rounded-full bg-black-200 border border-black-200'>
              <Text className='text-[10px] text-gray-100 font-pmedium'>
                {topicName}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          className='text-white font-psemibold text-base mt-3'
          numberOfLines={2}
        >
          {title}
        </Text>
        {contentPreview ? (
          <Text
            className='text-xs text-gray-100 font-pregular mt-1'
            numberOfLines={4}
          >
            {contentPreview}
          </Text>
        ) : null}

        {primaryMedia?.url ? (
          isPrimaryVideo ? (
            play ? (
              <VideoView
                player={player}
                className='w-full h-56 rounded-xl mt-4'
                contentFit='contain'
                nativeControls
              />
            ) : (
              <TouchableOpacity
                className='w-full h-56 rounded-xl mt-4 relative justify-center items-center overflow-hidden bg-black-200 border border-black-200'
                activeOpacity={0.7}
                onPress={() => setPlay(true)}
              >
                <Text className='text-white font-psemibold text-sm'>Video</Text>
                <Image
                  source={icons.play}
                  className='w-12 h-12 absolute'
                  resizeMode='contain'
                />
              </TouchableOpacity>
            )
          ) : (
            <Image
              source={{ uri: primaryMedia.url }}
              className='w-full h-56 rounded-xl mt-4'
              resizeMode='cover'
            />
          )
        ) : null}

        <View className='flex-row items-center justify-between mt-4 pt-3 border-t border-black-200'>
          <Text className='text-xs text-gray-100 font-pregular'>
            Votes:{' '}
            <Text className='text-white font-psemibold'>{voteScore}</Text>
          </Text>
          <Text className='text-xs text-gray-100 font-pregular'>
            {textBlocksQty} blocks | {mediaQty} media
          </Text>
        </View>
      </View>
    </View>
  )
}

export default PostCard
