import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import BookingSchedulePanel from './BookingSchedulePanel.jsx'
import './BookingScheduleModal.css'

function showValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  return String(value)
}

export default function BookingScheduleModal({
  bookingId,
  token,
  onClose,
  onUnauthorized,
  onUpdated,
}) {
  const dialogRef = useRef(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const [details, setDetails] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    booking: null,
  })

  // Open the modal immediately when the component mounts.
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

      if (dialog.open) {
        // dialog.close()
      }
    }
  }, [])

  // Fetch the selected booking independently of View Details.
  useEffect(() => {
    const controller = new AbortController()

    async function loadBooking() {
      try {
        const response = await apiFetch(
          `/api/admin/bookings/${bookingId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
            signal: controller.signal,
          }
        )

        const data = await response.json().catch(() => null)

        if (controller.signal.aborted) return

        if (response.status === 401 || response.status === 403) {
          setDetails({
            loading: false,
            error: 'Administrator session is not authorized.',
            unauthorized: true,
            booking: null,
          })
          return
        }

        if (!response.ok || data?.success !== true || !data.booking) {
          throw new Error(
            data?.message || 'Unable to retrieve booking details.'
          )
        }

        setDetails({
          loading: false,
          error: '',
          unauthorized: false,
          booking: data.booking,
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setDetails({
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load the booking.',
          unauthorized: false,
          booking: null,
        })
      }
    }

    loadBooking()

    return () => controller.abort()
  }, [bookingId, token, refreshKey])

  function refreshBooking() {
    setDetails({
      loading: true,
      error: '',
      unauthorized: false,
      booking: null,
    })

    setRefreshKey((value) => value + 1)
  }

  function handleScheduled(updatedBooking) {
    // Refresh the booking summary without closing the dialog.
    setDetails((current) => {
      if (!current.booking || !updatedBooking) {
        return current
      }

      return {
        ...current,
        booking: {
          ...current.booking,

          assigned_staff_id:
            updatedBooking.assignedStaffId ??
            current.booking.assigned_staff_id,

          assigned_staff_name:
            updatedBooking.assignedStaffName ??
            current.booking.assigned_staff_name,

          assigned_staff_role:
            updatedBooking.assignedStaffRole ??
            current.booking.assigned_staff_role,

          scheduled_date:
            updatedBooking.scheduledDate ??
            current.booking.scheduled_date,

          scheduled_time:
            updatedBooking.scheduledTime ??
            current.booking.scheduled_time,

          schedule_notes:
            Object.prototype.hasOwnProperty.call(
              updatedBooking,
              'scheduleNotes'
            )
              ? updatedBooking.scheduleNotes
              : current.booking.schedule_notes,

          schedule_updated_at:
            updatedBooking.scheduleUpdatedAt ??
            current.booking.schedule_updated_at,
        },
      }
    })

    // Update the bookings table behind the modal.
    onUpdated()
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    const dialog = event.currentTarget
    const rect = dialog.getBoundingClientRect()

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom

    if (outside) {
      dialog.close()
    }
  }

  const booking = details.booking

  return (
    <dialog
      ref={dialogRef}
      className="ab-modal ab-schedule-modal"
      aria-labelledby="ab-schedule-title"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className="ab-detail">
        <div className="ab-detail-header">
          <div>
            <span className="ab-eyebrow">
              SOVIET BUSINESS / BOOKING OPERATIONS
            </span>

            <h3 id="ab-schedule-title">
              Assign staff & schedule
            </h3>
          </div>

          <button
            type="button"
            className="ab-modal-close"
            aria-label="Close scheduling"
            onClick={() => dialogRef.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {details.loading && (
          <div className="ab-state" role="status">
            Loading scheduling information...
          </div>
        )}

        {!details.loading && details.error && (
          <div className="ab-state ab-state-error" role="alert">
            <p>{details.error}</p>

            {details.unauthorized ? (
              <button type="button" onClick={onUnauthorized}>
                Return to login
              </button>
            ) : (
              <button type="button" onClick={refreshBooking}>
                Try again
              </button>
            )}
          </div>
        )}

        {!details.loading && booking && (
          <>
            <div className="ab-detail-top">
              <div>
                <span>BOOKING REFERENCE</span>

                <strong>
                  {showValue(
                    booking.booking_reference ??
                    booking.bookingReference
                  )}
                </strong>
              </div>

              <span className="ab-schedule-status">
                {showValue(booking.status).replaceAll('_', ' ')}
              </span>
            </div>

            <div className="ab-schedule-customer">
              <div>
                <span>CUSTOMER</span>
                <strong>
                  {showValue(
                    booking.customer_name ??
                    booking.customerName
                  )}
                </strong>
              </div>

              <div>
                <span>CONTACT NUMBER</span>
                <strong>
                  {showValue(
                    booking.customer_phone ??
                    booking.customerPhone
                  )}
                </strong>
              </div>
            </div>

            <BookingSchedulePanel
              bookingId={bookingId}
              booking={booking}
              token={token}
              onUnauthorized={onUnauthorized}
              onScheduled={handleScheduled}
            />
          </>
        )}
      </div>
    </dialog>
  )
}
