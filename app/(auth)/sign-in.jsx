import { Text, View, Image } from 'react-native'
import { useRef, useState } from 'react'
import { Link, useRouter } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import { images } from '../../constants'
import { getCurrentUser, signIn } from '../../lib/appwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import FormField from '../../components/FormField'
import CustomButton from '../../components/CustomButton'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

const SignIn = () => {
  const router = useRouter()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const { setServerUser, setIsLoggedIn } = useGlobalContext()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [form, setForm] = useState({
    email: '',
    password: ''
  })

  const submit = async () => {
    if (form.email === '' || form.password === '') {
      Toast.show({
        type: 'info',
        text1: 'Error',
        text2: 'Please fill in all the fields'
      })

      if (form.email === '') {
        emailRef.current?.focus()
      } else if (form.password === '') {
        passwordRef.current?.focus()
      }

      return
    }
    setIsSubmitting(true)
    try {
      await signIn(form.email, form.password)
      const currentUser = await getCurrentUser()
      setServerUser(currentUser)
      setIsLoggedIn(Boolean(currentUser))
      router.replace('/home')
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          enableOnAndroid={true}
          keyboardShouldPersistTaps='handled'
        >
          <View className='w-full h-full justify-center px-4'>
            <Image
              source={images.logo}
              resizeMode='contain'
              className='w-[115px] h-[34px]'
            />
            <Text className='text-2xl text-white font-semibold mt-10 font-psemibold'>
              Log in to Aora
            </Text>

            <FormField
              ref={emailRef}
              title='Email'
              value={form.email}
              otherStyles='mt-7'
              onChangeText={(e) => {
                setForm((prev) => ({ ...prev, email: e }))
              }}
              keyboardType='email-address'
              autoCapitalize='none'
              autoCorrect={false}
              textContentType='username'
              autoComplete='email'
              returnKeyType='next'
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <FormField
              ref={passwordRef}
              title='Password'
              value={form.password}
              otherStyles='mt-7'
              onChangeText={(e) =>
                setForm((prev) => ({ ...prev, password: e }))
              }
              autoCapitalize='none'
              autoCorrect={false}
              textContentType='password'
              autoComplete='password'
              returnKeyType='done'
              onSubmitEditing={submit}
            />

            <CustomButton
              title='Sign In'
              handlePress={submit}
              containerStyles='mt-7'
              isLoading={isSubmitting}
            />
            <View className='justify-center pt-5 flex-row gap-2'>
              <Text className='text-sm text-gray-100 font-pregular'>
                Don&apos;t have account?
              </Text>
              <Link
                href='/sign-up'
                replace
                className='text-sm font-psemibold text-secondary underline'
              >
                Sign up
              </Link>
            </View>
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default SignIn
