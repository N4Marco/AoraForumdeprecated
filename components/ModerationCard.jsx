import { Image, Pressable, Text, View } from 'react-native'

const ModerationCard = ({ item, onPress }) => {
  const title = item?.title || 'Untitled post'
  const prompt = item?.prompt || 'No prompt'

  return (
    <Pressable
      onPress={() => onPress?.(item)}
      className='bg-black-100 border border-black-200 rounded-2xl p-4 mb-4'
    >
      <View className='flex-row items-center'>
        {item?.thumbnail ? (
          <Image
            source={{ uri: item.thumbnail }}
            className='w-24 h-16 rounded-lg'
            resizeMode='cover'
          />
        ) : (
          <View className='w-24 h-16 rounded-lg bg-black-200' />
        )}
        <View className='flex-1 ml-3'>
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
            {prompt}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

export default ModerationCard
