import { FlatList, Image, RefreshControl, Text, View } from 'react-native'
import { useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import CustomButton from '../../components/CustomButton'
import { useGlobalContext } from '../../context/GlobalProvider'
import useAppwrite from '../../lib/useAppwrite'
import { approvePost, getPendingPosts } from '../../lib/appwrite'

const ModerationCard = ({ item, onApprove, isApproving }) => {
  const creatorName = item?.creator?.username || 'Unknown creator'
  const creatorAvatar = item?.creator?.avatar

  return (
    <View className='bg-black-100 border border-black-200 rounded-2xl p-4 mb-4'>
      <View className='flex-row items-center'>
        {item?.thumbnail ? (
          <Image
            source={{ uri: item.thumbnail }}
            className='w-24 h-16 rounded-lg'
            resizeMode='cover'
          />
        ) : (
          <View className='w-24 h-16 rounded-lg bg-black-200' />
        )}
        <View className='flex-1 ml-3'>
          <Text
            className='text-white font-psemibold text-base'
            numberOfLines={2}
          >
            {item?.title || 'Untitled post'}
          </Text>
          <View className='flex-row items-center mt-2'>
            {creatorAvatar ? (
              <Image
                source={{ uri: creatorAvatar }}
                className='w-5 h-5 rounded-full'
                resizeMode='cover'
              />
            ) : (
              <View className='w-5 h-5 rounded-full bg-black-200' />
            )}
            <Text className='text-xs text-gray-100 ml-2' numberOfLines={1}>
              {creatorName}
            </Text>
          </View>
          {!!item?.prompt && (
            <Text className='text-xs text-gray-200 mt-2' numberOfLines={2}>
              {item.prompt}
            </Text>
          )}
        </View>
      </View>

      <CustomButton
        title={isApproving ? 'Approving...' : 'Approve Post'}
        handlePress={() => onApprove(item.$id)}
        containerStyles='mt-4'
        isLoading={isApproving}
      />
    </View>
  )
}

const Bookmark = () => {
  const { user } = useGlobalContext()
  const role = (user?.role || '').toLowerCase()
  const isAdmin = role === 'admin'

  const {
    data: pendingPosts,
    isLoading,
    refetch
  } = useAppwrite(() => {
    if (!isAdmin) return Promise.resolve([])
    return getPendingPosts()
  })

  const [refreshing, setRefreshing] = useState(false)
  const [approvingId, setApprovingId] = useState(null)

  const onRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const handleApprove = async (postId) => {
    if (!isAdmin) return
    setApprovingId(postId)
    try {
      await approvePost(postId)
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Post approved successfully'
      })
      await refetch()
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={isAdmin ? pendingPosts : []}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => (
            <ModerationCard
              item={item}
              onApprove={handleApprove}
              isApproving={approvingId === item.$id}
            />
          )}
          ListHeaderComponent={() => (
            <View className='px-4 pt-6 pb-4'>
              <Text className='text-2xl text-white font-psemibold'>
                Moderation
              </Text>
              <Text className='text-sm text-gray-100 mt-1'>
                Role: {user?.role || 'member'}
              </Text>
              <View className='mt-4 p-4 bg-black-100 border border-black-200 rounded-xl'>
                <Text className='text-sm text-gray-100'>
                  {isAdmin
                    ? 'RBAC: Admins receive moderator permissions to approve posts.'
                    : 'Access denied. Only admin accounts can moderate posts.'}
                </Text>
              </View>
              {isAdmin && isLoading && (
                <Text className='text-xs text-gray-200 mt-3'>
                  Loading pending posts...
                </Text>
              )}
            </View>
          )}
          ListEmptyComponent={() => (
            <View className='px-4 pb-12'>
              <View className='bg-black-100 border border-black-200 rounded-2xl p-6 items-center'>
                <Text className='text-white font-psemibold text-base'>
                  {isAdmin ? 'No pending posts' : 'Restricted area'}
                </Text>
                <Text className='text-gray-100 text-sm mt-2 text-center'>
                  {isAdmin
                    ? 'All posts have been approved.'
                    : 'Log in with an admin role to approve posts.'}
                </Text>
              </View>
            </View>
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Bookmark
