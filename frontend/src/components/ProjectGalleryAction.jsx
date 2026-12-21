import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
// import { useEffect, useRef, useState } from 'react'
// import { createPortal } from 'react-dom'
// import './ProjectGalleryAction.css'

// // The public Gallery API returns image_path, title, caption, alt_text and id.
// // Relative /uploads/gallery/... paths use the existing Vite/backend proxy.
// function imageSource(path) {
//   if (typeof path !== 'string' || !path.trim()) return ''
//   const value = path.trim()
//   if (/^https?:\/\//i.test(value)) return value
//   if (value.startsWith('/')) return value
//   return `/${value}`
// }

// export default function ProjectGalleryAction({
//   project,
//   projectSlug,
//   projectTitle,
//   className = '',
// }) {
//   // Supports the public project object's usual keys without requiring a new API.
//   const slugValue = projectSlug ?? project?.slug ?? project?.project_slug ?? ''
//   const titleValue = projectTitle ?? project?.title ?? project?.project_title ?? 'Project'
//   const slug = typeof slugValue === 'string' ? slugValue.trim() : ''
//   const title = typeof titleValue === 'string' ? titleValue : 'Project'

//   const [open, setOpen] = useState(false)
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')
//   const [images, setImages] = useState([])
//   const [index, setIndex] = useState(0)
//   const openButtonRef = useRef(null)
//   const closeButtonRef = useRef(null)
//   const dialogRef = useRef(null)

//   function openGallery() {
//     setImages([])
//     setIndex(0)
//     setError('')
//     setLoading(true)
//     setOpen(true)
//   }

//   function closeGallery() {
//     setOpen(false)
//     openButtonRef.current?.focus()
//   }

//   // Load only when the customer requests this specific project's images.
//   useEffect(() => {
//     if (!open || !slug) return undefined
//     const controller = new AbortController()

//     async function fetchGallery() {
//       try {
//         const response = await fetch(
//           `/api/gallery/projects/${encodeURIComponent(slug)}`,
//           { signal: controller.signal, cache: 'no-store' },
//         )
//         if (!response.ok) {
//           throw new Error(`Unable to load project gallery (HTTP ${response.status}).`)
//         }
//         const result = await response.json()
//         if (!result.success || !Array.isArray(result.images)) {
//           throw new Error('The project gallery returned an unexpected response.')
//         }
//         if (!controller.signal.aborted) {
//           setImages(result.images)
//           setLoading(false)
//         }
//       } catch (cause) {
//         if (!controller.signal.aborted) {
//           setError(cause.message || 'Unable to load this project gallery.')
//           setLoading(false)
//         }
//       }
//     }

//     fetchGallery()
//     return () => controller.abort()
//   }, [open, slug])

//   // Keep the underlying project popup open when this nested gallery is closed.
//   useEffect(() => {
//     if (!open) return undefined
//     const oldOverflow = document.body.style.overflow
//     document.body.style.overflow = 'hidden'
//     closeButtonRef.current?.focus()

//     function handleKeyDown(event) {
//       if (event.key === 'Escape') {
//         event.preventDefault()
//         event.stopPropagation()
//         setOpen(false)
//         openButtonRef.current?.focus()
//         return
//       }
//       if (event.key === 'ArrowRight' && images.length > 1) {
//         event.preventDefault()
//         event.stopPropagation()
//         setIndex((current) => (current + 1) % images.length)
//       }
//       if (event.key === 'ArrowLeft' && images.length > 1) {
//         event.preventDefault()
//         event.stopPropagation()
//         setIndex((current) => (current - 1 + images.length) % images.length)
//       }
//       if (event.key === 'Tab' && dialogRef.current) {
//         const focusables = Array.from(dialogRef.current.querySelectorAll(
//           'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
//         ))
//         if (!focusables.length) return
//         const first = focusables[0]
//         const last = focusables[focusables.length - 1]
//         if (event.shiftKey && document.activeElement === first) {
//           event.preventDefault()
//           last.focus()
//         } else if (!event.shiftKey && document.activeElement === last) {
//           event.preventDefault()
//           first.focus()
//         }
//       }
//     }

