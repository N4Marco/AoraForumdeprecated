import { TextInput, Image, TouchableOpacity, View } from 'react-native'
import { useState } from 'react'
import { router, usePathname } from 'expo-router'
import Toast from 'react-native-toast-message'

import { icons } from '../constants'

const SearchInput = ({ initialsQuery }) => {
  const pathName = usePathname()
  const [query, setQuery] = useState(initialsQuery || '')
  return (
    <View className='border-2 border-black-200 w-full h-16 bg-black-100 rounded-2xl focus:border-secondary items-center flex flex-row space-x-4 pl-4'>
      <TextInput
        className='flex-1 text-white mt-0.5 text-base font-pregular'
        value={query}
        placeholder='Search for a video topic'
        placeholderTextColor='#7B7B8B'
        onChangeText={(e) => setQuery(e)}
      />
      <TouchableOpacity
        className='w-20 h-full rounded-[50%] items-center justify-center'
        onPress={() => {
          if (!query) {
            return Toast.show({
              type: 'info',
              text1: 'Missing query',
              text2: 'Please input something to search results across database '
            })
          }
          if (pathName.startsWith('/search')) router.setParams({ query })
          else router.push(`/search/${query}`)
        }}
      >
        <Image source={icons.search} className='w-5 h-5' resizeMode='contain' />
      </TouchableOpacity>
    </View>
  )
}

export default SearchInput
