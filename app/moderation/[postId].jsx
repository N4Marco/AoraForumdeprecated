import {
  DeviceEventEmitter,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native'
import { useEffect, useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import { reviewPost } from '../../lib/appwrite'
import CustomButton from '../../components/CustomButton'
import PostCard from '../../components/PostCard'

const ModerationDetail = () => {
  const params = useLocalSearchParams()

  const parsedPost = (() => {
    try {
      if (typeof params.post !== 'string') return null
      return JSON.parse(params.post)
    } catch {
      return null
    }
  })()

  const serverPost = parsedPost
  const postId = serverPost?.$id
  const [localPost, setLocalPost] = useState(serverPost)

  const [pendingAction, setPendingAction] = useState(null)
  const [isConfirmVisible, setIsConfirmVisible] = useState(false)
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)

  useEffect(() => {
    setLocalPost(serverPost)
  }, [serverPost])

  const openConfirmReview = (action) => {
    if (!postId || isSubmittingReview) return
    setPendingAction(action)
    setIsConfirmVisible(true)
  }

  const handleConfirmReview = async () => {
    if (!postId || !pendingAction || isSubmittingReview) return

    const previousLocalPost = localPost
    const nextStatus = pendingAction === 'accept' ? 'PUBLISHED' : 'REJECTED'

    setLocalPost((current) =>
      current
        ? {
            ...current,
            status: nextStatus
          }
        : current
    )

    setIsConfirmVisible(false)
    setIsSubmittingReview(true)
    try {
      await reviewPost({ postId, action: pendingAction })
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2:
          pendingAction === 'accept'
            ? 'Post approved successfully'
            : 'Post denied successfully'
      })
      DeviceEventEmitter.emit('moderation:reviewed', { postId })
      router.back()
    } catch (error) {
      setLocalPost(previousLocalPost)
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setIsSubmittingReview(false)
      setPendingAction(null)
    }
  }

  const closeConfirmReview = () => {
    if (isSubmittingReview) return
    setIsConfirmVisible(false)
    setPendingAction(null)
  }

  if (!localPost || !postId) {
    return (
      <SafeAreaView className='bg-primary h-full px-4 pt-6'>
        <Text className='text-white font-psemibold text-lg'>
          Post not found
        </Text>
        <Text className='text-gray-100 mt-2'>Unable to load post data.</Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className='bg-primary h-full'>
      <ScrollView contentContainerStyle={{ paddingTop: 20, paddingBottom: 20 }}>
        <View className='px-4 mb-4'>
          <Text className='text-2xl text-white font-psemibold'>
            Review post
          </Text>
        </View>
        <PostCard post={localPost} showStatus />
      </ScrollView>

      <View className='absolute bottom-0 left-0 right-0 px-4 pb-8 pt-4 bg-primary border-t border-black-200'>
        <View
          className={`flex-row gap-3 ${isSubmittingReview ? 'opacity-70' : ''}`}
          pointerEvents={isSubmittingReview ? 'none' : 'auto'}
        >
          <CustomButton
            title={
              isSubmittingReview && pendingAction === 'accept'
                ? 'Approving...'
                : 'Accept'
            }
            handlePress={() => openConfirmReview('accept')}
            containerStyles='flex-1'
            isLoading={isSubmittingReview && pendingAction === 'accept'}
          />
          <CustomButton
            title={
              isSubmittingReview && pendingAction === 'deny'
                ? 'Denying...'
                : 'Deny'
            }
            handlePress={() => openConfirmReview('deny')}
            containerStyles='flex-1 bg-black-200'
            textStyles='text-white'
            isLoading={isSubmittingReview && pendingAction === 'deny'}
          />
        </View>
      </View>

      <Modal
        visible={isConfirmVisible}
        transparent
        animationType='fade'
        onRequestClose={closeConfirmReview}
      >
        <View className='flex-1 justify-center items-center px-5'>
          <Pressable
            className='absolute inset-0 bg-black/70'
            onPress={closeConfirmReview}
          />
          <View className='w-full bg-black-100 border border-black-200 rounded-2xl p-5'>
            <Text className='text-white font-psemibold text-lg'>
              Confirm review
            </Text>
            <Text className='text-gray-100 text-sm mt-2'>
              {pendingAction === 'accept'
                ? 'Are you sure you want to approve this post?'
                : 'Are you sure you want to deny this post?'}
            </Text>

            <View className='flex-row mt-5'>
              <Pressable
                className='flex-1 min-h-[48px] rounded-xl border border-black-200 items-center justify-center mr-2'
                onPress={closeConfirmReview}
              >
                <Text className='text-gray-100 font-pmedium'>Cancel</Text>
              </Pressable>
              <Pressable
                className='flex-1 min-h-[48px] rounded-xl bg-secondary items-center justify-center ml-2'
                onPress={handleConfirmReview}
              >
                <Text className='text-primary font-psemibold'>Confirm</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

export default ModerationDetail