//     // Capture prevents Escape from also closing the underlying project popup.
//     document.addEventListener('keydown', handleKeyDown, true)
//     return () => {
//       document.body.style.overflow = oldOverflow
//       document.removeEventListener('keydown', handleKeyDown, true)
//     }
//   }, [open, images.length])

//   if (!slug) return null
//   const selected = images[index]
//   const selectedUrl = imageSource(selected?.image_path)

//   return (
//     <>
//       <button
//         ref={openButtonRef}
//         type="button"
//         className={`spg-open-button ${className}`.trim()}
//         onClick={openGallery}
//         aria-label={`View gallery images for ${title}`}
//       >
//         <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
//           <rect x="3" y="3" width="18" height="18" rx="2" />
//           <circle cx="8.5" cy="8.5" r="1.5" />
//           <path d="m21 15-5-5L5 21" />
//         </svg>
//         View project gallery
//         <span aria-hidden="true">↗</span>
//       </button>

//       {open && createPortal(
//         <div
//           className="spg-overlay"
//           onMouseDown={(event) => {
//             event.stopPropagation()
//             if (event.target === event.currentTarget) closeGallery()
//           }}
//           onClick={(event) => event.stopPropagation()}
//         >
//           <section
//             className="spg-dialog"
//             ref={dialogRef}
//             role="dialog"
//             aria-modal="true"
//             aria-label={`Gallery images for ${title}`}
//           >
//             <header className="spg-header">
//               <div className="spg-heading">
//                 <span className="spg-eyebrow">SOVIET BUSINESS / PROJECT GALLERY</span>
//                 <h2>{title}<span className="spg-heading-dot">.</span></h2>
//                 <p>More images from this project</p>
//               </div>
//               <button
//                 type="button"
//                 ref={closeButtonRef}
//                 className="spg-close"
//                 onClick={closeGallery}
//                 aria-label="Close project gallery"
//               >
//                 <span aria-hidden="true">×</span>
//               </button>
//             </header>

//             <div className="spg-content" aria-live="polite">
//               {loading ? (
//                 <div className="spg-message" role="status">Loading project gallery…</div>
//               ) : error ? (
//                 <div className="spg-message spg-error" role="alert">
//                   <p>{error}</p>
//                   <button type="button" className="spg-secondary" onClick={() => {
//                     setOpen(false)
//                     openButtonRef.current?.focus()
//                   }}>Close gallery</button>
//                 </div>
//               ) : images.length === 0 ? (
//                 <div className="spg-message">
//                   <p>No published gallery images are linked to this project yet.</p>
//                   <button type="button" className="spg-secondary" onClick={closeGallery}>Back to project</button>
//                 </div>
//               ) : (
//                 <>
//                   <div className="spg-stage">
//                     {selectedUrl ? (
//                       <img
//                         className="spg-main-image"
//                         src={selectedUrl}
//                         alt={selected.alt_text || selected.title || `${title} project image`}
//                       />
//                     ) : <div className="spg-message">Image unavailable</div>}
//                     {images.length > 1 && (
//                       <>
//                         <button
//                           className="spg-arrow spg-arrow-prev"
//                           type="button"
//                           onClick={() => setIndex((value) => (value - 1 + images.length) % images.length)}
//                           aria-label="Previous project image"
//                         >‹</button>
//                         <button
//                           className="spg-arrow spg-arrow-next"
//                           type="button"
//                           onClick={() => setIndex((value) => (value + 1) % images.length)}
//                           aria-label="Next project image"
//                         >›</button>
//                       </>
//                     )}
//                   </div>
//                   <div className="spg-image-information">
//                     <div>
//                       <strong>{selected.title || title}</strong>
//                       {selected.caption && <p>{selected.caption}</p>}
//                     </div>
//                     <span className="spg-count">{index + 1} / {images.length}</span>
//                   </div>
//                   {images.length > 1 && (
//                     <div className="spg-thumbs" role="group" aria-label="Choose project gallery image">
//                       {images.map((item, imageIndex) => (
//                         <button
//                           key={item.id ?? imageIndex}
//                           type="button"
//                           className={`spg-thumb ${index === imageIndex ? 'spg-thumb-active' : ''}`}
//                           onClick={() => setIndex(imageIndex)}
//                           aria-label={`View image ${imageIndex + 1}: ${item.title || title}`}
//                           aria-pressed={index === imageIndex}
//                         >
//                           <img src={imageSource(item.image_path)} alt="" loading="lazy" />
//                         </button>
//                       ))}
//                     </div>
//                   )}
//                 </>
//               )}
//             </div>
//             <footer className="spg-footer">
//               <span>CURATED PROJECT PHOTOGRAPHY</span>
//               <button type="button" onClick={closeGallery}>← Back to project</button>
//             </footer>
//           </section>
//         </div>,
//         document.body,
//       )}
//     </>
//   )
// }
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './ProjectGalleryAction.css'

