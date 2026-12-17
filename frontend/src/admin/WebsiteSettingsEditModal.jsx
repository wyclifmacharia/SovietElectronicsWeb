import { useEffect, useRef, useState } from 'react'
import './WebsiteSettingsEditModal.css'

// Editable fields and limits mirror the existing Express Website Settings API.
const CONFIG = {
  contact: {
    eyebrow: 'CUSTOMER CONTACT / BUSINESS LOCATION',
    title: 'Edit contact information.',
    description: 'Update the communication channels, location, and business hours shown in your public company profile.',
    submitLabel: 'Save contact information',
    fields: [
      { key: 'contactEmail', label: 'Contact email', limit: 254, type: 'email', autocomplete: 'email', hint: 'Public business email address.' },
      { key: 'contactPhone', label: 'Contact phone', limit: 40, type: 'tel', autocomplete: 'tel', hint: 'Use a telephone number with at least six digits.' },
      { key: 'whatsappPhone', label: 'WhatsApp number', limit: 40, type: 'tel', hint: 'Optional WhatsApp contact number.' },
      { key: 'businessHours', label: 'Business hours', limit: 500, multiline: true, wide: true, hint: 'For example: Monday–Friday, 8:00 AM–5:00 PM.' },
      { key: 'addressLine', label: 'Street / address line', limit: 300, wide: true, autocomplete: 'street-address', hint: 'Your public business address.' },
      { key: 'city', label: 'City', limit: 120, autocomplete: 'address-level2' },
      { key: 'country', label: 'Country', limit: 120, autocomplete: 'country-name' },
    ],
  },
  social: {
    eyebrow: 'SOCIAL PRESENCE / PUBLIC LINKS',
    title: 'Edit social profiles.',
    description: 'Use complete HTTPS addresses for your company social profiles. Empty fields remove a link.',
    submitLabel: 'Save social links',
    fields: [
      { key: 'facebookUrl', label: 'Facebook URL', limit: 500, type: 'url', hint: 'Must begin with https://.' },
      { key: 'instagramUrl', label: 'Instagram URL', limit: 500, type: 'url', hint: 'Must begin with https://.' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', limit: 500, type: 'url', hint: 'Must begin with https://.' },
    ],
  },
  footer: {
    eyebrow: 'PUBLIC WEBSITE / FOOTER CONTENT',
    title: 'Edit footer message.',
    description: 'Set the short message configured for your website footer.',
    submitLabel: 'Save footer message',
    fields: [
      { key: 'footerText', label: 'Footer message', limit: 500, multiline: true, wide: true, hint: 'Optional text. Clearing it removes the stored footer message.' },
    ],
  },
}

const normalize = (value) => typeof value === 'string' ? value.trim() : ''
const isPublished = (value) => value === true || value === 1 || value === '1' || value === 'true'
const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_PHONE = /^\+?[0-9() .-]{6,40}$/

function validPhone(value) {
  return VALID_PHONE.test(value) && (value.match(/\d/g) || []).length >= 6
}

function validSocialUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password
  } catch {
    return false
  }
}

function validationError(section, form, fields, published) {
  for (const field of fields) {
    const value = normalize(form[field.key])
    if (value.length > field.limit) return `${field.label} must not exceed ${field.limit} characters.`
    if (field.key === 'contactEmail' && value && !VALID_EMAIL.test(value)) return 'Enter a valid contact email address.'
    if (['contactPhone', 'whatsappPhone'].includes(field.key) && value && !validPhone(value)) {
      return `${field.label} must contain at least six digits and use a valid telephone format.`
    }
    if (['facebookUrl', 'instagramUrl', 'linkedinUrl'].includes(field.key) && value && !validSocialUrl(value)) {
      return `${field.label} must be a valid HTTPS URL without a username or password.`
    }
  }

  // Publication rules are also enforced transactionally by the server.
  if (section === 'contact' && published && !normalize(form.contactEmail) && !normalize(form.contactPhone)) {
    return 'A published profile must keep at least one contact method: email or phone.'
  }
  return ''
}

