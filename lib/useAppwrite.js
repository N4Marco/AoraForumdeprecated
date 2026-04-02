import { useCallback, useEffect, useRef, useState } from 'react'
import { createLogger } from '../utils/logger'

const logger = createLogger('lib/useAppwrite')

const useAppwrite = (fn, options = {}) => {
  const { autoFetch = true, deps = [], initialData = [] } = options

  const [data, setData] = useState(initialData)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(autoFetch)
  const fnRef = useRef(fn)
  const isMountedRef = useRef(true)

  useEffect(() => {
    fnRef.current = fn
  }, [fn])

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const fetchData = useCallback(async () => {
    if (isMountedRef.current) {
      setError(null)
      setIsLoading(true)
    }

    try {
      const response = await fnRef.current()
      if (isMountedRef.current) {
        setData(response)
      }
      return response
    } catch (error) {
      if (isMountedRef.current) {
        setError(error)
      }
      logger.error('fetchData', 'Error', error.message)
      return null
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!autoFetch) {
      setIsLoading(false)
      return
    }

    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch, fetchData, ...deps])

  return {
    data,
    serverData: data,
    error,
    isLoading,
    refetch: fetchData
  }
}

export default useAppwrite