// The public Gallery API returns image_path, title, caption, alt_text and id.
// Relative /uploads/gallery/... paths use the existing Vite/backend proxy.
function imageSource(path) {
  if (typeof path !== 'string' || !path.trim()) return ''
  const value = path.trim()
  if (/^https?:\/\//i.test(value)) return value
  if (value.startsWith('/')) return value
  return `/${value}`
}

export default function ProjectGalleryAction({
  project,
  projectSlug,
  projectTitle,
  className = '',
}) {
  // Supports the public project object's usual keys without requiring a new API.
  const slugValue = projectSlug ?? project?.slug ?? project?.project_slug ?? ''
  const titleValue = projectTitle ?? project?.title ?? project?.project_title ?? 'Project'
  const slug = typeof slugValue === 'string' ? slugValue.trim() : ''
  const title = typeof titleValue === 'string' ? titleValue : 'Project'

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [index, setIndex] = useState(0)
  const openButtonRef = useRef(null)
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)
  const nativeDialogRef = useRef(null)

  function openGallery() {
    setImages([])
    setIndex(0)
    setError('')
    setLoading(true)
    setOpen(true)
  }

  function closeGallery() {
    if (nativeDialogRef.current?.open) nativeDialogRef.current.close()
    setOpen(false)
    openButtonRef.current?.focus()
  }

  // Load only when the customer requests this specific project's images.
  useEffect(() => {
    if (!open || !slug) return undefined
    const controller = new AbortController()

    async function fetchGallery() {
      try {
        const response = await apiFetch(
          `/api/gallery/projects/${encodeURIComponent(slug)}`,
          { signal: controller.signal, cache: 'no-store' },
        )
        if (!response.ok) {
          throw new Error(`Unable to load project gallery (HTTP ${response.status}).`)
        }
        const result = await response.json()
        if (!result.success || !Array.isArray(result.images)) {
          throw new Error('The project gallery returned an unexpected response.')
        }
        if (!controller.signal.aborted) {
          setImages(result.images)
          setLoading(false)
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause.message || 'Unable to load this project gallery.')
          setLoading(false)
        }
      }
    }

    fetchGallery()
    return () => controller.abort()
  }, [open, slug])

  // A native modal is required here: the project preview itself uses
  // showModal(), which sits in the browser top layer above regular overlays.
  // Our own showModal() therefore appears above it without closing it.
  useEffect(() => {
    if (!open) return undefined
    const modal = nativeDialogRef.current
    if (modal && !modal.open) modal.showModal()
    return () => {
      if (modal?.open) modal.close()
    }
  }, [open])

  // Keep the underlying project popup open when this gallery is closed.
  useEffect(() => {
    if (!open) return undefined
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeGallery()
        return
      }
      if (event.key === 'ArrowRight' && images.length > 1) {
        event.preventDefault()
        event.stopPropagation()
        setIndex((current) => (current + 1) % images.length)
      }
      if (event.key === 'ArrowLeft' && images.length > 1) {
        event.preventDefault()
        event.stopPropagation()
        setIndex((current) => (current - 1 + images.length) % images.length)
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ))
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    // Capture prevents Escape from also closing the underlying project popup.
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.body.style.overflow = oldOverflow
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [open, images.length])

  if (!slug) return null
  const selected = images[index]
  const selectedUrl = uploadUrl(imageSource(selected?.image_path))

  return (
    <>
      <button
        ref={openButtonRef}
        type="button"
        className={`spg-open-button ${className}`.trim()}
        onClick={openGallery}
        aria-label={`View gallery images for ${title}`}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
        View project gallery
        <span aria-hidden="true">↗</span>
      </button>

      {open && createPortal(
        <dialog
          ref={nativeDialogRef}
          className="spg-overlay"
          aria-label={`Gallery images for ${title}`}
          onCancel={(event) => {
            event.preventDefault()
            closeGallery()
          }}
          onMouseDown={(event) => {
            event.stopPropagation()
            if (event.target === event.currentTarget) closeGallery()
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <section
            className="spg-dialog"
            ref={dialogRef}
          >
            <header className="spg-header">
              <div className="spg-heading">
                <span className="spg-eyebrow">SOVIET BUSINESS / PROJECT GALLERY</span>
                <h2>{title}<span className="spg-heading-dot">.</span></h2>
                <p>More images from this project</p>
              </div>
              <button
                type="button"
                ref={closeButtonRef}
                className="spg-close"
                onClick={closeGallery}
                aria-label="Close project gallery"
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>

            <div className="spg-content" aria-live="polite">
              {loading ? (
                <div className="spg-message" role="status">Loading project gallery…</div>
              ) : error ? (
                <div className="spg-message spg-error" role="alert">
                  <p>{error}</p>
                  <button type="button" className="spg-secondary" onClick={() => {
                    closeGallery()
                  }}>Close gallery</button>
                </div>
              ) : images.length === 0 ? (
                <div className="spg-message">
                  <p>No published gallery images are linked to this project yet.</p>
                  <button type="button" className="spg-secondary" onClick={closeGallery}>Back to project</button>
                </div>
              ) : (
                <>
                  <div className="spg-stage">
                    {selectedUrl ? (
                      <img
                        className="spg-main-image"
                        src={selectedUrl}
                        alt={selected.alt_text || selected.title || `${title} project image`}
                      />
                    ) : <div className="spg-message">Image unavailable</div>}
                    {images.length > 1 && (
                      <>
                        <button
                          className="spg-arrow spg-arrow-prev"
                          type="button"
                          onClick={() => setIndex((value) => (value - 1 + images.length) % images.length)}
                          aria-label="Previous project image"
                        >‹</button>
                        <button
                          className="spg-arrow spg-arrow-next"
                          type="button"
                          onClick={() => setIndex((value) => (value + 1) % images.length)}
                          aria-label="Next project image"
                        >›</button>
                      </>
                    )}
                  </div>
                  <div className="spg-image-information">
                    <div>
                      <strong>{selected.title || title}</strong>
                      {selected.caption && <p>{selected.caption}</p>}
                    </div>
                    <span className="spg-count">{index + 1} / {images.length}</span>
                  </div>
                  {images.length > 1 && (
                    <div className="spg-thumbs" role="group" aria-label="Choose project gallery image">
                      {images.map((item, imageIndex) => (
                        <button
                          key={item.id ?? imageIndex}
                          type="button"
                          className={`spg-thumb ${index === imageIndex ? 'spg-thumb-active' : ''}`}
                          onClick={() => setIndex(imageIndex)}
                          aria-label={`View image ${imageIndex + 1}: ${item.title || title}`}
                          aria-pressed={index === imageIndex}
                        >
                          <img src={uploadUrl(imageSource(item.image_path))} alt="" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <footer className="spg-footer">
              <span>CURATED PROJECT PHOTOGRAPHY</span>
              <button type="button" onClick={closeGallery}>← Back to project</button>
            </footer>
          </section>
        </dialog>,
        document.body,
      )}
    </>
  )
}
