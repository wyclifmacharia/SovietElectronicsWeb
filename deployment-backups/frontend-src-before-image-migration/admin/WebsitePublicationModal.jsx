import { useEffect, useRef, useState } from 'react'
import './WebsitePublicationModal.css'

const NEEDS = [
  { key: 'businessName', label: 'Business name', valid: (s) => hasText(s.businessName) },
  { key: 'aboutSummary', label: 'About summary', valid: (s) => hasText(s.aboutSummary) },
  { key: 'contactMethod', label: 'Contact email or contact phone', valid: (s) => hasText(s.contactEmail) || hasText(s.contactPhone) },
]

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0
}

export default function WebsitePublicationModal({ settings, onClose, onSubmit }) {
  const published = settings?.isPublished === true || settings?.isPublished === 1 || settings?.isPublished === 'true'
  const targetPublished = !published
  const keyword = targetPublished ? 'PUBLISH' : 'UNPUBLISH'
  const [confirmation, setConfirmation] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const closeRef = useRef(null)
  const firstRef = useRef(null)
  const lastRef = useRef(null)
  const missing = NEEDS.filter((requirement) => !requirement.valid(settings || {}))
  const isBlocked = targetPublished && missing.length > 0
  const canSubmit = !saving && !isBlocked && acknowledged && confirmation.trim() === keyword

  useEffect(() => {
    const previouslyFocused = document.activeElement
    closeRef.current?.focus()
    return () => {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [])

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      if (!saving) onClose()
      event.preventDefault()
      return
    }
    if (event.key !== 'Tab') return
    const elements = Array.from(event.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled])'))
      .filter((element) => element.offsetParent !== null)
    firstRef.current = elements[0] || null
    lastRef.current = elements[elements.length - 1] || null
    if (event.shiftKey && document.activeElement === firstRef.current) {
      event.preventDefault()
      lastRef.current?.focus()
    } else if (!event.shiftKey && document.activeElement === lastRef.current) {
      event.preventDefault()
      firstRef.current?.focus()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit) return
    setSaving(true)
    setError('')
    try {
      await onSubmit(targetPublished)
      // Parent closes the dialog only once the backend confirms success.
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Publication could not be updated. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="awpub-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <div
        className="awpub-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="awpub-title"
        aria-describedby="awpub-description"
        onKeyDown={handleKeyDown}
      >
        <div className="awpub-header">
          <div>
            <span className="awpub-kicker">WEBSITE SETTINGS / PUBLICATION CONTROL</span>
            <h2 id="awpub-title">{targetPublished ? 'Publish company profile.' : 'Unpublish company profile.'}</h2>
            <p id="awpub-description">
              {targetPublished
                ? 'Confirm that your company details are ready to be available through the public website API.'
                : 'Your public company profile will no longer be returned by the public settings API.'}
            </p>
          </div>
          <button ref={closeRef} type="button" className="awpub-close" onClick={onClose} disabled={saving} aria-label="Close publication dialog">×</button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="awpub-body">
            <div className="awpub-status-line">
              <div>
                <span className="awpub-small-label">CURRENT STATUS</span>
                <strong>{published ? 'Published / live' : 'Draft / hidden'}</strong>
              </div>
              <span className="awpub-direction" aria-hidden="true">→</span>
              <div>
                <span className="awpub-small-label">PROPOSED STATUS</span>
                <strong>{targetPublished ? 'Published / live' : 'Draft / hidden'}</strong>
              </div>
            </div>

            {targetPublished ? (
              <div className="awpub-checklist">
                <h3>Publication readiness</h3>
                <p>These minimum fields are required by your existing Express backend.</p>
                <ul>
                  {NEEDS.map((requirement) => {
                    const ready = requirement.valid(settings || {})
                    return (
                      <li key={requirement.key} className={ready ? 'awpub-ready' : 'awpub-missing'}>
                        <span aria-hidden="true">{ready ? '✓' : '!'}</span>{requirement.label}
                        <small>{ready ? 'Ready' : 'Missing'}</small>
                      </li>
                    )
                  })}
                </ul>
                {isBlocked && (
                  <p className="awpub-notice" role="alert">
                    Complete the missing fields in Business Identity or Contact Information before publishing.
                  </p>
                )}
              </div>
            ) : (
              <div className="awpub-warning" role="note">
                <strong>Public visibility will be disabled.</strong>
                <p>
                  The public <code>GET /api/website-settings</code> endpoint will return 404 while the profile is unpublished. Your homepage may fall back to its default logo and hide saved social links. The stored values and images will not be deleted.
                </p>
              </div>
            )}

            <div className="awpub-confirm">
              <label htmlFor="awpub-confirmation">To continue, enter <strong>{keyword}</strong> exactly</label>
              <input
                id="awpub-confirmation"
                type="text"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                placeholder={keyword}
                autoComplete="off"
                spellCheck={false}
                maxLength={keyword.length + 8}
                disabled={saving || isBlocked}
              />
              <label className="awpub-acknowledge">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                  disabled={saving || isBlocked}
                />
                <span>I understand how this changes public access to the company profile.</span>
              </label>
            </div>
            {error && <div className="awpub-error" role="alert">{error}</div>}
          </div>
          <div className="awpub-actions">
            <button type="button" className="awpub-cancel" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className={`awpub-save${targetPublished ? '' : ' awpub-unpublish'}`} disabled={!canSubmit}>
              {saving ? 'Saving…' : targetPublished ? 'Publish profile' : 'Unpublish profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
