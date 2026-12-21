import { apiFetch } from "../config/api";
import { useEffect, useMemo, useState } from 'react'
import './AdminUsers.css'

const INITIAL = { name: '', email: '', password: '', confirm: '', role: 'ADMIN' }

const displayDate = (value) => {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
  }).format(date)
}

export default function AdminUsers({ token }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(INITIAL)
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  // In-memory, one-time password visibility. Never persisted or returned by GET.
  const [newAccountSecret, setNewAccountSecret] = useState(null)
  const [showNewAccountSecret, setShowNewAccountSecret] = useState(false)
  const [search, setSearch] = useState('')
  const [refresh, setRefresh] = useState(0)

  // One-time disclosure expires automatically after two minutes.
  useEffect(() => {
    if (!newAccountSecret) return undefined
    const timeout = setTimeout(() => {
      setNewAccountSecret(null)
      setShowNewAccountSecret(false)
    }, 120000)
    return () => clearTimeout(timeout)
  }, [newAccountSecret])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await apiFetch('/api/admin/users', {
          signal: controller.signal,
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || payload.success !== true || !Array.isArray(payload.users)) {
          throw new Error(payload.message || 'Unable to retrieve administrator accounts.')
        }
        if (!controller.signal.aborted) {
          setUsers(payload.users)
          setError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || 'Unable to retrieve accounts.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [token, refresh])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return users.filter((user) => [user.name, user.email, user.role]
      .some((field) => String(field || '').toLowerCase().includes(needle)))
  }, [search, users])

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  function clearNewAccountPassword() {
    setNewAccountSecret(null)
    setShowNewAccountSecret(false)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setForm(INITIAL)
    setShowPassword(false)
    setShowConfirm(false)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    if (form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const response = await apiFetch('/api/admin/users', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || payload.success !== true) {
        throw new Error(payload.message || 'Unable to create administrator.')
      }
      setSuccess((payload.message || 'Administrator created successfully.') +
        ' The new password can be shown in the Password column for up to two minutes. Share it securely.')
      // Only the most recently created password is available, and only until
      // cleared, refreshed, or this component unmounts.
      setNewAccountSecret(payload.user?.id != null
        ? { id: String(payload.user.id), password: form.password }
        : null)
      setShowNewAccountSecret(false)
      setShowPassword(false)
      setShowConfirm(false)
      setForm(INITIAL)
      setFormOpen(false)
      setLoading(true)
      setRefresh((value) => value + 1)
    } catch (err) {
      setError(err.message || 'Unable to create administrator.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="au-panel" aria-label="Administrator users management">
      <div className="au-head">
        <div>
          <span className="au-eyebrow">ACCESS CONTROL / SUPER ADMIN ONLY</span>
          <h2>Administrator accounts</h2>
          <p>Create and review administrator accounts. Assign a role to limit access to the appropriate dashboard modules.</p>
        </div>
        <button className="au-primary" type="button" onClick={() => {
          setForm(INITIAL)
          setShowPassword(false)
          setShowConfirm(false)
          clearNewAccountPassword()
          setError('')
          setSuccess('')
          setFormOpen(true)
        }}>
          + Add administrator
        </button>
      </div>

      {success && <div className="au-feedback au-success" role="status">{success}</div>}
      {!formOpen && error && <div className="au-feedback au-error" role="alert">{error}</div>}

      <div className="au-toolbar">
        <label htmlFor="au-search">Search accounts</label>
        <input id="au-search" type="search" value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, email or role" />
        <span>{filtered.length} of {users.length} administrator(s)</span>
      </div>

      {loading ? <p role="status" className="au-state">Loading administrator accounts...</p> : (
        <div className="au-table-wrap">
          <table className="au-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last login</th><th>Password</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}>No matching administrator accounts.</td></tr>
              ) : filtered.map((user) => (
                <tr key={user.id}>
                  <td><strong>{user.name}</strong></td>
                  <td>{user.email}</td>
                  <td><span className={user.role === 'SUPER_ADMIN' ? 'au-role au-role-super' : 'au-role'}>
                    {String(user.role || '').replaceAll('_', ' ')}
                  </span></td>
                  <td><span className={user.is_active ? 'au-active' : 'au-inactive'}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span></td>
                  <td>{displayDate(user.last_login_at)}</td>
                  <td>
                    {newAccountSecret?.id === String(user.id) ? (
                      <div className="au-password-cell">
                        <code className="au-temp-password">
                          {showNewAccountSecret ? newAccountSecret.password : '••••••'}
                        </code>
                        <button type="button" className="au-cell-action"
                          onClick={() => setShowNewAccountSecret((value) => !value)}
                          aria-label={showNewAccountSecret ? 'Hide newly created password' : 'Show newly created password'}>
                          {showNewAccountSecret ? 'Hide' : 'Show'}
                        </button>
                        <button type="button" className="au-cell-action au-cell-clear"
                          onClick={clearNewAccountPassword}>
                          Clear
                        </button>
                      </div>
                    ) : (
                      <span className="au-password-unavailable" title="Stored as a secure password hash; original password cannot be retrieved.">
                        Not available
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="au-form-backdrop" role="presentation" onClick={(event) => {
          if (event.target === event.currentTarget) closeForm()
        }}>
          <div className="au-form-dialog" role="dialog" aria-modal="true" aria-labelledby="au-form-title">
            <div className="au-form-header">
              <div>
                <span className="au-eyebrow">SUPER ADMIN AUTHORIZATION</span>
                <h3 id="au-form-title">Create administrator</h3>
              </div>
              <button type="button" className="au-close" aria-label="Close dialog" onClick={closeForm} disabled={saving}>×</button>
            </div>
            <form onSubmit={submit}>
              <div className="au-fields">
                <label>Full name
                  <input autoFocus required maxLength={100} autoComplete="off" value={form.name}
                    onChange={(e) => change('name', e.target.value)} />
                </label>
                <label>Email address
                  <input type="email" required maxLength={191} autoComplete="off" value={form.email}
                    onChange={(e) => change('email', e.target.value)} />
                </label>
                <label>Administrator role
                  <select value={form.role} onChange={(e) => change('role', e.target.value)}>
                    <option value="ADMIN">ADMIN </option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN </option>
                    <option value="MANAGER">MANAGER </option>
                    <option value="CONTENT_MANAGER">CONTENT_MANAGER </option>
                    <option value="BOOKING_MANAGER">BOOKING_MANAGER </option>
                  </select>
                </label>
                <div className="au-field">
                  <label htmlFor="au-new-password">Password</label>
                  <span className="au-password-field">
                    <input id="au-new-password" type={showPassword ? 'text' : 'password'}
                      required minLength={6} autoComplete="new-password" value={form.password}
                      onChange={(e) => change('password', e.target.value)} />
                    <button type="button" className="au-password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}>
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </span>
                </div>
                <div className="au-field">
                  <label htmlFor="au-confirm-password">Confirm password</label>
                  <span className="au-password-field">
                    <input id="au-confirm-password" type={showConfirm ? 'text' : 'password'}
                      required minLength={6} autoComplete="new-password" value={form.confirm}
                      onChange={(e) => change('confirm', e.target.value)} />
                    <button type="button" className="au-password-toggle"
                      onClick={() => setShowConfirm((value) => !value)}
                      aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                      aria-pressed={showConfirm}>
                      {showConfirm ? 'Hide' : 'Show'}
                    </button>
                  </span>
                </div>
              </div>
              <p className="au-password-note">Minimum 6 characters with uppercase, lowercase, a number and a symbol (maximum 72 UTF-8 bytes). For security, 12+ is strongly recommended, especially for Super Admins. Share passwords privately.</p>
              {error && <div className="au-feedback au-error" role="alert">{error}</div>}
              <div className="au-form-actions">
                <button type="button" className="au-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
                <button className="au-primary" type="submit" disabled={saving}>
                  {saving ? 'Creating account...' : 'Create administrator'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
