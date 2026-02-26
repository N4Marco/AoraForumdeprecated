import { Text, View, Image, TouchableOpacity } from 'react-native'
import { useEffect, useState } from 'react'
import { icons, images } from '../constants'
import { VideoView, useVideoPlayer } from 'expo-video'
import { formatDate } from '../utils/datetime'

const getMediaExtension = (url = '') => {
  if (typeof url !== 'string') return ''
  const sanitized = url.split('?')[0]
  const dotIndex = sanitized.lastIndexOf('.')
  if (dotIndex < 0) return ''
  return sanitized.slice(dotIndex + 1).toLowerCase()
}

const isVideoMediaUrl = (url = '') => getMediaExtension(url) === 'mp4'

const getContentPreview = (contentRaw = '') => {
  if (
    contentRaw &&
    typeof contentRaw === 'object' &&
    !Array.isArray(contentRaw) &&
    Array.isArray(contentRaw.blocks)
  ) {
    return contentRaw.blocks
      .map((block) => {
        if (block?.type !== 'paragraph' || !Array.isArray(block.content)) {
          return ''
        }
        return block.content
          .map((segment) =>
            typeof segment?.text === 'string' ? segment.text : ''
          )
          .join('')
      })
      .filter(Boolean)
      .join('\n')
  }

  return typeof contentRaw === 'string' ? contentRaw : ''
}

const PostCard = ({ post }) => {
  const {
    title,
    contentRaw,
    medias,
    upVoteQty,
    downVoteQty,
    $createdAt,
    creator
  } = post ?? {}
  const mediaList = Array.isArray(medias) && medias.length > 0 ? medias : []
  const primaryMediaUrl = mediaList[0] ?? post?.video ?? post?.image ?? null
  const video = isVideoMediaUrl(primaryMediaUrl ?? '') ? primaryMediaUrl : null
  const image = video ? null : primaryMediaUrl
  const thumbnail =
    post?.thumbnail ??
    mediaList.find((media) => !isVideoMediaUrl(media)) ??
    post?.image ??
    null
  const username = creator?.username ?? creator?.name ?? 'Unknown'
  const avatar = creator?.avatar
  const [play, setPlay] = useState(false)
  const player = useVideoPlayer(video ?? null)
  const createdLabel = formatDate($createdAt)
  const avatarSource = avatar ? { uri: avatar } : images.profile
  const videoPreview = thumbnail ?? image
  const contentPreview = getContentPreview(contentRaw)
  const voteScore =
    Number(upVoteQty ?? post?.voteQty ?? 0) - Number(downVoteQty ?? 0)

  useEffect(() => {
    if (!video) return undefined
    const subscription = player.addListener('playToEnd', () => {
      setPlay(false)
    })

    return () => subscription.remove()
  }, [player, video])

  useEffect(() => {
    if (!video) return
    if (play) {
      player.play()
      return
    }
    player.pause()
    player.currentTime = 0
  }, [play, player, video])

  return (
    <View className='px-4 mb-6'>
      <View className='bg-black-100 rounded-2xl p-4 border border-black-200'>
        <View className='flex-row items-center justify-between'>
          <View className='flex-row items-center flex-1'>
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
          </View>
          <Image source={icons.menu} className='w-5 h-5' resizeMode='contain' />
        </View>

        <View className='mt-3'>
          <Text
            className='text-white font-psemibold text-base'
            numberOfLines={2}
          >
            {title}
          </Text>
          {contentPreview ? (
            <Text
              className='text-xs text-gray-100 font-pregular mt-1'
              numberOfLines={3}
            >
              {contentPreview}
            </Text>
          ) : null}
        </View>

        {image ? (
          <Image
            source={{ uri: image }}
            className='w-full h-48 rounded-xl mt-4'
            resizeMode='cover'
          />
        ) : null}

        {video ? (
          play ? (
            <VideoView
              player={player}
              className='w-full h-56 rounded-xl mt-4'
              contentFit='contain'
              nativeControls
            />
          ) : (
            <TouchableOpacity
              className='w-full h-56 rounded-xl mt-4 relative justify-center items-center overflow-hidden bg-black-200'
              activeOpacity={0.7}
              onPress={() => setPlay(true)}
            >
              {videoPreview ? (
                <Image
                  source={{ uri: videoPreview }}
                  className='w-full h-56 rounded-xl'
                  resizeMode='cover'
                />
              ) : null}
              <Image
                source={icons.play}
                className='w-12 h-12 absolute'
                resizeMode='contain'
              />
            </TouchableOpacity>
          )
        ) : null}

        <View className='flex-row items-center justify-between mt-4'>
          <Text className='text-xs text-gray-100 font-pregular'>Votes</Text>
          <Text className='text-sm text-white font-psemibold'>{voteScore}</Text>
        </View>
      </View>
    </View>
  )
}

export default PostCard
