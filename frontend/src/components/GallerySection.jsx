import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './GallerySection.css'

const firstText = (...values) =>
  values.find(
    (value) =>
      typeof value === 'string' && value.trim()
  )?.trim() || ''

function extractGallery(payload) {
  const containers = [
    payload,
    payload?.data,
    payload?.result,
    payload?.data?.data,
  ]

  for (const container of containers) {
    if (Array.isArray(container)) return container

    for (const key of [
      'gallery',
      'galleryItems',
      'gallery_items',
      'images',
      'photos',
      'items',
      'records',
      'results',
      'rows',
    ]) {
      if (Array.isArray(container?.[key])) {
        return container[key]
      }
    }
  }

  throw new Error('Unexpected Gallery API response structure')
}

function safeImageUrl(value) {
  const raw = firstText(
    typeof value === 'string' ? value : '',
    value?.url,
    value?.path,
    value?.image_path
  )

  if (!raw) return null

  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }

  if (/^uploads\//i.test(raw)) {
    return `/${raw}`
  }

  try {
    const url = new URL(raw)

    if (['http:', 'https:'].includes(url.protocol)) {
      return url.href
    }
  } catch {
    return null
  }

  return null
}

function normalizePhoto(item, index) {
  if (!item || typeof item !== 'object') return null

  const imageValue =
    item.image_path ??
    item.gallery_image_path ??
    item.imagePath ??
    item.image_url ??
    item.imageUrl ??
    item.file_path ??
    item.filePath ??
    item.photo_path ??
    item.photo_url ??
    item.file_url ??
    item.thumbnail_url ??
    item.path ??
    item.url ??
    item.image

  const imageUrl = safeImageUrl(imageValue)

  // A gallery entry must have an actual image URL.
  if (!imageUrl) return null

  const projectTitle = firstText(
    item.project_title,
    item.project_name,
    item.projectTitle,
    item.projectName,
    item.project?.title,
    item.project?.name
  )

  const title = firstText(
    item.title,
    item.image_title,
    item.name,
    item.caption,
    projectTitle
  ) || 'Project photograph'

  const description = firstText(
    item.description,
    item.caption,
    item.image_description
  )

  const order = Number(item.display_order ?? item.sort_order)

  return {
    id: String(item.id ?? item.gallery_id ?? index),
    originalIndex: index,
    imageUrl,
    title,
    description,
    projectTitle,
    altText: firstText(
      item.alt_text,
      item.altText,
      title
    ),
    featured:
      item.is_featured === true ||
      item.isFeatured === true,
    order: Number.isFinite(order) ? order : 999,
  }
}

function GalleryArrow({ direction = 'right' }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'right' ? (
        <>
          <path d="M4 12h16" />
          <path d="m13 5 7 7-7 7" />
        </>
      ) : (
        <>
          <path d="M20 12H4" />
          <path d="m11 5-7 7 7 7" />
        </>
      )}
    </svg>
  )
}

