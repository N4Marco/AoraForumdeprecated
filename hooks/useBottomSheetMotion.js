import { Animated } from 'react-native'
import { useRef, useState } from 'react'

const useBottomSheetMotion = ({
  initialOffset = 260,
  openDuration = 220,
  closeDuration = 190,
  backdropMaxOpacity = 0.7
} = {}) => {
  const [mounted, setMounted] = useState(false)
  const translateY = useRef(new Animated.Value(initialOffset)).current
  const backdropOpacity = useRef(new Animated.Value(0)).current

  const open = () => {
    if (mounted) return

    setMounted(true)
    translateY.setValue(initialOffset)
    backdropOpacity.setValue(0)

    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: openDuration,
          useNativeDriver: true
        }),
        Animated.timing(backdropOpacity, {
          toValue: backdropMaxOpacity,
          duration: openDuration,
          useNativeDriver: true
        })
      ]).start()
    })
  }

  const close = (onClosed) => {
    if (!mounted) {
      if (typeof onClosed === 'function') onClosed()
      return
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: initialOffset,
        duration: closeDuration,
        useNativeDriver: true
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: closeDuration,
        useNativeDriver: true
      })
    ]).start(() => {
      setMounted(false)
      if (typeof onClosed === 'function') onClosed()
    })
  }

  return {
    mounted,
    translateY,
    backdropOpacity,
    open,
    close
  }
}

export default useBottomSheetMotion
