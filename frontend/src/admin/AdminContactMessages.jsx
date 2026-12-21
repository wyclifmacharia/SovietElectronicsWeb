import { apiFetch } from "../config/api";

import { useEffect, useState } from 'react'
import ContactMessageDetailsModal from './ContactMessageDetailsModal.jsx'
import './AdminContactMessages.css'
import ContactMessageManageModal from './ContactMessageManageModal.jsx'

const PAGE_SIZE = 10

const STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED']

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function display(value) {
  return value === null || value === undefined || value === ''
    ? '—'
    : String(value)
}

export default function AdminContactMessages({ token, onLogout }) {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedManageId, setSelectedManageId] = useState(null)

  const [listing, setListing] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    messages: [],
    pagination: {
      total: 0,
      totalPages: 1,
    },
  })

  useEffect(() => {
    const controller = new AbortController()

    async function loadMessages() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        })

        if (search) params.set('search', search)
        if (status) params.set('status', status)

        const response = await apiFetch(
          `/api/admin/contact-messages?${params.toString()}`,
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
          setListing({
            loading: false,
            error: 'Your administrator session is not authorized.',
            unauthorized: true,
            messages: [],
            pagination: { total: 0, totalPages: 1 },
          })
          return
        }

        if (
          !response.ok ||
          result?.success !== true ||
          !Array.isArray(result?.data?.messages)
        ) {
          throw new Error(
            result?.message ||
            'Unable to retrieve contact messages.'
          )
        }

        const pagination = result.data.pagination ?? {}

        setListing({
          loading: false,
          error: '',
          unauthorized: false,
          messages: result.data.messages,
          pagination: {
            total: Number(pagination.total) || 0,
            totalPages: Math.max(
              1,
              Number(pagination.totalPages) || 1
            ),
          },
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setListing({
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unable to retrieve contact messages.',
          unauthorized: false,
          messages: [],
          pagination: { total: 0, totalPages: 1 },
        })
      }
    }

    loadMessages()

    return () => controller.abort()
  }, [token, page, status, search, refreshKey])

  function applySearch(event) {
    event.preventDefault()

    setSearch(searchInput.trim().slice(0, 120))
    setPage(1)
    setListing((previous) => ({ ...previous, loading: true }))
  }

  function changeStatus(event) {
    setStatus(event.target.value)
    setPage(1)
    setListing((previous) => ({ ...previous, loading: true }))
  }

  function refreshMessages() {
    setListing((previous) => ({ ...previous, loading: true }))
    setRefreshKey((value) => value + 1)
  }

  function clearFilters() {
    setSearchInput('')
    setSearch('')
    setStatus('')
    setPage(1)
    setListing((previous) => ({ ...previous, loading: true }))
    setRefreshKey((value) => value + 1)
  }

  function changePage(nextPage) {
    if (
      nextPage < 1 ||
      nextPage > listing.pagination.totalPages ||
      listing.loading
    ) {
      return
    }

    setPage(nextPage)
    setListing((previous) => ({ ...previous, loading: true }))
  }

  function openMessage(message) {
    const id = String(message.id ?? '')

    if (!/^[1-9]\d*$/.test(id)) return

    setSelectedId(id)
  }
  function openManagement(message) {
  const id = String(message.id ?? '')

  if (
    !/^[1-9]\d*$/.test(id) ||
    !Number.isSafeInteger(Number(id))
  ) {
    return
  }

  setSelectedManageId(id)
}

  const totalPages = listing.pagination.totalPages

  return (
    <section className="ac-section">
      <header className="ac-header">
        <div>
          <span className="ac-eyebrow">
            CUSTOMER RELATIONS / CONTACT INBOX
          </span>
          <h2>Customer enquiries</h2>
          <p>
            Review incoming messages, understand customer needs,
            and keep every enquiry organized.
          </p>
        </div>

        <button
          type="button"
          className="ac-refresh"
          onClick={refreshMessages}
          disabled={listing.loading}
        >
          <span aria-hidden="true">↻</span>
          Refresh inbox
        </button>
      </header>

      <div className="ac-toolbar">
        <form
          className="ac-search"
          role="search"
          onSubmit={applySearch}
        >
          <label htmlFor="ac-search-input">
            Search messages
          </label>

          <div className="ac-search-controls">
            <input
              id="ac-search-input"
              type="search"
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              maxLength={120}
              placeholder="Name, email, reference or subject"
            />

            <button type="submit">Search</button>
          </div>
        </form>

        <div className="ac-filter">
          <label htmlFor="ac-status-filter">Message status</label>
          <select
            id="ac-status-filter"
            value={status}
            onChange={changeStatus}
          >
            <option value="">All statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="ac-clear"
          onClick={clearFilters}
        >
          Clear filters
        </button>
      </div>

      <div className="ac-register">
        <div className="ac-register-heading">
          <div>
            <span>CONTACT MESSAGE REGISTER</span>
            <strong>
              {listing.loading
                ? 'Loading messages'
                : `${listing.pagination.total} matching enquiries`}
            </strong>
          </div>
          <span>
            Page {page} of {totalPages}
          </span>
        </div>

        {listing.loading && (
          <div className="ac-state" role="status">
            Loading customer enquiries...
          </div>
        )}

        {!listing.loading && listing.error && (
          <div className="ac-state ac-error" role="alert">
            <p>{listing.error}</p>
            <button
              type="button"
              onClick={
                listing.unauthorized ? onLogout : refreshMessages
              }
            >
              {listing.unauthorized ? 'Return to login' : 'Try again'}
            </button>
          </div>
        )}

        {!listing.loading &&
          !listing.error &&
          listing.messages.length === 0 && (
            <div className="ac-state">
              No contact messages match the selected filters.
            </div>
          )}

        {!listing.loading &&
          !listing.error &&
          listing.messages.length > 0 && (
            <div className="ac-table-scroll">
              <table className="ac-table">
                <thead>
                  <tr>
                    <th scope="col">Reference</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Subject / Preview</th>
                    <th scope="col">Received</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                    <th scope="col">Management</th>
                  </tr>
                </thead>

                <tbody>
                  {listing.messages.map((message) => (
                    <tr key={message.id}>
                      <td>
                        <strong className="ac-reference">
                          {display(message.messageReference)}
                        </strong>
                      </td>

                      <td>
                        <strong>{display(message.fullName)}</strong>
                        <small>{display(message.email)}</small>
                      </td>

                      <td>
                        <strong>{display(message.subject)}</strong>
                        <small className="ac-preview">
                          {display(message.messagePreview)}
                        </small>
                      </td>

                      <td>
                        {formatDate(message.createdAt)}
                      </td>

                      <td>
                        <span
                          className={`ac-status ac-status-${String(
                            message.status ?? ''
                          ).toLowerCase()}`}
                        >
                          {display(message.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="ac-view"
                          onClick={() => openMessage(message)}
                        >
                          View message ↗
                        </button>
                      </td>
                      <td>
  <button
    type="button"
    className="ac-manage"
    onClick={() => openManagement(message)}
  >
    Manage enquiry ↗
  </button>
</td>


                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        <div className="ac-pagination">
          <button
            type="button"
            disabled={listing.loading || page <= 1}
            onClick={() => changePage(page - 1)}
          >
            ← Previous
          </button>

          <span>{page} / {totalPages}</span>

          <button
            type="button"
            disabled={
              listing.loading ||
              page >= totalPages
            }
            onClick={() => changePage(page + 1)}
          >
            Next →
          </button>
        </div>
      </div>

      {selectedId !== null && (
        <ContactMessageDetailsModal
          key={selectedId}
          messageId={selectedId}
          token={token}
          onClose={() => setSelectedId(null)}
          onUnauthorized={onLogout}
        />
      )}
      {selectedManageId !== null && (
       <ContactMessageManageModal
        key={selectedManageId}
         messageId={selectedManageId}
          token={token}
           onClose={() => setSelectedManageId(null)}
            onUnauthorized={onLogout}
             onUpdated={() => {
             setRefreshKey((value) => value + 1)
       }}
       />
      )}
    </section>
  )
}
