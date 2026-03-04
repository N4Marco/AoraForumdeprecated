import { useEffect, useState } from 'react'
import {
  fetchNetworkState,
  isOnlineNetworkState,
  subscribeNetworkState
} from '../lib/netinfo'

const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true)
  const [isCheckingConnection, setIsCheckingConnection] = useState(true)

  useEffect(() => {
    let isMounted = true

    const applyNetworkState = (networkState = {}) => {
      if (!isMounted) return
      setIsOnline(isOnlineNetworkState(networkState))
      setIsCheckingConnection(false)
    }

    const unsubscribe = subscribeNetworkState((networkState) => {
      applyNetworkState(networkState)
    })

    fetchNetworkState()
      .then((networkState) => {
        applyNetworkState(networkState)
      })
      .catch(() => {
        if (!isMounted) return
        setIsCheckingConnection(false)
      })

    return () => {
      isMounted = false
      unsubscribe()
    }
  }, [])

  return {
    isOnline,
    isCheckingConnection
  }
}

export default useNetworkStatus
