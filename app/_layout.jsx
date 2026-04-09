import '../assets/styles/global.css'

import { useEffect, useRef } from 'react'
import { router, SplashScreen, Stack } from 'expo-router'
import { useFonts } from 'expo-font'
import * as Notifications from 'expo-notifications'
import GlobalProvider from '../hooks/GlobalProvider'

import 'react-native-url-polyfill/auto' //SDK appwrite

import poppinBlack from '../assets/fonts/Poppins-Black.ttf'
import poppinBold from '../assets/fonts/Poppins-Bold.ttf'
import poppinExtraBold from '../assets/fonts/Poppins-ExtraBold.ttf'
import poppinExtraLight from '../assets/fonts/Poppins-ExtraLight.ttf'
import poppinLight from '../assets/fonts/Poppins-Light.ttf'
import poppinMedium from '../assets/fonts/Poppins-Medium.ttf'
import poppinRegular from '../assets/fonts/Poppins-Regular.ttf'
import poppinSemiBold from '../assets/fonts/Poppins-SemiBold.ttf'
import poppinThin from '../assets/fonts/Poppins-Thin.ttf'
import GlobalToast from '../components/GlobalToast'

const NOTIFICATION_ROUTE = '/(tabs)/notification'

const handleNotificationAction = (response) => {
  const action = response?.notification?.request?.content?.data?.action
  if (action === '/notifications') {
    router.push(NOTIFICATION_ROUTE)
  }
}

const RootLayout = () => {
  const [fontsLoaded, error] = useFonts({
    'Poppins-Black': poppinBlack,
    'Poppins-Bold': poppinBold,
    'Poppins-ExtraBold': poppinExtraBold,
    'Poppins-ExtraLight': poppinExtraLight,
    'Poppins-Light': poppinLight,
    'Poppins-Medium': poppinMedium,
    'Poppins-Regular': poppinRegular,
    'Poppins-SemiBold': poppinSemiBold,
    'Poppins-Thin': poppinThin
  })

  // Dedup: tranh navigate 2 lan cung 1 notification
  const handledIdRef = useRef(null)

  const handleOnce = (response) => {
    const id = response?.notification?.request?.identifier
    if (!id || handledIdRef.current === id) return
    handledIdRef.current = id
    handleNotificationAction(response)
  }

  // Terminated / Killed: lay response tu lan user tap notification lam app khoi dong
  const lastResponse = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (!fontsLoaded || !lastResponse) return
    handleOnce(lastResponse)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastResponse, fontsLoaded])

  // Foreground + Background: user tap notification banner khi app dang chay
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(handleOnce)
    return () => sub.remove()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (error) throw error
    if (fontsLoaded) SplashScreen.hideAsync()
  }, [fontsLoaded, error])

  if (!fontsLoaded && !error) return null

  return (
    <GlobalProvider>
      <Stack>
        <Stack.Screen name='index' options={{ headerShown: false }} />
        <Stack.Screen name='(auth)' options={{ headerShown: false }} />
        <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
        <Stack.Screen name='search/[query]' options={{ headerShown: false }} />
        <Stack.Screen
          name='moderation/[postId]'
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name='comments/[postId]'
          options={{ headerShown: false }}
        />
      </Stack>
      <GlobalToast />
    </GlobalProvider>
  )
}

export default RootLayout