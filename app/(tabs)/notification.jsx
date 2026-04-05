import React from 'react'
import {
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  View,
  ActivityIndicator,
  Pressable,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'

import useNotificationFeed from '../../hooks/useNotificationFeed'
import NotificationCard from '../../components/NotificationCard'
import EmptyState from '../../components/EmptyState'

// ---------------------------------------------------------------------------
// Filter chips
// ---------------------------------------------------------------------------

const FilterChips = ({ filters, activeFilter, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
  >
    {filters.map((f) => {
      const isActive = f.key === activeFilter
      return (
        <Pressable
          key={f.key}
          onPress={() => onSelect(f.key)}
          className={`px-4 py-1.5 rounded-full border ${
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
    <View className='flex-row items-center justify-between px-4 pt-4'>
      <View className='flex-row items-end gap-2'>
        <Text className='text-2xl font-psemibold text-white'>Thông báo</Text>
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
  const {
    notifications,
    isLoading,
    activeFilter,
    unreadCount,
    filters,
    handleMarkRead,
    handleMarkAllRead,
    changeFilter,
    refresh,
  } = useNotificationFeed()

  const [refreshing, setRefreshing] = React.useState(false)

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
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor='#FFA001'
              colors={['#FFA001']}
            />
          }
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Notification
