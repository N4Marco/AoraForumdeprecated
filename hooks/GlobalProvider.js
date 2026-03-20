import { createContext, useContext, useEffect, useState } from 'react'
import { getCurrentUser } from '../lib/appwrite'

const GlobalContext = createContext()

export const useGlobalContext = () => useContext(GlobalContext)

const GlobalProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [serverUser, setServerUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCancelled = false

    getCurrentUser()
      .then((res) => {
        if (isCancelled) return
        if (res) {
          setIsLoggedIn(true)
          setServerUser(res)
        } else {
          setIsLoggedIn(false)
          setServerUser(null)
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

  return (
    <GlobalContext.Provider
      value={{
        isLoggedIn,
        setIsLoggedIn,
        serverUser,
        setServerUser,
        isLoading
      }}
    >
      {children}
    </GlobalContext.Provider>
  )
}

export default GlobalProvider
