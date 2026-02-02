import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Toast, {
  BaseToast,
  ErrorToast,
  InfoToast
} from 'react-native-toast-message'

const toastConfig = {
  success: (props) => (
    <BaseToast
      {...props}
      text2NumberOfLines={0} // Cho phép xuống dòng vô hạn
      style={{
        borderLeftColor: '#22c55e', // Màu xanh lá
        height: 'auto',
        paddingVertical: 12
      }}
    />
  ),

  error: (props) => (
    <ErrorToast
      {...props}
      text2NumberOfLines={0}
      style={{
        borderLeftColor: '#ef4444', // Màu đỏ
        height: 'auto',
        paddingVertical: 12
      }}
    />
  ),

  info: (props) => (
    <InfoToast
      {...props}
      text2NumberOfLines={0}
      style={{
        borderLeftColor: '#B6D0E2', // Màu xanh dương
        height: 'auto',
        paddingVertical: 12
      }}
    />
  )
}

const GlobalToast = () => {
  const insets = useSafeAreaInsets()

  const topOffset = insets.top + 10

  return <Toast topOffset={topOffset} config={toastConfig} />
}

export default GlobalToast
