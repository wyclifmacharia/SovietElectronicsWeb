import { apiFetch } from "../config/api";

// import { useCallback, useEffect, useState } from 'react'
// import TestimonialDetailsModal from './TestimonialDetailsModal.jsx'
// import TestimonialModerationModal from './TestimonialModerationModal.jsx'
// import './AdminTestimonials.css'

// const PAGE_SIZE = 10
// const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED']

// const EMPTY_RESPONSE = {
//   testimonials: [],
//   pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 },
// }

// function formatDate(value) {
//   if (!value) return 'Not available'
//   const date = new Date(value)
//   if (Number.isNaN(date.getTime())) return 'Not available'
//   return new Intl.DateTimeFormat('en-GB', {
//     day: '2-digit', month: 'short', year: 'numeric',
//     hour: '2-digit', minute: '2-digit',
//   }).format(date)
// }

// function isOn(value) {
//   return value === true || value === 1 || value === '1' || value === 'true'
// }

// function starText(value) {
//   const rating = Number(value)
//   if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Not rated'
//   return `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`
// }

// function safeText(value, fallback = 'Not provided') {
//   if (value === null || value === undefined || String(value).trim() === '') return fallback
//   return String(value)
// }

// function makeQuery({ page = 1, limit = PAGE_SIZE, status = 'all', rating = 'all', featured = 'all', search = '' }) {
//   const params = new URLSearchParams({ page: String(page), limit: String(limit) })
//   if (status !== 'all') params.set('status', status)
//   if (rating !== 'all') params.set('rating', rating)
//   if (featured !== 'all') params.set('featured', featured)
//   const cleanSearch = search.trim()
//   if (cleanSearch) params.set('search', cleanSearch)
//   return `/api/admin/testimonials?${params.toString()}`
// }

// async function fetchTestimonials(url, token, signal) {
//   const response = await fetch(url, {
//     method: 'GET',
//     cache: 'no-store',
//     signal,
//     headers: {
//       Accept: 'application/json',
//       Authorization: `Bearer ${token}`,
//     },
//   })

//   if (response.status === 401 || response.status === 403) {
//     const error = new Error('Your administrator session has expired. Please sign in again.')
//     error.isAuthError = true
//     throw error
//   }

//   const payload = await response.json().catch(() => null)
//   if (!response.ok || payload?.success !== true) {
//     throw new Error(payload?.message || `Testimonial request failed (HTTP ${response.status})`)
//   }
//   if (!Array.isArray(payload?.data?.testimonials) || !payload?.data?.pagination) {
//     throw new Error('Testimonials API returned an unexpected response format')
//   }

//   return payload.data
// }

// function StatCard({ title, value, detail, primary = false }) {
//   return (
//     <div className={`atl-stat${primary ? ' atl-stat-primary' : ''}`}>
//       <span>{title}</span>
//       <strong>{value === null ? '—' : value.toLocaleString('en-GB')}</strong>
//       <small>{detail}</small>
//     </div>
//   )
// }

// function TestimonialRow({ item, onView, onModerate }) {
//   const status = STATUSES.includes(item.status) ? item.status : 'UNKNOWN'
//   const fullName = safeText(item.customerName, 'Unnamed customer')
//   const reference = safeText(item.testimonialReference, `#${item.id}`)

