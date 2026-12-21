import { apiFetch } from "../config/api";

import { useRef, useState } from 'react'
import './ContactSection.css'

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
}

function ContactArrow() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 19 19 5" />
      <path d="M8 5h11v11" />
    </svg>
  )
}

export default function ContactSection() {
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [receipt, setReceipt] = useState(null)

  const inFlightRef = useRef(false)
  const attemptRef = useRef(null)

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))

    // Changing any field creates a new request.
    attemptRef.current = null
    setErrorMessage('')
  }

  function buildPayload() {
    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    }

    const phone = form.phone.trim()

    if (phone) {
      payload.phone = phone
    }

    return payload
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (inFlightRef.current || receipt) {
      return
    }

    const payload = buildPayload()

    if (
      !payload.fullName ||
      !payload.email ||
      !payload.subject ||
      !payload.message
    ) {
      setErrorMessage(
        'Please complete all required fields.'
      )
      return
    }

    const fingerprint = JSON.stringify(payload)

    // A retry of unchanged data must reuse its original key.
    if (
      !attemptRef.current ||
      attemptRef.current.fingerprint !== fingerprint
    ) {
      attemptRef.current = {
        fingerprint,
        key: crypto.randomUUID(),
      }
    }

    const requestKey = attemptRef.current.key

    inFlightRef.current = true
    setSubmitting(true)
    setErrorMessage('')

    try {
      const response = await apiFetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': requestKey,
        },
        body: fingerprint,
      })

      const result = await response.json().catch(() => null)

      if (!response.ok || result?.success !== true) {
        if (response.status === 429) {
          throw new Error(
            'Too many requests have been submitted. Please try again later.'
          )
        }

        if (response.status === 409) {
          throw new Error(
            'This request conflicts with an earlier submission. Please review your details.'
          )
        }

        throw new Error(
          typeof result?.message === 'string'
            ? result.message
            : 'Your message could not be submitted. Please try again.'
        )
      }

      setReceipt({
        reference: result.data?.messageReference ?? null,
        status: result.data?.status ?? 'NEW',
        submittedAt: result.data?.submittedAt ?? null,
      })
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'A connection error occurred. Please try again.'
      )
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  function resetForm() {
    attemptRef.current = null
    setForm({ ...initialForm })
    setReceipt(null)
    setErrorMessage('')
  }

  return (
    <section
      id="contact"
      className="ct-section"
      aria-labelledby="ct-title"
    >
      <div className="ct-container">
        <div className="ct-intro">
          <span className="ct-eyebrow">
            <span>07 /</span>
            START A CONVERSATION
          </span>

          <h2 id="ct-title">
            Let's talk
            <span>possibilities.</span>
          </h2>

          <p className="ct-description">
            Have an idea, a question, or a challenge?
            Tell us a little about it. Every meaningful
            project begins with a conversation.
          </p>

          <div className="ct-intro-rule" />

          <div className="ct-intro-detail">
            <span className="ct-detail-number">01</span>
            <div>
              <h3>Tell us your story.</h3>
              <p>
                Share what you're looking for and
                what you'd like to achieve.
              </p>
            </div>
          </div>

          <div className="ct-intro-detail">
            <span className="ct-detail-number">02</span>
            <div>
              <h3>We'll review your message.</h3>
              <p>
                Your enquiry enters our customer contact
                management system for review.
              </p>
            </div>
          </div>

          <div className="ct-intro-detail">
            <span className="ct-detail-number">03</span>
            <div>
              <h3>Let's take it forward.</h3>
              <p>
                Our team can follow up using the
                contact details you provide.
              </p>
            </div>
          </div>

          <div className="ct-decor" aria-hidden="true">
            <span>S.</span>
          </div>
        </div>

        <div className="ct-panel">
          {receipt ? (
            <div className="ct-success" role="status">
              <div
                className="ct-success-symbol"
                aria-hidden="true"
              >
                ✓
              </div>

              <span className="ct-form-eyebrow">
                MESSAGE RECEIVED
              </span>

              <h3>Conversation started.</h3>

              <p>
                Thank you for reaching out. Your message
                has been received and recorded successfully.
              </p>

              {receipt.reference && (
                <div className="ct-reference">
                  <span>YOUR MESSAGE REFERENCE</span>
                  <strong>{receipt.reference}</strong>
                </div>
              )}

              <p className="ct-success-note">
                Current status: {receipt.status}.
                Keep your reference for future enquiries.
              </p>

              <button
                type="button"
                className="ct-submit"
                onClick={resetForm}
              >
                Send another message
                <ContactArrow />
              </button>
            </div>
          ) : (
            <form
              className="ct-form"
              onSubmit={handleSubmit}
            >
              <div className="ct-form-header">
                <span className="ct-form-eyebrow">
                  YOUR MESSAGE
                </span>

                <h3>What's on your mind?</h3>

                <p>
                  Complete the details below.
                  Fields marked * are required.
                </p>
              </div>

              <div className="ct-form-grid">
                <div className="ct-field">
                  <label htmlFor="ct-name">
                    Full name *
                  </label>
                  <input
                    id="ct-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    maxLength={160}
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="ct-field">
                  <label htmlFor="ct-email">
                    Email address *
                  </label>
                  <input
                    id="ct-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="ct-field">
                  <label htmlFor="ct-phone">
                    Phone number (optional)
                  </label>
                  <input
                    id="ct-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={40}
                    placeholder="+254 ..."
                    value={form.phone}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                </div>

                <div className="ct-field">
                  <label htmlFor="ct-subject">
                    Subject *
                  </label>
                  <input
                    id="ct-subject"
                    name="subject"
                    type="text"
                    maxLength={200}
                    placeholder="What would you like to discuss?"
                    value={form.subject}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="ct-field ct-field-wide">
                  <div className="ct-field-heading">
                    <label htmlFor="ct-message">
                      Your message *
                    </label>
                    <span>
                      {form.message.length} / 4000
                    </span>
                  </div>

                  <textarea
                    id="ct-message"
                    name="message"
                    rows={4}
                    maxLength={4000}
                    placeholder="Tell us about your idea, project, or enquiry..."
                    value={form.message}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="ct-error" role="alert">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                className="ct-submit"
                disabled={submitting}
              >
                <span>
                  {submitting
                    ? 'Sending your message...'
                    : 'Send your message'}
                </span>

                {!submitting && <ContactArrow />}
              </button>

              <p className="ct-form-note">
                Your message will be submitted to the
                Soviet Business contact management system.
                Please avoid sending sensitive passwords
                or financial information.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
