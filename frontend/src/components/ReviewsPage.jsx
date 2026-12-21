import { apiFetch } from "../config/api";

// import { useEffect, useState } from 'react'
// import { Link } from 'react-router'
// import '../App.css'
// import './ReviewsPage.css'

// const PAGE_SIZE = 12

// function humanDate(value) {
//   const date = new Date(value)

//   return Number.isNaN(date.getTime())
//     ? ''
//     : new Intl.DateTimeFormat('en-GB', {
//         month: 'long',
//         year: 'numeric',
//         timeZone: 'UTC',
//       }).format(date)
// }

// function Rating({ value }) {
//   const score = Math.min(
//     5,
//     Math.max(0, Math.round(Number(value) || 0))
//   )

//   return (
//     <span
//       className="srv-stars"
//       aria-label={`${score} out of 5 stars`}
//     >
//       {'\u2605'.repeat(score)}
//       <span className="srv-empty-stars">
//         {'\u2605'.repeat(5 - score)}
//       </span>
//     </span>
//   )
// }

// function Initials({ name }) {
//   const initials = String(name || 'Guest')
//     .trim()
//     .split(/\s+/)
//     .slice(0, 2)
//     .map((item) => item[0] || '')
//     .join('')
//     .toUpperCase()

//   return (
//     <div className="srv-initials" aria-hidden="true">
//       {initials || 'SB'}
//     </div>
//   )
// }

// function ReviewCard({ review, featured = false }) {
//   return (
//     <article
//       className={
//         featured
//           ? 'srv-featured-review'
//           : 'srv-review-card'
//       }
//     >
//       <div className="srv-review-quote">
//         <div className="srv-review-upper">
//           <span>
//             {featured
//               ? 'FEATURED EXPERIENCE'
//               : 'CUSTOMER EXPERIENCE'}
//           </span>

//           <Rating value={review.rating} />
//         </div>

//         <div
//           className="srv-quote-mark"
//           aria-hidden="true"
//         >
//           &ldquo;
//         </div>

//         <blockquote>
//           {review.testimonialText}
//         </blockquote>

//         <div
//           className="srv-short-line"
//           aria-hidden="true"
//         />
//       </div>

//       <div className="srv-review-author">
//         <Initials name={review.customerName} />

//         <span className="srv-author-overline">
//           CUSTOMER STORY
//         </span>

//         <h3>
//           {review.customerName ||
//             'Soviet Business Customer'}
//         </h3>

//         {review.customerTitle && (
//           <p>{review.customerTitle}</p>
//         )}

//         {review.customerLocation && (
//           <p>{review.customerLocation}</p>
//         )}

//         {review.createdAt && (
//           <time dateTime={review.createdAt}>
//             {humanDate(review.createdAt)}
//           </time>
//         )}
//       </div>
//     </article>
//   )
// }

// export default function ReviewsPage() {
//   const [page, setPage] = useState(1)
//   const [reviews, setReviews] = useState([])
//   const [pagination, setPagination] = useState(null)
//   const [loading, setLoading] = useState(true)
//   const [error, setError] = useState('')

//   useEffect(() => {
//     const previous = document.title

//     document.title =
//       'Customer Reviews | Soviet Business'

//     return () => {
//       document.title = previous
//     }
//   }, [])

//   useEffect(() => {
//     const controller = new AbortController()

//     async function load() {
//       setLoading(true)
//       setError('')

//       try {
//         const response = await fetch(
//           `/api/testimonials?page=${page}&limit=${PAGE_SIZE}`,
//           {
//             signal: controller.signal,
//             headers: {
//               Accept: 'application/json',
//             },
//           }
//         )

//         const payload = await response
//           .json()
//           .catch(() => null)

//         if (
//           !response.ok ||
//           payload?.success !== true
//         ) {
//           throw new Error(
//             payload?.message ||
//               'Unable to load reviews'
//           )
//         }

