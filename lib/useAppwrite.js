import { useCallback, useEffect, useRef, useState } from 'react'

const useAppwrite = (fn, options = {}) => {
  const { autoFetch = true, deps = [] } = options
  const [data, setData] = useState([])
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
      setIsLoading(true)
    }

    try {
      const response = await fnRef.current()
      if (isMountedRef.current) {
        setData(response)
      }
      return response
    } catch (error) {
      console.log('Error', error.message)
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

  return { data, setData, isLoading, refetch: fetchData }
}

export default useAppwrite
