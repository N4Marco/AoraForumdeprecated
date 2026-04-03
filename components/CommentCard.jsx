import { Image, Text, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { formatDateTime } from '../utils/datetime'
import images from '../constants/images'

/**
 * Renders a single comment with avatar, author info, vote counts, and content.
 *
 * @param {{ comment: import('react-native-appwrite').Models.Document }} props
 */
const CommentCard = ({ comment }) => {
  const { creator, $createdAt, upVoteQty, downVoteQty, content } = comment

  return (
    <View className='bg-black-100 border border-black-200 rounded-2xl p-3 mb-3'>
      {/* Row 1: avatar + name / time */}
      <View className='flex-row items-center'>
        <View className='w-12 h-12 border border-secondary rounded-xl overflow-hidden'>
          <Image
            source={creator?.avatar ? { uri: creator.avatar } : images.profile}
            className='w-full h-full'
            resizeMode='cover'
          />
        </View>

        <View className='ml-3 flex-1'>
          <Text className='text-white font-psemibold text-sm' numberOfLines={1}>
            {creator?.username ?? 'Unknown'}
          </Text>
          <Text className='text-gray-100 font-pregular text-xs mt-0.5'>
            {formatDateTime($createdAt)}
          </Text>
        </View>
      </View>

      {/* Row 2: vote buttons (left col) + content (right) */}
      <View className='flex-row mt-3'>
        {/* Vote column — fixed width matches avatar (w-12) */}
        <View className='w-12 gap-y-1.5'>
          {/* Upvote */}
          <TouchableOpacity
            className='flex-row items-center justify-center rounded-lg px-1 py-1 border border-black-200'
            activeOpacity={0.7}
          >
            <Ionicons name='arrow-up' size={12} color='#7B7B8B' />
            <Text className='text-xs text-gray-100 font-pregular ml-1'>
              {upVoteQty ?? 0}
            </Text>
          </TouchableOpacity>

          {/* Downvote */}
          <TouchableOpacity
            className='flex-row items-center justify-center rounded-lg px-1 py-1 border border-black-200'
            activeOpacity={0.7}
          >
            <Ionicons name='arrow-down' size={12} color='#7B7B8B' />
            <Text className='text-xs text-gray-100 font-pregular ml-1'>
              {downVoteQty ?? 0}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <Text className='ml-3 flex-1 text-sm text-white font-pregular leading-snug'>
          {content}
        </Text>
      </View>
    </View>
  )
}

export default CommentCard
