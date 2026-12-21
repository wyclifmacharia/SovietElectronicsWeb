import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'

function display(value) {
  return value === null || value === undefined || value === ''
    ? '—'
    : String(value)
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(date)
}

function DetailField({ label, value }) {
  return (
    <div className="ac-detail-field">
      <dt>{label}</dt>
      <dd>{display(value)}</dd>
    </div>
  )
}

export default function ContactMessageDetailsModal({
  messageId,
  token,
  onClose,
  onUnauthorized,
}) {
  const dialogRef = useRef(null)

  const [details, setDetails] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    message: null,
  })

  const [refreshKey, setRefreshKey] = useState(0)

  // Keep the dialog independent from React Strict Mode cleanup.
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

  useEffect(() => {
    const controller = new AbortController()

    async function loadDetails() {
      try {
        const response = await apiFetch(
          `/api/admin/contact-messages/${messageId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
            signal: controller.signal,
          }
        )

        const result = await response.json().catch(() => null)

        if (controller.signal.aborted) return

        if (response.status === 401 || response.status === 403) {
          setDetails({
            loading: false,
            error: 'Your administrator session is not authorized.',
            unauthorized: true,
            message: null,
          })
          return
        }

        if (
          !response.ok ||
          result?.success !== true ||
          !result.data ||
          Array.isArray(result.data)
        ) {
          throw new Error(
            result?.message || 'Unable to load this message.'
          )
        }

        setDetails({
          loading: false,
          error: '',
          unauthorized: false,
          message: result.data,
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setDetails({
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load this message.',
          unauthorized: false,
          message: null,
        })
      }
    }

    loadDetails()

    return () => controller.abort()
  }, [messageId, token, refreshKey])

  function refreshDetails() {
    setDetails((current) => ({
      ...current,
      loading: true,
      error: '',
    }))

    setRefreshKey((value) => value + 1)
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    const rect = event.currentTarget.getBoundingClientRect()

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom

    if (outside) event.currentTarget.close()
  }

  const message = details.message

  return (
    <dialog
      ref={dialogRef}
      className="ac-modal"
      aria-labelledby="ac-modal-title"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className="ac-modal-header">
        <div>
          <span className="ac-eyebrow">
            CUSTOMER COMMUNICATION / INCOMING ENQUIRY
          </span>
          <h3 id="ac-modal-title">Contact message</h3>
        </div>

        <button
          type="button"
          className="ac-modal-close"
          aria-label="Close message details"
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </div>

      {details.loading && (
        <div className="ac-state" role="status">
          Loading message details...
        </div>
      )}

      {!details.loading && details.error && (
        <div className="ac-state ac-error" role="alert">
          <p>{details.error}</p>
          <button
            type="button"
            onClick={
              details.unauthorized ? onUnauthorized : refreshDetails
            }
          >
            {details.unauthorized ? 'Return to login' : 'Try again'}
          </button>
        </div>
      )}

      {!details.loading && message && (
        <>
          <div className="ac-modal-banner">
            <div>
              <span>MESSAGE REFERENCE</span>
              <strong>{display(message.messageReference)}</strong>
            </div>

            <span
              className={`ac-status ac-status-${String(
                message.status ?? ''
              ).toLowerCase()}`}
            >
              {display(message.status)}
            </span>
          </div>

          <dl className="ac-detail-grid">
            <DetailField
              label="Customer name"
              value={message.fullName}
            />
            <DetailField
              label="Email address"
              value={message.email}
            />
            <DetailField
              label="Phone number"
              value={message.phone}
            />
            <DetailField
              label="Received"
              value={formatDate(message.createdAt)}
            />
            <DetailField
              label="Subject"
              value={message.subject}
            />
            <DetailField
              label="Reply recorded at"
              value={
                message.repliedAt
                  ? formatDate(message.repliedAt)
                  : null
              }
            />
          </dl>

          <div className="ac-message-body">
            <span>FULL CUSTOMER MESSAGE</span>
            <p>{display(message.message)}</p>
          </div>

          <div className="ac-message-notes">
            <span>EXISTING ADMINISTRATOR NOTES</span>
            <p>{display(message.adminNotes)}</p>
          </div>

          <div className="ac-modal-footer">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
            >
              Close message
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
