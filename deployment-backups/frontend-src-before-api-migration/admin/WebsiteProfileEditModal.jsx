import { useEffect, useRef, useState } from 'react'
import './WebsiteProfileEditModal.css'

const FIELDS = [
  { key: 'businessName', label: 'Business name', limit: 160, required: true, hint: 'Displayed as your official company name.' },
  { key: 'tagline', label: 'Business tagline', limit: 300, hint: 'A short expression of what your business stands for.' },
  { key: 'aboutSummary', label: 'About summary', limit: 1000, multiline: true, hint: 'Required whenever your public company profile is published.' },
  { key: 'aboutDescription', label: 'Full company description', limit: 10000, multiline: true, tall: true, hint: 'Optional long-form description of the company.' },
]

function normalize(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function initialForm(settings) {
  return Object.fromEntries(FIELDS.map((field) => [field.key, settings[field.key] ?? '']))
}

function isPublished(settings) {
  return settings.isPublished === true || settings.isPublished === 1 || settings.isPublished === '1' || settings.isPublished === 'true'
}

export default function WebsiteProfileEditModal({ settings, onClose, onSave }) {
  const [form, setForm] = useState(() => initialForm(settings))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const firstFieldRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    firstFieldRef.current?.focus()
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [])

  const changedFields = FIELDS.filter((field) => normalize(form[field.key]) !== normalize(settings[field.key]))
  const dirty = changedFields.length > 0
  const published = isPublished(settings)

  function changeField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    if (error) setError('')
  }

  function closeSafely() {
    if (saving) return
    if (dirty && !window.confirm('Discard your unsaved company profile changes?')) return
    onClose()
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeSafely()
      return
    }
    if (event.key !== 'Tab' || !dialogRef.current) return

    const controls = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled])')]
    if (controls.length === 0) return
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return

    if (!dirty) {
      setError('There are no changes to save.')
      return
    }
    if (!normalize(form.businessName)) {
      setError('Business name is required.')
      firstFieldRef.current?.focus()
      return
    }
    if (published && !normalize(form.aboutSummary)) {
      setError('About summary cannot be cleared while the company profile is published.')
      return
    }

    const invalid = FIELDS.find((field) => normalize(form[field.key]).length > field.limit)
    if (invalid) {
      setError(`${invalid.label} must not exceed ${invalid.limit} characters.`)
      return
    }

    // PATCH only fields that the administrator actually changed.
    // Empty optional fields are sent as null, matching the Express contract.
    const changes = Object.fromEntries(changedFields.map((field) => {
      const value = normalize(form[field.key])
      return [field.key, value || null]
    }))

    setSaving(true)
    setError('')
    try {
      await onSave(changes)
      // The parent closes this modal only after an API-confirmed success.
    } catch (caught) {
      setError(caught?.message || 'Unable to save company profile changes.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="awpe-backdrop">
      <div
        className="awpe-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="awpe-title"
        aria-describedby="awpe-description"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <header className="awpe-header">
          <div>
            <span className="awpe-eyebrow">COMPANY PROFILE / BUSINESS IDENTITY</span>
            <h2 id="awpe-title">Edit company profile.</h2>
            <p id="awpe-description">Update the identity and introduction your customers see on your business profile.</p>
          </div>
          <button className="awpe-close" type="button" aria-label="Close company profile editor" onClick={closeSafely} disabled={saving}>×</button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="awpe-body">
            <div className="awpe-information" role="note">
              {published
                ? 'Your profile is currently published. Business name and about summary must remain populated.'
                : 'Your profile is not currently published. These changes will not publish it automatically.'}
            </div>
            <div className="awpe-fields">
              {FIELDS.map((field, index) => (
                <div className="awpe-field" key={field.key}>
                  <label htmlFor={`awpe-${field.key}`}>
                    <span>{field.label}{field.required && <span className="awpe-required"> *</span>}</span>
                    <small>{normalize(form[field.key]).length} / {field.limit}</small>
                  </label>
                  {field.multiline ? (
                    <textarea
                      id={`awpe-${field.key}`}
                      value={form[field.key]}
                      onChange={(event) => changeField(field.key, event.target.value)}
                      maxLength={field.limit}
                      rows={field.tall ? 6 : 4}
                      disabled={saving}
                    />
                  ) : (
                    <input
                      id={`awpe-${field.key}`}
                      ref={index === 0 ? firstFieldRef : undefined}
                      type="text"
                      value={form[field.key]}
                      onChange={(event) => changeField(field.key, event.target.value)}
                      maxLength={field.limit}
                      required={field.required}
                      disabled={saving}
                      autoComplete={field.key === 'businessName' ? 'organization' : 'off'}
                    />
                  )}
                  <p>{field.hint}</p>
                </div>
              ))}
            </div>
            {error && <p className="awpe-error" role="alert">{error}</p>}
          </div>
          <footer className="awpe-footer">
            <span>{dirty ? `${changedFields.length} field${changedFields.length === 1 ? '' : 's'} changed` : 'No unsaved changes'}</span>
            <div className="awpe-actions">
              <button type="button" className="awpe-cancel" disabled={saving} onClick={closeSafely}>Cancel</button>
              <button type="submit" className="awpe-submit" disabled={saving || !dirty}>
                {saving ? 'Saving…' : 'Save company profile'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  )
}
