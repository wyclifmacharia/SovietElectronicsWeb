import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './ContactMessageManageModal.css'

const BASE_URL = '/api/admin/contact-messages'

const ALLOWED_TRANSITIONS = {
  NEW: ['READ', 'ARCHIVED'],
  READ: ['REPLIED', 'ARCHIVED'],
  REPLIED: ['ARCHIVED'],
  ARCHIVED: [],
}

function display(value) {
  return value === null || value === undefined || value === ''
    ? '—'
    : String(value)
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return display(value)
  }

  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

async function apiRequest(url, token, options = {}) {
  const response = await apiFetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  })

  const result = await response.json().catch(() => null)

  if (!response.ok || result?.success !== true) {
    const error = new Error(
      result?.message ||
      `Request failed (HTTP ${response.status}).`
    )

    error.status = response.status
    throw error
  }

  return result
}

function HistorySection({ title, records, type }) {
  return (
    <details className="acm-history">
      <summary>
        <span>{title}</span>
        <span className="acm-history-count">
          {records.length} records
        </span>
      </summary>

      <div className="acm-history-content">
        {records.length === 0 ? (
          <p className="acm-muted">
            No history has been recorded yet.
          </p>
        ) : (
          <ol className="acm-timeline">
            {records.map((record) => (
              <li key={record.id}>
                <div className="acm-timeline-date">
                  {formatDate(record.changedAt)}
                </div>

                {type === 'status' ? (
                  <>
                    <strong>
                      {display(record.oldStatus)}
                      {' → '}
                      {display(record.newStatus)}
                    </strong>

                    {record.changeNote && (
                      <p>{record.changeNote}</p>
                    )}
                  </>
                ) : (
                  <>
                    <strong>
                      Administrator notes updated
                    </strong>

                    <div className="acm-note-comparison">
                      <div>
                        <span>PREVIOUS NOTES</span>
                        <p>{display(record.oldNotes)}</p>
                      </div>

                      <div>
                        <span>UPDATED NOTES</span>
                        <p>{display(record.newNotes)}</p>
                      </div>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  )
}

export default function ContactMessageManageModal({
  messageId,
  token,
  onClose,
  onUnauthorized,
  onUpdated,
}) {
  const dialogRef = useRef(null)

  const [revision, setRevision] = useState(0)
  const [nextStatus, setNextStatus] = useState('')
  const [changeNote, setChangeNote] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [confirmArchive, setConfirmArchive] = useState(false)

  const [saving, setSaving] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [details, setDetails] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    message: null,
    statusHistory: [],
    notesHistory: [],
  })

  // Open the native dialog only once.
  // Do not close it inside effect cleanup.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const previousOverflow = document.body.style.overflow

    if (!dialog.open) {
      dialog.showModal()
    }

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  // Load message details and both audit histories.
  useEffect(() => {
    const controller = new AbortController()

    async function loadManagementData() {
      try {
        const options = {
          signal: controller.signal,
        }

        const [
          messageResponse,
          statusResponse,
          notesResponse,
        ] = await Promise.all([
          apiRequest(
            `${BASE_URL}/${messageId}`,
            token,
            options
          ),

          apiRequest(
            `${BASE_URL}/${messageId}/status-history`,
            token,
            options
          ),

          apiRequest(
            `${BASE_URL}/${messageId}/notes-history`,
            token,
            options
          ),
        ])

        if (controller.signal.aborted) return

        const message = messageResponse.data
        const statusHistory = statusResponse.data
        const notesHistory = notesResponse.data

        if (
          !message ||
          Array.isArray(message) ||
          !Array.isArray(statusHistory) ||
          !Array.isArray(notesHistory)
        ) {
          throw new Error(
            'Unexpected contact management response.'
          )
        }

        setDetails({
          loading: false,
          error: '',
          unauthorized: false,
          message,
          statusHistory,
          notesHistory,
        })

        setNextStatus('')
        setChangeNote('')
        setConfirmArchive(false)
        setAdminNotes(message.adminNotes ?? '')
      } catch (error) {
        if (controller.signal.aborted) return

        setDetails((current) => ({
          ...current,
          loading: false,
          error: error.message,
          unauthorized:
            error.status === 401 ||
            error.status === 403,
        }))
      }
    }

    loadManagementData()

    return () => controller.abort()
  }, [messageId, token, revision])

  function reloadData() {
    setDetails((current) => ({
      ...current,
      loading: true,
      error: '',
    }))

    setRevision((value) => value + 1)
  }

  // Save a permitted status transition.
  async function saveStatus(event) {
    event.preventDefault()

    if (saving || !details.message) return

    const currentStatus = details.message.status
    const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? []

    if (!allowed.includes(nextStatus)) {
      setFeedback({
        type: 'error',
        message: 'Select a permitted next status.',
      })
      return
    }

    const note = changeNote.trim()

    if (nextStatus === 'REPLIED' && !note) {
      setFeedback({
        type: 'error',
        message:
          'A reply confirmation note is required.',
      })
      return
    }

    if (nextStatus === 'ARCHIVED' && !confirmArchive) {
      setFeedback({
        type: 'error',
        message:
          'Confirm that archiving is final.',
      })
      return
    }

    setSaving('status')
    setFeedback(null)

    try {
      const result = await apiRequest(
        `${BASE_URL}/${messageId}/status`,
        token,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            changeNote: note,
          }),
        }
      )

      setFeedback({
        type: 'success',
        message: result.message ||
          'Message status updated successfully.',
      })

      onUpdated?.()
      setRevision((value) => value + 1)
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        setDetails((current) => ({
          ...current,
          unauthorized: true,
        }))
      }

      setFeedback({
        type: 'error',
        message: error.message,
      })

      // A 409 means the stored status may have changed
      // elsewhere. Reload the latest permitted transitions.
      if (error.status === 409) {
        setRevision((value) => value + 1)
      }
    } finally {
      setSaving('')
    }
  }

  // Save private administrator notes.
  async function saveNotes(event) {
    event.preventDefault()

    if (saving || !details.message) return

    const normalizedNotes = adminNotes.trim() || null

    setSaving('notes')
    setFeedback(null)

    try {
      const result = await apiRequest(
        `${BASE_URL}/${messageId}/notes`,
        token,
        {
          method: 'PATCH',
          body: JSON.stringify({
            adminNotes: normalizedNotes,
          }),
        }
      )

      setFeedback({
        type: 'success',
        message: result.message ||
          'Administrator notes updated successfully.',
      })

      onUpdated?.()
      setRevision((value) => value + 1)
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        setDetails((current) => ({
          ...current,
          unauthorized: true,
        }))
      }

      setFeedback({
        type: 'error',
        message: error.message,
      })
    } finally {
      setSaving('')
    }
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    const rect = event.currentTarget.getBoundingClientRect()

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom

    if (outside && !saving) {
      event.currentTarget.close()
    }
  }

  const message = details.message

  const allowedStatuses = message
    ? ALLOWED_TRANSITIONS[message.status] ?? []
    : []

  const notesChanged =
    adminNotes.trim() !==
    (message?.adminNotes ?? '').trim()

  const isArchiving = nextStatus === 'ARCHIVED'

  return (
    <dialog
      ref={dialogRef}
      className="acm-modal"
      aria-labelledby="acm-modal-title"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <header className="acm-header">
        <div>
          <span className="acm-eyebrow">
            SOVIET BUSINESS / CUSTOMER RELATIONS
          </span>

          <h3 id="acm-modal-title">
            Manage enquiry
          </h3>

          <p>
            Update the enquiry workflow and internal records.
          </p>
        </div>

        <button
          type="button"
          className="acm-close"
          aria-label="Close message management"
          disabled={Boolean(saving)}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </header>

      {details.loading && (
        <div className="acm-state" role="status">
          Loading contact management information...
        </div>
      )}

      {!details.loading && details.error && (
        <div className="acm-state acm-error" role="alert">
          <p>{details.error}</p>

          <button
            type="button"
            onClick={
              details.unauthorized
                ? onUnauthorized
                : reloadData
            }
          >
            {details.unauthorized
              ? 'Return to login'
              : 'Try again'}
          </button>
        </div>
      )}

      {!details.loading && !details.error && message && (
        <>
          <div className="acm-summary">
            <div>
              <span>ENQUIRY REFERENCE</span>
              <strong>
                {display(message.messageReference)}
              </strong>
            </div>

            <span
              className={`ac-status ac-status-${String(
                message.status ?? ''
              ).toLowerCase()}`}
            >
              {display(message.status)}
            </span>
          </div>

          <div className="acm-customer">
            <div>
              <span>CUSTOMER</span>
              <strong>{display(message.fullName)}</strong>
            </div>

            <div>
              <span>ENQUIRY SUBJECT</span>
              <strong>{display(message.subject)}</strong>
            </div>
          </div>

          {feedback && (
            <div
              className={
                feedback.type === 'success'
                  ? 'acm-feedback acm-success'
                  : 'acm-feedback acm-error'
              }
              role="status"
              aria-live="polite"
            >
              {feedback.message}
            </div>
          )}

          {details.unauthorized && (
            <div className="acm-feedback acm-error">
              Your administrator session is not authorized.
              <button type="button" onClick={onUnauthorized}>
                Return to login
              </button>
            </div>
          )}

          {/* STATUS MANAGEMENT */}

          <section className="acm-section">
            <div className="acm-section-heading">
              <div>
                <span>01 / ENQUIRY WORKFLOW</span>
                <h4>Message status</h4>
                <p>
                  Change the current status using the
                  permitted workflow.
                </p>
              </div>
            </div>

            <form onSubmit={saveStatus}>
              <div className="acm-status-grid">
                <div className="acm-field">
                  <label htmlFor="acm-current-status">
                    Current status
                  </label>

                  <input
                    id="acm-current-status"
                    value={display(message.status)}
                    readOnly
                  />
                </div>

                <div className="acm-field">
                  <label htmlFor="acm-next-status">
                    Update status to
                  </label>

                  <select
                    id="acm-next-status"
                    value={nextStatus}
                    onChange={(event) => {
                      setNextStatus(event.target.value)
                      setConfirmArchive(false)
                      setFeedback(null)
                    }}
                    disabled={
                      Boolean(saving) ||
                      details.unauthorized ||
                      allowedStatuses.length === 0
                    }
                    required
                  >
                    <option value="">
                      Select next status
                    </option>

                    {allowedStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {allowedStatuses.length === 0 && (
                <p className="acm-muted">
                  This enquiry is archived. No further
                  status changes are permitted.
                </p>
              )}

              <div className="acm-field">
                <label htmlFor="acm-change-note">
                  Change note
                  {nextStatus === 'REPLIED'
                    ? ' (required)'
                    : ' (optional)'}
                </label>

                <textarea
                  id="acm-change-note"
                  value={changeNote}
                  onChange={(event) =>
                    setChangeNote(event.target.value)
                  }
                  placeholder={
                    nextStatus === 'REPLIED'
                      ? 'Record how and when the customer was replied to...'
                      : 'Optional explanation for this status change...'
                  }
                  maxLength={1000}
                  rows={3}
                  disabled={
                    Boolean(saving) ||
                    details.unauthorized ||
                    allowedStatuses.length === 0
                  }
                />

                <small>
                  {changeNote.length} / 1000 characters
                </small>
              </div>

              {nextStatus === 'REPLIED' && (
                <p className="acm-warning">
                  REPLIED confirms that someone has already
                  responded to the customer. Saving this
                  status does not send an email.
                </p>
              )}

              {isArchiving && (
                <label className="acm-archive-confirm">
                  <input
                    type="checkbox"
                    checked={confirmArchive}
                    onChange={(event) =>
                      setConfirmArchive(event.target.checked)
                    }
                    disabled={Boolean(saving)}
                  />
                  <span>
                    I understand that archiving this
                    enquiry is final.
                  </span>
                </label>
              )}

              <div className="acm-actions">
                <button
                  type="submit"
                  className="acm-primary"
                  disabled={
                    Boolean(saving) ||
                    details.unauthorized ||
                    !nextStatus ||
                    (nextStatus === 'REPLIED' &&
                      !changeNote.trim()) ||
                    (isArchiving && !confirmArchive)
                  }
                >
                  {saving === 'status'
                    ? 'Saving status...'
                    : 'Save status change'}
                </button>
              </div>
            </form>
          </section>

          {/* ADMINISTRATOR NOTES */}

          <section className="acm-section">
            <div className="acm-section-heading">
              <div>
                <span>02 / INTERNAL RECORDS</span>
                <h4>Administrator notes</h4>
                <p>
                  Record internal follow-up actions,
                  instructions, and enquiry outcomes.
                </p>
              </div>
            </div>

            <form onSubmit={saveNotes}>
              <div className="acm-field">
                <label htmlFor="acm-admin-notes">
                  Private administrative notes
                </label>

                <textarea
                  id="acm-admin-notes"
                  value={adminNotes}
                  onChange={(event) =>
                    setAdminNotes(event.target.value)
                  }
                  placeholder="Add internal enquiry notes..."
                  rows={5}
                  maxLength={2000}
                  disabled={
                    Boolean(saving) ||
                    details.unauthorized
                  }
                />

                <small>
                  {adminNotes.length} / 2000 characters
                </small>
              </div>

              <div className="acm-actions">
                <button
                  type="submit"
                  className="acm-primary"
                  disabled={
                    Boolean(saving) ||
                    details.unauthorized ||
                    !notesChanged
                  }
                >
                  {saving === 'notes'
                    ? 'Saving notes...'
                    : 'Save administrator notes'}
                </button>
              </div>
            </form>
          </section>

          {/* AUDIT HISTORY */}

          <section className="acm-section acm-audit-section">
            <div className="acm-section-heading">
              <div>
                <span>03 / AUDIT TRAIL</span>
                <h4>Change history</h4>
                <p>
                  Review recorded changes for this enquiry.
                </p>
              </div>
            </div>

            <HistorySection
              title="Status change history"
              type="status"
              records={details.statusHistory}
            />

            <HistorySection
              title="Administrator notes history"
              type="notes"
              records={details.notesHistory}
            />
          </section>

          <footer className="acm-footer">
            <button
              type="button"
              disabled={Boolean(saving)}
              onClick={() => dialogRef.current?.close()}
            >
              Close management
            </button>
          </footer>
        </>
      )}
    </dialog>
  )
}
