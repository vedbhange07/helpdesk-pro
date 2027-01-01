
import { createContext, useContext, useEffect, useState } from 'react'
import { loginUser, getCurrentUser } from '../services/authService'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore authentication when the application starts
  useEffect(() => {
    const restoreAuth = async () => {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const response = await getCurrentUser()

        if (response.success && response.user) {
          setUser(response.user)
        } else {
          localStorage.removeItem('token')
        }
      } catch (error) {
        localStorage.removeItem('token')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreAuth()
  }, [])

  const login = async (credentials) => {
    const response = await loginUser(credentials)

    if (!response.token || !response.user) {
      throw new Error('Invalid login response from server.')
    }

    localStorage.setItem('token', response.token)
    setUser(response.user)

    return response
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: Boolean(user),
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
