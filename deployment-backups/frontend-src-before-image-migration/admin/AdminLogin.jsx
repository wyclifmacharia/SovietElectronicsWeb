import { apiFetch } from "../config/api";


import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import './AdminLogin.css'

export default function AdminLogin({ onLogin }) {
  const navigate = useNavigate()
  const submittingRef = useRef(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    if (submittingRef.current) return

    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !password) {
      setErrorMessage('Enter your email and password.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setErrorMessage('')

    try {
      // 1. Authenticate against the existing Express backend.
      const response = await apiFetch('/api/admin/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      })

      const result = await response.json().catch(() => null)

      if (
        !response.ok ||
        result?.success !== true ||
        typeof result?.token !== 'string' ||
        !result.token
      ) {
        if (response.status === 401) {
          throw new Error('Invalid email or password.')
        }

        if (response.status === 429) {
          throw new Error(
            'Too many login attempts. Please try again later.'
          )
        }

        throw new Error(
          result?.message || 'Unable to sign in.'
        )
      }

      // 2. Verify the token with the protected /me endpoint.
      const verifyResponse = await apiFetch('/api/admin/auth/me', {
        headers: {
          Authorization: `Bearer ${result.token}`,
        },
        cache: 'no-store',
      })

      const verified = await verifyResponse
        .json()
        .catch(() => null)

      if (
        !verifyResponse.ok ||
        verified?.success !== true ||
        !verified?.admin ||
        verified.admin.isActive === false
      ) {
        throw new Error(
          'Administrator verification failed.'
        )
      }

      // 3. Retain the authenticated session in React memory.
      onLogin({
        token: result.token,
        admin: verified.admin,
      })

      navigate('/admin', { replace: true })
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'An unexpected login error occurred.'
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="al-page">
      <div className="al-showcase">
        <Link className="al-brand" to="/">
          <span className="al-brand-symbol">S.</span>

          <span>
            <strong>SOVIET</strong>
            <small>BUSINESS</small>
          </span>
        </Link>

        <div className="al-showcase-content">
          <span className="al-eyebrow">
            PRIVATE ADMINISTRATION
          </span>

          <h1>
            Control with
            <span>clarity.</span>
          </h1>

          <p>
            A thoughtfully designed workspace for managing
            the people, projects, and operations behind
            Soviet Business.
          </p>

          <div className="al-artwork" aria-hidden="true">
            <div className="al-art-ring al-art-ring-one" />
            <div className="al-art-ring al-art-ring-two" />
            <div className="al-art-square" />
            <span>S</span>
          </div>
        </div>

        <div className="al-showcase-bottom">
          <span>SOVIET BUSINESS / ADMINISTRATION</span>
          <span>BUILT FOR EXCELLENCE</span>
        </div>
      </div>

      <div className="al-login-side">
        <div className="al-login-content">
          <div className="al-topline">
            <span className="al-status-dot" />
            SECURE ADMIN ACCESS
          </div>

          <span className="al-section-number">
            01 / AUTHENTICATION
          </span>

          <h2>Welcome back.</h2>

          <p className="al-subtitle">
            Sign in to manage your Soviet Business workspace.
          </p>

          <form
            className="al-form"
            onSubmit={handleSubmit}
          >
            <div className="al-field">
              <label htmlFor="admin-email">
                Email address
              </label>

              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                placeholder="admin@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrorMessage('')
                }}
                disabled={submitting}
                required
              />
            </div>

            <div className="al-field">
              <label htmlFor="admin-password">
                Password
              </label>

              <div className="al-password-wrapper">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrorMessage('')
                  }}
                  disabled={submitting}
                  required
                />

                <button
                  type="button"
                  className="al-password-toggle"
                  disabled={submitting}
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword((visible) => !visible)
                  }
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                className="al-error"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <button
              className="al-submit"
              type="submit"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? 'Verifying administrator...'
                  : 'Sign in to dashboard'}
              </span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="al-security-note">
            <span aria-hidden="true">◆</span>
            <p>
              Authorized administrators only.
              Access is verified by the Soviet Business
              backend.
            </p>
          </div>

          <Link className="al-back" to="/">
            ← Return to public website
          </Link>
        </div>

        <div className="al-login-footer">
          <span>
            © {new Date().getFullYear()} Soviet Business
          </span>

          <span>ADMIN PORTAL</span>
        </div>
      </div>
    </main>
  )
}
