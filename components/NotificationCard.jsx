import { View, Text, Pressable, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { formatRelativeTime } from '../utils/datetime'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AVATAR_COLORS = [
  '#E05252', '#E07B52', '#D4A017', '#52A852',
  '#3DA8B8', '#5270E0', '#8C52E0', '#C052C0',
]

function avatarColorForName(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function buildNotificationText(notification) {
  const { type, systemType, actorUser, post } = notification
  const actor = actorUser?.username ?? 'Người dùng'
  const postTitle = post?.title ? `"${post.title}"` : 'một bài viết'

  if (type === 'follow_post') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actor}</Text>
          <Text className='font-pregular text-white'> đã đăng một bài viết mới</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'podcaster_post') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actor}</Text>
          <Text className='font-pregular text-white'> (Podcaster) đã chia sẻ nội dung mới</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  // system
  if (systemType === 'post_approved') {
    return {
      primary: <Text className='font-pregular text-white'>Bài viết của bạn đã được <Text className='font-psemibold text-green-400'>duyệt</Text></Text>,
      secondary: postTitle,
    }
  }

  if (systemType === 'post_rejected') {
    return {
      primary: <Text className='font-pregular text-white'>Bài viết của bạn đã bị <Text className='font-psemibold text-red-400'>từ chối</Text></Text>,
      secondary: notification.message ?? postTitle,
    }
  }

  return {
    primary: <Text className='font-pregular text-white'>Thông báo hệ thống</Text>,
    secondary: notification.message ?? '',
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ActorAvatar({ actorUser }) {
  if (!actorUser) return null

  const initial = (actorUser.username ?? '?')[0].toUpperCase()
  const bg = avatarColorForName(actorUser.username)

  if (actorUser.avatar) {
    return (
      <Image
        source={{ uri: actorUser.avatar }}
        className='w-11 h-11 rounded-full'
        resizeMode='cover'
      />
    )
  }

  return (
    <View
      className='w-11 h-11 rounded-full items-center justify-center'
      style={{ backgroundColor: bg }}
    >
      <Text className='text-white font-psemibold text-base'>{initial}</Text>
    </View>
  )
}

function SystemIcon({ systemType }) {
  if (systemType === 'post_approved') {
    return (
      <View className='w-11 h-11 rounded-full items-center justify-center bg-green-900'>
        <Ionicons name='checkmark-circle' size={24} color='#4ADE80' />
      </View>
    )
  }
  if (systemType === 'post_rejected') {
    return (
      <View className='w-11 h-11 rounded-full items-center justify-center bg-red-900'>
        <Ionicons name='close-circle' size={24} color='#F87171' />
      </View>
    )
  }
  return (
    <View className='w-11 h-11 rounded-full items-center justify-center bg-black-200'>
      <Ionicons name='notifications-outline' size={22} color='#CDCDE0' />
    </View>
  )
}

function PodcasterBadge() {
  return (
    <View className='self-start flex-row items-center gap-1 bg-secondary/20 rounded-full px-2 py-0.5 mb-1'>
      <Ionicons name='mic-outline' size={12} color='#FFA001' />
      <Text style={{ fontSize: 11, color: '#FFA001', fontFamily: 'Poppins-Medium' }}>
        Podcaster
      </Text>
    </View>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

const NotificationCard = ({ notification, onPress, onMarkRead }) => {
  const { type, systemType, actorUser, isRead, $createdAt } = notification
  const { primary, secondary } = buildNotificationText(notification)

  const handlePress = () => {
    if (!isRead && onMarkRead) onMarkRead(notification.$id)
    if (onPress) onPress(notification)
  }

  return (
    <Pressable
      onPress={handlePress}
      android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
      className={`flex-row items-start gap-3 px-4 py-4 border-b border-black-200 ${isRead ? 'bg-primary' : 'bg-black-100'}`}
    >
      {/* Unread accent bar */}
      {!isRead && (
        <View className='absolute left-0 top-0 bottom-0 w-[3px] bg-secondary rounded-r-full' />
      )}

      {/* Left: avatar or system icon */}
      <View className='mt-0.5'>
        {type === 'system' ? (
          <SystemIcon systemType={systemType} />
        ) : (
          <ActorAvatar actorUser={actorUser} />
        )}
      </View>

      {/* Center: content */}
      <View className='flex-1'>
        {type === 'podcaster_post' && <PodcasterBadge />}

        <Text className='text-white text-sm leading-5' numberOfLines={3}>
          {primary}
        </Text>

        {!!secondary && (
          <Text
            className='text-gray-100 text-xs mt-1 leading-4'
            numberOfLines={2}
          >
            {secondary}
          </Text>
        )}

        <Text className='text-gray-100 text-xs mt-1.5' style={{ opacity: 0.6 }}>
          {formatRelativeTime($createdAt)}
        </Text>
      </View>

      {/* Right: unread dot */}
      <View className='mt-1.5 w-5 items-center'>
        {!isRead && (
          <View className='w-2.5 h-2.5 rounded-full bg-secondary' />
        )}
      </View>
    </Pressable>
  )
}

export default NotificationCard
