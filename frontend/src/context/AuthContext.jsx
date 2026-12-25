
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  loginUser,
  getCurrentUser,
} from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the existing login session
  useEffect(() => {
    const restoreSession = async () => {
      const savedToken = localStorage.getItem('access_token')

      if (!savedToken) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser(savedToken)

        setToken(savedToken)
        setUser(currentUser)
      } catch (error) {
        localStorage.removeItem('access_token')
        setToken(null)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Login
  const login = async (email, password) => {
    const response = await loginUser(email, password)

    const accessToken = response.access_token
    const loggedInUser = response.user

    localStorage.setItem('access_token', accessToken)

    setToken(accessToken)
    setUser(loggedInUser)

    return loggedInUser
  }

  // Update user information in authentication context
  const updateUser = (updates) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser

      return {
        ...currentUser,
        ...updates,
      }
    })
  }

  // Logout
  const logout = () => {
    localStorage.removeItem('access_token')

    setToken(null)
    setUser(null)
  }

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Access authentication from any component
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}
