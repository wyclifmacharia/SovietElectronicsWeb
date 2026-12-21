import { apiFetch } from "../config/api";

import { useEffect, useState } from 'react'
import './AdminDashboardStats.css'

const primaryMetrics = [
  { key: 'totalBookings', label: 'Total bookings', number: '01' },
  { key: 'newBookings', label: 'New bookings', number: '02' },
  { key: 'unreadMessages', label: 'Unread enquiries', number: '03' },
  { key: 'totalProjects', label: 'Projects', number: '04' },
  { key: 'totalServices', label: 'Active service records', number: '05' },
  { key: 'approvedTestimonials', label: 'Approved reviews', number: '06' },
]

const bookingStatuses = [
  { key: 'newBookings', label: 'New', tone: 'blue' },
  { key: 'confirmedBookings', label: 'Confirmed', tone: 'cyan' },
  { key: 'inProgressBookings', label: 'In progress', tone: 'purple' },
  { key: 'completedBookings', label: 'Completed', tone: 'green' },
  { key: 'cancelledBookings', label: 'Cancelled', tone: 'red' },
]

function number(stats, key) {
  const value = stats?.[key]

  if (
    typeof value === 'number' &&
    Number.isFinite(value)
  ) {
    return value
  }

  if (
    typeof value === 'string' &&
    value.trim() !== '' &&
    Number.isFinite(Number(value))
  ) {
    return Number(value)
  }

  return null
}

function display(value) {
  if (value === null || value === undefined) return '—'

  return new Intl.NumberFormat('en-KE', {
    maximumFractionDigits: 2,
  }).format(value)
}

function readableLabel(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (letter) => letter.toUpperCase())
}

function MetricCard({ item, stats }) {
  return (
    <article className="adb-kpi">
      <div className="adb-kpi-top">
        <span>{item.label}</span>
        <small>{item.number}</small>
      </div>

      <strong>{display(number(stats, item.key))}</strong>

      <div className="adb-kpi-foot">
        <span className="adb-dot" />
        Current database value
      </div>
    </article>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="adb-mini-stat">
      <span>{label}</span>
      <strong>{display(value)}</strong>
    </div>
  )
}

