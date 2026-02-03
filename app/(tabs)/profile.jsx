import {
  FlatList,
  Image,
  RefreshControl,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { icons } from '../../constants'

import EmptyState from '../../components/EmptyState'
import VideoCard from '../../components/VideoCard'
import InforBox from '../../components/InforBox'

import { getUserPosts, signOut } from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useGlobalContext } from '../../context/GlobalProvider'
import Toast from 'react-native-toast-message'
import { useState } from 'react'

const Profile = () => {
  const router = useRouter()
  const { user, setUser, setIsLoggedIn } = useGlobalContext()
  const { data: posts, refetch } = useAppwrite(() => getUserPosts(user.$id))

  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const logout = async () => {
    await signOut()

    setUser(null)
    setIsLoggedIn(false)

    router.replace('/sign-in')

    Toast.show({
      type: 'success',
      text1: 'Success',
      text2: 'Logout'
    })
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={posts}
          keyExtractor={(item) => item.$id}
          renderItem={({ item }) => <VideoCard video={item} />}
          ListHeaderComponent={() => (
            <View className='w-full justify-end items-center mt-6 mb-2 px-4'>
              <TouchableOpacity
                className='w-full items-end mb-10'
                onPress={logout}
              >
                <Image
                  source={icons.logout}
                  resizeMode='contain'
                  className='w-6 h-6'
                />
              </TouchableOpacity>
              <View className='w-16 h-16 border border-secondary rounded-lg justify-center items-center'>
                <Image
                  source={{ uri: user?.avatar }}
                  className='w-[90%] h-[90%] rounded-lg'
                  resizeMode='cover'
                />
              </View>

              <InforBox
                title={user?.username}
                containerStyles='mt-5'
                titleStyles='text-lg'
              />
              <View className='mt-5 flex-row'>
                <InforBox
                  title={posts.length || 0}
                  subTitle='Posts'
                  containerStyles='mr-10'
                  titleStyle='text-xl'
                />
                <InforBox
                  title='1.2k'
                  subTitle='Followers'
                  titleStyle='text-xl'
                />
              </View>
            </View>
          )}
          ListEmptyComponent={() => (
            <EmptyState
              title='No video'
              subtitle='You have no video created yet'
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Profile
