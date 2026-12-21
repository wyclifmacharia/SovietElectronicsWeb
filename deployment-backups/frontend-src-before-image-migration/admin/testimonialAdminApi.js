import { apiFetch } from "../config/api";
/* Shared protected API helpers: keep all administrator-only data off public endpoints. */
async function adminRequest(path, token, { method = 'GET', body, signal } = {}) {
  const response = await apiFetch(path, {
    method,
    signal,
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

  const payload = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    const error = new Error('Your administrator session has expired. Please sign in again.')
    error.isAuthError = true
    throw error
  }

  if (!response.ok || payload?.success !== true) {
    const error = new Error(payload?.message || `Request failed (HTTP ${response.status})`)
    error.httpStatus = response.status
    error.currentStatus = payload?.currentStatus
    error.allowedTransitions = payload?.allowedTransitions
    throw error
  }

  return payload
}

function validateTestimonialId(id) {
  const idString = String(id)
  if (!/^[1-9]\d*$/.test(idString) || !Number.isSafeInteger(Number(idString))) {
    throw new Error('Invalid testimonial ID')
  }
  return idString
}

export async function getAdminTestimonial(id, token, signal) {
  const payload = await adminRequest(`/api/admin/testimonials/${validateTestimonialId(id)}`, token, { signal })
  if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
    throw new Error('Testimonial details have an unexpected response format')
  }
  return payload.data
}

export async function getTestimonialHistory(id, token, signal) {
  const payload = await adminRequest(`/api/admin/testimonials/${validateTestimonialId(id)}/moderation-history`, token, { signal })
  if (!Array.isArray(payload.data)) throw new Error('Moderation history has an unexpected response format')
  return payload.data
}

export async function patchTestimonial(id, segment, token, body) {
  if (!['status', 'notes', 'featured', 'sort-order'].includes(segment)) throw new Error('Unsupported moderation operation')
  return adminRequest(`/api/admin/testimonials/${validateTestimonialId(id)}/${segment}`, token, {
    method: 'PATCH', body,
  })
}

export function formatTestimonialDate(value) {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(date)
}

export function printableValue(value, fallback = 'Not provided') {
  if (value === null || value === undefined || String(value).trim() === '') return fallback
  return String(value)
}

export function toBoolean(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

export function starsForRating(value) {
  const rating = Number(value)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Not rated'
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['ARCHIVED'],
  REJECTED: ['PENDING', 'ARCHIVED'],
  ARCHIVED: [],
})
