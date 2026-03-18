import { FlatList, Text, View } from 'react-native'
import { useEffect } from 'react'
import Toast from 'react-native-toast-message'

import { SafeAreaView } from 'react-native-safe-area-context'

import SearchInput from '../../components/SearchInput'
import EmptyState from '../../components/EmptyState'

import { searchPosts } from '../../lib/appwrite'
import usePostVote from '../../hooks/usePostVote'
import { useLocalSearchParams } from 'expo-router'
import PostCard from '../../components/PostCard'
import useAppwrite from '../../lib/useAppwrite'

const Search = () => {
  const { query } = useLocalSearchParams()
  const {
    serverData: serverPosts,
    error: searchError,
    isLoading
  } = useAppwrite(() => searchPosts(query), {
    autoFetch: Boolean(query),
    deps: [query]
  })
  const { localPosts, votingPostId, handleVotePost } = usePostVote(serverPosts)

  useEffect(() => {
    if (!searchError?.message) return

    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: searchError.message
    })
  }, [searchError])

  return (
    <SafeAreaView className='bg-primary h-full'>
      <FlatList
        data={localPosts}
        keyExtractor={(item) => item.$id}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onVotePost={handleVotePost}
            isVoting={votingPostId === item.$id}
          />
        )}
        ListHeaderComponent={() => (
          <View className='flex my-6 px-4 space-y-6'>
            <Text className='font-pmedium text-sm text-gray-100'>
              Search Results for
            </Text>
            <Text className='text-2xl font-psemibold text-white'>{query}</Text>
            <View className='mt-6 mb-8'>
              <SearchInput initialsQuery={query} />
            </View>

            {isLoading ? (
              <View>
                <View className='h-24 rounded-2xl bg-black-200 mb-3' />
                <View className='h-24 rounded-2xl bg-black-200' />
              </View>
            ) : null}
          </View>
        )}
        ListEmptyComponent={() =>
          isLoading ? (
            <View className='px-4'>
              <View className='h-24 rounded-2xl bg-black-200 mb-3' />
              <View className='h-24 rounded-2xl bg-black-200' />
            </View>
          ) : (
            <EmptyState
              title='No Videos Found'
              subtitle='No videos found for this search'
            />
          )
        }
      />
    </SafeAreaView>
  )
}

export default Search
