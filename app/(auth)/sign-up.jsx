import { Text, View, Image } from 'react-native'
import { useRef, useState } from 'react'
import { Link, useRouter } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import { images } from '../../constants'
import FormField from '../../components/FormField'
import CustomButton from '../../components/CustomButton'
import { getCurrentUser, signUp } from '../../lib/appwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

const SignUp = () => {
  const router = useRouter()
  const usernameRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const { setServerUser, setIsLoggedIn } = useGlobalContext()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [form, setform] = useState({
    username: '',
    email: '',
    password: ''
  })

  const submit = async () => {
    if (form.username === '' || form.email === '' || form.password === '') {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please fill in all the fields'
      })

      if (form.username === '') {
        usernameRef.current?.focus()
      } else if (form.email === '') {
        emailRef.current?.focus()
      } else if (form.password === '') {
        passwordRef.current?.focus()
      }

      return
    }
    setIsSubmitting(true)
    try {
      await signUp(form.email, form.password, form.username)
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
              Sign up to Aora
            </Text>
            <FormField
              title='Username'
              value={form.username}
              otherStyles='mt-7'
              returnKeyType='next'
              onChangeText={(e) => {
                setform((prev) => ({ ...prev, username: e }))
              }}
              autoCapitalize='none'
              autoCorrect={false}
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
              ref={usernameRef}
            />
            <FormField
              title='Email'
              value={form.email}
              otherStyles='mt-7'
              keyboardType='email-address'
              returnKeyType='next'
              onChangeText={(e) => {
                setform((prev) => ({ ...prev, email: e }))
              }}
              autoCapitalize='none'
              autoCorrect={false}
              textContentType='emailAddress'
              autoComplete='email'
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
              ref={emailRef}
            />
            <FormField
              title='Password'
              value={form.password}
              otherStyles='mt-7'
              onChangeText={(e) => {
                setform((prev) => ({ ...prev, password: e }))
              }}
              autoCapitalize='none'
              autoCorrect={false}
              textContentType='newPassword'
              autoComplete='password'
              returnKeyType='done'
              onSubmitEditing={submit}
              ref={passwordRef}
            />
            <CustomButton
              title='Sign Up'
              handlePress={submit}
              containerStyles='mt-7'
              isLoading={isSubmitting}
            />
            <View className='justify-center pt-5 flex-row gap-2'>
              <Text className='text-sm text-gray-100 font-pregular'>
                Have an account already?
              </Text>
              <Link
                href='/sign-in'
                replace
                className='text-sm font-psemibold text-secondary underline'
              >
                Sign in
              </Link>
            </View>
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default SignUp
