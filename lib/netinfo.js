import NetInfo from '@react-native-community/netinfo'

export const NETWORK_OFFLINE_ERROR_CODE = 'NETWORK_OFFLINE'
export const NETWORK_OFFLINE_MESSAGE =
  'No internet connection. Please reconnect and try again.'

const DEFAULT_MAX_NETWORK_RETRIES = 2
const DEFAULT_RETRY_BASE_DELAY_MS = 500
const DEFAULT_RETRY_MAX_DELAY_MS = 2500
const RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504]
const RETRYABLE_NETWORK_ERROR_PATTERNS = [
  'network request failed',
  'network error',
  'failed to fetch',
  'timeout',
  'timed out',
  'socket hang up',
  'connection lost',
  'econnreset',
  'econnaborted',
  'ehostunreach',
  'enetunreach',
  'enotfound',
  'unable to resolve host'
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const isOnlineNetworkState = (networkState = {}) =>
  networkState?.isConnected !== false &&
  networkState?.isInternetReachable !== false

export const fetchNetworkState = () => NetInfo.fetch()

export const subscribeNetworkState = (listener) =>
  NetInfo.addEventListener(listener)

export const createOfflineError = () => {
  const offlineError = new Error(NETWORK_OFFLINE_MESSAGE)
  offlineError.code = NETWORK_OFFLINE_ERROR_CODE
  return offlineError
}

export const isOfflineError = (error) =>
  error?.code === NETWORK_OFFLINE_ERROR_CODE

export const resolveErrorMessage = (error, fallbackMessage) => {
  if (isOfflineError(error)) {
    return NETWORK_OFFLINE_MESSAGE
  }

  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  if (message) {
    return message
  }

  return fallbackMessage
}

export const assertOnlineConnection = async () => {
  try {
    const networkState = await fetchNetworkState()
    if (!isOnlineNetworkState(networkState)) {
      throw createOfflineError()
    }
  } catch (error) {
    if (isOfflineError(error)) {
      throw error
    }
  }
}

const isRetryableNetworkError = (error) => {
  if (!error || isOfflineError(error)) {
    return false
  }

  if (
    typeof error?.code === 'number' &&
    RETRYABLE_STATUS_CODES.includes(error.code)
  ) {
    return true
  }

  const message =
    typeof error?.message === 'string' ? error.message.toLowerCase() : ''
  if (!message) {
    return false
  }

  return RETRYABLE_NETWORK_ERROR_PATTERNS.some((pattern) =>
    message.includes(pattern)
  )
}

export const withNetworkRetry = async (
  operation,
  {
    action = 'request',
    maxRetries = DEFAULT_MAX_NETWORK_RETRIES,
    retryBaseDelayMs = DEFAULT_RETRY_BASE_DELAY_MS,
    retryMaxDelayMs = DEFAULT_RETRY_MAX_DELAY_MS,
    onRetry = null
  } = {}
) => {
  let attempt = 0

  while (attempt <= maxRetries) {
    await assertOnlineConnection()

    try {
      return await operation()
    } catch (error) {
      const canRetry = attempt < maxRetries && isRetryableNetworkError(error)
      if (!canRetry) {
        throw error
      }

      const delayMs = Math.min(retryBaseDelayMs * 2 ** attempt, retryMaxDelayMs)

      if (typeof onRetry === 'function') {
        onRetry({
          action,
          attempt: attempt + 1,
          delayMs,
          reason: error?.message,
          error
        })
      }

      await sleep(delayMs)
      attempt += 1
    }
  }

  throw new Error('Retry operation failed unexpectedly')
}
