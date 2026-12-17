import { useEffect, useRef, useState } from 'react'
import {
  formatTestimonialDate,
  getAdminTestimonial,
  patchTestimonial,
  printableValue,
  starsForRating,
  toBoolean,
} from './testimonialAdminApi.js'
import './TestimonialPlacementModal.css'

const MAX_REASON_LENGTH = 1000
const MAX_SORT_ORDER = 100000

function parseSortOrder(value) {
  if (!/^(0|[1-9][0-9]*)$/.test(value)) return null
  const number = Number(value)
  return Number.isSafeInteger(number) && number <= MAX_SORT_ORDER ? number : null
}

export default function TestimonialPlacementModal({ testimonialId, token, onClose, onLogout, onChanged }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [featureReason, setFeatureReason] = useState('')
  const [sortReason, setSortReason] = useState('')
  const [sortDraft, setSortDraft] = useState('0')
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeys(event) {
      if (event.key === 'Escape' && !saving) {
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = Array.from(dialogRef.current.querySelectorAll(
        'button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled])',
      ))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeys)
    return () => {
      document.removeEventListener('keydown', handleKeys)
      document.body.style.overflow = oldOverflow
    }
  }, [saving, onClose])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const record = await getAdminTestimonial(testimonialId, token, controller.signal)
        if (controller.signal.aborted) return
        setDetail(record)
        setSortDraft(String(record.sortOrder ?? 0))
      } catch (caught) {
        if (controller.signal.aborted) return
        if (caught.isAuthError) {
          onLogout?.()
          return
        }
        setLoadError(caught.message || 'Unable to load placement settings')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    if (token) load()
    return () => controller.abort()
  }, [testimonialId, token, onLogout, refreshKey])

  const approved = detail?.status === 'APPROVED'
  const consent = toBoolean(detail?.consentToPublish)
  const isFeatured = toBoolean(detail?.isFeatured)
  const canFeature = approved && consent
  const canOrder = approved
  const featureNote = featureReason.trim()
  const orderNote = sortReason.trim()
  const orderValue = parseSortOrder(sortDraft)
  const currentOrder = Number(detail?.sortOrder ?? 0)
  const orderChanged = orderValue !== null && orderValue !== currentOrder
  const featureNoteValid = featureNote.length > 0 && featureNote.length <= MAX_REASON_LENGTH
  const sortNoteValid = orderNote.length > 0 && orderNote.length <= MAX_REASON_LENGTH

  function requestRefresh() {
    if (saving) return
    setError('')
    setNotice('')
    setRefreshKey((key) => key + 1)
  }

  async function updateThenRefresh(segment, body, unchangedMessage, changedMessage) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await patchTestimonial(testimonialId, segment, token, body)
      // Backend response confirms that SQL Server and its audit transaction succeeded.
      // Refresh the register before updating the visible saved state.
      onChanged?.()
      let latest = null
      try {
        latest = await getAdminTestimonial(testimonialId, token)
      } catch (caught) {
        if (caught.isAuthError) {
          onLogout?.()
          return
        }
      }
      if (latest) {
        setDetail(latest)
        setSortDraft(String(latest.sortOrder ?? 0))
      } else {
        // Avoid optimistic changes if the read-back could not be confirmed.
        setRefreshKey((key) => key + 1)
      }
      setFeatureReason('')
      setSortReason('')
      setNotice(result.changed === false ? unchangedMessage : changedMessage)
    } catch (caught) {
      if (caught.isAuthError) {
        onLogout?.()
        return
      }
      setError(caught.message || 'Unable to save the placement setting')
      // A conflict may mean another administrator modified the record.
      if (caught.httpStatus === 409) setRefreshKey((key) => key + 1)
    } finally {
      setSaving(false)
    }
  }

  function handleFeature(event) {
    event.preventDefault()
    if (!canFeature || !featureNoteValid || saving) return
    updateThenRefresh(
      'featured',
      { isFeatured: !isFeatured, changeNote: featureNote },
      'Featured placement was already up to date.',
      isFeatured ? 'Removed from featured placement. Audit history recorded.' : 'Marked as featured. Audit history recorded.',
    )
  }

  function handleOrder(event) {
    event.preventDefault()
    if (!canOrder || !orderChanged || !sortNoteValid || saving) return
    updateThenRefresh(
      'sort-order',
      { sortOrder: orderValue, changeNote: orderNote },
      'Display order was already up to date.',
      'Display order updated. Audit history recorded.',
    )
  }

  return (
    <div className="tpm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <div className="tpm-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="tpm-title">
        <header className="tpm-header">
          <div>
            <span className="tpm-eyebrow">CUSTOMER EXPERIENCE / PRESENTATION CONTROLS</span>
            <h2 id="tpm-title">Testimonial placement #{testimonialId}</h2>
          </div>
          <button ref={closeButtonRef} className="tpm-close" type="button" disabled={saving} aria-label="Close placement controls" onClick={onClose}>×</button>
        </header>
        <div className="tpm-body">
          {!token && <div className="tpm-error" role="alert">Administrator session unavailable. Please sign in again.</div>}
          {token && loading && <div className="tpm-loading" role="status">Retrieving current testimonial settings…</div>}
          {token && !loading && loadError && (
            <div className="tpm-error" role="alert">{loadError} <button type="button" onClick={requestRefresh}>Retry</button></div>
          )}
          {token && !loading && !loadError && detail && (
            <>
              <div className="tpm-snapshot">
                <div>
                  <span className="tpm-eyebrow">CUSTOMER REVIEW</span>
                  <h3>{printableValue(detail.customerName, 'Unnamed customer')}</h3>
                  <p>{printableValue(detail.testimonialReference)} · <span className="tpm-stars" aria-label={`${detail.rating ?? 'Unknown'} out of 5 stars`}>{starsForRating(detail.rating)}</span></p>
                </div>
                <span className={`atl-status atl-status-${String(detail.status || 'unknown').toLowerCase()}`}>{printableValue(detail.status)}</span>
              </div>

              <div className="tpm-facts">
                <div><span>Publication consent</span><strong>{consent ? 'Granted' : 'Not granted'}</strong></div>
                <div><span>Featured</span><strong>{isFeatured ? 'Featured' : 'Standard'}</strong></div>
                <div><span>Current display order</span><strong>{detail.sortOrder ?? 0}</strong></div>
                <div><span>Last updated</span><strong>{formatTestimonialDate(detail.updatedAt)}</strong></div>
              </div>

              {!approved && (
                <p className="tpm-info">This review is {String(detail.status || 'not approved').toLowerCase()}. Placement controls become available only after approval. Manage its status using the separate Moderate action.</p>
              )}

              <section className="tpm-section" aria-labelledby="tpm-feature-title">
                <div className="tpm-section-heading">
                  <span className="tpm-number">01</span>
                  <div><h3 id="tpm-feature-title">Featured placement</h3><p>Highlight an approved customer testimonial in featured results.</p></div>
                </div>
                {!consent && approved && <p className="tpm-info">Featured placement is unavailable because publication consent is missing.</p>}
                <form className="tpm-form" onSubmit={handleFeature}>
                  <div className="tpm-current-state">
                    <span>Current setting: <strong>{isFeatured ? 'Featured' : 'Standard'}</strong></span>
                    <span className="tpm-required">Approved + consent required</span>
                  </div>
                  <label>
                    <span>Reason for this change <em>(required)</em></span>
                    <textarea rows={2} value={featureReason} onChange={(event) => setFeatureReason(event.target.value)} maxLength={MAX_REASON_LENGTH} disabled={!canFeature || saving} placeholder="Why is this review being added to or removed from featured placement?" />
                    <small>{featureNote.length} / {MAX_REASON_LENGTH} characters</small>
                  </label>
                  <button className="tpm-primary" type="submit" disabled={!canFeature || !featureNoteValid || saving}>{saving ? 'Saving…' : isFeatured ? 'Remove featured' : 'Mark as featured'}</button>
                </form>
              </section>

              <section className="tpm-section" aria-labelledby="tpm-order-title">
                <div className="tpm-section-heading">
                  <span className="tpm-number">02</span>
                  <div><h3 id="tpm-order-title">Public display order</h3><p>Lower numbers appear first among approved public reviews.</p></div>
                </div>
                <form className="tpm-form" onSubmit={handleOrder}>
                  <label className="tpm-order-field">
                    <span>Display order <em>(0–100000)</em></span>
                    <input type="number" inputMode="numeric" min="0" max="100000" step="1" value={sortDraft} disabled={!canOrder || saving} onChange={(event) => setSortDraft(event.target.value)} required />
                    {orderValue === null && <small className="tpm-invalid">Enter a whole number between 0 and 100000.</small>}
                  </label>
                  <label>
                    <span>Reason for changing order <em>(required)</em></span>
                    <textarea rows={2} value={sortReason} onChange={(event) => setSortReason(event.target.value)} maxLength={MAX_REASON_LENGTH} disabled={!canOrder || saving} placeholder="Explain why this review's position should change…" />
                    <small>{orderNote.length} / {MAX_REASON_LENGTH} characters</small>
                  </label>
                  <button className="tpm-secondary-action" type="submit" disabled={!canOrder || !orderChanged || !sortNoteValid || saving}>{saving ? 'Saving…' : 'Save display order'}</button>
                </form>
              </section>
              {error && <p className="tpm-error" role="alert">{error} <button type="button" onClick={requestRefresh} disabled={saving}>Reload current settings</button></p>}
              {notice && <p className="tpm-success" role="status">{notice}</p>}
              <p className="tpm-hint">Every saved change requires a reason and is recorded in the testimonial moderation history. Use View details to see the full audit timeline.</p>
            </>
          )}
        </div>
        <footer className="tpm-footer">
          <button className="tpm-outline" type="button" onClick={requestRefresh} disabled={saving || !token}>Refresh settings</button>
          <button className="tpm-finish" type="button" onClick={onClose} disabled={saving}>Done</button>
        </footer>
      </div>
    </div>
  )
}
