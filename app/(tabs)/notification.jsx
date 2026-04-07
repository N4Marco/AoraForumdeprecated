import { useState } from 'react'
import {
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Pressable,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'

import { useGlobalContext } from '../../hooks/GlobalProvider'
import useNotificationFeed from '../../hooks/useNotificationFeed'
import NotificationCard from '../../components/NotificationCard'
import EmptyState from '../../components/EmptyState'
import { Ionicons } from '@expo/vector-icons'

// ---------------------------------------------------------------------------
// Filter chips
// ---------------------------------------------------------------------------

const FilterChips = ({ filters, activeFilter, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ paddingHorizontal: 3, paddingVertical: 12, gap: 8 }}
  >
    {filters.map((f) => {
      const isActive = f.key === activeFilter
      return (
        <Pressable
          key={f.key}
          onPress={() => onSelect(f.key)}
          className={`px-3 py-1.5 rounded-full border ${
            isActive
              ? 'bg-secondary border-secondary'
              : 'border-black-200 bg-transparent'
          }`}
        >
          <Text
            className={`text-sm font-pmedium ${
              isActive ? 'text-primary' : 'text-gray-100'
            }`}
          >
            {f.label}
          </Text>
        </Pressable>
      )
    })}
  </ScrollView>
)

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------

const ListHeader = ({ unreadCount, filters, activeFilter, onSelectFilter, onMarkAllRead }) => (
  <View>
    <View className='flex-row items-center justify-between px-2'>
      <View className='flex-row items-end mb-2 gap-1'>
        <View className='w-10 h-10 rounded-xl bg-secondary items-center justify-center mr-3'>
          <Ionicons name='notifications-outline' size={19} color='#161622' />
        </View>
        <Text className='text-2xl text-white font-psemibold underline'>
          Notifications
        </Text>
        {unreadCount > 0 && (
          <View className='mb-1 bg-secondary rounded-full min-w-[20px] h-5 items-center justify-center px-1.5'>
            <Text className='text-primary text-xs font-pbold'>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </View>
      {unreadCount > 0 && (
        <Pressable onPress={onMarkAllRead} hitSlop={8}>
          <Text className='text-secondary text-sm font-pmedium'>Đọc tất cả</Text>
        </Pressable>
      )}
    </View>

    <FilterChips
      filters={filters}
      activeFilter={activeFilter}
      onSelect={onSelectFilter}
    />

    <View className='h-px bg-black-200 mx-0' />
  </View>
)

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

const Notification = () => {
  const { isLoggedIn } = useGlobalContext()
  const {
    notifications,
    isLoading,
    isFetchingMore,
    hasMore,
    activeFilter,
    unreadCount,
    filters,
    handleMarkRead,
    handleMarkAllRead,
    changeFilter,
    refresh,
    loadMore,
  } = useNotificationFeed()

  const [refreshing, setRefreshing] = useState(false)

  if (!isLoggedIn) {
    return (
      <SafeAreaProvider>
        <SafeAreaView className='bg-primary h-full'>
          <View className='flex-1 items-center justify-center px-8'>
            <Text className='text-white font-psemibold text-xl text-center mb-2'>
              Bạn chưa đăng nhập
            </Text>
            <Text className='text-gray-100 font-pregular text-sm text-center mb-8'>
              Đăng nhập để nhận thông báo về bài viết, kiểm duyệt và cập nhật hệ thống.
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/sign-in')}
              className='bg-secondary rounded-2xl px-8 py-4 w-full items-center'
            >
              <Text className='text-primary font-psemibold text-base'>Đăng nhập</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  const handleNotificationPress = (notification) => {
    if (notification.post?.$id) {
      router.push(`/comments/${notification.post.$id}`)
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.$id}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 16,
            ...(notifications.length === 0 && { flexGrow: 1 })
          }}
          renderItem={({ item }) => (
            <NotificationCard
              notification={item}
              onPress={handleNotificationPress}
              onMarkRead={handleMarkRead}
            />
          )}
          ListHeaderComponent={
            <ListHeader
              unreadCount={unreadCount}
              filters={filters}
              activeFilter={activeFilter}
              onSelectFilter={changeFilter}
              onMarkAllRead={handleMarkAllRead}
            />
          }
          ListEmptyComponent={
            isLoading ? (
              <View className='flex-1 items-center justify-center pt-24'>
                <ActivityIndicator size='large' color='#FFA001' />
              </View>
            ) : (
              <View className='pt-16'>
                <EmptyState
                  title='Không có thông báo'
                  subtitle='Bạn chưa có thông báo nào trong mục này.'
                />
              </View>
            )
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingMore ? (
              <View className='py-4 items-center'>
                <ActivityIndicator size='small' color='#FFA001' />
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor='#FFA001'
              colors={['#FFA001']}
            />
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Notification
