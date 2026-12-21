import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './BookingStatusPanel.css'

const STATUSES = [
  'NEW',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]

function formatLabel(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

export default function BookingStatusPanel({
  bookingId,
  currentStatus,
  token,
  onUpdated,
  onUnauthorized,
}) {
  const [nextStatus, setNextStatus] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [historyVersion, setHistoryVersion] = useState(0)

  const inFlightRef = useRef(false)

  const [historyState, setHistoryState] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    history: [],
  })

  useEffect(() => {
    const controller = new AbortController()

    async function fetchHistory() {
      try {
        const response = await apiFetch(
          `/api/admin/bookings/${bookingId}/status-history`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
            cache: 'no-store',
          }
        )

        const data = await response.json().catch(() => null)

        if (response.status === 401 || response.status === 403) {
          if (!controller.signal.aborted) {
            setHistoryState({
              loading: false,
              error: 'Your administrator session is not authorized.',
              unauthorized: true,
              history: [],
            })
          }
          return
        }

        if (
          !response.ok ||
          data?.success !== true ||
          !Array.isArray(data.history)
        ) {
          throw new Error(
            data?.message ||
              'Unable to retrieve booking status history.'
          )
        }

        if (!controller.signal.aborted) {
          setHistoryState({
            loading: false,
            error: '',
            unauthorized: false,
            history: data.history,
          })
        }
      } catch (error) {
        if (controller.signal.aborted) return

        setHistoryState({
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unable to retrieve booking status history.',
          unauthorized: false,
          history: [],
        })
      }
    }

    fetchHistory()

    return () => controller.abort()
  }, [bookingId, token, historyVersion])

  async function handleSubmit(event) {
    event.preventDefault()

    if (inFlightRef.current) return

    if (!nextStatus) {
      setFeedback({
        kind: 'error',
        message: 'Select a new booking status.',
      })
      return
    }

    if (nextStatus === currentStatus) {
      setFeedback({
        kind: 'error',
        message: 'The selected status is already active.',
      })
      return
    }

    const cleanNote = note.trim()

    if (nextStatus === 'CANCELLED' && !cleanNote) {
      setFeedback({
        kind: 'error',
        message: 'A cancellation reason is required.',
      })
      return
    }

    if (cleanNote.length > 500) {
      setFeedback({
        kind: 'error',
        message: 'Notes cannot exceed 500 characters.',
      })
      return
    }

    inFlightRef.current = true
    setSubmitting(true)
    setFeedback(null)

    try {
      const response = await apiFetch(
        `/api/admin/bookings/${bookingId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: nextStatus,
            note: cleanNote || null,
          }),
        }
      )

      const data = await response.json().catch(() => null)

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          'Your administrator session is not authorized.'
        )
      }

      if (!response.ok || data?.success !== true) {
        if (response.status === 409) {
          throw new Error(
            `This status change is not permitted. ` +
            `The booking may have changed or the ` +
            `requested transition is invalid. ` +
            `${data?.message || ''}`
          )
        }

        throw new Error(
          data?.message || 'Unable to update booking status.'
        )
      }

      setFeedback({
        kind: 'success',
        message:
          data.message || 'Booking status updated successfully.',
      })

      setNextStatus('')
      setNote('')

      // Refresh booking details, booking list and audit history.
      onUpdated()
      setHistoryState((previous) => ({
        ...previous,
        loading: true,
        error: '',
      }))
      setHistoryVersion((value) => value + 1)
    } catch (error) {
      setFeedback({
        kind: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Booking status update failed.',
      })
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section
      className="bsp-section"
      aria-labelledby="bsp-heading"
    >
      <div className="bsp-heading">
        <span className="bsp-eyebrow">
          BOOKING OPERATIONS / STATUS CONTROL
        </span>
        <h4 id="bsp-heading">Manage booking status</h4>
        <p>
          Update this booking and review the recorded
          status changes without leaving this window.
        </p>
      </div>

      <div className="bsp-current">
        <div>
          <span>CURRENT BOOKING STATUS</span>
          <strong>{formatLabel(currentStatus)}</strong>
        </div>
        <span className="bsp-current-dot" aria-hidden="true" />
      </div>

      <form className="bsp-form" onSubmit={handleSubmit}>
        <div className="bsp-field">
          <label htmlFor="bsp-next-status">
            Change status
          </label>

          <select
            id="bsp-next-status"
            value={nextStatus}
            onChange={(event) => {
              setNextStatus(event.target.value)
              setFeedback(null)
            }}
            disabled={submitting}
            required
          >
            <option value="">Select new status</option>

            {STATUSES.map((status) => (
              <option
                key={status}
                value={status}
                disabled={status === currentStatus}
              >
                {formatLabel(status)}
              </option>
            ))}
          </select>
        </div>

        <div className="bsp-field">
          <div className="bsp-note-heading">
            <label htmlFor="bsp-note">
              {nextStatus === 'CANCELLED'
                ? 'Cancellation reason *'
                : 'Status note (optional)'}
            </label>

            <span>{note.length} / 500</span>
          </div>

          <textarea
            id="bsp-note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              setFeedback(null)
            }}
            placeholder="Add an explanation for this status change..."
            disabled={submitting}
            required={nextStatus === 'CANCELLED'}
          />
        </div>

        {feedback && (
          <div
            className={`bsp-feedback bsp-feedback-${feedback.kind}`}
            role={feedback.kind === 'error' ? 'alert' : 'status'}
          >
            {feedback.message}
          </div>
        )}

        <button
          type="submit"
          className="bsp-submit"
          disabled={submitting || !nextStatus}
        >
          {submitting
            ? 'Updating booking...'
            : 'Update booking status'}
          <span aria-hidden="true">↗</span>
        </button>
      </form>

      <details className="bsp-history">
        <summary>
          <span>
            <span className="bsp-history-icon" aria-hidden="true">
              ↺
            </span>
            Status change history
          </span>

          <span className="bsp-history-count">
            {historyState.loading
              ? 'Loading'
              : `${historyState.history.length} records`}
          </span>
        </summary>

        <div className="bsp-history-body">
          {historyState.loading && (
            <p role="status">Loading status history...</p>
          )}

          {!historyState.loading && historyState.error && (
            <div className="bsp-feedback bsp-feedback-error" role="alert">
              {historyState.error}

              {historyState.unauthorized ? (
                <button type="button" onClick={onUnauthorized}>
                  Sign in again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHistoryState((previous) => ({
                      ...previous,
                      loading: true,
                    }))
                    setHistoryVersion((value) => value + 1)
                  }}
                >
                  Retry history
                </button>
              )}
            </div>
          )}

          {!historyState.loading &&
            !historyState.error &&
            historyState.history.length === 0 && (
              <p>No status changes have been recorded.</p>
            )}

          {!historyState.loading &&
            !historyState.error &&
            historyState.history.map((record, index) => (
              <article
                className="bsp-history-record"
                key={`${bookingId}-${index}`}
              >
                <div className="bsp-history-record-title">
                  <span className="bsp-history-marker" />
                  <strong>
                    Status event {index + 1}
                  </strong>
                </div>

                <dl className="bsp-history-fields">
                  {Object.entries(record).map(([key, value]) => (
                    <div key={key}>
                      <dt>{formatLabel(key)}</dt>
                      <dd>{formatValue(value)}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
        </div>
      </details>
    </section>
  )
}