export default function WebsiteSettingsEditModal({ section, settings, onClose, onSave }) {
  const config = CONFIG[section]
  const fields = config?.fields || []
  const [form, setForm] = useState(() => Object.fromEntries(fields.map(({ key }) => [key, settings[key] ?? ''])))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const firstFieldRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    firstFieldRef.current?.focus()
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [])

  const changedFields = fields.filter(({ key }) => normalize(form[key]) !== normalize(settings[key]))
  const dirty = changedFields.length > 0
  const published = isPublished(settings.isPublished)
  const sectionName = section === 'contact' ? 'contact information' : section === 'social' ? 'social profiles' : 'footer message'

  function changeField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    if (error) setError('')
  }

  function closeSafely() {
    if (saving) return
    if (dirty && !window.confirm(`Discard unsaved ${sectionName} changes?`)) return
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
    if (event.shiftKey && document.activeElement === controls[0]) {
      event.preventDefault()
      controls[controls.length - 1].focus()
    } else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) {
      event.preventDefault()
      controls[0].focus()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    if (!dirty) {
      setError('There are no changes to save.')
      return
    }
    const invalid = validationError(section, form, fields, published)
    if (invalid) {
      setError(invalid)
      return
    }
    const changes = Object.fromEntries(changedFields.map(({ key }) => {
      const value = normalize(form[key])
      return [key, value || null]
    }))

    setSaving(true)
    setError('')
    try {
      await onSave(changes)
      // The parent closes only after the Express API confirms success.
    } catch (caught) {
      setError(caught?.message || `Unable to update ${sectionName}.`)
    } finally {
      setSaving(false)
    }
  }

  if (!config) return null

  return (
    <div className="awde-backdrop">
      <div
        className="awde-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="awde-title"
        aria-describedby="awde-description"
        onKeyDown={handleKeyDown}
        ref={dialogRef}
      >
        <header className="awde-header">
          <div>
            <span className="awde-eyebrow">{config.eyebrow}</span>
            <h2 id="awde-title">{config.title}</h2>
            <p id="awde-description">{config.description}</p>
          </div>
          <button type="button" className="awde-close" disabled={saving} aria-label="Close editor" onClick={closeSafely}>×</button>
        </header>
        <form onSubmit={handleSubmit} noValidate>
          <div className="awde-body">
            <div className="awde-note" role="note">
              {section === 'contact' && published
                ? 'This company profile is published. You must keep at least one contact method: an email or a phone number.'
                : 'Changes are saved to SQL Server only after confirmation. Updating these fields does not publish or unpublish your profile.'}
            </div>
            <div className="awde-fields">
              {fields.map((field, index) => (
                <div className={`awde-field${field.wide ? ' awde-wide' : ''}`} key={field.key}>
                  <label htmlFor={`awde-${field.key}`}>
                    <span>{field.label}</span>
                    <small>{normalize(form[field.key]).length} / {field.limit}</small>
                  </label>
                  {field.multiline ? (
                    <textarea
                      id={`awde-${field.key}`}
                      ref={index === 0 ? firstFieldRef : undefined}
                      value={form[field.key]}
                      rows={section === 'footer' ? 5 : 3}
                      maxLength={field.limit}
                      onChange={(event) => changeField(field.key, event.target.value)}
                      disabled={saving}
                    />
                  ) : (
                    <input
                      id={`awde-${field.key}`}
                      ref={index === 0 ? firstFieldRef : undefined}
                      type={field.type || 'text'}
                      autoComplete={field.autocomplete || 'off'}
                      value={form[field.key]}
                      maxLength={field.limit}
                      onChange={(event) => changeField(field.key, event.target.value)}
                      disabled={saving}
                      spellCheck={field.type === 'url' ? false : undefined}
                      placeholder={field.type === 'url' ? 'https://example.com/your-profile' : undefined}
                    />
                  )}
                  {field.hint && <p>{field.hint}</p>}
                </div>
              ))}
            </div>
            {error && <div className="awde-error" role="alert">{error}</div>}
          </div>
          <footer className="awde-footer">
            <span>{dirty ? `${changedFields.length} field${changedFields.length === 1 ? '' : 's'} changed` : 'No unsaved changes'}</span>
            <div className="awde-actions">
              <button type="button" className="awde-cancel" disabled={saving} onClick={closeSafely}>Cancel</button>
              <button type="submit" className="awde-submit" disabled={!dirty || saving}>{saving ? 'Saving…' : config.submitLabel}</button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  )
}
