import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { firebaseAuth } from './firebase'
import AuthModal from '../components/AuthModal/AuthModal'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)

  useEffect(() => {
    if (!firebaseAuth) return undefined
    return onAuthStateChanged(firebaseAuth, setUser)
  }, [])

  const value = useMemo(() => ({
    user,
    openAuth: () => setIsAuthOpen(true),
    closeAuth: () => setIsAuthOpen(false),
    logout: () => firebaseAuth ? signOut(firebaseAuth) : Promise.resolve(),
  }), [user])

  return (
    <AuthContext.Provider value={value}>
      {children}
      {isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} />}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