//   return (
//     <tr>
//       <td data-label="Customer" className="atl-customer-cell">
//         <strong>{fullName}</strong>
//         <span>{safeText(item.customerTitle, 'Customer')}</span>
//         {item.customerLocation && <small>{item.customerLocation}</small>}
//       </td>
//       <td data-label="Testimonial" className="atl-review-cell">
//         <span className="atl-reference" title={reference}>{reference}</span>
//         <p>{safeText(item.testimonialPreview, 'No review preview available')}</p>
//       </td>
//       <td data-label="Rating">
//         <span className="atl-stars" aria-label={`${item.rating ?? 'Unknown'} out of 5 stars`}>
//           {starText(item.rating)}
//         </span>
//         <span className="atl-rating-number">{item.rating ?? '—'} / 5</span>
//       </td>
//       <td data-label="Status">
//         <span className={`atl-status atl-status-${status.toLowerCase()}`}>{status}</span>
//       </td>
//       <td data-label="Featured">
//         <span className={isOn(item.isFeatured) ? 'atl-featured' : 'atl-not-featured'}>
//           {isOn(item.isFeatured) ? 'Featured' : 'Standard'}
//         </span>
//       </td>
//       <td data-label="Received" className="atl-date-cell">
//         <time dateTime={item.createdAt || undefined}>{formatDate(item.createdAt)}</time>
//         <small>ID: {item.id}</small>
//       </td>
//       <td data-label="Actions" className="atl-actions-cell">
//         <div className="atl-row-actions">
//           <button type="button" className="atl-action-view" onClick={() => onView(item.id)} aria-label={`View details for ${fullName}`}>View details</button>
//           <button type="button" className="atl-action-moderate" onClick={() => onModerate(item.id)} aria-label={`Moderate review for ${fullName}`}>Moderate</button>
//         </div>
//       </td>
//     </tr>
//   )
// }

// export default function AdminTestimonials({ token, onLogout }) {
//   const [draftSearch, setDraftSearch] = useState('')
//   const [search, setSearch] = useState('')
//   const [status, setStatus] = useState('all')
//   const [rating, setRating] = useState('all')
//   const [featured, setFeatured] = useState('all')
//   const [page, setPage] = useState(1)
//   const [refreshKey, setRefreshKey] = useState(0)
//   const [records, setRecords] = useState(EMPTY_RESPONSE)
//   const [loading, setLoading] = useState(true)
//   const [error, setError] = useState('')
//   const [stats, setStats] = useState({ total: null, pending: null, approved: null, featured: null })
//   const [statsError, setStatsError] = useState('')
//   const [activeModal, setActiveModal] = useState(null)
//   const closeModal = useCallback(() => setActiveModal(null), [])
//   const switchToModeration = useCallback(() => {
//     setActiveModal((current) => current ? { kind: 'moderate', id: current.id } : null)
//   }, [])
//   const afterModerationChange = useCallback(() => setRefreshKey((key) => key + 1), [])

//   useEffect(() => {
//     const debounce = setTimeout(() => {
//       setSearch(draftSearch.trim())
//       setPage(1)
//     }, 350)
//     return () => clearTimeout(debounce)
//   }, [draftSearch])

//   useEffect(() => {
//     const controller = new AbortController()

//     async function load() {
//       setLoading(true)
//       setError('')
//       try {
//         const result = await fetchTestimonials(
//           makeQuery({ page, status, rating, featured, search }),
//           token,
//           controller.signal,
//         )
//         if (controller.signal.aborted) return
//         setRecords(result)
//         if (page > 1 && page > Math.max(1, Number(result.pagination.totalPages) || 0)) {
//           setPage(Math.max(1, Number(result.pagination.totalPages) || 1))
//         }
//       } catch (caught) {
//         if (controller.signal.aborted) return
//         if (caught.isAuthError) {
//           onLogout?.()
//           return
//         }
//         setError(caught.message || 'Unable to load testimonials')
//         setRecords(EMPTY_RESPONSE)
//       } finally {
//         if (!controller.signal.aborted) setLoading(false)
//       }
//     }

//     if (token) load()
//     return () => controller.abort()
//   }, [token, onLogout, page, status, rating, featured, search, refreshKey])

//   useEffect(() => {
//     const controller = new AbortController()
//     async function loadStatistics() {
//       setStatsError('')
//       try {
//         const queries = [
//           {},
//           { status: 'PENDING' },
//           { status: 'APPROVED' },
//           { featured: 'true' },
//         ]
//         const results = await Promise.all(queries.map((filters) => fetchTestimonials(
//           makeQuery({ page: 1, limit: 1, ...filters }),
//           token,
//           controller.signal,
//         )))
//         if (controller.signal.aborted) return
//         const numbers = results.map((result) => Number(result.pagination.total))
//         if (numbers.some((value) => !Number.isFinite(value))) {
//           throw new Error('Statistics contain invalid totals')
//         }
//         setStats({ total: numbers[0], pending: numbers[1], approved: numbers[2], featured: numbers[3] })
//       } catch (caught) {
//         if (controller.signal.aborted) return
//         if (caught.isAuthError) {
//           onLogout?.()
//           return
//         }
//         setStats({ total: null, pending: null, approved: null, featured: null })
//         setStatsError('Summary counts are temporarily unavailable; the register can still be used.')
//       }
//     }
//     if (token) loadStatistics()
//     return () => controller.abort()
//   }, [token, onLogout, refreshKey])

