import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useState } from 'react'
import ServiceOfferingsPreview from './ServiceOfferingsPreview.jsx'
import './ServicesSection.css'

// ==========================================
// HELPERS FOR EXISTING BACKEND RESPONSE
// ==========================================

const firstText = (...values) =>
  values.find(
    (value) =>
      typeof value === 'string' &&
      value.trim().length > 0
  )?.trim() || ''

function extractServices(payload) {
  const containers = [
    payload,
    payload?.data,
    payload?.result,
    payload?.data?.data,
  ]

  for (const container of containers) {
    if (Array.isArray(container)) {
      return container
    }

    for (const key of [
      'services',
      'items',
      'results',
      'records',
      'rows',
    ]) {
      if (Array.isArray(container?.[key])) {
        return container[key]
      }
    }
  }

  throw new Error(
    'Unexpected Services API response structure'
  )
}

function safeImageUrl(value) {
  if (typeof value !== 'string') return null

  const url = value.trim()

  if (/^https?:\/\/[^ ]+$/i.test(url)) {
    return url
  }

  if (/^\/(?!\/)/.test(url)) {
    return url
  }

  if (/^uploads\//i.test(url)) {
    return `/${url}`
  }

  return null
}
function normalizeService(item, index) {
  if (!item || typeof item !== 'object') {
    return null
  }

  const name = firstText(
    item.name,
    item.serviceName,
    item.service_name,
    item.title
  )

  if (!name) return null

  const description = firstText(
    item.short_description,
    item.shortDescription,
    item.description,
    item.summary
  )

  const category = firstText(
    item.category_name,
    item.categoryName,
    item.category?.name,
    typeof item.category === 'string'
      ? item.category
      : null
  )

  // Correct field from your actual SQL Server API
  const image = firstText(
    item.image_path,
    item.imagePath,
    item.image_url,
    item.imageUrl,
    item.coverImageUrl,
    item.cover_image_url,
    item.thumbnailUrl,
    item.thumbnail_url,
    item.image?.url,
    typeof item.image === 'string'
      ? item.image
      : null
  )

  const rawOrder = Number(item.display_order)

  return {
    id: item.id ?? item.serviceId ?? index,
    name,
    description,
    category,

    slug: firstText(item.slug),

    imageUrl: safeImageUrl(image),

    isFeatured:
      item.is_featured === true ||
      item.isFeatured === true,

    pricingInfo: firstText(
      item.pricing_info,
      item.pricingInfo
    ),

    displayOrder:
      item.display_order != null &&
      Number.isFinite(rawOrder)
        ? rawOrder
        : 999,
  }
}

// function normalizeService(item, index) {
//   if (!item || typeof item !== 'object') {
//     return null
//   }

//   const name = firstText(
//     item.name,
//     item.serviceName,
//     item.service_name,
//     item.title
//   )

//   if (!name) return null

//   const description = firstText(
//     item.shortDescription,
//     item.short_description,
//     item.summary,
//     item.description
//   )

//   const category = firstText(
//     item.categoryName,
//     item.category_name,
//     item.category?.name,
//     typeof item.category === 'string'
//       ? item.category
//       : null
//   )

//   const image = firstText(
//     item.coverImageUrl,
//     item.cover_image_url,
//     item.imageUrl,
//     item.image_url,
//     item.thumbnailUrl,
//     item.thumbnail_url,
//     item.image?.url,
//     typeof item.image === 'string'
//       ? item.image
//       : null
//   )

//   return {
//     id: item.id ?? item.serviceId ?? item.service_id ?? index,
//     name,
//     description,
//     category,
//     imageUrl: safeImageUrl(image),
//   }
// }

