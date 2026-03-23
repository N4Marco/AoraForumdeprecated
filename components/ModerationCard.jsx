import { Image, Pressable, Text, View } from 'react-native'
import { formatDateTime } from '../utils/datetime'
import { parseContentRaw } from '../utils/contentRaw'
import useAppwrite from '../lib/useAppwrite'
import { getFilePreviewUrl } from '../services/post.service'

const ModerationCard = ({ item, onPress }) => {
  const title = item.title || 'Untitled post'
  const date = formatDateTime(item.$createdAt) || 'Unknown date'
  const firstImageId =
    parseContentRaw(item.contentRaw).blocks.find(
      (block) => block.type === 'image'
    )?.fileId ?? null
  const { data: firstImageUrl } = useAppwrite(() =>
    getFilePreviewUrl(firstImageId)
  )

  return (
    <Pressable
      onPress={() => onPress?.(item)}
      className='bg-black-100 border border-black-200 rounded-2xl p-4 my-2'
    >
      <View className='flex-row items-center'>
        {firstImageUrl ? (
          <Image
            source={{ uri: firstImageUrl }}
            className='w-16 h-16 rounded-lg'
            resizeMode='cover'
          />
        ) : (
          <View className='w-16 h-16 rounded-lg bg-black-200' />
        )}
        <View className='flex-1 ml-4'>
          <Text
            className='text-white font-psemibold text-base'
            numberOfLines={1}
            ellipsizeMode='tail'
          >
            {title}
          </Text>
          <Text
            className='text-xs text-gray-200 mt-2'
            numberOfLines={1}
            ellipsizeMode='tail'
          >
            <Text className='font-pbold text-secondary'>Upload time:</Text>{' '}
            <Text>{date}</Text>
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

export default ModerationCard