//   function clearFilters() {
//     setDraftSearch('')
//     setSearch('')
//     setStatus('all')
//     setRating('all')
//     setFeatured('all')
//     setPage(1)
//   }

//   // An absent session is a render-time condition, not state to set inside an effect.
//   const displayError = token ? error : 'Administrator session is unavailable. Please sign in again.'
//   const displayLoading = Boolean(token) && loading

//   const testimonials = records.testimonials
//   const pagination = records.pagination
//   const total = Number(pagination.total) || 0
//   const pages = Math.max(1, Number(pagination.totalPages) || 1)
//   const start = total === 0 ? 0 : ((page - 1) * PAGE_SIZE) + 1
//   const end = Math.min(page * PAGE_SIZE, total)
//   const hasFilters = Boolean(search || draftSearch || status !== 'all' || rating !== 'all' || featured !== 'all')

//   return (
//     <section className="atl-page" aria-labelledby="atl-title">
//       <header className="atl-heading">
//         <div>
//           <span className="atl-eyebrow">CUSTOMER EXPERIENCE / ADMINISTRATION</span>
//           <h2 id="atl-title">Testimonials register.</h2>
//           <p>Review incoming customer feedback, track moderation status, and maintain an accurate record of customer experiences.</p>
//         </div>
//         <button type="button" className="atl-refresh" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)}>
//           ↻ Refresh testimonials
//         </button>
//       </header>

//       <div className="atl-stats" aria-label="Testimonial statistics">
//         <StatCard title="Total reviews" value={stats.total} detail="All received submissions" primary />
//         <StatCard title="Pending" value={stats.pending} detail="Awaiting moderation" />
//         <StatCard title="Approved" value={stats.approved} detail="Accepted customer reviews" />
//         <StatCard title="Featured" value={stats.featured} detail="Flagged for featured placement" />
//       </div>
//       {statsError && <p className="atl-stat-warning" role="status">{statsError}</p>}

//       <div className="atl-register">
//         <div className="atl-register-top">
//           <div>
//             <span className="atl-eyebrow">REVIEW SUBMISSIONS</span>
//             <h3>Customer feedback</h3>
//           </div>
//           <span className="atl-count" aria-live="polite">{displayLoading ? 'Updating…' : `${total.toLocaleString('en-GB')} matching records`}</span>
//         </div>

//         <div className="atl-filters" aria-label="Testimonial filters">
//           <label className="atl-field atl-field-search">
//             <span>Search reviews</span>
//             <input
//               type="search"
//               placeholder="Name, reference, email, review text…"
//               value={draftSearch}
//               onChange={(event) => setDraftSearch(event.target.value)}
//               maxLength={120}
//               autoComplete="off"
//             />
//           </label>
//           <label className="atl-field">
//             <span>Moderation status</span>
//             <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
//               <option value="all">All statuses</option>
//               {STATUSES.map((item) => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}
//             </select>
//           </label>
//           <label className="atl-field">
//             <span>Rating</span>
//             <select value={rating} onChange={(event) => { setRating(event.target.value); setPage(1) }}>
//               <option value="all">All ratings</option>
//               {[5, 4, 3, 2, 1].map((value) => <option key={value} value={String(value)}>{value} star{value === 1 ? '' : 's'}</option>)}
//             </select>
//           </label>
//           <label className="atl-field">
//             <span>Featured</span>
//             <select value={featured} onChange={(event) => { setFeatured(event.target.value); setPage(1) }}>
//               <option value="all">All reviews</option>
//               <option value="true">Featured only</option>
//               <option value="false">Not featured</option>
//             </select>
//           </label>
//           <div className="atl-filter-footer">
//             <p>Search and filters run against SQL Server, across all review submissions.</p>
//             <button type="button" className="atl-clear" disabled={!hasFilters} onClick={clearFilters}>Clear filters</button>
//           </div>
//         </div>