//         const data = payload?.data ?? payload

//         if (!Array.isArray(data?.testimonials)) {
//           throw new Error(
//             'Unexpected testimonials response format'
//           )
//         }

//         setReviews(data.testimonials)
//         setPagination(data.pagination ?? null)
//       } catch (cause) {
//         if (cause.name !== 'AbortError') {
//           setError(
//             cause.message || 'Unable to load reviews'
//           )
//         }
//       } finally {
//         if (!controller.signal.aborted) {
//           setLoading(false)
//         }
//       }
//     }

//     load()

//     return () => controller.abort()
//   }, [page])

//   const featuredIndex = reviews.findIndex(
//     (review) => review.isFeatured
//   )

//   const mainReviewIndex =
//     featuredIndex >= 0 ? featuredIndex : 0

//   const mainReview = reviews[mainReviewIndex]

//   const otherReviews = reviews.filter(
//     (_, index) => index !== mainReviewIndex
//   )

//   const hasNext = pagination
//     ? page < Number(pagination.totalPages || 1)
//     : reviews.length >= PAGE_SIZE

//   return (
//     <div className="srv-page">

//       {/* WEBSITE HEADER */}
//       <header className="srv-header">
//         <Link
//           to="/"
//           className="srv-brand"
//           aria-label="Soviet Business homepage"
//         >
//           <span className="srv-brand-symbol">
//             S.
//           </span>

//           <span>
//             SOVIET BUSINESS
//             <small>BUILT ON TRUST</small>
//           </span>
//         </Link>

//         <nav
//           aria-label="Website navigation"
//           className="srv-site-nav"
//         >
//           <Link to="/">
//             Home
//           </Link>

//           <Link
//             to="/reviews"
//             aria-current="page"
//           >
//             Reviews
//           </Link>

//           <a href="#philosophy">
//             Our philosophy
//           </a>
//         </nav>
//       </header>

//       <main id="main-content">

//         {/* CUSTOMER REVIEWS */}
//         <div className="srv-main srv-review-content">

//           <div className="srv-titleline">
//             <span>
//               05 / CUSTOMER EXPERIENCES
//             </span>

//             <span>
//               SOVIET BUSINESS / CUSTOMER VOICES
//             </span>
//           </div>

//           <div className="srv-hero">
//             <h1>
//               The experience
//               <em>speaks.</em>
//             </h1>

//             <p>
//               Hear from customers who have
//               shared their experiences with
//               Soviet Business.
//             </p>
//           </div>

//           {loading && (
//             <p
//               className="srv-state"
//               role="status"
//             >
//               Loading customer experiences...
//             </p>
//           )}

//           {!loading && error && (
//             <p
//               className="srv-state srv-error"
//               role="alert"
//             >
//               {error}
//             </p>
//           )}

//           {!loading &&
//             !error &&
//             reviews.length === 0 && (
//               <p className="srv-state">
//                 No published customer reviews
//                 are available yet.
//               </p>
//             )}

//           {!loading &&
//             !error &&
//             mainReview && (
//               <>
//                 <ReviewCard
//                   review={mainReview}
//                   featured
//                 />

//                 <div className="srv-more-header">
//                   <h2>
//                     More customer experiences
//                   </h2>

//                   <span>
//                     REAL FEEDBACK / REAL STORIES
//                   </span>
//                 </div>

//                 {otherReviews.length > 0 ? (
//                   <div className="srv-review-grid">
//                     {otherReviews.map(
//                       (review, index) => (
//                         <ReviewCard
//                           key={
//                             review.testimonialReference ??
//                             `${page}-${index}`
//                           }
//                           review={review}
//                         />
//                       )
//                     )}
//                   </div>
//                 ) : (
//                   <p className="srv-more-empty">
//                     More stories will appear
//                     as customers share their
//                     experiences.
//                   </p>
//                 )}

