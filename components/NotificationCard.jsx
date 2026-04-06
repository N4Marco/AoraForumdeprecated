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

function formatActorNames(lastActors, count, fallback = 'Người dùng') {
  const actors = Array.isArray(lastActors) && lastActors.length > 0 ? lastActors : null
  if (!actors) return fallback
  const rest = Math.max(0, (count ?? actors.length) - actors.length)
  if (rest === 0) {
    if (actors.length === 1) return actors[0]
    return `${actors.slice(0, -1).join(', ')} và ${actors[actors.length - 1]}`
  }
  return `${actors.join(', ')} và ${rest} người khác`
}

function buildNotificationText(notification) {
  const { type, actor, post, content, count, lastActors } = notification
  const actorName = formatActorNames(lastActors, count, actor?.username)
  const postTitle = post?.title ? `"${post.title}"` : 'một bài viết'

  if (type === 'FOLLOW_POST') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actorName}</Text>
          <Text className='font-pregular text-white'> đã đăng một bài viết mới</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'PODCASTER_POST') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actorName}</Text>
          <Text className='font-pregular text-white'> (Podcaster) đã chia sẻ nội dung mới</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'COMMENT_POST') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actorName}</Text>
          <Text className='font-pregular text-white'> đã bình luận bài viết của bạn</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'REPLY') {
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actorName}</Text>
          <Text className='font-pregular text-white'> đã trả lời comment của bạn</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'LIKE_POST' || type === 'LIKE_COMMENT') {
    const target = type === 'LIKE_POST' ? 'bài viết' : 'comment'
    return {
      primary: (
        <>
          <Text className='font-psemibold text-white'>{actorName}</Text>
          <Text className='font-pregular text-white'>{` đã thích ${target} của bạn`}</Text>
        </>
      ),
      secondary: postTitle,
    }
  }

  if (type === 'SYSTEM_POST_APPROVED') {
    return {
      primary: <Text className='font-pregular text-white'>Bài viết của bạn đã được <Text className='font-psemibold text-green-400'>duyệt</Text></Text>,
      secondary: content ?? '',
    }
  }

  if (type === 'SYSTEM_POST_REJECTED') {
    return {
      primary: <Text className='font-pregular text-white'>Bài viết của bạn đã bị <Text className='font-psemibold text-red-400'>từ chối</Text></Text>,
      secondary: content ?? '',
    }
  }

  if (type === 'SYSTEM_MAINTENANCE') {
    return {
      primary: <Text className='font-pregular text-white'>Thông báo <Text className='font-psemibold text-yellow-400'>bảo trì</Text> hệ thống</Text>,
      secondary: content ?? '',
    }
  }

  return {
    primary: <Text className='font-pregular text-white'>Thông báo hệ thống</Text>,
    secondary: content ?? '',
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ActorAvatar({ actor }) {
  if (!actor) return null

  const initial = (actor.username ?? '?')[0].toUpperCase()
  const bg = avatarColorForName(actor.username)

  if (actor.avatar) {
    return (
      <Image
        source={{ uri: actor.avatar }}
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

function SystemIcon({ type }) {
  if (type === 'SYSTEM_POST_APPROVED') {
    return (
      <View className='w-11 h-11 rounded-full items-center justify-center bg-green-900'>
        <Ionicons name='checkmark-circle' size={24} color='#4ADE80' />
      </View>
    )
  }
  if (type === 'SYSTEM_POST_REJECTED') {
    return (
      <View className='w-11 h-11 rounded-full items-center justify-center bg-red-900'>
        <Ionicons name='close-circle' size={24} color='#F87171' />
      </View>
    )
  }
  if (type === 'SYSTEM_MAINTENANCE') {
    return (
      <View className='w-11 h-11 rounded-full items-center justify-center bg-yellow-900'>
        <Ionicons name='construct-outline' size={22} color='#FACC15' />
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
  const { type, actor, isRead, $createdAt } = notification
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
        {type?.startsWith('SYSTEM_') ? (
          <SystemIcon type={type} />
        ) : (
          <ActorAvatar actor={actor} />
        )}
      </View>

      {/* Center: content */}
      <View className='flex-1'>
        {type === 'PODCASTER_POST' && <PodcasterBadge />}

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