function ServiceArrow() {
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

// ==========================================
// INDIVIDUAL SERVICE CARD
// ==========================================
function ServiceCard({ service, index, offerings }) {
  const [imageFailed, setImageFailed] = useState(false)

  const showImage = service.imageUrl && !imageFailed

  return (
    <article
      className={`sv-card ${
        index === 0 ? 'sv-card-featured' : ''
      }`}
    >
      <div className="sv-card-media">
        {showImage ? (
          <img
            src={uploadUrl(service.imageUrl)}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div
            className="sv-abstract-art"
            aria-hidden="true"
          >
            <div className="sv-art-circle sv-art-circle-1" />
            <div className="sv-art-circle sv-art-circle-2" />
            <div className="sv-art-diamond" />
          </div>
        )}

        <ServiceOfferingsPreview offerings={offerings} serviceName={service.name} />

        <div className="sv-card-top">
          <span>
            SERVICE / {String(index + 1).padStart(2, '0')}
          </span>
          <ServiceArrow />
        </div>
      </div>

      <div className="sv-card-body">
        <div className="sv-card-tags">
          {service.category && (
            <span className="sv-card-category">
              {service.category}
            </span>
          )}

          {service.isFeatured && (
            <span className="sv-featured-badge">
              ★ Featured
            </span>
          )}
        </div>

        <h3>{service.name}</h3>

        {service.description && (
          <p>{service.description}</p>
        )}

        {service.pricingInfo && (
          <div className="sv-pricing">
            <span>PRICING & QUOTATIONS</span>
            <p>{service.pricingInfo}</p>
          </div>
        )}

        <a
          href="#contact"
          className="sv-card-link"
          aria-label={`Enquire about ${service.name}`}
        >
          Enquire about this service
          <ServiceArrow />
        </a>
      </div>
    </article>
  )
}
// function ServiceCard({ service, index }) {
//   const [imageFailed, setImageFailed] = useState(false)

//   const showImage = service.imageUrl && !imageFailed

//   return (
//     <article
//       className={`sv-card ${index === 0 ? 'sv-card-featured' : ''}`}
//     >
//       <div className="sv-card-media">
//         {showImage ? (
//           <img
//             src={service.imageUrl}
//             alt=""
//             loading="lazy"
//             decoding="async"
//             onError={() => setImageFailed(true)}
//           />
//         ) : (
//           <div className="sv-abstract-art" aria-hidden="true">
//             <div className="sv-art-circle sv-art-circle-1" />
//             <div className="sv-art-circle sv-art-circle-2" />
//             <div className="sv-art-diamond" />
//           </div>
//         )}

//         <div className="sv-card-top">
//           <span>
//             SERVICE / {String(index + 1).padStart(2, '0')}
//           </span>
//           <ServiceArrow />
//         </div>
//       </div>

//       <div className="sv-card-body">
//         {service.category && (
//           <span className="sv-card-category">
//             {service.category}
//           </span>
//         )}

//         <h3>{service.name}</h3>

//         {service.description && (
//           <p>{service.description}</p>
//         )}

//         <a
//           href="#contact"
//           className="sv-card-link"
//           aria-label={`Enquire about ${service.name}`}
//         >
//           Enquire about this service
//           <ServiceArrow />
//         </a>
//       </div>
//     </article>
//   )
// }

// ==========================================
// PUBLIC SERVICES SECTION
// ==========================================

export default function ServicesSection() {
  const [services, setServices] = useState([])
  const [offerings, setOfferings] = useState([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function loadServices() {
      try {
        const response = await apiFetch('/api/services', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            `Services API returned HTTP ${response.status}`
          )
        }

        const payload = await response.json()

        if (payload?.success === false) {
          throw new Error('Services API reported a failure')
        }

        const records = extractServices(payload)

       const normalized = records
         .map(normalizeService)
         .filter(Boolean)
         .sort((a, b) => a.displayOrder - b.displayOrder)

        if (records.length > 0 && normalized.length === 0) {
          throw new Error(
            'Services returned but their name fields were not recognized'
          )
        }

        setServices(normalized)
        setStatus('success')
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Services loading error:', error)
        setStatus('error')
      }
    }

    loadServices()

    return () => controller.abort()
  }, [])

  // Load all active sub-offerings once; failures must never hide the service cards.
  useEffect(() => {
    const controller = new AbortController()
    async function loadOfferings() {
      try {
        const response = await apiFetch('/api/service-offerings', {
          cache: 'no-store', signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Offerings API returned ${response.status}`)
        const payload = await response.json()
        if (payload.success !== true || !Array.isArray(payload.offerings)) {
          throw new Error('Unexpected service offerings response')
        }
        if (!controller.signal.aborted) setOfferings(payload.offerings)
      } catch (error) {
        if (!controller.signal.aborted) console.warn('Service offerings unavailable:', error)
      }
    }
    loadOfferings()
    return () => controller.abort()
  }, [])

  const visibleServices = services.slice(0, 9)

  return (
    <section
      className="sv-section"
      id="services"
      aria-labelledby="sv-heading"
    >
      <div className="sv-container">
        <div className="sv-heading-block">
          <div className="sv-heading-top">
            <span className="sv-eyebrow">
              <span className="sv-eyebrow-number">
                01 /
              </span>
              WHAT WE DO
            </span>

            <span className="sv-heading-decoration">
              SOVIET BUSINESS / SERVICES
            </span>
          </div>

          <div className="sv-heading-content">
            <h2 id="sv-heading">
              Solutions with
              <span>purpose.</span>
            </h2>

            <div className="sv-heading-description">
              <span className="sv-heading-line" />

              <p>
                Explore the services offered by Soviet Business,
                presented with the clarity and attention to detail
                every customer deserves.
              </p>
            </div>
          </div>
        </div>

        {status === 'loading' && (
          <div
            className="sv-loading-grid"
            role="status"
            aria-label="Loading services"
          >
            <div className="sv-skeleton" />
            <div className="sv-skeleton" />
            <div className="sv-skeleton" />
            <span className="sv-visually-hidden">
              Loading available services.
            </span>
          </div>
        )}

        {status === 'error' && (
          <div className="sv-message" role="alert">
            <h3>Services are temporarily unavailable.</h3>
            <p>
              We couldn't load the service information.
              Please try again shortly.
            </p>
          </div>
        )}

        {status === 'success' && (
          <>
            {visibleServices.length > 0 ? (
              <>
                <div className="sv-grid">
                  {visibleServices.map((service, index) => (
                    <ServiceCard
                      key={`${service.id}-${index}`}
                      offerings={offerings.filter((item) => Number(item.service_id) === Number(service.id))}
                      service={service}
                      index={index}
                    />
                  ))}
                </div>

                <div className="sv-section-bottom">
                  <span>
                    SHOWING {visibleServices.length} OF{' '}
                    {services.length} SERVICES
                  </span>

                  <a href="#contact">
                    Discuss your requirements
                    <ServiceArrow />
                  </a>
                </div>
              </>
            ) : (
              <div className="sv-message">
                <h3>Our service portfolio is being updated.</h3>
                <p>
                  Published services will appear here
                  as they become available.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}