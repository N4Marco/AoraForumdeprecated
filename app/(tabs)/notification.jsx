import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

const Notification = () => {
  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'></SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Notification
