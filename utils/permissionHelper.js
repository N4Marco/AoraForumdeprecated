import { Platform } from 'react-native'
import { createLogger } from './logger'
import {
  check,
  checkMultiple,
  checkNotifications,
  PERMISSIONS,
  request,
  requestMultiple,
  requestNotifications,
  RESULTS
} from 'react-native-permissions'

const logger = createLogger('utils/permissionHelper')

const DEFAULT_BLOCKED_MESSAGE =
  'Permission is blocked. Please enable it in settings.'

const isGrantedStatus = (status) =>
  status === RESULTS.GRANTED || status === RESULTS.LIMITED

const getPermissionGroup = () => {
  if (Platform.OS === 'ios') return PERMISSIONS.IOS ?? {}
  if (Platform.OS === 'android') return PERMISSIONS.ANDROID ?? {}
  if (Platform.OS === 'windows') return PERMISSIONS.WINDOWS ?? {}
  return {}
}

const resolvePhotoLibraryPermission = () => {
  if (Platform.OS === 'ios') return PERMISSIONS.IOS?.PHOTO_LIBRARY ?? null

  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      return PERMISSIONS.ANDROID?.READ_MEDIA_IMAGES ?? null
    }

    return PERMISSIONS.ANDROID?.READ_EXTERNAL_STORAGE ?? null
  }

  return null
}

const resolveVideoLibraryPermission = () => {
  if (Platform.OS === 'ios') return PERMISSIONS.IOS?.PHOTO_LIBRARY ?? null

  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      return PERMISSIONS.ANDROID?.READ_MEDIA_VIDEO ?? null
    }

    return PERMISSIONS.ANDROID?.READ_EXTERNAL_STORAGE ?? null
  }

  return null
}

const resolveAudioLibraryPermission = () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      return PERMISSIONS.ANDROID?.READ_MEDIA_AUDIO ?? null
    }

    return PERMISSIONS.ANDROID?.READ_EXTERNAL_STORAGE ?? null
  }

  return null
}

const PERMISSION_ALIASES = {
  camera: () => (Platform.OS === 'ios' ? PERMISSIONS.IOS?.CAMERA : PERMISSIONS.ANDROID?.CAMERA),
  microphone: () =>
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS?.MICROPHONE
      : PERMISSIONS.ANDROID?.RECORD_AUDIO,
  photoLibrary: resolvePhotoLibraryPermission,
  videoLibrary: resolveVideoLibraryPermission,
  audioLibrary: resolveAudioLibraryPermission,
  photoLibraryAddOnly: () =>
    Platform.OS === 'ios' ? PERMISSIONS.IOS?.PHOTO_LIBRARY_ADD_ONLY : null,
  contacts: () =>
    Platform.OS === 'ios' ? PERMISSIONS.IOS?.CONTACTS : PERMISSIONS.ANDROID?.READ_CONTACTS,
  calendar: () =>
    Platform.OS === 'ios' ? PERMISSIONS.IOS?.CALENDARS : PERMISSIONS.ANDROID?.READ_CALENDAR,
  reminders: () => (Platform.OS === 'ios' ? PERMISSIONS.IOS?.REMINDERS : null),
  locationWhenInUse: () =>
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS?.LOCATION_WHEN_IN_USE
      : PERMISSIONS.ANDROID?.ACCESS_FINE_LOCATION,
  locationAlways: () =>
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS?.LOCATION_ALWAYS
      : PERMISSIONS.ANDROID?.ACCESS_BACKGROUND_LOCATION,
  locationCoarse: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.ACCESS_COARSE_LOCATION : null,
  bluetooth: () =>
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS?.BLUETOOTH
      : PERMISSIONS.ANDROID?.BLUETOOTH_CONNECT,
  bluetoothScan: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.BLUETOOTH_SCAN : null,
  bluetoothAdvertise: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.BLUETOOTH_ADVERTISE : null,
  speechRecognition: () =>
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS?.SPEECH_RECOGNITION
      : PERMISSIONS.ANDROID?.RECORD_AUDIO,
  motion: () => (Platform.OS === 'ios' ? PERMISSIONS.IOS?.MOTION : null),
  faceId: () => (Platform.OS === 'ios' ? PERMISSIONS.IOS?.FACE_ID : null),
  siri: () => (Platform.OS === 'ios' ? PERMISSIONS.IOS?.SIRI : null),
  appTrackingTransparency: () =>
    Platform.OS === 'ios' ? PERMISSIONS.IOS?.APP_TRACKING_TRANSPARENCY : null,
  mediaLocation: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.ACCESS_MEDIA_LOCATION : null,
  activityRecognition: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.ACTIVITY_RECOGNITION : null,
  phoneCall: () => (Platform.OS === 'android' ? PERMISSIONS.ANDROID?.CALL_PHONE : null),
  phoneState: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.READ_PHONE_STATE : null,
  phoneNumbers: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.READ_PHONE_NUMBERS : null,
  answerPhoneCalls: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.ANSWER_PHONE_CALLS : null,
  smsRead: () => (Platform.OS === 'android' ? PERMISSIONS.ANDROID?.READ_SMS : null),
  smsSend: () => (Platform.OS === 'android' ? PERMISSIONS.ANDROID?.SEND_SMS : null),
  smsReceive: () => (Platform.OS === 'android' ? PERMISSIONS.ANDROID?.RECEIVE_SMS : null),
  mmsReceive: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.RECEIVE_MMS : null,
  wapPushReceive: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.RECEIVE_WAP_PUSH : null,
  bodySensors: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.BODY_SENSORS : null,
  bodySensorsBackground: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.BODY_SENSORS_BACKGROUND : null,
  nearbyWifiDevices: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.NEARBY_WIFI_DEVICES : null,
  storageRead: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.READ_EXTERNAL_STORAGE : null,
  storageWrite: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.WRITE_EXTERNAL_STORAGE : null,
  manageExternalStorage: () =>
    Platform.OS === 'android' ? PERMISSIONS.ANDROID?.MANAGE_EXTERNAL_STORAGE : null,
  notifications: () => null
}

