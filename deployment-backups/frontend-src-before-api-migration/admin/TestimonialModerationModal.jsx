import { useEffect, useRef, useState } from 'react'
import {
  ALLOWED_STATUS_TRANSITIONS, formatTestimonialDate,
  getAdminTestimonial, patchTestimonial, printableValue, toBoolean,
} from './testimonialAdminApi.js'
import './TestimonialModerationModal.css'

const STATUS_LABELS = {
  PENDING: 'Pending approval',
  APPROVED: 'Approved / published',
  REJECTED: 'Rejected',
  ARCHIVED: 'Archived',
}

export default function TestimonialModerationModal({ testimonialId, token, onClose, onLogout, onChanged }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingError, setLoadingError] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [newStatus, setNewStatus] = useState('')
  const [statusReason, setStatusReason] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [notesReason, setNotesReason] = useState('')
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  const canClose = !saving

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape' && canClose) onClose()
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusables = Array.from(dialogRef.current.querySelectorAll(
        'button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled])',
      ))
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, canClose])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setLoadingError('')
      try {
        const record = await getAdminTestimonial(testimonialId, token, controller.signal)
        if (controller.signal.aborted) return
        setDetail(record)
        setNotesDraft(record.adminNotes || '')
      } catch (caught) {
        if (controller.signal.aborted) return
        if (caught.isAuthError) { onLogout?.(); return }
        setLoadingError(caught.message || 'Unable to retrieve moderation details')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    if (token) load()
    return () => controller.abort()
  }, [testimonialId, token, onLogout, reloadKey])

  const transitions = ALLOWED_STATUS_TRANSITIONS[detail?.status] || []
  const publishConsent = toBoolean(detail?.consentToPublish)
  const statusOptions = transitions.filter((value) => value !== 'APPROVED' || publishConsent)
  const cleanStatusReason = statusReason.trim()
  const cleanNotesReason = notesReason.trim()
  const normalizedNotes = notesDraft.trim()
  const originalNotes = (detail?.adminNotes || '').trim()
  const notesChanged = normalizedNotes !== originalNotes

  async function refreshAfterSave(fallback, successMessage) {
    setDetail((previous) => ({ ...previous, ...fallback }))
    onChanged?.()
    try {
      const latest = await getAdminTestimonial(testimonialId, token)
      setDetail(latest)
      setNotesDraft(latest.adminNotes || '')
      setSuccess(successMessage)
    } catch (caught) {
      if (caught.isAuthError) { onLogout?.(); return }
      setSuccess(`${successMessage} Refresh details to verify the latest values.`)
    }
  }

  async function saveStatus(event) {
    event.preventDefault()
    if (!statusOptions.includes(newStatus) || cleanStatusReason.length === 0 || cleanStatusReason.length > 1000) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const result = await patchTestimonial(testimonialId, 'status', token, {
        status: newStatus,
        changeNote: cleanStatusReason,
      })
      setNewStatus('')
      setStatusReason('')
      await refreshAfterSave(result.data, result.changed === false ? 'Status was already up to date.' : 'Moderation status saved and recorded in audit history.')
    } catch (caught) {
      if (caught.isAuthError) { onLogout?.(); return }
      setError(caught.httpStatus === 409
        ? `${caught.message}. Current status: ${printableValue(caught.currentStatus, 'unknown')}. Please refresh the review before retrying.`
        : caught.message || 'Unable to change moderation status')
    } finally {
      setSaving(false)
    }
  }

  async function saveNotes(event) {
    event.preventDefault()
    if (!notesChanged || normalizedNotes.length > 2000 || cleanNotesReason.length === 0 || cleanNotesReason.length > 1000) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const result = await patchTestimonial(testimonialId, 'notes', token, {
        adminNotes: normalizedNotes || null,
        changeNote: cleanNotesReason,
      })
      setNotesReason('')
      await refreshAfterSave(result.data, result.changed === false ? 'Notes were already up to date.' : 'Internal notes saved and recorded in audit history.')
    } catch (caught) {
      if (caught.isAuthError) { onLogout?.(); return }
      setError(caught.message || 'Unable to update internal notes')
    } finally {
      setSaving(false)
    }
  }

  function refreshDetails() {
    if (saving) return
    setError('')
    setSuccess('')
    setNewStatus('')
    setStatusReason('')
    setNotesReason('')
    setReloadKey((key) => key + 1)
  }

  function safeClose() { if (!saving) onClose() }

  return (
    <div className="tmm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) safeClose() }}>
      <div className="tmm-dialog" role="dialog" aria-modal="true" aria-labelledby="tmm-title" ref={dialogRef}>
        <header className="tmm-header">
          <div><span className="tmm-eyebrow">CUSTOMER EXPERIENCE / MODERATION</span><h2 id="tmm-title">Manage testimonial #{testimonialId}</h2></div>
          <button type="button" className="tmm-close" onClick={safeClose} ref={closeRef} disabled={saving} aria-label="Close moderation">×</button>
        </header>
        <div className="tmm-body">
          {!token && <p className="tmm-error" role="alert">Administrator session unavailable. Please sign in again.</p>}
          {token && loading && <p role="status" className="tmm-wait">Loading current moderation settings…</p>}
          {token && !loading && loadingError && <p role="alert" className="tmm-error">{loadingError} <button type="button" onClick={refreshDetails}>Retry</button></p>}
          {token && !loading && !loadingError && detail && (
            <>
              <div className="tmm-review-snapshot">
                <div><span className="tmm-eyebrow">CUSTOMER</span><h3>{printableValue(detail.customerName)}</h3><p>{printableValue(detail.testimonialReference)} · {detail.rating ?? '—'} / 5 stars</p></div>
                <span className={`atl-status atl-status-${String(detail.status || 'unknown').toLowerCase()}`}>{printableValue(detail.status)}</span>
              </div>
              <p className="tmm-quote">“{printableValue(detail.testimonialText)}”</p>
              <div className="tmm-record-facts"><span>Consent: <strong>{publishConsent ? 'Granted' : 'Not granted'}</strong></span><span>Featured: <strong>{toBoolean(detail.isFeatured) ? 'Yes' : 'No'}</strong></span><span>Updated: <strong>{formatTestimonialDate(detail.updatedAt)}</strong></span></div>

              <section className="tmm-section" aria-labelledby="tmm-status-heading">
                <div className="tmm-section-title"><span className="tmm-step">01</span><div><h3 id="tmm-status-heading">Review moderation</h3><p>Only transitions permitted by the backend can be submitted.</p></div></div>
                {transitions.length === 0 && <p className="tmm-info">This review is archived. No further status transitions are allowed.</p>}
                {!publishConsent && transitions.includes('APPROVED') && <p className="tmm-info">Approval is unavailable because publication consent is missing.</p>}
                {statusOptions.length > 0 && (
                  <form className="tmm-form" onSubmit={saveStatus}>
                    <label><span>New moderation status</span><select required value={newStatus} disabled={saving} onChange={(event) => setNewStatus(event.target.value)}><option value="">Choose an allowed next status</option>{statusOptions.map((option) => <option key={option} value={option}>{STATUS_LABELS[option] || option}</option>)}</select></label>
                    <label><span>Moderation reason (required)</span><textarea required rows={3} minLength={1} maxLength={1000} placeholder="Explain the reason for the change for the audit record…" value={statusReason} disabled={saving} onChange={(event) => setStatusReason(event.target.value)}/><small>{cleanStatusReason.length} / 1000 characters</small></label>
                    <button type="submit" className="tmm-primary" disabled={saving || !newStatus || !statusOptions.includes(newStatus) || cleanStatusReason.length < 1 || cleanStatusReason.length > 1000}>{saving ? 'Saving…' : 'Save moderation status'}</button>
                  </form>
                )}
              </section>

              <section className="tmm-section" aria-labelledby="tmm-notes-heading">
                <div className="tmm-section-title"><span className="tmm-step">02</span><div><h3 id="tmm-notes-heading">Internal administrator notes</h3><p>Private to administrators. Every change is recorded in the audit history.</p></div></div>
                <form className="tmm-form" onSubmit={saveNotes}>
                  <label><span>Internal notes</span><textarea rows={4} maxLength={2000} value={notesDraft} disabled={saving} onChange={(event) => setNotesDraft(event.target.value)} placeholder="Add internal follow-up information, or clear the field to remove notes…"/><small>{normalizedNotes.length} / 2000 characters</small></label>
                  <label><span>Reason for changing notes (required)</span><textarea rows={2} required maxLength={1000} minLength={1} value={notesReason} disabled={saving} onChange={(event) => setNotesReason(event.target.value)} placeholder="What changed and why?"/><small>{cleanNotesReason.length} / 1000 characters</small></label>
                  <button type="submit" className="tmm-secondary-action" disabled={saving || !notesChanged || normalizedNotes.length > 2000 || cleanNotesReason.length === 0 || cleanNotesReason.length > 1000}>{saving ? 'Saving…' : 'Save internal notes'}</button>
                </form>
              </section>
              {error && <p className="tmm-error" role="alert">{error} <button type="button" onClick={refreshDetails} disabled={saving}>Refresh details</button></p>}
              {success && <p className="tmm-success" role="status">{success}</p>}
            </>
          )}
        </div>
        <footer className="tmm-footer"><button type="button" className="tmm-secondary" onClick={refreshDetails} disabled={saving || !token}>Refresh details</button><button type="button" className="tmm-done" onClick={safeClose} disabled={saving}>Done</button></footer>
      </div>
    </div>
  )
}
