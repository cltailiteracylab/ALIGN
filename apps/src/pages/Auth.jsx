import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../store'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import './Auth.css'

export default function Auth({ mode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { login, signup } = useApp()
  const isLogin = mode === 'login'

  const [role, setRole] = useState(location.state?.requiredRole === 'educator' ? 'educator' : 'learner')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [keepSignedIn, setKeepSignedIn] = useState(false)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')

  const roleLabel = role === 'learner' ? 'learner' : 'educator'

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!isLogin && name.trim().length < 2) {
      nextErrors.name = 'Enter your full name.'
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    setErrors(nextErrors)
    setNotice('')
    if (Object.keys(nextErrors).length > 0) return

    const message = isLogin
      ? login(email, password, role)
      : signup(name, email, password, role)
    if (!message) navigate(location.state?.from || (role === 'educator' ? '/repository' : '/'), { replace: true })
  }

  function handleForgotPassword() {
    setNotice('Password reset is not connected in this demo yet.')
  }

  function handleGoogleSignIn() {
    setNotice('Google sign-in is a design placeholder and is not connected yet.')
  }

  return (
    <div className="signin-page">
      <header className="signin-header">
        <Link to="/" className="signin-brand" aria-label="ALIGN home">
          <img src="/align-educator-logo.jpe" alt="" className="signin-brand-image" />
          <span>ALIGN</span>
        </Link>

        {/* <div className="signin-create-account">
          <span>{isLogin ? 'New here?' : 'Already have an account?'}</span>
          <Link to={isLogin ? '/signup' : '/login'}>
            {isLogin ? 'Create an account' : 'Sign in'}
          </Link>
        </div> */}
        <div className="signin-header-actions">
          <Link to="/" className="signin-back-link">← Back to website</Link>
          <div className="signin-create-account">
            <span>{isLogin ? 'New here?' : 'Already have an account?'}</span>
            <Link to={isLogin ? '/signup' : '/login'}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </div>
        </div>
      </header>

      <main className="signin-main">
        <div className="signin-container">
          <div className="signin-intro">
            <p className="signin-eyebrow">WELCOME TO ALIGN</p>
            <h1>{isLogin ? 'Sign In' : 'Create your account'}</h1>
            <p>
              {isLogin
                ? role === 'learner'
                  ? 'Pick up where you left off on your learning journey.'
                  : 'Access your teaching resources and educator workspace.'
                : role === 'learner'
                  ? 'Create an account to explore and build your AI literacy.'
                  : 'Create an educator account to explore and share teaching resources.'}
            </p>
          </div>

          <div className="signin-role-toggle" role="group" aria-label="Account type">
            <button
              type="button"
              className={role === 'learner' ? 'active' : ''}
              onClick={() => setRole('learner')}
              aria-pressed={role === 'learner'}
            >
              Learner
            </button>
            <button
              type="button"
              className={role === 'educator' ? 'active' : ''}
              onClick={() => setRole('educator')}
              aria-pressed={role === 'educator'}
            >
              Educator
            </button>
          </div>

          {/* {location.state?.requiredRole === 'educator' && (
            <p className="signin-notice signin-role-notice" role="status">This area is for educator accounts. Choose Educator to continue.</p>
          )} */}

          <form className="signin-form" onSubmit={handleSubmit} noValidate>
            {errors.form && <p className="signin-error" role="alert">{errors.form}</p>}

            {!isLogin && (
              <div className="signin-field">
                <label htmlFor="signin-name">Full name</label>
                <input
                  id="signin-name"
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'signin-name-error' : undefined}
                  required
                />
                {errors.name && <p id="signin-name-error" className="signin-error" role="alert">{errors.name}</p>}
              </div>
            )}

            <div className="signin-field">
              <label htmlFor="signin-email">Email address</label>
              <input
                id="signin-email"
                type="email"
                placeholder="yourname@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'signin-email-error' : undefined}
                required
              />
              {errors.email && <p id="signin-email-error" className="signin-error" role="alert">{errors.email}</p>}
            </div>

            <div className="signin-field">
              <div className="signin-password-heading">
                <label htmlFor="signin-password">Password</label>
                {isLogin && (
                  <button type="button" className="signin-text-link" onClick={handleForgotPassword}>
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="signin-password-wrapper">
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'signin-password-error' : undefined}
                  required
                />
                <button
                  type="button"
                  className="signin-password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p id="signin-password-error" className="signin-error" role="alert">{errors.password}</p>}
            </div>

            {isLogin && (
              <label className="signin-remember">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(event) => setKeepSignedIn(event.target.checked)}
                />
                <span>Keep me signed in</span>
              </label>
            )}

            <button type="submit" className="signin-submit">
              {isLogin ? `Sign in as a ${roleLabel}` : `Create ${roleLabel} account`}
              <ArrowRight size={19} />
            </button>
          </form>

          <div className="signin-divider"><span>OR CONTINUE WITH</span></div>

          <button type="button" className="signin-google" onClick={handleGoogleSignIn}>
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.28 5.48-4.82 7.18l7.73 6C44.36 38.03 46.98 31.88 46.98 24.55z" />
              <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.2A23.88 23.88 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.92-2.13 15.89-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            <span>Continue with Google</span>
          </button>

          {notice && <p className="signin-notice" role="status">{notice}</p>}
        </div>
      </main>

      <footer className="signin-footer">
        <span>ALIGN</span>
        <p>AI literacy, together.</p>
      </footer>


    </div>
  )
}
