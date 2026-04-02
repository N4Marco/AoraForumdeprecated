import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  requestNotificationPermission,
} from '../utils/permissionHelper'

const FIRST_LAUNCH_KEY = 'hasLaunchedBefore'

export const useAppInitialization = () => {
  const [isReady, setIsReady] = useState(false)
  const [isFirstLaunch, setIsFirstLaunch] = useState(null)
  const [permissionStatus, setPermissionStatus] = useState({
    camera: false,
    photo: false,
    notifications: false
  })

  const initialize = async () => {
    try {
      const firstLaunch = await AsyncStorage.getItem(FIRST_LAUNCH_KEY) === null
      setIsFirstLaunch(firstLaunch)

      if (firstLaunch) {
        await AsyncStorage.setItem(FIRST_LAUNCH_KEY, 'true')

        const [notificationResult] =
          await Promise.allSettled([
            requestNotificationPermission()
          ])

        setPermissionStatus({
          notifications:
            notificationResult.status === 'fulfilled' && notificationResult.value
        })
      }
    } catch {
      setIsFirstLaunch(false)
    } finally {
      setIsReady(true)
    }
  }

  useEffect(() => {
    initialize()
  }, [])

  return { isReady, isFirstLaunch, permissionStatus }
}