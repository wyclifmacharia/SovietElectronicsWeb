import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './BookingSection.css'

const emptyForm = {
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  serviceId: '',
  serviceAddress: '',
  preferredDate: '',
  preferredTime: '',
  customerMessage: '',
}

function todayInNairobi() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  )

  return `${values.year}-${values.month}-${values.day}`
}

function getServices(payload) {
  const records = [
    payload?.services,
    payload?.data?.services,
    payload?.data,
    payload,
  ].find(Array.isArray)

  if (!records) {
    throw new Error('Unexpected services response')
  }

  return records
    .filter((item) => {
      const id = Number(item?.id)
      return Number.isSafeInteger(id) &&
        id > 0 &&
        typeof item?.name === 'string' &&
        item.name.trim()
    })
    .map((item) => ({
      id: String(item.id),
      name: item.name.trim(),
    }))
}

function ArrowIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 19 19 5" />
      <path d="M8 5h11v11" />
    </svg>
  )
}

export default function BookingSection() {
  const [form, setForm] = useState(emptyForm)
  const [services, setServices] = useState([])
  const [serviceState, setServiceState] = useState('loading')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [receipt, setReceipt] = useState(null)

  // Retain the same key for retries of the same request.
  const attemptRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadServices() {
      try {
        const response = await apiFetch('/api/services', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Services are unavailable')
        }

        const data = await response.json()
        const available = getServices(data)

        setServices(available)
        setServiceState('ready')
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Booking services:', error)
        setServiceState('error')
      }
    }

    loadServices()

    return () => controller.abort()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'preferredDate' && !value
        ? { preferredTime: '' }
        : {}),
    }))

    // Any form modification represents a new request.
    attemptRef.current = null
    setErrorMessage('')
  }

  function makePayload() {
    const payload = {
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
    }

    const optional = [
      'customerEmail',
      'serviceAddress',
      'preferredDate',
      'preferredTime',
      'customerMessage',
    ]

    for (const field of optional) {
      const value = form[field].trim()
      if (value) payload[field] = value
    }

    if (form.serviceId) {
      payload.serviceId = Number(form.serviceId)
    }

    return payload
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting || receipt) return

    const payload = makePayload()
    const fingerprint = JSON.stringify(payload)

    if (
      !attemptRef.current ||
      attemptRef.current.fingerprint !== fingerprint
    ) {
      attemptRef.current = {
        fingerprint,
        key: crypto.randomUUID(),
      }
    }

    setSubmitting(true)
    setErrorMessage('')

    try {
      const response = await apiFetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': attemptRef.current.key,
        },
        body: fingerprint,
      })

      const data = await response.json().catch(() => null)

      if (!response.ok || data?.success !== true) {
        if (response.status === 429) {
          throw new Error(
            'Too many booking attempts. Please try again later.'
          )
        }

        throw new Error(
          typeof data?.message === 'string'
            ? data.message
            : `Booking request failed (HTTP ${response.status}).`
        )
      }

      setReceipt({
        reference: data.booking?.bookingReference || null,
        status: data.booking?.status || 'NEW',
        replayed: data.replayed === true,
      })
    } catch (error) {
      setErrorMessage(
        error.message ||
          'Unable to submit the booking. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  function resetBooking() {
    attemptRef.current = null
    setForm({ ...emptyForm })
    setReceipt(null)
    setErrorMessage('')
  }

  const dateMinimum = todayInNairobi()

  return (
    <section
      className="bk-section"
      id="booking"
      aria-labelledby="bk-heading"
    >
      <div className="bk-container">
        <div className="bk-intro">
          <span className="bk-eyebrow">
            <span>04 /</span> BOOK A SERVICE
          </span>

          <h2 id="bk-heading">
            Let's make
            <span>it happen.</span>
          </h2>

          <p className="bk-intro-description">
            Tell us what you have in mind. Share a few details,
            and our team can review your booking request.
          </p>

          <div className="bk-feature">
            <span className="bk-feature-number">01</span>
            <div>
              <h3>Tell us about your needs</h3>
              <p>Choose a service and describe your requirements.</p>
            </div>
          </div>

          <div className="bk-feature">
            <span className="bk-feature-number">02</span>
            <div>
              <h3>Choose your preference</h3>
              <p>Suggest a suitable date and time if you have one.</p>
            </div>
          </div>

          <div className="bk-feature">
            <span className="bk-feature-number">03</span>
            <div>
              <h3>We'll review your request</h3>
              <p>
                Submission creates a request, not a confirmed
                appointment.
              </p>
            </div>
          </div>

          <div className="bk-decor" aria-hidden="true">
            <span>S</span>
          </div>
        </div>

        <div className="bk-form-panel">
          {receipt ? (
            <div className="bk-success" role="status">
              <div className="bk-success-icon" aria-hidden="true">
                ✓
              </div>

              <span className="bk-form-eyebrow">
                BOOKING REQUEST RECEIVED
              </span>

              <h3>You're one step closer.</h3>

              <p>
                Your request has been recorded successfully.
                Our team can now review the details.
              </p>

              {receipt.reference && (
                <div className="bk-reference">
                  <span>BOOKING REFERENCE</span>
                  <strong>{receipt.reference}</strong>
                </div>
              )}

              <p className="bk-confirmation-note">
                Status: {receipt.status}. Your preferred date
                and time are not confirmed until the team
                reviews the request.
              </p>

              <button
                type="button"
                className="bk-submit"
                onClick={resetBooking}
              >
                Create another request
                <ArrowIcon />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bk-form">
              <div className="bk-form-header">
                <span className="bk-form-eyebrow">
                  YOUR BOOKING REQUEST
                </span>

                <h3>Tell us about your project.</h3>

                <p>
                  Fields marked * are required.
                </p>
              </div>

              <div className="bk-form-grid">
                <div className="bk-field">
                  <label htmlFor="bk-name">
                    Full name *
                  </label>
                  <input
                    id="bk-name"
                    name="customerName"
                    type="text"
                    autoComplete="name"
                    maxLength={160}
                    placeholder="Your full name"
                    value={form.customerName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="bk-phone">
                    Phone number *
                  </label>
                  <input
                    id="bk-phone"
                    name="customerPhone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={32}
                    placeholder="+254 ..."
                    value={form.customerPhone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="bk-email">
                    Email address *
                  </label>
                  <input
                    id="bk-email"
                    name="customerEmail"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@example.com"
                    value={form.customerEmail}
                    onChange={handleChange}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="bk-service">
                    Service required *
                  </label>

                  <select
                    id="bk-service"
                    name="serviceId"
                    value={form.serviceId}
                    onChange={handleChange}
                  >
                    <option value="">
                      {serviceState === 'loading'
                        ? 'Loading services...'
                        : 'Select a service'}
                    </option>

                    {services.map((service) => (
                      <option
                        key={service.id}
                        value={service.id}
                      >
                        {service.name}
                      </option>
                    ))}
                  </select>

                  {serviceState === 'error' && (
                    <small>
                      Service list unavailable. You can still
                      describe your requirements below.
                    </small>
                  )}
                </div>

                <div className="bk-field bk-field-wide">
                  <label htmlFor="bk-address">
                    Service address / location
                  </label>
                  <input
                    id="bk-address"
                    name="serviceAddress"
                    type="text"
                    maxLength={2000}
                    placeholder="Where is the service needed?"
                    value={form.serviceAddress}
                    onChange={handleChange}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="bk-date">
                    Preferred date
                  </label>
                  <input
                    id="bk-date"
                    name="preferredDate"
                    type="date"
                    min={dateMinimum}
                    value={form.preferredDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="bk-time">
                    Preferred time
                  </label>
                  <input
                    id="bk-time"
                    name="preferredTime"
                    type="time"
                    value={form.preferredTime}
                    onChange={handleChange}
                    disabled={!form.preferredDate}
                  />
                </div>

                <div className="bk-field bk-field-wide">
                  <label htmlFor="bk-message">
                    Tell us more
                  </label>
                  <textarea
                    id="bk-message"
                    name="customerMessage"
                    rows={3}
                    maxLength={3000}
                    placeholder="Describe the work you'd like us to help with..."
                    value={form.customerMessage}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="bk-error" role="alert">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                className="bk-submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Submitting your request...'
                  : 'Submit booking request'}
                {!submitting && <ArrowIcon />}
              </button>

              <p className="bk-form-note">
                Your booking will be reviewed before
                scheduling is confirmed. Please submit
                only once.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
