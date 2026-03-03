import { createContext, useContext, useEffect, useState } from 'react'
import { getCurrentUser } from '../lib/appwrite'

const GlobalContext = createContext()

export const useGlobalContext = () => useContext(GlobalContext)

const GlobalProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCancelled = false

    getCurrentUser({ logAction: false })
      .then((res) => {
        if (isCancelled) return
        if (res) {
          setIsLoggedIn(true)
          setUser(res)
        } else {
          setIsLoggedIn(false)
          setUser(null)
        }
      })
      .catch((error) => {
        if (isCancelled) return
        console.log(error)
      })
      .finally(() => {
        if (isCancelled) return
        setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (isLoading || !isLoggedIn || user) return
    let isCancelled = false

    getCurrentUser({ logAction: false })
      .then((res) => {
        if (isCancelled) return
        if (res) {
          setUser(res)
          return
        }
        setUser(null)
        setIsLoggedIn(false)
      })
      .catch((error) => {
        if (isCancelled) return
        console.log(error)
      })

    return () => {
      isCancelled = true
    }
  }, [isLoading, isLoggedIn, user])

  return (
    <GlobalContext.Provider
      value={{
        isLoggedIn,
        setIsLoggedIn,
        user,
        setUser,
        isLoading
      }}
    >
      {children}
    </GlobalContext.Provider>
  )
}

export default GlobalProvider
