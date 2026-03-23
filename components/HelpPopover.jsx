import { Pressable, StyleSheet, Text, View } from 'react-native'

const HelpPopover = ({
  visible = false,
  message = '',
  onToggle,
  disabled = false
}) => {
  return (
    <View className='relative items-end'>
      {visible && message ? (
        <View pointerEvents='none' style={styles.popoverWrapper}>
          <View className='rounded-2xl border border-black-200 bg-primary px-3 py-2.5'>
            <Text className='text-xs text-gray-100 leading-5'>{message}</Text>
          </View>
          <View
            className='absolute border-r border-b border-black-200 bg-primary'
            style={styles.arrow}
          />
        </View>
      ) : null}

      <Pressable
        accessibilityRole='button'
        className={`px-5 py-2.5 items-center justify-center rounded-2xl border ${
          visible
            ? 'border-secondary bg-primary'
            : 'border-black-200 bg-primary'
        } ${disabled ? 'opacity-60' : ''}`}
        disabled={disabled}
        hitSlop={8}
        onPress={onToggle}
      >
        <Text
          className={`text-lg font-pbold ${
            visible ? 'text-secondary' : 'text-gray-100'
          }`}
        >
          ?
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  popoverWrapper: {
    position: 'absolute',
    right: 0,
    bottom: 58,
    width: 240,
    zIndex: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10
  },
  arrow: {
    width: 12,
    height: 12,
    right: 18,
    bottom: -6,
    transform: [{ rotate: '45deg' }]
  }
})

export default HelpPopover