//                 <div
//                   className="srv-pagination"
//                   aria-label="Reviews pagination"
//                 >
//                   <button
//                     type="button"
//                     disabled={page <= 1}
//                     onClick={() => {
//                       setPage(
//                         (value) => value - 1
//                       )

//                       window.scrollTo({
//                         top: 0,
//                         behavior: 'smooth',
//                       })
//                     }}
//                   >
//                     Previous
//                   </button>

//                   <span>
//                     Page {page}
//                     {pagination?.totalPages
//                       ? ` of ${pagination.totalPages}`
//                       : ''}
//                   </span>

//                   <button
//                     type="button"
//                     disabled={!hasNext}
//                     onClick={() => {
//                       setPage(
//                         (value) => value + 1
//                       )

//                       window.scrollTo({
//                         top: 0,
//                         behavior: 'smooth',
//                       })
//                     }}
//                   >
//                     Next
//                   </button>
//                 </div>
//               </>
//             )}

//         </div>

//         {/* OUR PHILOSOPHY — ORIGINAL HOMEPAGE DESIGN */}
//         <section
//           className="philosophy-section"
//           id="philosophy"
//           aria-labelledby="philosophy-title"
//         >
//           <div
//             className="philosophy-art"
//             aria-hidden="true"
//           >
//             <div className="philosophy-circle" />

//             <div className="philosophy-square" />

//             <span className="philosophy-art-label">
//               PRECISION / PERSPECTIVE / POSSIBILITY
//             </span>
//           </div>

//           <div className="philosophy-copy">

//             <span className="section-eyebrow">
//               <span className="section-index">
//                 02 /
//               </span>

//               OUR PHILOSOPHY
//             </span>

//             <h2 id="philosophy-title">
//               It's the details
//               <span>that define us.</span>
//             </h2>

//             <p>
//               A remarkable result isn't a
//               single moment. It's the sum
//               of thoughtful choices, clear
//               communication, and a
//               relentless focus on what matters.
//             </p>

//             <a
//               href="/#contact"
//               className="inline-link"
//             >
//               Let's create something meaningful

//               <svg
//                 width="18"
//                 height="18"
//                 viewBox="0 0 24 24"
//                 fill="none"
//                 stroke="currentColor"
//                 strokeWidth="1.8"
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 aria-hidden="true"
//               >
//                 <path d="M5 19 19 5" />
//                 <path d="M8 5h11v11" />
//               </svg>
//             </a>

//           </div>
//         </section>

//         {/* FINAL CALL TO ACTION */}
//         <div className="srv-main srv-closing-content">
//           <div className="srv-bottom-cta">

//             <div>
//               <span>
//                 READY TO WORK WITH US?
//               </span>

//               <h2>
//                 Let's build something exceptional.
//               </h2>
//             </div>

//             <Link to="/">
//               Explore Soviet Business

//               <span aria-hidden="true">
//                 &rarr;
//               </span>
//             </Link>

//           </div>
//         </div>

//       </main>

//       {/* FOOTER */}
//       <footer className="srv-footer">
//         SOVIET BUSINESS

//         <span>
//           Customer experiences / Real stories
//         </span>
//       </footer>

//     </div>
//   )
// }

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import '../App.css'
import './ReviewsPage.css'

const PAGE_SIZE = 12

function humanDate(value) {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date)
}

function Rating({ value }) {
  const score = Math.min(
    5,
    Math.max(0, Math.round(Number(value) || 0))
  )

  return (
    <span
      className="srv-stars"
      aria-label={`${score} out of 5 stars`}
    >
      {'\u2605'.repeat(score)}
      <span className="srv-empty-stars">
        {'\u2605'.repeat(5 - score)}
      </span>
    </span>
  )
}

function Initials({ name }) {
  const initials = String(name || 'Guest')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((item) => item[0] || '')
    .join('')
    .toUpperCase()

  return (
    <div className="srv-initials" aria-hidden="true">
      {initials || 'SB'}
    </div>
  )
}

