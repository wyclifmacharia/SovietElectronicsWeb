import { useEffect, useRef, useState } from 'react'
import {
  formatTestimonialDate, getAdminTestimonial, getTestimonialHistory,
  printableValue, starsForRating, toBoolean,
} from './testimonialAdminApi.js'
import './TestimonialDetailsModal.css'

function HistoryChange({ item }) {
  const type = item.changeType || 'UPDATE'
  let change = 'Settings updated'
  if (type === 'STATUS') change = `${printableValue(item.oldStatus, '—')} → ${printableValue(item.newStatus, '—')}`
  if (type === 'FEATURED') change = `${toBoolean(item.oldIsFeatured) ? 'Featured' : 'Standard'} → ${toBoolean(item.newIsFeatured) ? 'Featured' : 'Standard'}`
  if (type === 'SORT_ORDER') change = `${printableValue(item.oldSortOrder, '—')} → ${printableValue(item.newSortOrder, '—')}`
  if (type === 'NOTES') change = 'Administrator notes changed'

  return (
    <li className="tdm-history-item">
      <div className="tdm-history-top">
        <strong>{type.replaceAll('_', ' ')}</strong>
        <time dateTime={item.changedAt || undefined}>{formatTestimonialDate(item.changedAt)}</time>
      </div>
      <p className="tdm-history-change">{change}</p>
      {item.changeNote && <p className="tdm-history-reason">Reason: {item.changeNote}</p>}
      <small>By: {printableValue(item.changedBy, 'Administrator')}</small>
      {type === 'NOTES' && (
        <details className="tdm-note-history">
          <summary>View previous and updated internal notes</summary>
          <p><strong>Before:</strong> {printableValue(item.oldAdminNotes, '(empty)')}</p>
          <p><strong>After:</strong> {printableValue(item.newAdminNotes, '(empty)')}</p>
        </details>
      )}
    </li>
  )
}

export default function TestimonialDetailsModal({ testimonialId, token, onClose, onLogout, onModerate }) {
  const [detail, setDetail] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const closeButton = useRef(null)
  const dialog = useRef(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab' || !dialog.current) return
      const focusables = Array.from(dialog.current.querySelectorAll(
        'button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary',
      ))
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setError('')
      setHistoryError('')
      try {
        const record = await getAdminTestimonial(testimonialId, token, controller.signal)
        if (controller.signal.aborted) return
        setDetail(record)
        try {
          const audit = await getTestimonialHistory(testimonialId, token, controller.signal)
          if (!controller.signal.aborted) setHistory(audit)
        } catch (caught) {
          if (controller.signal.aborted) return
          if (caught.isAuthError) { onLogout?.(); return }
          setHistory([])
          setHistoryError(caught.message || 'Unable to load moderation history')
        }
      } catch (caught) {
        if (controller.signal.aborted) return
        if (caught.isAuthError) { onLogout?.(); return }
        setError(caught.message || 'Unable to load testimonial details')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    if (token) load()
    return () => controller.abort()
  }, [testimonialId, token, onLogout, reloadKey])

  return (
    <div className="tdm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="tdm-dialog" role="dialog" aria-modal="true" aria-labelledby="tdm-title" ref={dialog}>
        <header className="tdm-header">
          <div><span className="tdm-eyebrow">CUSTOMER EXPERIENCE / REVIEW DETAILS</span><h2 id="tdm-title">Testimonial #{testimonialId}</h2></div>
          <button type="button" className="tdm-close" onClick={onClose} ref={closeButton} aria-label="Close details">×</button>
        </header>
        <div className="tdm-body">
          {!token && <p role="alert" className="tdm-error">Administrator session unavailable. Sign in again.</p>}
          {token && loading && <p role="status" className="tdm-wait">Loading review details and moderation history…</p>}
          {token && !loading && error && <div role="alert" className="tdm-error">{error}<button type="button" onClick={() => setReloadKey((n) => n + 1)}>Retry</button></div>}
          {token && !loading && !error && detail && (
            <>
              <div className="tdm-summary">
                <div>
                  <span className="tdm-eyebrow">CUSTOMER REVIEW</span>
                  <h3>{printableValue(detail.customerName, 'Unnamed customer')}</h3>
                  <p>{printableValue(detail.customerTitle, 'Customer')} · {printableValue(detail.customerLocation, 'Location not provided')}</p>
                </div>
                <div className="tdm-score"><strong aria-label={`${detail.rating ?? 'Unknown'} out of 5 stars`}>{starsForRating(detail.rating)}</strong><small>{detail.rating ?? '—'} / 5</small></div>
              </div>
              <div className="tdm-full-review"><span className="tdm-eyebrow">FULL CUSTOMER TESTIMONIAL</span><p>{printableValue(detail.testimonialText)}</p></div>
              <dl className="tdm-facts">
                <div><dt>Reference</dt><dd>{printableValue(detail.testimonialReference)}</dd></div>
                <div><dt>Review status</dt><dd><span className={`atl-status atl-status-${String(detail.status || 'unknown').toLowerCase()}`}>{printableValue(detail.status)}</span></dd></div>
                <div><dt>Publication consent</dt><dd>{toBoolean(detail.consentToPublish) ? 'Granted' : 'Not granted'}</dd></div>
                <div><dt>Featured</dt><dd>{toBoolean(detail.isFeatured) ? 'Yes' : 'No'}</dd></div>
                <div><dt>Customer email (admin only)</dt><dd>{printableValue(detail.customerEmail)}</dd></div>
                <div><dt>Display order</dt><dd>{printableValue(detail.sortOrder, 'Not set')}</dd></div>
                <div><dt>Submission source</dt><dd>{printableValue(detail.source)}</dd></div>
                <div><dt>Submitted</dt><dd>{formatTestimonialDate(detail.createdAt)}</dd></div>
                <div><dt>Approved at</dt><dd>{formatTestimonialDate(detail.approvedAt)}</dd></div>
                <div><dt>Last updated</dt><dd>{formatTestimonialDate(detail.updatedAt)}</dd></div>
              </dl>
              <section className="tdm-internal-notes" aria-labelledby="tdm-notes-title"><h3 id="tdm-notes-title">Internal administrator notes</h3><p>{printableValue(detail.adminNotes, 'No internal notes recorded.')}</p></section>
              <section className="tdm-history" aria-labelledby="tdm-history-title">
                <div className="tdm-section-heading"><h3 id="tdm-history-title">Moderation audit history</h3><small>{history.length} event{history.length === 1 ? '' : 's'}</small></div>
                {historyError && <div className="tdm-error" role="alert">{historyError} <button type="button" onClick={() => setReloadKey((n) => n + 1)}>Retry</button></div>}
                {!historyError && history.length === 0 && <p className="tdm-empty">No moderation changes have been recorded yet.</p>}
                {!historyError && history.length > 0 && <ol className="tdm-history-list">{history.map((item) => <HistoryChange key={item.id} item={item} />)}</ol>}
              </section>
            </>
          )}
        </div>
        <footer className="tdm-footer"><button type="button" className="tdm-secondary" onClick={onClose}>Close</button><button type="button" className="tdm-primary" onClick={onModerate} disabled={!detail || loading || Boolean(error)}>Moderate review</button></footer>
      </div>
    </div>
  )
}
