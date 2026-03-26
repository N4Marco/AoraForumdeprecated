import { useEffect, useState } from 'react'

export const useTopic = (serverTopics) => {
  const [localTopics, setLocalTopics] = useState([])

  useEffect(() => {
    setLocalTopics(serverTopics ?? [])
  }, [serverTopics])

  return {
    localTopics,
    setLocalTopics
  }
}