function ReviewCard({ review, featured = false }) {
  return (
    <article
      className={
        featured
          ? 'srv-featured-review'
          : 'srv-review-card'
      }
    >
      <div className="srv-review-quote">
        <div className="srv-review-upper">
          <span>
            {featured
              ? 'FEATURED EXPERIENCE'
              : 'CUSTOMER EXPERIENCE'}
          </span>

          <Rating value={review.rating} />
        </div>

        <div
          className="srv-quote-mark"
          aria-hidden="true"
        >
          &ldquo;
        </div>

        <blockquote>
          {review.testimonialText}
        </blockquote>

        <div
          className="srv-short-line"
          aria-hidden="true"
        />
      </div>

      <div className="srv-review-author">
        <Initials name={review.customerName} />

        <span className="srv-author-overline">
          CUSTOMER STORY
        </span>

        <h3>
          {review.customerName ||
            'Soviet Business Customer'}
        </h3>

        {review.customerTitle && (
          <p>{review.customerTitle}</p>
        )}

        {review.customerLocation && (
          <p>{review.customerLocation}</p>
        )}

        {review.createdAt && (
          <time dateTime={review.createdAt}>
            {humanDate(review.createdAt)}
          </time>
        )}
      </div>
    </article>
  )
}

export default function ReviewsPage() {
  const [page, setPage] = useState(1)
  const [reviews, setReviews] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const previous = document.title

    document.title =
      'Customer Reviews | Soviet Business'

    return () => {
      document.title = previous
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError('')

      try {
        const response = await apiFetch(
          `/api/testimonials?page=${page}&limit=${PAGE_SIZE}`,
          {
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
            },
          }
        )

        const payload = await response
          .json()
          .catch(() => null)

        if (
          !response.ok ||
          payload?.success !== true
        ) {
          throw new Error(
            payload?.message ||
              'Unable to load reviews'
          )
        }

        const data = payload?.data ?? payload

        if (!Array.isArray(data?.testimonials)) {
          throw new Error(
            'Unexpected testimonials response format'
          )
        }

        setReviews(data.testimonials)
        setPagination(data.pagination ?? null)
      } catch (cause) {
        if (cause.name !== 'AbortError') {
          setError(
            cause.message || 'Unable to load reviews'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    load()

    return () => controller.abort()
  }, [page])

  const featuredIndex = reviews.findIndex(
    (review) => review.isFeatured
  )

  const mainReviewIndex =
    featuredIndex >= 0 ? featuredIndex : 0

  const mainReview = reviews[mainReviewIndex]

  const otherReviews = reviews.filter(
    (_, index) => index !== mainReviewIndex
  )

  const hasNext = pagination
    ? page < Number(pagination.totalPages || 1)
    : reviews.length >= PAGE_SIZE

  return (
    <div className="srv-page">

      {/* WEBSITE HEADER */}
      <header className="srv-header">
        <Link
          to="/"
          className="srv-brand"
          aria-label="Soviet Business homepage"
        >
          <span className="srv-brand-symbol">
            S.
          </span>

          <span>
            SOVIET BUSINESS
            <small>BUILT ON TRUST</small>
          </span>
        </Link>

        <nav
          aria-label="Website navigation"
          className="srv-site-nav"
        >
          <Link to="/">
            Home
          </Link>

          <Link
            to="/reviews"
            aria-current="page"
          >
            Reviews
          </Link>

          <a
            href="#philosophy"
            onClick={(event) => {
              event.preventDefault()
              document.getElementById('philosophy')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              })
            }}
          >
            Our philosophy
          </a>
        </nav>
      </header>

      <main id="main-content">

        {/* CUSTOMER REVIEWS */}
        <div className="srv-main srv-review-content">

          <div className="srv-titleline">
            <span>
              05 / CUSTOMER EXPERIENCES
            </span>

            <span>
              SOVIET BUSINESS / CUSTOMER VOICES
            </span>
          </div>

          <div className="srv-hero">
            <h1>
              The experience
              <em>speaks.</em>
            </h1>

            <p>
              Hear from customers who have
              shared their experiences with
              Soviet Business.
            </p>
          </div>

          {loading && (
            <p
              className="srv-state"
              role="status"
            >
              Loading customer experiences...
            </p>
          )}

          {!loading && error && (
            <p
              className="srv-state srv-error"
              role="alert"
            >
              {error}
            </p>
          )}

          {!loading &&
            !error &&
            reviews.length === 0 && (
              <p className="srv-state">
                No published customer reviews
                are available yet.
              </p>
            )}

          {!loading &&
            !error &&
            mainReview && (
              <>
                <ReviewCard
                  review={mainReview}
                  featured
                />

                <div className="srv-more-header">
                  <h2>
                    More customer experiences
                  </h2>

                  <span>
                    REAL FEEDBACK / REAL STORIES
                  </span>
                </div>

                {otherReviews.length > 0 ? (
                  <div className="srv-review-grid">
                    {otherReviews.map(
                      (review, index) => (
                        <ReviewCard
                          key={
                            review.testimonialReference ??
                            `${page}-${index}`
                          }
                          review={review}
                        />
                      )
                    )}
                  </div>
                ) : (
                  <p className="srv-more-empty">
                    More stories will appear
                    as customers share their
                    experiences.
                  </p>
                )}

                <div
                  className="srv-pagination"
                  aria-label="Reviews pagination"
                >
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage(
                        (value) => value - 1
                      )

                      window.scrollTo({
                        top: 0,
                        behavior: 'smooth',
                      })
                    }}
                  >
                    Previous
                  </button>

                  <span>
                    Page {page}
                    {pagination?.totalPages
                      ? ` of ${pagination.totalPages}`
                      : ''}
                  </span>

                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={() => {
                      setPage(
                        (value) => value + 1
                      )

                      window.scrollTo({
                        top: 0,
                        behavior: 'smooth',
                      })
                    }}
                  >
                    Next
                  </button>
                </div>
              </>
            )}

        </div>

        {/* OUR PHILOSOPHY — ORIGINAL HOMEPAGE DESIGN */}
        <section
          className="philosophy-section"
          id="philosophy"
          aria-labelledby="philosophy-title"
        >
          <div
            className="philosophy-art"
            aria-hidden="true"
          >
            <div className="philosophy-circle" />

            <div className="philosophy-square" />

            <span className="philosophy-art-label">
              PRECISION / PERSPECTIVE / POSSIBILITY
            </span>
          </div>

          <div className="philosophy-copy">

            <span className="section-eyebrow">
              <span className="section-index">
                02 /
              </span>

              OUR PHILOSOPHY
            </span>

            <h2 id="philosophy-title">
              It's the details
              <span>that define us.</span>
            </h2>

            <p>
              A remarkable result isn't a
              single moment. It's the sum
              of thoughtful choices, clear
              communication, and a
              relentless focus on what matters.
            </p>

            <Link
              to="/"
              state={{ scrollTo: 'contact' }}
              className="inline-link"
            >
              Let's create something meaningful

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
            </Link>

          </div>
        </section>

        {/* FINAL CALL TO ACTION */}
        <div className="srv-main srv-closing-content">
          <div className="srv-bottom-cta">

            <div>
              <span>
                READY TO WORK WITH US?
              </span>

              <h2>
                Let's build something exceptional.
              </h2>
            </div>

            <Link to="/">
              Explore Soviet Business

              <span aria-hidden="true">
                &rarr;
              </span>
            </Link>

          </div>
        </div>

      </main>

      {/* FOOTER */}
      <footer className="srv-footer">
        SOVIET BUSINESS

        <span>
          Customer experiences / Real stories
        </span>
      </footer>

    </div>
  )
}

