import { Animated, Modal, Pressable, View } from 'react-native'

const AnimatedBottomSheetModal = ({
  visible,
  onRequestClose,
  onBackdropPress,
  backdropOpacity,
  sheetTranslateY,
  children,
  contentClassName = 'bg-primary rounded-t-3xl px-4 pt-5 pb-8'
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType='none'
      onRequestClose={onRequestClose}
    >
      <View className='flex-1 justify-end'>
        <Pressable
          className='absolute inset-0'
          onPress={onBackdropPress ?? onRequestClose}
        >
          <Animated.View
            style={{
              flex: 1,
              backgroundColor: '#000000',
              opacity: backdropOpacity
            }}
          />
        </Pressable>

        <Animated.View
          className={contentClassName}
          style={{ transform: [{ translateY: sheetTranslateY }] }}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  )
}

export default AnimatedBottomSheetModal
