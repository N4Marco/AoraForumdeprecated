import { Text, TouchableOpacity, View, Image, ScrollView } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useRef, useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Toast from 'react-native-toast-message'
import * as VideoThumbnails from 'expo-video-thumbnails'

import FormField from '../../components/FormField'
import CustomButton from '../../components/CustomButton'
import { icons } from '../../constants'
import { createPost } from '../../lib/appwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import { useVideoPlayer, VideoView } from 'expo-video'

const Create = () => {
  const { user } = useGlobalContext()
  const [upLoading, setUpLoading] = useState(false)
  const [form, setForm] = useState({
    title: '',
    prompt: '',
    image: null,
    video: null,
    thumbnail: null
  })
  const [previewPlaying, setPreviewPlaying] = useState(false)
  const [videoThumbnail, setVideoThumbnail] = useState(null)
  const customThumbnailRef = useRef(false)
  const videoSource = form.video?.uri ?? null
  const player = useVideoPlayer(videoSource)

  const openPicker = async (selectType, target) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: [`${selectType}`],
      aspect: [4, 3],
      quality: 1
    })
    if (!result.canceled) {
      const asset = result.assets[0]
      if (target === 'postImage') {
        setForm((current) => ({ ...current, image: asset }))
      }
      if (target === 'video') {
        setForm((current) => ({ ...current, video: asset }))
      }
      if (target === 'videoThumbnail') {
        setPreviewPlaying(false)
        customThumbnailRef.current = true
        setVideoThumbnail({ uri: asset.uri })
        setForm((current) => ({ ...current, thumbnail: asset }))
      }

      const selectedLabel =
        target === 'videoThumbnail'
          ? 'thumbnail'
          : target === 'postImage'
            ? 'post image'
            : selectType
      Toast.show({
        type: 'info',
        text1: 'Info',
        text2: 'Selected ' + selectedLabel
      })
    } else {
      Toast.show({
        type: 'info',
        text1: 'Info',
        text2: 'Aborted'
      })
    }
  }

  const submit = async () => {
    if (
      !form.prompt ||
      !form.title ||
      form.prompt === '' ||
      form.title === ''
    ) {
      Toast.show({
        type: 'error',
        text1: 'Please fill in all the fields required'
      })
    }

    setUpLoading(true)

    try {
      await createPost({
        ...form,
        status: 'PENDING',
        userId: user.$id
      })

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Post uploaded successfully'
      })
      router.push('/home')

      setForm({
        title: '',
        prompt: '',
        image: null,
        video: null,
        thumbnail: null
      })
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setUpLoading(false)
    }
  }

  useEffect(() => {
    if (!videoSource) {
      setPreviewPlaying(false)
      setVideoThumbnail(null)
      customThumbnailRef.current = false
      return
    }

    const subscription = player.addListener('playToEnd', () => {
      setPreviewPlaying(false)
    })

    return () => subscription.remove()
  }, [player, videoSource])

  useEffect(() => {
    setPreviewPlaying(false)
    customThumbnailRef.current = false
  }, [videoSource])

  useEffect(() => {
    let isCanceled = false

    const generateThumbnail = async () => {
      if (!videoSource) {
        setVideoThumbnail(null)
        return
      }

      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(videoSource, {
          time: 500
        })
        if (!isCanceled && !customThumbnailRef.current) {
          setVideoThumbnail({ uri })
        }
      } catch {
        if (!isCanceled) {
          setVideoThumbnail(null)
        }
      }
    }

    generateThumbnail()

    return () => {
      isCanceled = true
    }
  }, [videoSource])

  useEffect(() => {
    if (!previewPlaying && videoSource) {
      player.pause()
      player.currentTime = 0
    }
  }, [previewPlaying, player, videoSource])

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <ScrollView className='px-4 my-6'>
          <Text className='text-2xl text-white font-psemibold'>
            Upload Video
          </Text>

          <FormField
            title='Video title'
            value={form.title}
            placeholder='Give your video a catch title...'
            onChangeText={(e) => setForm({ ...form, title: e })}
            otherStyles='mt-10'
          />

          <FormField
            title='AI Prompt'
            value={form.prompt}
            placeholder='The prompt you used to create this video'
            onChangeText={(e) => setForm({ ...form, prompt: e })}
            otherStyles='mt-7'
          />

          <View className='mt-7 space-y-2'>
            <Text className='text-base text-gray-100 font-pmedium mb-2'>
              Upload Video
            </Text>
            {form.video ? (
              previewPlaying ? (
                <VideoView
                  className='w-full h-64 rounded-2xl'
                  contentFit='contain'
                  nativeControls
                  player={player}
                />
              ) : (
                <TouchableOpacity
                  className='w-full h-64 rounded-2xl relative justify-center items-center bg-black-100 overflow-hidden'
                  activeOpacity={0.7}
                  onPress={() => {
                    setPreviewPlaying(true)
                    player.play()
                  }}
                >
                  <Image
                    source={videoThumbnail}
                    resizeMode='cover'
                    className='w-full h-64 rounded-2xl'
                  />
                  <Image
                    source={icons.play}
                    className='w-12 h-12 absolute'
                    resizeMode='contain'
                  />
                </TouchableOpacity>
              )
            ) : null}
            <TouchableOpacity
              onPress={() => openPicker('videos', 'video')}
              className='w-full h-16 px-4 bg-black-100 rounded-2xl justify-center items-center border-2 border-black-200 flex-row space-x-2 mt-3'
            >
              <Image
                source={icons.upload}
                resizeMode='contain'
                className='w-5 h-5 mr-2'
              />
              <Text className='text-sm text-gray-100'>
                {form.video ? 'Choose another video' : 'Choose a video'}
              </Text>
            </TouchableOpacity>
            {form.video ? (
              <TouchableOpacity
                onPress={() => openPicker('images', 'videoThumbnail')}
                className='w-full h-16 px-4 bg-black-100 rounded-2xl justify-center items-center border-2 border-black-200 flex-row space-x-2 mt-3'
              >
                <Image
                  source={icons.upload}
                  resizeMode='contain'
                  className='w-5 h-5 mr-2'
                />
                <Text className='text-sm text-gray-100'>Change thumbnail</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View className='mt-7 space-y-2'>
            <Text className='text-base text-gray-100 font-pmedium mb-2'>
              Post Image
            </Text>
            <TouchableOpacity onPress={() => openPicker('images', 'postImage')}>
              {form.image ? (
                <Image
                  source={{ uri: form.image.uri }}
                  resizeMode='cover'
                  className='w-full h-64 rounded-2xl'
                />
              ) : (
                <View className='w-full h-16 px-4 bg-black-100 rounded-2xl justify-center items-center border-2 border-black-200 flex-row space-x-2'>
                  <Image
                    source={icons.upload}
                    resizeMode='contain'
                    className='w-5 h-5 mr-2'
                  />
                  <Text className='text-sm text-gray-100'>
                    Choose a post image
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <CustomButton
            title='Submit & Publish'
            handlePress={submit}
            containerStyles='mt-7'
            isLoading={upLoading}
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Create
