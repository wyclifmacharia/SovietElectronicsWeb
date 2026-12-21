import { apiFetch } from "../config/api";

import { useEffect, useState } from 'react'
import './TestimonialsSection.css'

function normalizeReview(item) {
  if (
    !item ||
    typeof item.testimonialReference !== 'string' ||
    typeof item.testimonialText !== 'string' ||
    !item.testimonialText.trim()
  ) {
    return null
  }

  const rawRating = Number(item.rating)

  return {
    id: item.testimonialReference,
    name: item.customerName?.trim() || 'Customer',
    title: item.customerTitle?.trim() || '',
    location: item.customerLocation?.trim() || '',
    text: item.testimonialText.trim(),
    rating:
      Number.isInteger(rawRating) &&
      rawRating >= 1 &&
      rawRating <= 5
        ? rawRating
        : null,
    featured: item.isFeatured === true,
    createdAt: item.createdAt || null,
  }
}

function extractReviews(payload) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload?.data?.testimonials)
  ) {
    throw new Error('Unexpected testimonials API response')
  }

  return payload.data.testimonials
    .map(normalizeReview)
    .filter(Boolean)
}

function formatDate(value) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('en-KE', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

function Stars({ rating }) {
  if (rating === null) return null

  return (
    <span
      className="ts-stars"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      <span aria-hidden="true">
        {'★'.repeat(rating)}
        {'☆'.repeat(5 - rating)}
      </span>
    </span>
  )
}

function ReviewCard({ review }) {
  return (
    <article className="ts-card">
      <div className="ts-card-top">
        <Stars rating={review.rating} />
        <span className="ts-card-mark" aria-hidden="true">
          ”
        </span>
      </div>

      <blockquote className="ts-card-quote">
        {review.text}
      </blockquote>

      <div className="ts-card-footer">
        <span className="ts-avatar" aria-hidden="true">
          {getInitials(review.name)}
        </span>

        <div className="ts-person">
          <strong>{review.name}</strong>

          {(review.title || review.location) && (
            <span>
              {[review.title, review.location]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default function TestimonialsSection() {
  const [reviews, setReviews] = useState([])
  const [featuredReview, setFeaturedReview] = useState(null)
  const [status, setStatus] = useState('loading')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTestimonials() {
      try {
        const [listResponse, featuredResponse] =
          await Promise.all([
            apiFetch('/api/testimonials', {
              signal: controller.signal,
            }),
            apiFetch('/api/testimonials/featured', {
              signal: controller.signal,
            }),
          ])

        if (!listResponse.ok) {
          throw new Error(
            `Testimonials API returned HTTP ${listResponse.status}`
          )
        }

        const listPayload = await listResponse.json()
        const approved = extractReviews(listPayload)

        let chosenFeatured = null

        if (featuredResponse.ok) {
          try {
            const featuredPayload =
              await featuredResponse.json()

            const featuredRecords =
              extractReviews(featuredPayload)

            chosenFeatured = featuredRecords[0] || null
          } catch (error) {
            console.warn(
              'Featured testimonials unavailable:',
              error
            )
          }
        }

        if (controller.signal.aborted) return

        setReviews(approved)
        setFeaturedReview(chosenFeatured)
        setPage(1)
        setTotalPages(
          Math.max(
            1,
            Number(listPayload.data?.pagination?.totalPages) || 1
          )
        )
        setStatus('success')
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Testimonials loading failed:', error)
        setStatus('error')
      }
    }

    loadTestimonials()

    return () => controller.abort()
  }, [retryKey])

  async function loadMore() {
    if (loadingMore || page >= totalPages) return

    setLoadingMore(true)
    setErrorMessage('')

    try {
      const nextPage = page + 1

      const response = await apiFetch(
        `/api/testimonials?page=${nextPage}`
      )

      if (!response.ok) {
        throw new Error('Unable to retrieve more testimonials')
      }

      const payload = await response.json()
      const newReviews = extractReviews(payload)

      setReviews((current) => {
        const known = new Set(
          current.map((review) => review.id)
        )

        return [
          ...current,
          ...newReviews.filter(
            (review) => !known.has(review.id)
          ),
        ]
      })

      setPage(nextPage)
      setTotalPages(
        Math.max(
          1,
          Number(payload.data?.pagination?.totalPages) || 1
        )
      )
    } catch (error) {
      console.error('More testimonials:', error)
      setErrorMessage(
        'More reviews could not be loaded. Please try again.'
      )
    } finally {
      setLoadingMore(false)
    }
  }

  const lead =
    featuredReview ||
    reviews.find((review) => review.featured) ||
    reviews[0] ||
    null

  // Avoid repeating a featured testimonial in the grid.
  const otherReviews = reviews.filter(
    (review) => review.id !== lead?.id
  )

  const hasMore = page < totalPages

  return (
    <section
      className="ts-section"
      id="testimonials"
      aria-labelledby="ts-heading"
    >
      <div className="ts-container">
        <div className="ts-heading-row">
          <span className="ts-eyebrow">
            <span>05 /</span> CUSTOMER EXPERIENCES
          </span>

          <span className="ts-heading-meta">
            SOVIET BUSINESS / CUSTOMER VOICES
          </span>
        </div>

        <div className="ts-heading">
          <h2 id="ts-heading">
            The experience
            <span>speaks.</span>
          </h2>

          <p>
            Hear from customers who have shared
            their experiences with Soviet Business.
          </p>
        </div>

        {status === 'loading' && (
          <div className="ts-loading" role="status">
            Loading customer experiences...
          </div>
        )}

        {status === 'error' && (
          <div className="ts-message" role="alert">
            <h3>Customer reviews are unavailable.</h3>
            <p>
              We couldn't retrieve the testimonials
              right now.
            </p>

            <button
              type="button"
              onClick={() => {
                setStatus('loading')
                setRetryKey((value) => value + 1)
              }}
            >
              Try again
            </button>
          </div>
        )}

        {status === 'success' && (
          <>
            {lead ? (
              <>
                <article className="ts-feature">
                  <div className="ts-feature-content">
                    <div className="ts-feature-top">
                      <span className="ts-feature-label">
                        {lead.featured
                          ? 'FEATURED EXPERIENCE'
                          : 'CUSTOMER EXPERIENCE'}
                      </span>

                      <Stars rating={lead.rating} />
                    </div>

                    <span
                      className="ts-quote-mark"
                      aria-hidden="true"
                    >
                      “
                    </span>

                    <blockquote className="ts-feature-quote">
                      {lead.text}
                    </blockquote>

                    <span className="ts-feature-line" />
                  </div>

                  <div className="ts-feature-author">
                    <div
                      className="ts-author-orbit"
                      aria-hidden="true"
                    >
                      <span>
                        {getInitials(lead.name)}
                      </span>
                    </div>

                    <span className="ts-author-label">
                      CUSTOMER STORY
                    </span>

                    <h3>{lead.name}</h3>

                    {lead.title && (
                      <p>{lead.title}</p>
                    )}

                    {lead.location && (
                      <p>{lead.location}</p>
                    )}

                    {formatDate(lead.createdAt) && (
                      <time
                        dateTime={lead.createdAt}
                        className="ts-review-date"
                      >
                        {formatDate(lead.createdAt)}
                      </time>
                    )}
                  </div>
                </article>

                {otherReviews.length > 0 && (
                  <div className="ts-more">
                    <div className="ts-more-heading">
                      <h3>More customer experiences</h3>
                      <span>REAL FEEDBACK / REAL STORIES</span>
                    </div>

                    <div className="ts-grid">
                      {otherReviews.map((review) => (
                        <ReviewCard
                          key={review.id}
                          review={review}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {errorMessage && (
                  <p className="ts-error" role="alert">
                    {errorMessage}
                  </p>
                )}

                {hasMore && (
                  <button
                    className="ts-load-more"
                    type="button"
                    disabled={loadingMore}
                    onClick={loadMore}
                  >
                    {loadingMore
                      ? 'Loading experiences...'
                      : 'View more experiences'}
                    <span aria-hidden="true">↗</span>
                  </button>
                )}
              </>
            ) : (
              <div className="ts-message">
                <h3>Customer stories are coming soon.</h3>
                <p>
                  Approved customer testimonials
                  will appear here when available.
                </p>
              </div>
            )}
          </>
        )}

        <div className="ts-bottom">
          <span>YOUR NEXT PROJECT STARTS HERE</span>

          <a href="#booking" className="ts-cta">
            Let's work together
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  )
}