//         {displayError && (
//           <div className="atl-state atl-error" role="alert">
//             <p>{displayError}</p>
//             <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button>
//           </div>
//         )}

//         {!displayError && displayLoading && <div className="atl-state" role="status">Loading customer reviews…</div>}
//         {!displayError && !displayLoading && testimonials.length === 0 && (
//           <div className="atl-state">
//             <strong>{hasFilters ? 'No reviews match these filters.' : 'No testimonials have been submitted yet.'}</strong>
//             <p>{hasFilters ? 'Try a different search, rating, or moderation status.' : 'Customer submissions will appear here automatically.'}</p>
//           </div>
//         )}
//         {!displayError && !displayLoading && testimonials.length > 0 && (
//           <div className="atl-table-scroller" role="region" aria-label="Testimonials list" tabIndex={0}>
//             <table className="atl-table">
//               <thead>
//                 <tr>
//                   <th scope="col">Customer</th>
//                   <th scope="col">Review & reference</th>
//                   <th scope="col">Rating</th>
//                   <th scope="col">Status</th>
//                   <th scope="col">Placement</th>
//                   <th scope="col">Received</th>
//                   <th scope="col">Actions</th>
//                 </tr>
//               </thead>
//               <tbody>{testimonials.map((item) => (
//                 <TestimonialRow
//                   key={item.id}
//                   item={item}
//                   onView={(id) => setActiveModal({ kind: 'details', id })}
//                   onModerate={(id) => setActiveModal({ kind: 'moderate', id })}
//                 />
//               ))}</tbody>
//             </table>
//           </div>
//         )}

//         <footer className="atl-register-footer">
//           <button type="button" className="atl-page-button" disabled={displayLoading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>← Previous</button>
//           <div className="atl-pagination-info" aria-live="polite">
//             <strong>Page {page} of {pages}</strong>
//             <small>{start}–{end} of {total.toLocaleString('en-GB')} results</small>
//           </div>
//           <button type="button" className="atl-page-button" disabled={displayLoading || page >= pages} onClick={() => setPage((current) => Math.min(pages, current + 1))}>Next →</button>
//         </footer>
//       </div>

//       <p className="atl-note">Review details, permitted status transitions, audited moderation notes, and internal administrator notes are available from each row. Featured placement and display-order controls will follow in Phase 13.6.3G.4. Customer email addresses and internal notes remain exclusive to the protected administrator API.</p>

//       {activeModal?.kind === 'details' && (
//         <TestimonialDetailsModal
//           key={`details-${activeModal.id}`}
//           testimonialId={activeModal.id}
//           token={token}
//           onClose={closeModal}
//           onLogout={onLogout}
//           onModerate={switchToModeration}
//         />
//       )}
//       {activeModal?.kind === 'moderate' && (
//         <TestimonialModerationModal
//           key={`moderate-${activeModal.id}`}
//           testimonialId={activeModal.id}
//           token={token}
//           onClose={closeModal}
//           onLogout={onLogout}
//           onChanged={afterModerationChange}
//         />
//       )}
//     </section>
//   )
// }
import { useCallback, useEffect, useState } from 'react'
import TestimonialDetailsModal from './TestimonialDetailsModal.jsx'
import TestimonialModerationModal from './TestimonialModerationModal.jsx'
import TestimonialPlacementModal from './TestimonialPlacementModal.jsx'
import './AdminTestimonials.css'

const PAGE_SIZE = 10
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED']

const EMPTY_RESPONSE = {
  testimonials: [],
  pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 },
}

function formatDate(value) {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(date)
}

function isOn(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function starText(value) {
  const rating = Number(value)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Not rated'
  return `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`
}

function safeText(value, fallback = 'Not provided') {
  if (value === null || value === undefined || String(value).trim() === '') return fallback
  return String(value)
}

function makeQuery({ page = 1, limit = PAGE_SIZE, status = 'all', rating = 'all', featured = 'all', search = '' }) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (status !== 'all') params.set('status', status)
  if (rating !== 'all') params.set('rating', rating)
  if (featured !== 'all') params.set('featured', featured)
  const cleanSearch = search.trim()
  if (cleanSearch) params.set('search', cleanSearch)
  return `/api/admin/testimonials?${params.toString()}`
}

