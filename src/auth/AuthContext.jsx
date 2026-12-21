import { useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { firebaseAuth } from './firebase'
import { AuthContext } from './authContext'
import AuthModal from '../components/AuthModal/AuthModal'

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