function StatusBar({ label, value, total, tone }) {
  const percentage =
    typeof value === 'number' &&
    typeof total === 'number' &&
    total > 0
      ? Math.min(100, Math.max(0, value / total * 100))
      : 0

  return (
    <div className="adb-bar-item">
      <div className="adb-bar-label">
        <span>{label}</span>
        <strong>{display(value)}</strong>
      </div>

      <div className="adb-bar-track">
        <span
          className="adb-bar-fill"
          data-tone={tone}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export default function AdminDashboardStats({
  token,
  onLogout,
}) {
  const [dashboard, setDashboard] = useState({
    status: 'loading',
    stats: null,
    fetchedAt: null,
    error: '',
    unauthorized: false,
  })

  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const response = await apiFetch('/api/admin/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
          cache: 'no-store',
        })

        const result = await response.json().catch(() => null)

        if (response.status === 401 || response.status === 403) {
          if (!controller.signal.aborted) {
            setDashboard({
              status: 'error',
              stats: null,
              fetchedAt: null,
              error: 'Your administrator session is no longer authorized.',
              unauthorized: true,
            })
          }
          return
        }

        if (!response.ok) {
          throw new Error(
            result?.message ||
            `Dashboard request failed: HTTP ${response.status}`
          )
        }

        if (
          result?.success !== true ||
          !result.stats ||
          typeof result.stats !== 'object' ||
          Array.isArray(result.stats)
        ) {
          throw new Error('Unexpected dashboard API response.')
        }

        if (!controller.signal.aborted) {
          setDashboard({
            status: 'success',
            stats: result.stats,
            fetchedAt: new Date().toISOString(),
            error: '',
            unauthorized: false,
          })
        }
      } catch (error) {
        if (controller.signal.aborted) return

        setDashboard({
          status: 'error',
          stats: null,
          fetchedAt: null,
          error: error.message || 'Unable to load dashboard.',
          unauthorized: false,
        })
      }
    }

    load()

    return () => controller.abort()
  }, [token, refreshKey])

  function refresh() {
    setDashboard((current) => ({
      ...current,
      status: 'loading',
    }))
    setRefreshKey((value) => value + 1)
  }

  const stats = dashboard.stats

  const fetchedAt = dashboard.fetchedAt
    ? new Intl.DateTimeFormat('en-KE', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Africa/Nairobi',
      }).format(new Date(dashboard.fetchedAt))
    : null

  return (
    <section className="adb-dashboard" aria-label="Business statistics">
      <div className="adb-topbar">
        <div>
          <span className="adb-eyebrow">
            BUSINESS INTELLIGENCE / OVERVIEW
          </span>
          <h2>Business, in focus.</h2>
          <p>
            A clear view of the operations behind Soviet Business.
          </p>
        </div>

        <button
          className="adb-refresh"
          type="button"
          onClick={refresh}
          disabled={dashboard.status === 'loading'}
        >
          <span aria-hidden="true">↻</span>
          {dashboard.status === 'loading'
            ? 'Refreshing...'
            : 'Refresh data'}
        </button>
      </div>

      {dashboard.status === 'loading' && (
        <div className="adb-state" role="status">
          <span className="adb-spinner" aria-hidden="true" />
          Retrieving business statistics...
        </div>
      )}

      {dashboard.status === 'error' && (
        <div className="adb-state adb-error" role="alert">
          <strong>Unable to load business statistics.</strong>
          <p>{dashboard.error}</p>

          {dashboard.unauthorized ? (
            <button type="button" onClick={onLogout}>
              Return to administrator login
            </button>
          ) : (
            <button type="button" onClick={refresh}>
              Try again
            </button>
          )}
        </div>
      )}

      {dashboard.status === 'success' && stats && (
        <>
          <div className="adb-snapshot">
            <span className="adb-dot" />
            <span>SQL SERVER / VERIFIED RESPONSE</span>
            <time>
              Retrieved {fetchedAt} EAT
            </time>
          </div>

          <div className="adb-kpi-grid">
            {primaryMetrics.map((item) => (
              <MetricCard
                key={item.key}
                item={item}
                stats={stats}
              />
            ))}
          </div>

          <div className="adb-section-head">
            <h3>Operational overview</h3>
            <span>WHERE ATTENTION IS NEEDED</span>
          </div>

          <div className="adb-operations">
            <article className="adb-panel">
              <div className="adb-panel-head">
                <div>
                  <span>01 / CUSTOMER OPERATIONS</span>
                  <h4>Booking pipeline</h4>
                </div>
                <div className="adb-panel-total">
                  {display(number(stats, 'totalBookings'))}
                </div>
              </div>

              <div className="adb-bars">
                {bookingStatuses.map((item) => (
                  <StatusBar
                    key={item.key}
                    label={item.label}
                    value={number(stats, item.key)}
                    total={number(stats, 'totalBookings')}
                    tone={item.tone}
                  />
                ))}
              </div>

              <div className="adb-panel-footer">
                <MiniStat
                  label="Scheduled"
                  value={number(stats, 'scheduledBookings')}
                />
                <MiniStat
                  label="Awaiting scheduling"
                  value={number(
                    stats,
                    'awaitingSchedulingBookings'
                  )}
                />
              </div>
            </article>

            <article className="adb-panel">
              <div className="adb-panel-head">
                <div>
                  <span>02 / COMMUNICATIONS</span>
                  <h4>Customer enquiries</h4>
                </div>
                <div className="adb-panel-total">
                  {display(number(stats, 'totalContactMessages'))}
                </div>
              </div>

              <div className="adb-enquiry-highlight">
                <div>
                  <span>UNREAD MESSAGES</span>
                  <strong>
                    {display(number(stats, 'unreadMessages'))}
                  </strong>
                </div>
                <span className="adb-enquiry-symbol" aria-hidden="true">
                  ↗
                </span>
              </div>

              <div className="adb-mini-grid">
                <MiniStat
                  label="Received today"
                  value={number(stats, 'contactMessagesToday')}
                />
                <MiniStat
                  label="New"
                  value={number(stats, 'newContactMessages')}
                />
                <MiniStat
                  label="Read"
                  value={number(stats, 'readContactMessages')}
                />
                <MiniStat
                  label="Replied"
                  value={number(stats, 'repliedContactMessages')}
                />
              </div>
            </article>
          </div>

          <div className="adb-section-head">
            <h3>Website & reputation</h3>
            <span>CONTENT AND CUSTOMER TRUST</span>
          </div>

          <div className="adb-content-grid">
            <article className="adb-panel adb-compact-panel">
              <span className="adb-panel-kicker">
                03 / PORTFOLIO
              </span>
              <h4>Projects & services</h4>

              <div className="adb-mini-grid">
                <MiniStat
                  label="Total projects"
                  value={number(stats, 'totalProjects')}
                />
                <MiniStat
                  label="Completed"
                  value={number(stats, 'completedProjects')}
                />
                <MiniStat
                  label="Ongoing"
                  value={number(stats, 'ongoingProjects')}
                />
                <MiniStat
                  label="Service records"
                  value={number(stats, 'totalServices')}
                />
                <MiniStat
                  label="Gallery images"
                  value={number(stats, 'galleryImages')}
                />
              </div>
            </article>

            <article className="adb-panel adb-compact-panel">
              <span className="adb-panel-kicker">
                04 / REPUTATION
              </span>
              <h4>Customer testimonials</h4>

              <div className="adb-review-score">
                <strong>
                  {display(
                    number(stats, 'averageTestimonialRating')
                  )}
                </strong>
                <span>
                  / 5 average rating
                </span>
              </div>

              <div className="adb-mini-grid">
                <MiniStat
                  label="Total"
                  value={number(stats, 'totalTestimonials')}
                />
                <MiniStat
                  label="Approved"
                  value={number(stats, 'approvedTestimonials')}
                />
                <MiniStat
                  label="Pending"
                  value={number(stats, 'pendingTestimonials')}
                />
                <MiniStat
                  label="Featured"
                  value={number(stats, 'featuredTestimonials')}
                />
              </div>
            </article>

            <article className="adb-panel adb-compact-panel">
              <span className="adb-panel-kicker">
                05 / AUDIENCE
              </span>
              <h4>Website visitors</h4>


<div className="adb-mini-grid">
  <MiniStat
    label="Total unique browsers"
    value={number(stats, 'totalVisitors')}
  />

  <MiniStat
    label="Unique browsers today"
    value={number(stats, 'todayVisitors')}
  />
</div>

<p className="adb-caution">
  Anonymous browser-based visitor counts.
  Tracking starts from the date this feature
  is enabled.
</p>

            </article>
          </div>

          {number(stats, 'totalAdmins') === 0 && (
            <p className="adb-caution adb-data-note">
              Data check: the dashboard reports zero
              administrators despite an authenticated
              administrator session. We should verify
              this backend statistic before deployment.
            </p>
          )}

          <details className="adb-details">
            <summary>
              <span>View all dashboard metrics</span>
              <span>
                {Object.keys(stats).length} API fields
              </span>
            </summary>

            <div className="adb-details-grid">
              {Object.entries(stats).map(([key, value]) => (
                <div key={key} className="adb-detail-item">
                  <span>{readableLabel(key)}</span>
                  <strong>
                    {typeof value === 'number' ||
                    typeof value === 'string'
                      ? String(value)
                      : '—'}
                  </strong>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
    </section>
  )
}