async function fetchTestimonials(url, token, signal) {
  const response = await apiFetch(url, {
    method: 'GET',
    cache: 'no-store',
    signal,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401 || response.status === 403) {
    const error = new Error('Your administrator session has expired. Please sign in again.')
    error.isAuthError = true
    throw error
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.message || `Testimonial request failed (HTTP ${response.status})`)
  }
  if (!Array.isArray(payload?.data?.testimonials) || !payload?.data?.pagination) {
    throw new Error('Testimonials API returned an unexpected response format')
  }

  return payload.data
}

function StatCard({ title, value, detail, primary = false }) {
  return (
    <div className={`atl-stat${primary ? ' atl-stat-primary' : ''}`}>
      <span>{title}</span>
      <strong>{value === null ? '—' : value.toLocaleString('en-GB')}</strong>
      <small>{detail}</small>
    </div>
  )
}

function TestimonialRow({ item, onView, onModerate, onPlacement }) {
  const status = STATUSES.includes(item.status) ? item.status : 'UNKNOWN'
  const fullName = safeText(item.customerName, 'Unnamed customer')
  const reference = safeText(item.testimonialReference, `#${item.id}`)

  return (
    <tr>
      <td data-label="Customer" className="atl-customer-cell">
        <strong>{fullName}</strong>
        <span>{safeText(item.customerTitle, 'Customer')}</span>
        {item.customerLocation && <small>{item.customerLocation}</small>}
      </td>
      <td data-label="Testimonial" className="atl-review-cell">
        <span className="atl-reference" title={reference}>{reference}</span>
        <p>{safeText(item.testimonialPreview, 'No review preview available')}</p>
      </td>
      <td data-label="Rating">
        <span className="atl-stars" aria-label={`${item.rating ?? 'Unknown'} out of 5 stars`}>
          {starText(item.rating)}
        </span>
        <span className="atl-rating-number">{item.rating ?? '—'} / 5</span>
      </td>
      <td data-label="Status">
        <span className={`atl-status atl-status-${status.toLowerCase()}`}>{status}</span>
      </td>
      <td data-label="Featured">
        <span className={isOn(item.isFeatured) ? 'atl-featured' : 'atl-not-featured'}>
          {isOn(item.isFeatured) ? 'Featured' : 'Standard'}
        </span>
      </td>
      <td data-label="Received" className="atl-date-cell">
        <time dateTime={item.createdAt || undefined}>{formatDate(item.createdAt)}</time>
        <small>ID: {item.id}</small>
      </td>
      <td data-label="Actions" className="atl-actions-cell">
        <div className="atl-row-actions">
          <button type="button" className="atl-action-view" onClick={() => onView(item.id)} aria-label={`View details for ${fullName}`}>View details</button>
          <button type="button" className="atl-action-moderate" onClick={() => onModerate(item.id)} aria-label={`Moderate review for ${fullName}`}>Moderate</button>
          <button type="button" className="atl-action-placement" onClick={() => onPlacement(item.id)} aria-label={`Manage featured placement and order for ${fullName}`}>Placement</button>
        </div>
      </td>
    </tr>
  )
}

