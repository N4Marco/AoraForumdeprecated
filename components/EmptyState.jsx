import { Text, View, Image } from 'react-native'
import { images } from '../constants'

const EmptyState = ({ title, subtitle }) => {
  return (
    <View className='justify-center items-center'>
      <Image
        source={images.empty}
        className='w-[270px] h-[215px]'
        resizeMode='contain'
      />
      <Text className='font-psemibold text-xl text-white'>{title}</Text>
      <Text className='text-sm text-center mt-2 font-pmedium text-gray-100'>
        {subtitle}
      </Text>
    </View>
  )
}

export default EmptyState
