import {
  FlatList,
  Image,
  ImageBackground,
  TouchableOpacity
} from 'react-native'
import { useEffect, useState } from 'react'
import * as Animatable from 'react-native-animatable'

import { icons, images } from '../constants'
import { VideoView, useVideoPlayer } from 'expo-video'

const zoomIn = {
  0: {
    scale: 0.9
  },
  1: {
    scale: 1
  }
}

const zoomOut = {
  0: {
    scale: 1
  },
  1: {
    scale: 0.9
  }
}

const getMediaExtension = (url = '') => {
  if (typeof url !== 'string') return ''
  const sanitized = url.split('?')[0]
  const dotIndex = sanitized.lastIndexOf('.')
  if (dotIndex < 0) return ''
  return sanitized.slice(dotIndex + 1).toLowerCase()
}

const isVideoMediaUrl = (url = '') => getMediaExtension(url) === 'mp4'

const TrendingItem = ({ activeItem, item }) => {
  const medias = Array.isArray(item?.medias) ? item.medias : []
  const primaryMedia = medias[0] ?? item?.video ?? item?.thumbnail ?? null
  const videoUrl = isVideoMediaUrl(primaryMedia) ? primaryMedia : null
  const thumbnailUrl =
    item?.thumbnail ??
    medias.find((media) => !isVideoMediaUrl(media)) ??
    (videoUrl ? null : primaryMedia)

  const [trendingPlay, setTrendingPlay] = useState(false)
  const player = useVideoPlayer(videoUrl)

  useEffect(() => {
    if (!videoUrl) return undefined
    const subscription = player.addListener('playToEnd', () => {
      setTrendingPlay(false)
    })

    return () => subscription.remove()
  }, [player, videoUrl])

  useEffect(() => {
    if (!videoUrl) return
    if (!trendingPlay) {
      player.pause()
      player.currentTime = 0
    }
  }, [trendingPlay, player, videoUrl])

  return (
    <Animatable.View
      className='h-full'
      animation={activeItem === item.$id ? zoomIn : zoomOut}
      duration={500}
    >
      {trendingPlay && videoUrl ? (
        <VideoView
          player={player}
          className='w-52 h-80 rounded-[35px] my-6 mx-2 bg-white/10'
          contentFit='contain'
          nativeControls
        />
      ) : (
        <TouchableOpacity
          className='relative justify-center items-center'
          activeOpacity={0.7}
          onPress={() => {
            if (videoUrl) setTrendingPlay(true)
          }}
        >
          <ImageBackground
            source={thumbnailUrl ? { uri: thumbnailUrl } : images.thumbnail}
            className='w-52 h-80 rounded-[35px] my-6 mx-2 overflow-hidden shadow-lg shadow-black/40'
            resizeMode='cover'
          />

          {videoUrl ? (
            <Image
              source={icons.play}
              className='w-12 h-12 absolute'
              resizeMode='contain'
            />
          ) : null}
        </TouchableOpacity>
      )}
    </Animatable.View>
  )
}

const Trending = ({ posts }) => {
  const [activeItem, setActiveItem] = useState(posts?.[0]?.$id)

  const viewableItemsChanged = ({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setActiveItem(viewableItems[0].key)
    }
  }

  return (
    <FlatList
      data={posts}
      horizontal
      keyExtractor={(item) => item.$id}
      renderItem={({ item }) => (
        <TrendingItem activeItem={activeItem} item={item} />
      )}
      onViewableItemsChanged={viewableItemsChanged}
      viewabilityConfig={{
        itemVisiblePercentThreshold: 70
      }}
      contentOffset={{ x: 135 }}
    />
  )
}

export default Trending
