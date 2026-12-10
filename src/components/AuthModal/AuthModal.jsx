import { useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { firebaseAuth, firebaseConfigured } from '../../auth/firebase'
import styles from './AuthModal.module.css'

const errorMessages = {
  'auth/email-already-in-use': 'Аккаунт с этой почтой уже есть. Переключись на вход.',
  'auth/invalid-email': 'Проверь адрес электронной почты.',
  'auth/invalid-credential': 'Почта или пароль не подошли.',
  'auth/user-not-found': 'Аккаунт не найден. Сначала зарегистрируйся.',
  'auth/wrong-password': 'Неверный пароль. Попробуй ещё раз.',
  'auth/weak-password': 'Пароль должен содержать не менее 6 символов.',
  'auth/popup-closed-by-user': 'Окно Google закрыто до завершения входа.',
  'auth/popup-blocked': 'Браузер заблокировал окно Google. Разреши всплывающие окна и повтори попытку.',
  'auth/unauthorized-domain': 'Этот адрес сайта не добавлен в разрешённые домены Firebase.',
  'auth/account-exists-with-different-credential': 'Для этой почты уже используется другой способ входа. Войди через него.',
}

function GoogleMark() {
  return (
    <svg className={styles.googleMark} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 17.9l6.8-5.2Z" />
      <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  )
}

function AuthModal({ onClose }) {
  const [mode, setMode] = useState('register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose])

  const showAuthError = (authError) => {
    setError(errorMessages[authError?.code] || 'Не получилось войти. Проверь данные и попробуй ещё раз.')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!firebaseAuth) {
      setError('Firebase пока не настроен. Заполни .env.local значениями из .env.example, чтобы включить аккаунты.')
      return
    }

    setIsBusy(true)
    try {
      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password)
        const displayName = name.trim()
        if (displayName) await updateProfile(credential.user, { displayName })
      } else {
        await signInWithEmailAndPassword(firebaseAuth, email.trim(), password)
      }
      onClose()
    } catch (authError) {
      showAuthError(authError)
    } finally {
      setIsBusy(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    if (!firebaseAuth) {
      setError('Firebase пока не настроен. Заполни .env.local значениями из .env.example, чтобы включить вход через Google.')
      return
    }

    setIsBusy(true)
    try {
      await signInWithPopup(firebaseAuth, new GoogleAuthProvider())
      onClose()
    } catch (authError) {
      showAuthError(authError)
    } finally {
      setIsBusy(false)
    }
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  return (
    <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className={styles.close} type="button" onClick={onClose} aria-label="Закрыть окно входа">×</button>
        <div className={styles.brandMark} aria-hidden="true">✦</div>
        <p className={styles.eyebrow}>HOSHI · ТВОЙ МИР АНИМЕ</p>
        <h1 id="auth-title">{mode === 'register' ? 'Создай аккаунт' : 'С возвращением'}</h1>
        <p className={styles.subtitle}>{mode === 'register' ? 'Сохраняй любимые истории и возвращайся к ним.' : 'Войди, чтобы открыть своё избранное.'}</p>

        <button className={styles.googleButton} type="button" onClick={handleGoogleSignIn} disabled={isBusy}>
          <GoogleMark />
          {isBusy ? 'Подключаем…' : 'Продолжить через Google'}
        </button>

        <div className={styles.divider}><span>или через почту</span></div>

        <form className={styles.form} onSubmit={handleSubmit}>
          {mode === 'register' && <label>Имя<input type="text" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Как к тебе обращаться" required /></label>}
          <label>Электронная почта<input type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          <label>Пароль<input type="password" name="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Не менее 6 символов" minLength={6} required /></label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.submitButton} type="submit" disabled={isBusy}>{isBusy ? 'Подожди…' : mode === 'register' ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>

        <p className={styles.switchMode}>
          {mode === 'register' ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}{' '}
          <button type="button" onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}>
            {mode === 'register' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </p>
        {!firebaseConfigured && <p className={styles.setupNote}>Для реальной регистрации настрой Firebase Auth: включи Email/Password и Google в консоли Firebase.</p>}
      </section>
    </div>
  )
}

export default AuthModal
