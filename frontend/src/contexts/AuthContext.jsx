import { useCallback, useEffect, useState } from 'react'
import { getMe, loginAccount } from '../services/api'
import AuthContext from './auth-context'

function toClientUser(profile) {
  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    nim: profile.nim,
    role: profile.role === 'ADMIN' ? 'admin' : 'user',
    phone: profile.phone,
    studyProgram: profile.study_program,
    intakeYear: profile.intake_year,
    campus: profile.campus,
    instagramUsername: profile.instagram_username,
  }
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    localStorage.removeItem('user')
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [authReady, setAuthReady] = useState(false)

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }, [])

  const storeProfile = useCallback((profile) => {
    const userData = toClientUser(profile)
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
    return userData
  }, [])

  useEffect(() => {
    const restoreSession = async () => {
      if (!localStorage.getItem('token')) {
        logout()
        setAuthReady(true)
        return
      }

      try {
        storeProfile(await getMe())
      } catch {
        logout()
      } finally {
        setAuthReady(true)
      }
    }

    const handleUnauthorized = () => logout()
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    restoreSession()
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [logout, storeProfile])

  const login = async (email, password) => {
    const { token } = await loginAccount({ email, password })
    if (!token) throw new Error('The server did not return an authentication token.')

    localStorage.setItem('token', token)
    try {
      return storeProfile(await getMe())
    } catch (error) {
      logout()
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuth: Boolean(user),
        authReady,
        updateProfile: storeProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
