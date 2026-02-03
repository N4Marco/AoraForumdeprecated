import { Text, View } from 'react-native'
import { Tabs } from 'expo-router'

import { Ionicons } from '@expo/vector-icons'

const TabIcon = ({ icon, color, name, focused, size }) => {
  return (
    <View className='items-center justify-center gap-2'>
      <Ionicons name={icon} size={size} color={color} />
      <Text
        numberOfLines={1}
        className={`${focused ? 'font-psemibold' : 'font-pregular'} text-xs`}
        style={{ width: '100%', color: color }}
      >
        {name}
      </Text>
    </View>
  )
}

const TabsLayout = () => {
  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#FFA001',
        tabBarInactiveTintColor: '#CDCDE0',
        tabBarStyle: {
          backgroundColor: '#161622',
          borderTopWidth: 1,
          borderTopColor: '#232533',
          height: 84,
          paddingTop: 20
        }
      }}
    >
      <Tabs.Screen
        name='home'
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon={'home'}
              color={color}
              name='Home'
              focused={focused}
              size={size}
            />
          )
        }}
      />

      <Tabs.Screen
        name='bookmark'
        options={{
          title: 'Bookmark',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon={'bookmark'}
              color={color}
              name='Bookmark'
              focused={focused}
              size={size}
            />
          )
        }}
      />

      <Tabs.Screen
        name='create'
        options={{
          title: 'Create',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon={'add-circle'}
              color={color}
              name='Create'
              focused={focused}
              size={size}
            />
          )
        }}
      />

      <Tabs.Screen
        name='notification'
        options={{
          title: 'Notification',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon={'notifications'}
              color={color}
              name='Notification'
              focused={focused}
              size={size}
            />
          )
        }}
      />

      <Tabs.Screen
        name='profile'
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon={'person-circle'}
              color={color}
              name='Profile'
              focused={focused}
              size={size}
            />
          )
        }}
      />
    </Tabs>
  )
}

export default TabsLayout