const resolvePermissionValue = (permissionOrAlias) => {
  if (!permissionOrAlias || typeof permissionOrAlias !== 'string') return null

  if (permissionOrAlias.includes('.permission.')) {
    return permissionOrAlias
  }

  const aliasResolver = PERMISSION_ALIASES[permissionOrAlias]
  if (aliasResolver) {
    return aliasResolver() ?? null
  }

  const platformGroup = getPermissionGroup()
  return platformGroup[permissionOrAlias] ?? null
}

const normalizePermissionError = (error) => {
  if (error instanceof Error) return error
  return new Error('Failed to handle permission')
}

/**
 * @param {string} permissionOrAlias - Alias tự định nghĩa hoặc permission string thực tế
 * @param {{ throwOnBlocked?: boolean }} [options]
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 */
export const requestPermission = async (
  permissionOrAlias,
  options = {}
) => {
  const { throwOnBlocked = true } = options
  const permission = resolvePermissionValue(permissionOrAlias)

  if (!permission) return false

  try {
    const status = await check(permission)

    if (isGrantedStatus(status)) {
      return true
    }

    if (status === RESULTS.DENIED) {
      const requestStatus = await request(permission)
      return isGrantedStatus(requestStatus)
    }

    if (status === RESULTS.BLOCKED && throwOnBlocked) {
      throw new Error(DEFAULT_BLOCKED_MESSAGE)
    }

    return false
  } catch (error) {
    logger.error('requestPermission', `Permission error (${permissionOrAlias}):`, error)
    throw normalizePermissionError(error)
  }
}

/**
 * @param {string} permissionOrAlias - Alias tự định nghĩa hoặc permission string thực tế
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 */
export const checkPermission = async (permissionOrAlias) => {
  const permission = resolvePermissionValue(permissionOrAlias)
  if (!permission) return false

  try {
    const status = await check(permission)
    return isGrantedStatus(status)
  } catch (error) {
    logger.error('checkPermission', `Check permission error (${permissionOrAlias}):`, error)
    return false
  }
}

/**
 * @param {string[]} permissionAliases - Danh sách alias hoặc permission string
 * @returns {Promise<Record<string, boolean>>}
 */
export const requestPermissions = async (permissionAliases = []) => {
  const uniqueAliases = Array.from(new Set(permissionAliases.filter(Boolean)))

  const permissionEntries = uniqueAliases
    .map((alias) => [alias, resolvePermissionValue(alias)])
    .filter(([, permission]) => Boolean(permission))

  if (!permissionEntries.length) return {}

  const aliases = permissionEntries.map(([alias]) => alias)
  const permissionValues = permissionEntries.map(([, permission]) => permission)

  try {
    const statuses = await checkMultiple(permissionValues)
    const deniedPermissions = permissionValues.filter(
      (permission) => statuses[permission] === RESULTS.DENIED
    )

    let requestedStatuses = {}
    if (deniedPermissions.length) {
      requestedStatuses = await requestMultiple(deniedPermissions)
    }

    return aliases.reduce((acc, alias, index) => {
      const permission = permissionValues[index]
      const finalStatus =
        requestedStatuses[permission] ?? statuses[permission] ?? RESULTS.UNAVAILABLE
      acc[alias] = isGrantedStatus(finalStatus)
      return acc
    }, {})
  } catch (error) {
    logger.error('requestPermissions', 'Batch permission request error:', error)
    return aliases.reduce((acc, alias) => {
      acc[alias] = false
      return acc
    }, {})
  }
}

/**
 * @returns {{ ios: string[], android: string[], windows: string[], aliases: string[] }}
 */
export const getAllSupportedPermissionKeys = () => ({
  ios: Object.keys(PERMISSIONS.IOS ?? {}),
  android: Object.keys(PERMISSIONS.ANDROID ?? {}),
  windows: Object.keys(PERMISSIONS.WINDOWS ?? {}),
  aliases: Object.keys(PERMISSION_ALIASES)
})

