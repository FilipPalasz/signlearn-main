import { createContext, useContext, useState } from 'react'

const AppContext = createContext(null)

const DEFAULT_AVATAR = {
  id: 'jellyboop',
  name: 'JellyBoop',
  image: 'https://www.figma.com/api/mcp/asset/34c1bf20-3da7-4f31-a341-3557f6d72c3c'
}

export function AppProvider({ children }) {
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR)
  const [progress, setProgress] = useState({}) // { letterId: true }

  return (
    <AppContext.Provider value={{ avatar, setAvatar, progress, setProgress }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
