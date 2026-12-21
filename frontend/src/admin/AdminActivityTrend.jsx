import { apiFetch } from "../config/api";
import { useEffect, useMemo, useState } from 'react'
import './AdminActivityTrend.css'

const ENDPOINT = '/api/admin/analytics/booking-trend?days=14'

function renderDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  return `${value.slice(8)} ${new Date(`${value}T12:00:00Z`).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`
}

function buildCoordinates(points) {
  const max = Math.max(1, ...points.map((point) => point.total))
  const left = 40
  const right = 416
  const top = 15
  const bottom = 135
  return {
    max,
    bottom,
    coordinates: points.map((point, index) => ({
      x: left + (index / Math.max(1, points.length - 1)) * (right - left),
      y: bottom - (point.total / max) * (bottom - top),
      ...point,
    })),
  }
}

export default function AdminActivityTrend({ token, onLogout }) {
  const [points, setPoints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState(null)

  useEffect(() => {
    if (!token) {
      return undefined
    }
    let live = true
    let ongoing = null

    async function refresh() {
      if (document.visibilityState === 'hidden') return
      ongoing?.abort()
      const controller = new AbortController()
      ongoing = controller
      try {
        const response = await apiFetch(ENDPOINT, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: 'no-store',
        })
        if (response.status === 401) {
          onLogout?.()
          return
        }
        const body = await response.json().catch(() => null)
        if (!response.ok || !body?.success || !Array.isArray(body?.points)) {
          throw new Error(body?.message || `Trend request failed (${response.status})`)
        }
        const normalized = body.points.map((point) => ({
          day: String(point.day || ''),
          total: Math.max(0, Number(point.total) || 0),
        }))
        if (live) {
          setPoints(normalized)
          setUpdated(new Date())
          setError('')
        }
      } catch (cause) {
        if (cause.name !== 'AbortError' && live) {
          setError(cause.message || 'Trend temporarily unavailable')
        }
      } finally {
        if (live) setLoading(false)
      }
    }

    refresh()
    const interval = setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      live = false
      ongoing?.abort()
      clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [token, onLogout])

  const graph = useMemo(() => buildCoordinates(points), [points])
  const total = points.reduce((sum, point) => sum + point.total, 0)
  const line = graph.coordinates.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  const area = graph.coordinates.length
    ? `${graph.coordinates[0].x},${graph.bottom} ${line} ${graph.coordinates[graph.coordinates.length - 1].x},${graph.bottom}`
    : ''

  return (
    <section className="aat-card" aria-label="Live booking activity chart">
      <div className="aat-top">
        <div>
          <span className="aat-overline">LIVE OPERATIONS / 14 DAYS</span>
          <h2>Booking activity <span className="aat-live-dot" aria-label="Auto-refresh enabled" /></h2>
        </div>
        <div className="aat-total">
          <strong>{loading && !points.length ? '--' : total}</strong>
          <small>new bookings</small>
        </div>
      </div>
      {points.length > 0 ? (
        <div className="aat-plot">
          <svg viewBox="0 0 450 175" role="img" aria-label={`Bookings created daily for the past ${points.length} days, total ${total}`}>
            <title>Booking activity over the last 14 calendar days</title>
            <desc>Each point is the number of new bookings recorded on that day in SQL Server.</desc>
            {[15, 75, 135].map((y) => (
              <line key={y} x1="40" y1={y} x2="416" y2={y} className="aat-gridline" />
            ))}
            <text x="30" y="19" textAnchor="end" className="aat-axis">{graph.max}</text>
            <text x="30" y="139" textAnchor="end" className="aat-axis">0</text>
            <polygon points={area} className="aat-area" />
            <polyline points={line} className="aat-line" />
            {graph.coordinates.map((point) => (
              <circle key={point.day} cx={point.x} cy={point.y} r="3" className="aat-point">
                <title>{renderDay(point.day)}: {point.total} new bookings</title>
              </circle>
            ))}
            {[0, Math.floor((points.length - 1) / 2), points.length - 1].map((index, item) => (
              <text key={`${index}-${item}`} x={graph.coordinates[index]?.x || 40} y="162"
                textAnchor={item === 0 ? 'start' : item === 2 ? 'end' : 'middle'} className="aat-axis">
                {renderDay(points[index]?.day)}
              </text>
            ))}
          </svg>
        </div>
      ) : (
        <div className="aat-placeholder" role="status">
          {loading ? 'Loading booking history...' : 'Booking trend unavailable'}
        </div>
      )}
      <div className="aat-bottom">
        <span>{error ? `Update failed: ${error}` : 'Real SQL Server data; auto-refresh every 30 seconds'}</span>
        <span>{updated ? `Updated ${updated.toLocaleTimeString('en-KE', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' })} EAT` : ''}</span>
      </div>
    </section>
  )
}