/**
 * @param {string} permission - Quyền thông thường (Camera, Ảnh, Location,...)
 * @returns {Promise.boolean>} - Trả về true nếu quyền được cấp
 */
const handleStandardPermission = async (permission) => {
  return await requestPermission(permission)
}

/**
 * Xin quyền truy cập camera
 * - iOS: PERMISSIONS.IOS.CAMERA
 * - Android: PERMISSIONS.ANDROID.CAMERA
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 * @throws {Error} - Ném lỗi với message nếu quyền bị block hoặc có lỗi khác xảy ra
 */
export const requestCameraPermission = async () => {
  return await requestPermission('camera')
}

/**
 * Xin quyền truy cập thư viện ảnh (Photo Library)
 * - iOS: PERMISSIONS.IOS.PHOTO_LIBRARY
 * - Android: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE (Android 12+) hoặc PERMISSIONS.ANDROID.READ_MEDIA_IMAGES (Android 13+)
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 * @throws {Error} - Ném lỗi với message nếu quyền bị block hoặc có lỗi khác xảy ra
 */
export const requestPhotoPermission = async () => {
  return await requestPermission('photoLibrary')
}

/**
 * Xin quyền truy cập thư viện video (Video Library)
 * - iOS: PERMISSIONS.IOS.PHOTO_LIBRARY
 * - Android: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE (Android 12+) hoặc PERMISSIONS.ANDROID.READ_MEDIA_VIDEO (Android 13+)
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 * @throws {Error} - Ném lỗi với message nếu quyền bị block hoặc có lỗi khác xảy ra
 */
export const requestVideoPermission = async () => {
  return await requestPermission('videoLibrary')
}

/**
 * Xin quyền truy cập thư viện âm thanh (Audio Library)
 * - iOS: PERMISSIONS.IOS.PHOTO_LIBRARY
 * - Android: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE (Android 12+) hoặc PERMISSIONS.ANDROID.READ_MEDIA_AUDIO (Android 13+)
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 * @throws {Error} - Ném lỗi với message nếu quyền bị block hoặc có lỗi khác xảy ra
 */
export const requestAudioLibraryPermission = async () => {
  return await requestPermission('audioLibrary')
}

export const requestMicrophonePermission = async () => {
  return await requestPermission('microphone')
}

export const requestLocationWhenInUsePermission = async () => {
  return await requestPermission('locationWhenInUse')
}

export const requestLocationAlwaysPermission = async () => {
  return await requestPermission('locationAlways')
}

export const requestContactsPermission = async () => {
  return await requestPermission('contacts')
}

export const requestCalendarPermission = async () => {
  return await requestPermission('calendar')
}

export const requestBluetoothPermission = async () => {
  return await requestPermission('bluetooth')
}

/**
 * Xin quyền nhận thông báo đẩy (Push Notifications)
 * @returns {Promise<boolean>} - Trả về true nếu quyền được cấp
 * @throws {Error} - Ném lỗi với message nếu quyền bị block hoặc có lỗi khác xảy ra
 */
export const requestNotificationPermission = async () => {
  try {
    const { status } = await checkNotifications()

    if (isGrantedStatus(status)) {
      return true
    }

    if (status === RESULTS.DENIED) {
      const { status: requestStatus } = await requestNotifications(['alert', 'sound', 'badge'])
      return requestStatus === RESULTS.GRANTED
    }

    if (status === RESULTS.BLOCKED) {
      throw new Error(DEFAULT_BLOCKED_MESSAGE)
    }

    return false
  } catch (error) {
    logger.error('requestNotificationPermission', 'Lỗi xin quyền thông báo:', error)
    throw new Error('Failed to request notification permission')
  }
}

export const checkNotificationPermission = async () => {
  try {
    const { status } = await checkNotifications()
    return isGrantedStatus(status)
  } catch (error) {
    logger.error('checkNotificationPermission', 'Check notification permission error:', error)
    return false
  }
}

export const requestCommonContentPermissions = async () => {
  const result = await requestPermissions([
    'photoLibrary',
    'videoLibrary',
    'camera',
    'microphone'
  ])

  return {
    photoLibrary: result.photoLibrary ?? false,
    videoLibrary: result.videoLibrary ?? false,
    camera: result.camera ?? false,
    microphone: result.microphone ?? false
  }
}

export const PermissionAliases = Object.freeze({
  ...Object.keys(PERMISSION_ALIASES).reduce((acc, key) => {
    acc[key] = key
    return acc
  }, {})
})

export const resolvePermissionAlias = (alias) => resolvePermissionValue(alias)

/**
 * Backward-compatible alias.
 * @deprecated Dùng requestPermission(permission) thay cho handlePermission(permission)
 */
export const handlePermission = async (permission) => {
  return await handleStandardPermission(permission)
}
