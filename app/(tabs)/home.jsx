import { RefreshControl, FlatList, Image, Text, View } from 'react-native'
import { useEffect, useState } from 'react'

import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { images } from '../../constants'
import SearchInput from '../../components/SearchInput'
import EmptyState from '../../components/EmptyState'
import PostCard from '../../components/PostCard'
import CustomButton from '../../components/CustomButton'

import { getPostsInHome } from '../../lib/appwrite'
import usePostVote from '../../hooks/usePostVote'
import useInfiniteScroll from '../../hooks/useInfiniteScroll'
import { useGlobalContext } from '../../hooks/GlobalProvider'
import { router } from 'expo-router'
import Toast from 'react-native-toast-message'

const Home = () => {
  const { serverUser, isLoggedIn } = useGlobalContext()
  const { posts, error, isLoading, isFetchingMore, loadMore, reset } =
    useInfiniteScroll(
      ({ cursor, pageSize }) =>
        getPostsInHome({ cursor, pageSize, currentUserId: serverUser?.$id }),
      {
        pageSize: 10
      }
    )
  const { votablePosts, handleVotePost } = usePostVote(posts)

  useEffect(() => {
    if (!error?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: error.message
    })
  }, [error])

  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await reset()
    setRefreshing(false)
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={votablePosts}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 30
          }}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => (
            <PostCard post={item} onVotePost={isLoggedIn ? handleVotePost : null} showVote showComment />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={() => (
            <View className='flex mb-4'>
              <View className='flex justify-between items-start flex-row mb-4'>
                <View>
                  <Text className='font-pmedium text-sm text-gray-100'>
                    Welcome Back
                  </Text>
                  <Text className='text-2xl font-psemibold text-white'>
                    {serverUser?.username ?? 'Khách'}
                  </Text>
                </View>

                <View className='mt-1.5'>
                  <Image
                    source={images.logoSmall}
                    className='w-9 h-10'
                    resizeMode='contain'
                  />
                </View>
              </View>

              <SearchInput />

              {isLoading ? (
                <View className='mt-4'>
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                </View>
              ) : null}
            </View>
          )}
          ListFooterComponent={() =>
            isFetchingMore ? (
              <View className='px-4 pb-2'>
                <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                <View className='h-24 rounded-2xl bg-black-200' />
              </View>
            ) : null
          }
          ListEmptyComponent={() => (
            <View className='px-4'>
              {isLoading ? (
                <View>
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                  <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                </View>
              ) : (
                <>
                  <EmptyState
                    title='No Posts Found'
                    subtitle='Be the first one to upload a post'
                  />
                  <CustomButton
                    title='Create video'
                    handlePress={() => router.push('/create')}
                    containerStyles='w-full my-5'
                  />
                </>
              )}
            </View>
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Home
