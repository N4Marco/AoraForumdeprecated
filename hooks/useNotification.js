import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { createLogger } from '../utils/logger'

const logger = createLogger('hooks/useNotification')

// Cấu hình hiển thị thông báo khi đang mở app (Foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Hàm xin quyền và lấy Token
export async function registerForPushNotificationsAsync() {
  let tokenData;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice || Platform.OS === 'android') {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      logger.warn('registerForPushNotificationsAsync', 'User denied push notification permissions!')
      return null;
    }

    try {
      // Lấy Native Token dùng cho Appwrite
      const pushToken = await Notifications.getDevicePushTokenAsync();
      tokenData = pushToken.data;
      logger.log('registerForPushNotificationsAsync', 'Native Device Token:', tokenData)
    } catch (error) {
      logger.error('registerForPushNotificationsAsync', 'Error getting push token:', error)
    }
  } else {
    logger.warn('registerForPushNotificationsAsync', 'Must use physical device for Push Notifications')
  }

  return tokenData;
}