export default function AdminTestimonials({ token, onLogout }) {
  const [draftSearch, setDraftSearch] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [rating, setRating] = useState('all')
  const [featured, setFeatured] = useState('all')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [records, setRecords] = useState(EMPTY_RESPONSE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({ total: null, pending: null, approved: null, featured: null })
  const [statsError, setStatsError] = useState('')
  const [activeModal, setActiveModal] = useState(null)
  const closeModal = useCallback(() => setActiveModal(null), [])
  const switchToModeration = useCallback(() => {
    setActiveModal((current) => current ? { kind: 'moderate', id: current.id } : null)
  }, [])
  const afterModerationChange = useCallback(() => setRefreshKey((key) => key + 1), [])

  useEffect(() => {
    const debounce = setTimeout(() => {
      setSearch(draftSearch.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(debounce)
  }, [draftSearch])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await fetchTestimonials(
          makeQuery({ page, status, rating, featured, search }),
          token,
          controller.signal,
        )
        if (controller.signal.aborted) return
        setRecords(result)
        if (page > 1 && page > Math.max(1, Number(result.pagination.totalPages) || 0)) {
          setPage(Math.max(1, Number(result.pagination.totalPages) || 1))
        }
      } catch (caught) {
        if (controller.signal.aborted) return
        if (caught.isAuthError) {
          onLogout?.()
          return
        }
        setError(caught.message || 'Unable to load testimonials')
        setRecords(EMPTY_RESPONSE)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    if (token) load()
    return () => controller.abort()
  }, [token, onLogout, page, status, rating, featured, search, refreshKey])

  useEffect(() => {
    const controller = new AbortController()
    async function loadStatistics() {
      setStatsError('')
      try {
        const queries = [
          {},
          { status: 'PENDING' },
          { status: 'APPROVED' },
          { featured: 'true' },
        ]
        const results = await Promise.all(queries.map((filters) => fetchTestimonials(
          makeQuery({ page: 1, limit: 1, ...filters }),
          token,
          controller.signal,
        )))
        if (controller.signal.aborted) return
        const numbers = results.map((result) => Number(result.pagination.total))
        if (numbers.some((value) => !Number.isFinite(value))) {
          throw new Error('Statistics contain invalid totals')
        }
        setStats({ total: numbers[0], pending: numbers[1], approved: numbers[2], featured: numbers[3] })
      } catch (caught) {
        if (controller.signal.aborted) return
        if (caught.isAuthError) {
          onLogout?.()
          return
        }
        setStats({ total: null, pending: null, approved: null, featured: null })
        setStatsError('Summary counts are temporarily unavailable; the register can still be used.')
      }
    }
    if (token) loadStatistics()
    return () => controller.abort()
  }, [token, onLogout, refreshKey])

  function clearFilters() {
    setDraftSearch('')
    setSearch('')
    setStatus('all')
    setRating('all')
    setFeatured('all')
    setPage(1)
  }

  // An absent session is a render-time condition, not state to set inside an effect.
  const displayError = token ? error : 'Administrator session is unavailable. Please sign in again.'
  const displayLoading = Boolean(token) && loading

  const testimonials = records.testimonials
  const pagination = records.pagination
  const total = Number(pagination.total) || 0
  const pages = Math.max(1, Number(pagination.totalPages) || 1)
  const start = total === 0 ? 0 : ((page - 1) * PAGE_SIZE) + 1
  const end = Math.min(page * PAGE_SIZE, total)
  const hasFilters = Boolean(search || draftSearch || status !== 'all' || rating !== 'all' || featured !== 'all')

  return (
    <section className="atl-page" aria-labelledby="atl-title">
      <header className="atl-heading">
        <div>
          <span className="atl-eyebrow">CUSTOMER EXPERIENCE / ADMINISTRATION</span>
          <h2 id="atl-title">Testimonials register.</h2>
          <p>Review incoming customer feedback, track moderation status, and maintain an accurate record of customer experiences.</p>
        </div>
        <button type="button" className="atl-refresh" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)}>
          ↻ Refresh testimonials
        </button>
      </header>

      <div className="atl-stats" aria-label="Testimonial statistics">
        <StatCard title="Total reviews" value={stats.total} detail="All received submissions" primary />
        <StatCard title="Pending" value={stats.pending} detail="Awaiting moderation" />
        <StatCard title="Approved" value={stats.approved} detail="Accepted customer reviews" />
        <StatCard title="Featured" value={stats.featured} detail="Flagged for featured placement" />
      </div>
      {statsError && <p className="atl-stat-warning" role="status">{statsError}</p>}

      <div className="atl-register">
        <div className="atl-register-top">
          <div>
            <span className="atl-eyebrow">REVIEW SUBMISSIONS</span>
            <h3>Customer feedback</h3>
          </div>
          <span className="atl-count" aria-live="polite">{displayLoading ? 'Updating…' : `${total.toLocaleString('en-GB')} matching records`}</span>
        </div>

        <div className="atl-filters" aria-label="Testimonial filters">
          <label className="atl-field atl-field-search">
            <span>Search reviews</span>
            <input
              type="search"
              placeholder="Name, reference, email, review text…"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              maxLength={120}
              autoComplete="off"
            />
          </label>
          <label className="atl-field">
            <span>Moderation status</span>
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
              <option value="all">All statuses</option>
              {STATUSES.map((item) => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className="atl-field">
            <span>Rating</span>
            <select value={rating} onChange={(event) => { setRating(event.target.value); setPage(1) }}>
              <option value="all">All ratings</option>
              {[5, 4, 3, 2, 1].map((value) => <option key={value} value={String(value)}>{value} star{value === 1 ? '' : 's'}</option>)}
            </select>
          </label>
          <label className="atl-field">
            <span>Featured</span>
            <select value={featured} onChange={(event) => { setFeatured(event.target.value); setPage(1) }}>
              <option value="all">All reviews</option>
              <option value="true">Featured only</option>
              <option value="false">Not featured</option>
            </select>
          </label>
          <div className="atl-filter-footer">
            <p>Search and filters run against SQL Server, across all review submissions.</p>
            <button type="button" className="atl-clear" disabled={!hasFilters} onClick={clearFilters}>Clear filters</button>
          </div>
        </div>

        {displayError && (
          <div className="atl-state atl-error" role="alert">
            <p>{displayError}</p>
            <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button>
          </div>
        )}

        {!displayError && displayLoading && <div className="atl-state" role="status">Loading customer reviews…</div>}
        {!displayError && !displayLoading && testimonials.length === 0 && (
          <div className="atl-state">
            <strong>{hasFilters ? 'No reviews match these filters.' : 'No testimonials have been submitted yet.'}</strong>
            <p>{hasFilters ? 'Try a different search, rating, or moderation status.' : 'Customer submissions will appear here automatically.'}</p>
          </div>
        )}
        {!displayError && !displayLoading && testimonials.length > 0 && (
          <div className="atl-table-scroller" role="region" aria-label="Testimonials list" tabIndex={0}>
            <table className="atl-table">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Review & reference</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Status</th>
                  <th scope="col">Placement</th>
                  <th scope="col">Received</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>{testimonials.map((item) => (
                <TestimonialRow
                  key={item.id}
                  item={item}
                  onView={(id) => setActiveModal({ kind: 'details', id })}
                  onModerate={(id) => setActiveModal({ kind: 'moderate', id })}
                  onPlacement={(id) => setActiveModal({ kind: 'placement', id })}
                />
              ))}</tbody>
            </table>
          </div>
        )}

        <footer className="atl-register-footer">
          <button type="button" className="atl-page-button" disabled={displayLoading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>← Previous</button>
          <div className="atl-pagination-info" aria-live="polite">
            <strong>Page {page} of {pages}</strong>
            <small>{start}–{end} of {total.toLocaleString('en-GB')} results</small>
          </div>
          <button type="button" className="atl-page-button" disabled={displayLoading || page >= pages} onClick={() => setPage((current) => Math.min(pages, current + 1))}>Next →</button>
        </footer>
      </div>

      <p className="atl-note">Every customer review has separate View details, Moderate, and Placement actions. Featured changes and display order are restricted to eligible approved reviews and each change requires an audit reason. Private customer information remains exclusive to the protected administrator API.</p>

      {activeModal?.kind === 'details' && (
        <TestimonialDetailsModal
          key={`details-${activeModal.id}`}
          testimonialId={activeModal.id}
          token={token}
          onClose={closeModal}
          onLogout={onLogout}
          onModerate={switchToModeration}
        />
      )}
      {activeModal?.kind === 'placement' && (
        <TestimonialPlacementModal
          key={`placement-${activeModal.id}`}
          testimonialId={activeModal.id}
          token={token}
          onClose={closeModal}
          onLogout={onLogout}
          onChanged={afterModerationChange}
        />
      )}
      {activeModal?.kind === 'moderate' && (
        <TestimonialModerationModal
          key={`moderate-${activeModal.id}`}
          testimonialId={activeModal.id}
          token={token}
          onClose={closeModal}
          onLogout={onLogout}
          onChanged={afterModerationChange}
        />
      )}
    </section>
  )
}
