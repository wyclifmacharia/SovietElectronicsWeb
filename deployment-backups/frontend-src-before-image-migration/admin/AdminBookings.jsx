import { apiFetch } from "../config/api";

import { useEffect, useRef,useState } from 'react'
import './AdminBookings.css'
import BookingStatusPanel from './BookingStatusPanel.jsx'
import BookingSchedulePanel from './BookingSchedulePanel.jsx'
import BookingScheduleModal from './BookingScheduleModal.jsx'

const PAGE_SIZE = 10

const statuses = [
  'NEW',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]

function pick(record, ...keys) {
  for (const key of keys) {
    const value = record?.[key]

    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }

  return null
}

function text(value) {
  return value === null || value === undefined || value === ''
    ? '—'
    : String(value)
}

function dateText(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function statusText(value) {
  return text(value).replaceAll('_', ' ')
}

function StatusBadge({ status }) {
  const normalized = statuses.includes(status)
    ? status
    : 'UNKNOWN'

  return (
    <span
      className={`ab-status ab-status-${normalized.toLowerCase()}`}
    >
      <span className="ab-status-dot" />
      {statusText(status)}
    </span>
  )
}

function InfoItem({ label, value }) {
  return (
    <div className="ab-info-item">
      <dt>{label}</dt>
      <dd>{text(value)}</dd>
    </div>
  )
}

export default function AdminBookings({ token, onLogout }) {
  const [selectedScheduleId, setSelectedScheduleId] = useState(null)
  const dialogRef = useRef(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)

  const [listing, setListing] = useState({
    loading: true,
    error: '',
    bookings: [],
    total: 0,
    totalPages: 1,
    unauthorized: false,
  })

  const [selectedId, setSelectedId] = useState(null)
  const [detailRefreshKey, setDetailRefreshKey] = useState(0)

  const [detail, setDetail] = useState({
    loading: false,
    error: '',
    booking: null,
    unauthorized: false,
  })

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        })

        if (status) {
          params.set('status', status)
        }

        if (search) {
          params.set('search', search)
        }

        const response = await apiFetch(
          `/api/admin/bookings?${params.toString()}`,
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
          if (!controller.signal.aborted) {
            setListing({
              loading: false,
              error: 'Your administrator session is not authorized.',
              bookings: [],
              total: 0,
              totalPages: 1,
              unauthorized: true,
            })
          }
          return
        }

        if (!response.ok || data?.success !== true) {
          throw new Error(
            data?.message ||
              `Unable to load bookings (HTTP ${response.status}).`
          )
        }

        if (!Array.isArray(data.bookings)) {
          throw new Error('Unexpected booking list response.')
        }

        if (controller.signal.aborted) return

        setListing({
          loading: false,
          error: '',
          bookings: data.bookings,
          total: Number(data.total ?? data.bookings.length),
          totalPages: Math.max(
            1,
            Number(data.totalPages) || 1
          ),
          unauthorized: false,
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setListing({
          loading: false,
          error: error.message || 'Unable to load bookings.',
          bookings: [],
          total: 0,
          totalPages: 1,
          unauthorized: false,
        })
      }
    }

    loadBookings()

    return () => controller.abort()
  }, [token, page, status, search, refreshKey])

  useEffect(() => {
    if (!selectedId) return

    const controller = new AbortController()

    async function loadDetails() {
      try {
        const response = await apiFetch(
          `/api/admin/bookings/${selectedId}`,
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
          if (!controller.signal.aborted) {
            setDetail({
              loading: false,
              error: 'Your administrator session is not authorized.',
              booking: null,
              unauthorized: true,
            })
          }
          return
        }

        if (!response.ok || data?.success !== true) {
          throw new Error(
            data?.message ||
              `Unable to load booking details (HTTP ${response.status}).`
          )
        }

        if (!data.booking || typeof data.booking !== 'object') {
          throw new Error('Booking details are missing.')
        }

        if (!controller.signal.aborted) {
          setDetail({
            loading: false,
            error: '',
            booking: data.booking,
            unauthorized: false,
          })
        }
      } catch (error) {
        if (controller.signal.aborted) return

        setDetail({
          loading: false,
          error: error.message || 'Unable to load booking.',
          booking: null,
          unauthorized: false,
        })
      }
    }

    loadDetails()

    return () => controller.abort()
  }, [selectedId, token, detailRefreshKey])

  function clearSelection() {
    setSelectedId(null)
    setDetail({
      loading: false,
      error: '',
      booking: null,
      unauthorized: false,
    })
  }

  function changeStatus(event) {
    setStatus(event.target.value)
    setPage(1)
    setListing((current) => ({ ...current, loading: true }))
    clearSelection()
  }

  function applySearch(event) {
    event.preventDefault()

    const query = searchInput.trim().slice(0, 100)

    setSearch(query)
    setPage(1)
    setListing((current) => ({ ...current, loading: true }))
    clearSelection()
  }

  function resetFilters() {
    setSearchInput('')
    setSearch('')
    setStatus('')
    setPage(1)
    setListing((current) => ({ ...current, loading: true }))
    clearSelection()
    setRefreshKey((value) => value + 1)
  }

  function refreshBookings() {
    setListing((current) => ({ ...current, loading: true }))
    clearSelection()
    setRefreshKey((value) => value + 1)
  }
  useEffect(() => {
  if (!selectedId) return

  const dialog = dialogRef.current
  if (!dialog) return

  // Prevent the background page from scrolling.
  const previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'

  // Open a browser-native accessible modal.
  if (!dialog.open) {
    dialog.showModal()
  }

  return () => {
    document.body.style.overflow = previousOverflow
  }
}, [selectedId])

  function openBooking(row) {
    const id = pick(row, 'id', 'bookingId', 'booking_id')

    if (!/^[1-9]\d*$/.test(String(id ?? ''))) {
      return
    }

    setDetail({
      loading: true,
      error: '',
      booking: null,
      unauthorized: false,
    })

    setSelectedId(String(id))
  }
  function openSchedule(row) {
  const id = pick(row, 'id', 'bookingId', 'booking_id')

  if (!/^[1-9]\d*$/.test(String(id ?? ''))) {
    return
  }

  setSelectedScheduleId(String(id))
}

  function changePage(nextPage) {
    if (nextPage < 1 || nextPage > listing.totalPages) return

    setPage(nextPage)
    setListing((current) => ({ ...current, loading: true }))
    clearSelection()
  }


  return (
    <section className="ab-section">
      <div className="ab-head">
        <div>
          <span className="ab-eyebrow">
            CUSTOMER OPERATIONS / BOOKING MANAGEMENT
          </span>
          <h2>Booking requests</h2>
          <p>
            Review customer enquiries, locate booking records,
            and prepare appointments for your team.
          </p>
        </div>

        <button
          type="button"
          className="ab-refresh"
          onClick={refreshBookings}
          disabled={listing.loading}
        >
          <span aria-hidden="true">↻</span>
          Refresh bookings
        </button>
      </div>

      <div className="ab-toolbar">
        <form
          className="ab-search"
          onSubmit={applySearch}
          role="search"
        >
          <label htmlFor="ab-search-input">
            Search bookings
          </label>

          <div className="ab-search-row">
            <input
              id="ab-search-input"
              type="search"
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder="Customer, reference, phone..."
              maxLength={100}
            />

            <button type="submit">
              Search
            </button>
          </div>
        </form>

        <div className="ab-filter">
          <label htmlFor="ab-status-filter">
            Booking status
          </label>

          <select
            id="ab-status-filter"
            value={status}
            onChange={changeStatus}
          >
            <option value="">All statuses</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {statusText(item)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="ab-clear"
          onClick={resetFilters}
        >
          Clear filters
        </button>
      </div>

      <div className="ab-list-panel">
        <div className="ab-list-heading">
          <div>
            <span>BOOKING REGISTER</span>
            <strong>
              {listing.loading
                ? 'Loading records'
                : `${listing.total} matching bookings`}
            </strong>
          </div>

          <span className="ab-page-number">
            Page {page} of {listing.totalPages}
          </span>
        </div>

        {listing.loading && (
          <div className="ab-state" role="status">
            Loading customer bookings...
          </div>
        )}

        {!listing.loading && listing.error && (
          <div className="ab-state ab-state-error" role="alert">
            <p>{listing.error}</p>

            {listing.unauthorized ? (
              <button type="button" onClick={onLogout}>
                Return to login
              </button>
            ) : (
              <button type="button" onClick={refreshBookings}>
                Try again
              </button>
            )}
          </div>
        )}

        {!listing.loading &&
          !listing.error &&
          listing.bookings.length === 0 && (
            <div className="ab-state">
              No bookings matched your current filters.
            </div>
          )}

        {!listing.loading &&
          !listing.error &&
          listing.bookings.length > 0 && (
            <div className="ab-table-scroll">
              <table className="ab-table">
                <thead>
                  <tr>
                    <th scope="col">Booking</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Service</th>
                    <th scope="col">Preferred date</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                    <th scope="col">Assigned Staff / Schedule</th>
                  </tr>
                </thead>

                <tbody>
                  {listing.bookings.map((row, index) => {
                    const id = pick(
                      row, 'id', 'bookingId', 'booking_id'
                    )

                    const reference = pick(
                      row,
                      'booking_reference',
                      'bookingReference'
                    )

                    const customer = pick(
                      row,
                      'customer_name',
                      'customerName'
                    )

                    const phone = pick(
                      row,
                      'customer_phone',
                      'customerPhone'
                    )

                    const service = pick(
                      row,
                      'service_name',
                      'serviceName'
                    )

                    const preferredDate = pick(
                      row,
                      'preferred_date',
                      'preferredDate'
                    )

                    const bookingStatus = pick(row, 'status')

                    const validId =
                      /^[1-9]\d*$/.test(String(id ?? ''))

                    return (
                      <tr key={String(id ?? index)}>
                        <td>
                          <strong className="ab-reference">
                            {text(reference ?? id)}
                          </strong>
                        </td>

                        <td>
                          <strong>{text(customer)}</strong>
                          <small>{text(phone)}</small>
                        </td>

                        <td>{text(service)}</td>

                        <td>{dateText(preferredDate)}</td>

                        <td>
                          <StatusBadge status={bookingStatus} />
                        </td>

                        <td>
                          <button
                            type="button"
                            className="ab-view"
                            disabled={!validId}
                            onClick={() => openBooking(row)}
                          >
                            View details ↗
                          </button>
                        </td>
                        <td>
                          <button
                             type="button"
                              className="ab-schedule-button"
                               disabled={!validId}
                               onClick={() => openSchedule(row)}
  >
                                Assign / Schedule ↗
                                 </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

        <div className="ab-pagination">
          <button
            type="button"
            onClick={() => changePage(page - 1)}
            disabled={listing.loading || page <= 1}
          >
            ← Previous
          </button>

          <span>
            {page} / {listing.totalPages}
          </span>

          <button
            type="button"
            onClick={() => changePage(page + 1)}
            disabled={
              listing.loading ||
              page >= listing.totalPages
            }
          >
            Next →
          </button>
        </div>
      </div>

     
{selectedId && (
  <dialog
    ref={dialogRef}
    className="ab-modal"
    aria-labelledby="ab-detail-heading"
    onClose={clearSelection}
    onClick={(event) => {
      if (event.target === event.currentTarget) {
        event.currentTarget.close()
      }
    }}
  >
    <div className="ab-detail">
      <div className="ab-detail-header">
        <div>
          <span className="ab-eyebrow">
            CUSTOMER BOOKING RECORD
          </span>

          <h3 id="ab-detail-heading">
            Booking details
          </h3>
        </div>

        <button
          type="button"
          className="ab-modal-close"
          aria-label="Close booking details"
          onClick={() => dialogRef.current?.close()}
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>

      {detail.loading && (
        <div className="ab-state" role="status">
          Retrieving booking details...
        </div>
      )}

      {!detail.loading && detail.error && (
        <div
          className="ab-state ab-state-error"
          role="alert"
        >
          <p>{detail.error}</p>

          {detail.unauthorized && (
            <button
              type="button"
              onClick={onLogout}
            >
              Return to login
            </button>
          )}
        </div>
      )}

      {!detail.loading && detail.booking && (
        <>
          <div className="ab-detail-top">
            <div>
              <span>BOOKING REFERENCE</span>

              <strong>
                {text(
                  pick(
                    detail.booking,
                    'booking_reference',
                    'bookingReference'
                  )
                )}
              </strong>
            </div>

            <StatusBadge status={detail.booking.status} />
          </div>

          <dl className="ab-detail-grid">
            <InfoItem
              label="Customer name"
              value={pick(
                detail.booking,
                'customer_name',
                'customerName'
              )}
            />

            <InfoItem
              label="Phone number"
              value={pick(
                detail.booking,
                'customer_phone',
                'customerPhone'
              )}
            />

            <InfoItem
              label="Email address"
              value={pick(
                detail.booking,
                'customer_email',
                'customerEmail'
              )}
            />

            <InfoItem
              label="Service"
              value={pick(
                detail.booking,
                'service_name',
                'serviceName'
              )}
            />

            <InfoItem
              label="Preferred date"
              value={dateText(
                pick(
                  detail.booking,
                  'preferred_date',
                  'preferredDate'
                )
              )}
            />

            <InfoItem
              label="Preferred time"
              value={pick(
                detail.booking,
                'preferred_time',
                'preferredTime'
              )}
            />

            <InfoItem
              label="Service address"
              value={pick(
                detail.booking,
                'service_address',
                'serviceAddress'
              )}
            />

            <InfoItem
              label="Submitted"
              value={dateText(
                pick(
                  detail.booking,
                  'created_at',
                  'createdAt'
                )
              )}
            />

            <InfoItem
              label="Assigned staff"
              value={pick(
                detail.booking,
                'assigned_staff_name',
                'assignedStaffName'
              )}
            />

            <InfoItem
              label="Scheduled date"
              value={dateText(
                pick(
                  detail.booking,
                  'scheduled_date',
                  'scheduledDate'
                )
              )}
            />
          </dl>

          <div className="ab-message">
            <span>CUSTOMER MESSAGE</span>

            <p>
              {text(
                pick(
                  detail.booking,
                  'customer_message',
                  'customerMessage'
                )
              )}
            </p>
          </div>

          <p className="ab-next-stage">
    <BookingStatusPanel
      key={selectedId}
      bookingId={selectedId}
      currentStatus={detail.booking.status}
      token={token}
      onUnauthorized={onLogout}
      onUpdated={() => {
    // Refresh the open booking's latest details.
    setDetailRefreshKey((value) => value + 1)

    // Refresh the booking list and its status badges.
    setRefreshKey((value) => value + 1)
     }}
    />

<BookingSchedulePanel
  key={`schedule-${selectedId}-${detail.booking.status}`}
  bookingId={selectedId}
  booking={detail.booking}
  token={token}
  onUnauthorized={onLogout}
  onScheduled={(updatedBooking) => {
    // Update the open modal without closing it.
    setDetail((current) => ({
      ...current,
      booking: {
        ...current.booking,

        scheduled_date:
          updatedBooking.scheduledDate ??
          current.booking.scheduled_date,

        scheduled_time:
          updatedBooking.scheduledTime ??
          current.booking.scheduled_time,

        assigned_staff_id:
          updatedBooking.assignedStaffId ??
          current.booking.assigned_staff_id,

        assigned_staff_name:
          updatedBooking.assignedStaffName ??
          current.booking.assigned_staff_name,

        assigned_staff_role:
          updatedBooking.assignedStaffRole ??
          current.booking.assigned_staff_role,

        schedule_notes:
          updatedBooking.scheduleNotes ??
          current.booking.schedule_notes,

        schedule_updated_at:
          updatedBooking.scheduleUpdatedAt ??
          current.booking.schedule_updated_at,
      },
    }))

    // Refresh the main booking list.
    setRefreshKey((value) => value + 1)
  }}
/>

            
          </p>
        </>
      )}
    </div>
  </dialog>
)}
{selectedScheduleId && (
  <BookingScheduleModal
    key={selectedScheduleId}
    bookingId={selectedScheduleId}
    token={token}
    onClose={() => setSelectedScheduleId(null)}
    onUnauthorized={onLogout}
    onUpdated={() => {
      setRefreshKey((value) => value + 1)
    }}
  />
)}

    </section>
  )
}
