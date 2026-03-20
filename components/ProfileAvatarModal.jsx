import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import Toast from 'react-native-toast-message'

import { images } from '../constants'
import useBottomSheetMotion from '../hooks/useBottomSheetMotion'
import CustomButton from './CustomButton'

const isHttpUrl = (value = '') => /^https?:\/\/\S+$/i.test(value.trim())

const ProfileAvatarModal = ({ user, onSubmitAvatar }) => {
  const [avatarModalVisible, setAvatarModalVisible] = useState(false)
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false)
  const [avatarUrlModalVisible, setAvatarUrlModalVisible] = useState(false)
  const [localAvatarUrlInput, setLocalAvatarUrlInput] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const {
    mounted: avatarSheetMounted,
    translateY: avatarSheetTranslateY,
    backdropOpacity: avatarSheetBackdropOpacity,
    open: openAvatarSheet,
    close: closeAvatarSheetMotion
  } = useBottomSheetMotion()
  const {
    mounted: avatarUrlSheetMounted,
    translateY: avatarUrlSheetTranslateY,
    backdropOpacity: avatarUrlSheetBackdropOpacity,
    open: openAvatarUrlSheet,
    close: closeAvatarUrlSheetMotion
  } = useBottomSheetMotion()

  useEffect(() => {
    if (avatarModalVisible) {
      openAvatarSheet()
      return
    }

    closeAvatarSheetMotion()
  }, [avatarModalVisible, closeAvatarSheetMotion, openAvatarSheet])

  useEffect(() => {
    if (avatarUrlModalVisible) {
      openAvatarUrlSheet()
      return
    }

    closeAvatarUrlSheetMotion()
  }, [avatarUrlModalVisible, closeAvatarUrlSheetMotion, openAvatarUrlSheet])

  const closeAvatarSheet = (onClosed) => {
    closeAvatarSheetMotion(() => {
      setAvatarModalVisible(false)
      onClosed()
    })
  }

  const closeAvatarUrlSheet = (onClosed) => {
    closeAvatarUrlSheetMotion(() => {
      setAvatarUrlModalVisible(false)
      onClosed()
    })
  }

  const submitAvatar = async ({
    avatarInput,
    optimisticAvatar,
    onSuccess
  } = {}) => {
    setIsSubmitting(true)

    try {
      const isSuccess = await onSubmitAvatar({
        avatarInput,
        optimisticAvatar
      })

      onSuccess()

      return isSuccess
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePickAvatar = async () => {
    if (isSubmitting) return

    closeAvatarSheet(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1
      })

      if (result.canceled || !result.assets?.length) {
        return
      }

      const avatarAsset = result.assets[0]
      await submitAvatar({
        avatarInput: avatarAsset,
        optimisticAvatar: avatarAsset.uri
      })
    })
  }

  const handleOpenAvatarUrlModal = () => {
    if (isSubmitting) return

    closeAvatarSheet(() => {
      setAvatarUrlModalVisible(true)
    })
  }

  const handleUpdateAvatarByUrl = async () => {
    if (isSubmitting) return

    const formattedAvatarUrl = localAvatarUrlInput.trim()

    if (formattedAvatarUrl !== localAvatarUrlInput) {
      Toast.show({
        type: 'info',
        text1: 'Formatted value',
        text2: 'Avatar URL spacing has been cleaned.'
      })
      setLocalAvatarUrlInput(formattedAvatarUrl)
    }

    if (!isHttpUrl(formattedAvatarUrl)) {
      Toast.show({
        type: 'info',
        text1: 'Invalid URL',
        text2: 'Please enter a valid http(s) image URL'
      })
      return
    }

    closeAvatarUrlSheet(async () => {
      await submitAvatar({
        avatarInput: formattedAvatarUrl,
        optimisticAvatar: formattedAvatarUrl,
        onSuccess: () => {
          setLocalAvatarUrlInput('')
        }
      })
    })
  }

  const handleViewAvatar = () => {
    if (isSubmitting) return

    closeAvatarSheet(() => {
      setAvatarViewerVisible(true)
    })
  }

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setAvatarModalVisible(true)}
        disabled={isSubmitting}
      >
        <View className='w-24 h-24 border border-secondary rounded-xl justify-center items-center overflow-hidden'>
          <Image
            source={user?.avatar ? { uri: user.avatar } : images.profile}
            className='w-full h-full rounded-xl'
            resizeMode='cover'
          />
          {isSubmitting ? (
            <View className='absolute inset-0 bg-black/60 justify-center items-center'>
              <ActivityIndicator size='small' color='#FFFFFF' />
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      <Modal
        visible={avatarSheetMounted}
        transparent
        animationType='none'
        onRequestClose={() => closeAvatarSheet()}
      >
        <View className='flex-1 justify-end'>
          <Pressable
            className='absolute inset-0'
            onPress={() => closeAvatarSheet()}
          >
            <Animated.View
              style={{
                flex: 1,
                backgroundColor: '#000000',
                opacity: avatarSheetBackdropOpacity
              }}
            />
          </Pressable>

          <Animated.View
            className='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
            style={{ transform: [{ translateY: avatarSheetTranslateY }] }}
          >
            <View className='items-center mb-4'>
              <View className='w-10 h-1.5 rounded-full bg-black-200' />
            </View>
            <Text className='text-white font-psemibold text-lg'>
              Update avatar
            </Text>
            <Text className='text-gray-100 text-sm mt-2'>
              Choose image in your device or update directly by URL.
            </Text>
            <CustomButton
              title='View image'
              handlePress={handleViewAvatar}
              containerStyles='mt-5 bg-black-200'
              textStyles='text-white'
              isLoading={isSubmitting}
            />
            <CustomButton
              title='Choose image in your device'
              handlePress={handlePickAvatar}
              containerStyles='mt-3'
              isLoading={isSubmitting}
            />
            <CustomButton
              title='Update with image URL'
              handlePress={handleOpenAvatarUrlModal}
              containerStyles='mt-3 bg-black-200'
              textStyles='text-white'
              isLoading={isSubmitting}
            />
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={avatarUrlSheetMounted}
        transparent
        animationType='none'
        onRequestClose={() => closeAvatarUrlSheet()}
      >
        <View className='flex-1 justify-end'>
          <Pressable
            className='absolute inset-0'
            onPress={() => closeAvatarUrlSheet()}
          >
            <Animated.View
              style={{
                flex: 1,
                backgroundColor: '#000000',
                opacity: avatarUrlSheetBackdropOpacity
              }}
            />
          </Pressable>

          <Animated.View
            className='bg-primary rounded-t-3xl px-4 pt-5 pb-8'
            style={{ transform: [{ translateY: avatarUrlSheetTranslateY }] }}
          >
            <View className='items-center mb-4'>
              <View className='w-10 h-1.5 rounded-full bg-black-200' />
            </View>
            <Text className='text-white font-psemibold text-lg'>
              Update avatar by URL
            </Text>
            <Text className='text-gray-100 text-sm mt-2'>
              Paste a public http(s) image URL.
            </Text>
            <TextInput
              value={localAvatarUrlInput}
              onChangeText={setLocalAvatarUrlInput}
              placeholder='https://example.com/avatar.jpg'
              placeholderTextColor='#7B7B8B'
              autoCapitalize='none'
              autoCorrect={false}
              className='mt-4 border border-black-200 rounded-xl bg-black-200 text-white px-3 py-3 text-sm'
            />
            <CustomButton
              title='Submit URL'
              handlePress={handleUpdateAvatarByUrl}
              containerStyles='mt-4'
              isLoading={isSubmitting}
            />
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={avatarViewerVisible}
        transparent
        animationType='fade'
        onRequestClose={() => setAvatarViewerVisible(false)}
      >
        <View className='flex-1 justify-center items-center px-5'>
          <Pressable
            className='absolute inset-0 bg-black/90'
            onPress={() => setAvatarViewerVisible(false)}
          />
          <View className='w-full items-center'>
            <Image
              source={user?.avatar ? { uri: user.avatar } : images.profile}
              className='w-full h-80'
              resizeMode='contain'
            />
            <Text className='text-gray-100 text-xs mt-4 text-center'>
              Tap outside the image to close
            </Text>
          </View>
        </View>
      </Modal>
    </>
  )
}

export default ProfileAvatarModal
