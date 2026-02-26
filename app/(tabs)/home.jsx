import { RefreshControl, FlatList, Image, Text, View } from 'react-native'
import { useState } from 'react'

import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { images } from '../../constants'
import SearchInput from '../../components/SearchInput'
import Trending from '../../components/Trending'
import EmptyState from '../../components/EmptyState'
import PostCard from '../../components/PostCard'
import CustomButton from '../../components/CustomButton'

import { getNewestPosts, getPostsInHome } from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import { router } from 'expo-router'

const Home = () => {
  const { user } = useGlobalContext()

  const { data: posts, refetch } = useAppwrite(getPostsInHome(3, 0))
  const { data: newestPosts } = useAppwrite(getNewestPosts)

  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={posts}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => <PostCard post={item} />}
          ListHeaderComponent={() => (
            <View className='flex my-6 px-4 space-y-6'>
              <View className='flex justify-between items-start flex-row mb-6'>
                <View>
                  <Text className='font-pmedium text-sm text-gray-100'>
                    Welcome Back
                  </Text>
                  <Text className='text-2xl font-psemibold text-white'>
                    {user?.username}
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

              <View className='w-full flex-1'>
                {newestPosts ? (
                  <Trending posts={newestPosts} />
                ) : (
                  <Text className='text-lg font-pregular text-gray-100 my-5'>
                    Just Uploading
                  </Text>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={() => (
            <View className='px-4'>
              <EmptyState
                title='No Posts Found'
                subtitle='Be the first one to upload a post'
              />
              <CustomButton
                title='Create video'
                handlePress={() => router.push('/create')}
                containerStyles='w-full my-5'
              />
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