function GalleryImage({ photo, loading = 'lazy' }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className="ga-image-fallback" role="img"
        aria-label="Photograph unavailable">
        <span>IMAGE TEMPORARILY UNAVAILABLE</span>
      </div>
    )
  }

  return (
    <img
      src={uploadUrl(photo.imageUrl)}
      alt={photo.altText}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export default function GallerySection() {
  const [photos, setPhotos] = useState([])
  const [status, setStatus] = useState('loading')
  const [activeFilter, setActiveFilter] = useState('All')
  const [visibleCount, setVisibleCount] = useState(9)
  const [activeIndex, setActiveIndex] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const dialogRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadGallery() {
      try {
        const response = await apiFetch('/api/gallery', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Gallery API HTTP ${response.status}`)
        }

        const payload = await response.json()

        if (payload?.success === false) {
          throw new Error('Gallery API reported an error')
        }

        const records = extractGallery(payload)

        const normalized = records
          .map(normalizePhoto)
          .filter(Boolean)
          .sort(
            (a, b) =>
              a.order - b.order ||
              a.originalIndex - b.originalIndex
          )

        if (records.length > 0 && normalized.length === 0) {
          throw new Error(
            'Gallery records found, but image paths were not recognized'
          )
        }

        setPhotos(normalized)
        setStatus('success')
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Gallery loading error:', error)
        setStatus('error')
      }
    }

    loadGallery()

    return () => controller.abort()
  }, [reloadKey])

  const projectFilters = [
    'All',
    ...Array.from(
      new Set(
        photos.map((photo) => photo.projectTitle).filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b)),
  ]

  const filteredPhotos =
    activeFilter === 'All'
      ? photos
      : photos.filter(
          (photo) => photo.projectTitle === activeFilter
        )

  const visiblePhotos = filteredPhotos.slice(0, visibleCount)
  const selectedPhoto =
    activeIndex !== null ? visiblePhotos[activeIndex] : null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (activeIndex !== null && !dialog.open) {
      dialog.showModal()
    }

    if (activeIndex === null && dialog.open) {
      dialog.close()
    }
  }, [activeIndex])

  function selectFilter(filter) {
    setActiveFilter(filter)
    setVisibleCount(9)
    setActiveIndex(null)
  }

  function changePhoto(direction) {
    if (visiblePhotos.length < 2) return

    setActiveIndex((index) => {
      if (index === null) return null

      return (
        index + direction + visiblePhotos.length
      ) % visiblePhotos.length
    })
  }

  function handleDialogKeyDown(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      changePhoto(1)
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      changePhoto(-1)
    }
  }

  function retryGallery() {
    setStatus('loading')
    setReloadKey((value) => value + 1)
  }

  return (
    <section
      id="gallery"
      className="ga-section"
      aria-labelledby="ga-title"
    >
      <div className="ga-container">
        <div className="ga-heading-top">
          <span className="ga-eyebrow">
            <span>03 /</span> THE GALLERY
          </span>

          <span className="ga-heading-meta">
            SOVIET BUSINESS / VISUAL STORIES
          </span>
        </div>

        <div className="ga-heading-grid">
          <h2 id="ga-title">
            Every detail
            <span>tells a story.</span>
          </h2>

          <p>
            Explore moments from our work, captured through
            genuine project photography.
          </p>
        </div>

        {status === 'loading' && (
          <div className="ga-loading" role="status">
            <div className="ga-skeleton" />
            <div className="ga-skeleton" />
            <div className="ga-skeleton" />
            <span className="ga-sr-only">
              Loading the gallery.
            </span>
          </div>
        )}

        {status === 'error' && (
          <div className="ga-message" role="alert">
            <h3>Our gallery is temporarily unavailable.</h3>
            <p>
              We couldn't retrieve the photographs.
              Please try again.
            </p>

            <button type="button" onClick={retryGallery}>
              Try again
              <GalleryArrow />
            </button>
          </div>
        )}

        {status === 'success' && (
          <>
            {photos.length === 0 ? (
              <div className="ga-message">
                <h3>Our visual portfolio is coming together.</h3>
                <p>
                  Published gallery photographs will appear
                  here when available.
                </p>
              </div>
            ) : (
              <>
                <div className="ga-filter-row">
                  <div
                    className="ga-filters"
                    role="group"
                    aria-label="Filter gallery by project"
                  >
                    {projectFilters.map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        className={
                          activeFilter === filter
                            ? 'ga-filter ga-filter-active'
                            : 'ga-filter'
                        }
                        aria-pressed={activeFilter === filter}
                        onClick={() => selectFilter(filter)}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>

                  <span className="ga-photo-count">
                    {filteredPhotos.length} PHOTOS
                  </span>
                </div>

                <div className="ga-grid">
                  {visiblePhotos.map((photo, index) => (
                    <button
                      className="ga-tile"
                      type="button"
                      key={`${photo.id}-${index}`}
                      onClick={() => setActiveIndex(index)}
                      aria-label={`Open ${photo.title}`}
                    >
                      <GalleryImage
                        key={photo.imageUrl}
                        photo={photo}
                      />

                      <span className="ga-tile-shade" />

                      <span className="ga-tile-number">
                        {String(index + 1).padStart(2, '0')}
                        {' / '}
                        {String(filteredPhotos.length).padStart(2, '0')}
                      </span>

                      <span className="ga-tile-content">
                        <span>
                          {photo.projectTitle || 'SOVIET BUSINESS'}
                        </span>

                        <strong>{photo.title}</strong>
                      </span>

                      <span className="ga-tile-expand" aria-hidden="true">
                        +
                      </span>
                    </button>
                  ))}
                </div>

                <div className="ga-bottom">
                  <span>
                    SHOWING {visiblePhotos.length} OF{' '}
                    {filteredPhotos.length} PHOTOS
                  </span>

                  {visibleCount < filteredPhotos.length && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleCount((count) => count + 9)
                      }
                    >
                      Load more photographs
                      <GalleryArrow />
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <dialog
        className="ga-lightbox"
        ref={dialogRef}
        aria-label="Gallery image viewer"
        onClose={() => setActiveIndex(null)}
        onKeyDown={handleDialogKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close()
          }
        }}
      >
        {selectedPhoto && (
          <div className="ga-lightbox-inner">
            <div className="ga-lightbox-toolbar">
              <span>
                {String(activeIndex + 1).padStart(2, '0')}
                {' / '}
                {String(visiblePhotos.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                className="ga-lightbox-close"
                aria-label="Close gallery viewer"
                onClick={() => dialogRef.current?.close()}
              >
                ×
              </button>
            </div>

            <div className="ga-lightbox-stage">
              <GalleryImage
                key={selectedPhoto.imageUrl}
                photo={selectedPhoto}
                loading="eager"
              />

              {visiblePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="ga-lightbox-arrow ga-previous"
                    aria-label="Previous photograph"
                    onClick={() => changePhoto(-1)}
                  >
                    <GalleryArrow direction="left" />
                  </button>

                  <button
                    type="button"
                    className="ga-lightbox-arrow ga-next"
                    aria-label="Next photograph"
                    onClick={() => changePhoto(1)}
                  >
                    <GalleryArrow />
                  </button>
                </>
              )}
            </div>

            <div className="ga-lightbox-caption">
              <div>
                <span>
                  {selectedPhoto.projectTitle || 'SOVIET BUSINESS'}
                </span>

                <h3>{selectedPhoto.title}</h3>

                {selectedPhoto.description && (
                  <p>{selectedPhoto.description}</p>
                )}
              </div>

              <span className="ga-lightbox-hint">
                USE ARROW KEYS TO NAVIGATE
              </span>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
