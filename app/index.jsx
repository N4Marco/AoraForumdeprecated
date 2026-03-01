import { Image, Text, View, ScrollView, StatusBar } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Redirect, router } from 'expo-router'

import { images } from '../constants'
import CustomButton from '../components/CustomButton'
import { useGlobalContext } from '../context/GlobalProvider'
import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function App() {
  const { isLoading, isLoggedIn } = useGlobalContext()
  const [isFirstLaunch, setIsFirstLaunch] = useState(null)

  useEffect(() => {
    let isMounted = true

    const checkFirstLaunch = async () => {
      try {
        const value = await AsyncStorage.getItem('hasLaunchedBefore')

        if (!isMounted) return

        if (value === null) {
          await AsyncStorage.setItem('hasLaunchedBefore', 'true')
          if (isMounted) setIsFirstLaunch(true)
          return
        }

        setIsFirstLaunch(false)
      } catch (error) {
        console.log('Failed to check first launch flag:', error)
        if (isMounted) setIsFirstLaunch(false)
      }
    }

    checkFirstLaunch()

    return () => {
      isMounted = false
    }
  }, [])

  if (isFirstLaunch === null || (!isFirstLaunch && isLoading)) return null

  if (!isFirstLaunch) {
    return <Redirect href={isLoggedIn ? '/home' : '/sign-in'} />
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <ScrollView
          className='bg-primary h-full'
          contentContainerStyle={{
            height: '100%',
            display: 'flex',
            justifyContent: 'center'
          }}
        >
          <View className='w-full min-h-[85vh] justify-center items-center px-4'>
            <Image
              source={images.logo}
              className='w-[130px] h-[84px]'
              resizeMode='contain'
            />
            <Image
              source={images.cards}
              className='max-w-[380px] w-full h-[300px]'
              resizeMode='contain'
            />
            <View className='relative mt-5'>
              <Text className='text-3xl text-white font-bold text-center'>
                Discover Endless Possibilities with{' '}
                <Text className='text-secondary-200'>Aora</Text>
              </Text>
              <Image
                source={images.path}
                className='w-[136px] h-[15px] absolute -bottom-2 -right-8'
                resizeMode='contain'
              />
            </View>
            <Text className='text-sm font-pregular text-gray-100 mt-7 text-center'>
              Where Creativity Meets Innovation: Embark on a Journey of
              Limitless Exploration with Aora
            </Text>
            <CustomButton
              title='Continue with Email'
              handlePress={() => router.push('/sign-in')}
              containerStyles='w-full mt-7'
            />
          </View>
        </ScrollView>

        <StatusBar backgroundColor='#161622' style='light' />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

// rnfes: react native funtional expert component with styles
// jsx - javascript xml:JSX is a preprocessor step that adds XML syntax to JavaScript, you can definitely use React without JSX but JSX makes React a lot more elegant

// Set-ExecutionPolicy RemoteSigned
// Set-ExecutionPolicy Restricted
// Set-ExecutionPolicy RemoteSigned -Scope CurrentUser - X
// eas update:configure
// npm install expo@latest
