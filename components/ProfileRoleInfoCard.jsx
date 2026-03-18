import { Animated, Pressable, Text, View } from 'react-native'

import useRoleInfoAnimation from '../hooks/useRoleInfoAnimation'

const ProfileRoleInfoCard = ({ role }) => {
  const {
    currentRoleInfo,
    roleInfoOpacity,
    roleInfoTranslateY,
    handleToggleRoleInfo,
    isRoleCustomer
  } = useRoleInfoAnimation(role)

  if (isRoleCustomer) {
    return <View className='flex-1 mx-3' />
  }

  return (
    <Pressable
      onPress={handleToggleRoleInfo}
      className='flex-1 mx-3 bg-black-100 border border-black-200 rounded-xl px-3 py-2 min-h-[44px] justify-center'
    >
      <Animated.View
        style={{
          opacity: roleInfoOpacity,
          transform: [{ translateY: roleInfoTranslateY }]
        }}
      >
        {currentRoleInfo.type === 'badge' ? (
          <View className='self-center bg-black-200 border border-secondary rounded-full px-3 py-1'>
            <Text className='text-xs text-secondary font-psemibold'>
              {currentRoleInfo.value}
            </Text>
          </View>
        ) : (
          <Text className='text-xs text-gray-100 text-center' numberOfLines={2}>
            {currentRoleInfo.value}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  )
}

export default ProfileRoleInfoCard
