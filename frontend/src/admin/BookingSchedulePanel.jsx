import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './BookingSchedulePanel.css'

function getKenyaNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  )

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  }
}

function dateValue(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function timeValue(value) {
  if (!value) return ''
  return String(value).slice(0, 5)
}

function showValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

function label(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function normalizeStaff(item) {
  const id =
    item.id ??
    item.staffId ??
    item.staff_id

  if (!/^[1-9]\d*$/.test(String(id ?? ''))) {
    return null
  }

  const name =
    item.full_name ??
    item.fullName ??
    item.name ??
    `Staff member #${id}`

  const role =
    item.role_title ??
    item.roleTitle ??
    item.role ??
    ''

  return {
    id: String(id),
    name: String(name),
    role: String(role),
  }
}

function HistorySection({ bookingId, token, version, onUnauthorized }) {
  const [historyState, setHistoryState] = useState({
    loading: true,
    error: '',
    history: [],
  })

  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadHistory() {
      try {
        const response = await apiFetch(
          `/api/admin/bookings/${bookingId}/schedule-history`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
            signal: controller.signal,
          }
        )

        const data = await response.json().catch(() => null)

        if (response.status === 401 || response.status === 403) {
          throw new Error('Your administrator session is not authorized.')
        }

        if (
          !response.ok ||
          data?.success !== true ||
          !Array.isArray(data.history)
        ) {
          throw new Error(
            data?.message || 'Unable to retrieve scheduling history.'
          )
        }

        if (!controller.signal.aborted) {
          setHistoryState({
            loading: false,
            error: '',
            history: data.history,
          })
        }
      } catch (error) {
        if (controller.signal.aborted) return

        setHistoryState({
          loading: false,
          error: error.message || 'Unable to load scheduling history.',
          history: [],
        })
      }
    }

    loadHistory()

    return () => controller.abort()
  }, [bookingId, token, version, retry])

  return (
    <details className="bks-accordion">
      <summary>
        <span>Scheduling history</span>
        <span className="bks-history-count">
          {historyState.loading
            ? 'Loading'
            : `${historyState.history.length} records`}
        </span>
      </summary>

      <div className="bks-accordion-content">
        {historyState.loading && (
          <p role="status">Loading scheduling history...</p>
        )}

        {!historyState.loading && historyState.error && (
          <div className="bks-feedback bks-feedback-error" role="alert">
            {historyState.error}

            <div className="bks-action-row">
              <button
                type="button"
                onClick={() => {
                  setHistoryState((current) => ({
                    ...current,
                    loading: true,
                  }))
                  setRetry((value) => value + 1)
                }}
              >
                Retry history
              </button>

              {historyState.error.includes('session') && (
                <button type="button" onClick={onUnauthorized}>
                  Sign in again
                </button>
              )}
            </div>
          </div>
        )}

        {!historyState.loading &&
          !historyState.error &&
          historyState.history.length === 0 && (
            <p>No scheduling changes have been recorded yet.</p>
          )}

        {!historyState.loading &&
          !historyState.error &&
          historyState.history.map((item, index) => (
            <article
              className="bks-history-item"
              key={`${bookingId}-${index}`}
            >
              <strong>Scheduling event {index + 1}</strong>

              <dl>
                {Object.entries(item).map(([key, value]) => (
                  <div key={key}>
                    <dt>{label(key)}</dt>
                    <dd>{showValue(value)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
      </div>
    </details>
  )
}

export default function BookingSchedulePanel({
  booking,
  bookingId,
  token,
  onScheduled,
  onUnauthorized,
}) {
  const [staffState, setStaffState] = useState({
    loading: true,
    error: '',
    staff: [],
  })

  const [staffRetry, setStaffRetry] = useState(0)

  const [staffId, setStaffId] = useState(
    String(booking.assigned_staff_id ?? booking.assignedStaffId ?? '')
  )

  const [scheduledDate, setScheduledDate] = useState(
    dateValue(booking.scheduled_date ?? booking.scheduledDate)
  )

  const [scheduledTime, setScheduledTime] = useState(
    timeValue(booking.scheduled_time ?? booking.scheduledTime)
  )

  const [scheduleNotes, setScheduleNotes] = useState(
    booking.schedule_notes ?? booking.scheduleNotes ?? ''
  )

  const [changeNote, setChangeNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [historyVersion, setHistoryVersion] = useState(0)

  const inFlightRef = useRef(false)

  const confirmed = booking.status === 'CONFIRMED'
  const kenyaNow = getKenyaNow()

  useEffect(() => {
    if (!confirmed) return

    const controller = new AbortController()

    async function loadStaff() {
      try {
        const response = await apiFetch('/api/admin/booking-staff', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
          signal: controller.signal,
        })

        const data = await response.json().catch(() => null)

        if (response.status === 401 || response.status === 403) {
          throw new Error('Your administrator session is not authorized.')
        }

        if (
          !response.ok ||
          data?.success !== true ||
          !Array.isArray(data.staff)
        ) {
          throw new Error(
            data?.message || 'Unable to retrieve active staff.'
          )
        }

        if (!controller.signal.aborted) {
          setStaffState({
            loading: false,
            error: '',
            staff: data.staff.map(normalizeStaff).filter(Boolean),
          })
        }
      } catch (error) {
        if (controller.signal.aborted) return

        setStaffState({
          loading: false,
          error: error.message || 'Unable to load active staff.',
          staff: [],
        })
      }
    }

    loadStaff()

    return () => controller.abort()
  }, [token, confirmed, staffRetry])

  async function handleSchedule(event) {
    event.preventDefault()

    if (inFlightRef.current || !confirmed) return

    if (!/^[1-9]\d*$/.test(staffId)) {
      setFeedback({
        kind: 'error',
        message: 'Select a valid staff member.',
      })
      return
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(scheduledTime)
    ) {
      setFeedback({
        kind: 'error',
        message: 'Enter a valid appointment date and time.',
      })
      return
    }

    const now = getKenyaNow()

    if (
      scheduledDate < now.date ||
      (scheduledDate === now.date && scheduledTime <= now.time)
    ) {
      setFeedback({
        kind: 'error',
        message: 'The appointment must be in the future (Kenya time).',
      })
      return
    }

    if (
      scheduleNotes.trim().length > 500 ||
      changeNote.trim().length > 500
    ) {
      setFeedback({
        kind: 'error',
        message: 'Each scheduling note must be 500 characters or fewer.',
      })
      return
    }

    inFlightRef.current = true
    setSubmitting(true)
    setFeedback(null)

    try {
      const response = await apiFetch(
        `/api/admin/bookings/${bookingId}/schedule`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            staffId: Number(staffId),
            scheduledDate,
            scheduledTime,
            scheduleNotes: scheduleNotes.trim() || null,
            changeNote: changeNote.trim() || null,
          }),
        }
      )

      const data = await response.json().catch(() => null)

      if (response.status === 401 || response.status === 403) {
        throw new Error('Your administrator session is not authorized.')
      }

      if (!response.ok || data?.success !== true) {
        throw new Error(
          data?.message ||
            `Unable to schedule booking (HTTP ${response.status}).`
        )
      }

      setFeedback({
        kind: 'success',
        message: data.message || 'Booking scheduled successfully.',
      })

      setChangeNote('')
      setHistoryVersion((value) => value + 1)

      if (data.booking) {
        onScheduled(data.booking)
      }
    } catch (error) {
      setFeedback({
        kind: 'error',
        message: error.message || 'Appointment scheduling failed.',
      })
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section className="bks-section">
      <details className="bks-accordion">
        <summary>
          <span>Staff assignment & appointment scheduling</span>
          <span className="bks-summary-indicator">
            {confirmed ? 'Manage' : 'Requires confirmation'}
          </span>
        </summary>

        <div className="bks-accordion-content">
          <p className="bks-intro">
            Assign an available team member and set an appointment
            date and time. All times are interpreted in Kenya time.
          </p>

          <div className="bks-current">
            <div>
              <span>ASSIGNED STAFF</span>
              <strong>
                {showValue(
                  booking.assigned_staff_name ??
                    booking.assignedStaffName
                )}
              </strong>
            </div>

            <div>
              <span>CURRENT APPOINTMENT</span>
              <strong>
                {dateValue(
                  booking.scheduled_date ?? booking.scheduledDate
                ) || 'Not scheduled'}
                {' · '}
                {timeValue(
                  booking.scheduled_time ?? booking.scheduledTime
                ) || '—'}
              </strong>
            </div>
          </div>

          {!confirmed ? (
            <div className="bks-notice">
              This booking is currently <strong>{booking.status}</strong>.
              Confirm the booking before scheduling or rescheduling it.
            </div>
          ) : (
            <>
              {staffState.loading && (
                <p role="status">Loading available staff...</p>
              )}

              {staffState.error && (
                <div className="bks-feedback bks-feedback-error" role="alert">
                  {staffState.error}

                  <div className="bks-action-row">
                    <button
                      type="button"
                      onClick={() => {
                        setStaffState((current) => ({
                          ...current,
                          loading: true,
                        }))
                        setStaffRetry((value) => value + 1)
                      }}
                    >
                      Retry staff list
                    </button>

                    {staffState.error.includes('session') && (
                      <button type="button" onClick={onUnauthorized}>
                        Sign in again
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!staffState.loading &&
                !staffState.error &&
                staffState.staff.length === 0 && (
                  <div className="bks-notice">
                    No active staff are available. Add or activate
                    a staff member in the backend before scheduling.
                  </div>
                )}

              {!staffState.loading &&
                !staffState.error &&
                staffState.staff.length > 0 && (
                  <form className="bks-form" onSubmit={handleSchedule}>
                    <div className="bks-field bks-wide">
                      <label htmlFor={`bks-staff-${bookingId}`}>
                        Assign staff member *
                      </label>

                      <select
                        id={`bks-staff-${bookingId}`}
                        value={staffId}
                        onChange={(event) => setStaffId(event.target.value)}
                        disabled={submitting}
                        required
                      >
                        <option value="">Select a team member</option>

                        {staffState.staff.map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.name}
                            {person.role ? ` — ${person.role}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bks-field">
                      <label htmlFor={`bks-date-${bookingId}`}>
                        Appointment date *
                      </label>
                      <input
                        id={`bks-date-${bookingId}`}
                        type="date"
                        min={kenyaNow.date}
                        value={scheduledDate}
                        onChange={(event) =>
                          setScheduledDate(event.target.value)
                        }
                        disabled={submitting}
                        required
                      />
                    </div>

                    <div className="bks-field">
                      <label htmlFor={`bks-time-${bookingId}`}>
                        Appointment time *
                      </label>
                      <input
                        id={`bks-time-${bookingId}`}
                        type="time"
                        value={scheduledTime}
                        onChange={(event) =>
                          setScheduledTime(event.target.value)
                        }
                        disabled={submitting}
                        required
                      />
                    </div>

                    <div className="bks-field">
                      <label htmlFor={`bks-notes-${bookingId}`}>
                        Scheduling notes (optional)
                      </label>
                      <textarea
                        id={`bks-notes-${bookingId}`}
                        rows={2}
                        maxLength={500}
                        value={scheduleNotes}
                        onChange={(event) =>
                          setScheduleNotes(event.target.value)
                        }
                        disabled={submitting}
                        placeholder="Instructions for the appointment"
                      />
                    </div>

                    <div className="bks-field">
                      <label htmlFor={`bks-change-${bookingId}`}>
                        Change note (optional)
                      </label>
                      <textarea
                        id={`bks-change-${bookingId}`}
                        rows={2}
                        maxLength={500}
                        value={changeNote}
                        onChange={(event) =>
                          setChangeNote(event.target.value)
                        }
                        disabled={submitting}
                        placeholder="Reason for scheduling or rescheduling"
                      />
                    </div>

                    {feedback && (
                      <div
                        className={`bks-feedback bks-feedback-${feedback.kind}`}
                        role={feedback.kind === 'error' ? 'alert' : 'status'}
                      >
                        {feedback.message}
                      </div>
                    )}

                    <button
                      className="bks-submit"
                      type="submit"
                      disabled={submitting}
                    >
                      <span>
                        {submitting
                          ? 'Saving appointment...'
                          : 'Save appointment schedule'}
                      </span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  </form>
                )}
            </>
          )}
        </div>
      </details>

      <HistorySection
        bookingId={bookingId}
        token={token}
        version={historyVersion}
        onUnauthorized={onUnauthorized}
      />
    </section>
  )
}
