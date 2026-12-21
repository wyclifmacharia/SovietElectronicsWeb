import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
// import { useEffect, useRef, useState } from 'react'
// import './GalleryEditModal.css'

// function imageSrc(path) {
//   if (typeof path !== 'string') return ''
//   if (path.startsWith('/uploads/')) return path
//   if (path.startsWith('uploads/')) return `/${path}`
//   if (/^https?:\/\//i.test(path)) return path
//   return ''
// }

// export default function GalleryEditModal({ image, token, onClose, onSaved, onLogout }) {
//   const dialogRef = useRef(null)
//   const [title, setTitle] = useState(image.title ?? '')
//   const [caption, setCaption] = useState(image.caption ?? '')
//   const [altText, setAltText] = useState(image.alt_text ?? '')
//   const [projectId, setProjectId] = useState(image.project_id == null ? '' : String(image.project_id))
//   const [displayOrder, setDisplayOrder] = useState(String(image.display_order ?? 0))
//   const [projects, setProjects] = useState([])
//   const [projectsLoading, setProjectsLoading] = useState(Boolean(token))
//   const [projectsError, setProjectsError] = useState('')
//   const [submitting, setSubmitting] = useState(false)
//   const [error, setError] = useState('')

//   useEffect(() => {
//     const dialog = dialogRef.current
//     const previous = document.body.style.overflow
//     if (dialog && !dialog.open) dialog.showModal()
//     document.body.style.overflow = 'hidden'
//     return () => {
//       document.body.style.overflow = previous
//       // Do not call dialog.close() during cleanup: React Strict Mode replays effects.
//     }
//   }, [])

//   useEffect(() => {
//     const controller = new AbortController()

//     async function loadProjects() {
//       try {
//         const response = await fetch('/api/admin/projects', {
//           signal: controller.signal,
//           cache: 'no-store',
//           headers: {
//             Accept: 'application/json',
//             Authorization: `Bearer ${token}`,
//           },
//         })
//         if (response.status === 401 || response.status === 403) {
//           if (!controller.signal.aborted) onLogout?.()
//           return
//         }
//         const payload = await response.json().catch(() => null)
//         if (!response.ok || payload?.success !== true || !Array.isArray(payload.projects)) {
//           throw new Error(payload?.message || 'Unable to retrieve projects')
//         }
//         if (!controller.signal.aborted) setProjects(payload.projects)
//       } catch (cause) {
//         if (!controller.signal.aborted) setProjectsError(cause.message || 'Unable to retrieve projects')
//       } finally {
//         if (!controller.signal.aborted) setProjectsLoading(false)
//       }
//     }

//     if (token) loadProjects()
//     return () => controller.abort()
//   }, [token, onLogout])

//   const existingProjectId = image.project_id == null ? '' : String(image.project_id)
//   const originalProjectMissing = existingProjectId && !projects.some((project) => String(project.id) === existingProjectId)
//   const src = imageSrc(image.image_path)

//   function close() {
//     if (!submitting) onClose?.()
//   }

//   async function save(event) {
//     event.preventDefault()
//     if (submitting) return
//     setError('')

//     const normalizedTitle = title.trim()
//     const normalizedCaption = caption.trim()
//     const normalizedAlt = altText.trim()
//     const parsedOrder = Number(displayOrder)

//     if (!normalizedTitle || normalizedTitle.length > 200) {
//       return setError('Title is required and must contain 200 characters or fewer.')
//     }
//     if (normalizedCaption.length > 1000) return setError('Caption must contain 1000 characters or fewer.')
//     if (normalizedAlt.length > 255) return setError('Alternative text must contain 255 characters or fewer.')
//     if (!Number.isSafeInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 2147483647 || !String(displayOrder).trim()) {
//       return setError('Display order must be a non-negative whole number.')
//     }
//     if (!token) return setError('Administrator session is missing. Please sign in again.')
//     if (projectId && !/^\d+$/.test(projectId)) return setError('Please select a valid project.')

//     setSubmitting(true)
//     try {
//       const response = await fetch(`/api/admin/gallery/${image.id}`, {
//         method: 'PUT',
//         headers: {
//           Accept: 'application/json',
//           'Content-Type': 'application/json',
//           Authorization: `Bearer ${token}`,
//         },
//         body: JSON.stringify({
//           projectId: projectId === '' ? null : Number(projectId),
//           title: normalizedTitle,
//           caption: normalizedCaption,
//           altText: normalizedAlt,
//           displayOrder: parsedOrder,
//         }),
//       })
//       if (response.status === 401 || response.status === 403) {
//         onLogout?.()
//         return
//       }
//       const payload = await response.json().catch(() => null)
//       if (!response.ok || payload?.success !== true || !payload.image) {
//         throw new Error(payload?.message || `Unable to update gallery details (HTTP ${response.status}).`)
//       }
//       onSaved?.(payload.image)
//       onClose?.()
//     } catch (cause) {
//       setError(cause.message || 'Unable to save changes. Please try again.')
//     } finally {
//       setSubmitting(false)
//     }
//   }

//   return (
//     <dialog
//       ref={dialogRef}
//       className="agm-dialog"
//       aria-labelledby="agm-title"
//       onCancel={(event) => { event.preventDefault(); close() }}
//       onClick={(event) => { if (event.target === event.currentTarget) close() }}
//     >
//       <div className="agm-shell">
//         <header className="agm-header">
//           <div>
//             <span className="agm-eyebrow">SOVIET BUSINESS / MEDIA OPERATIONS</span>
//             <h2 id="agm-title">Edit gallery details</h2>
//             <p>Update the image information and project association without replacing the file.</p>
//           </div>
//           <button type="button" className="agm-close" aria-label="Close editor" onClick={close} disabled={submitting}>×</button>
//         </header>
//         <form onSubmit={save} noValidate>
//           {error && <div className="agm-error" role="alert">{error}</div>}
//           <div className="agm-body">
//             <section className="agm-preview" aria-label="Existing gallery image">
//               <span className="agm-eyebrow">GALLERY IMAGE #{image.id}</span>
//               <div className="agm-picture">
//                 {src ? <img src={src} alt={image.alt_text || image.title || 'Current gallery image'} /> : (
//                   <div className="agm-picture-empty">S.<small>IMAGE UNAVAILABLE</small></div>
//                 )}
//               </div>
//               <p>This edit changes metadata only. Use <strong>Replace image</strong> on the gallery card to upload a new file.</p>
//               <div className="agm-current-flags">
//                 <span>{image.is_active === true || image.is_active === 1 ? 'Enabled' : 'Hidden'}</span>
//                 <span>{image.is_featured === true || image.is_featured === 1 ? 'Featured' : 'Standard'}</span>
//               </div>
//               <p>Publication and featured settings are managed separately in the next phase.</p>
//             </section>
//             <section className="agm-fields" aria-labelledby="agm-details-heading">
//               <span className="agm-eyebrow">IMAGE METADATA</span>
//               <h3 id="agm-details-heading">Describe and organize</h3>
//               <label className="agm-field">
//                 <span>Image title <strong>*</strong></span>
//                 <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required disabled={submitting} />
//               </label>
//               <label className="agm-field">
//                 <span>Caption</span>
//                 <textarea rows={3} value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} disabled={submitting} />
//               </label>
//               <label className="agm-field">
//                 <span>Alternative text</span>
//                 <input type="text" value={altText} onChange={(event) => setAltText(event.target.value)} maxLength={255} disabled={submitting} placeholder="Describe the image for screen readers" />
//               </label>
//               <label className="agm-field">
//                 <span>Associated project (optional)</span>
//                 <select value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={submitting || projectsLoading}>
//                   <option value="">Standalone image (no project)</option>
//                   {originalProjectMissing && (
//                     <option value={existingProjectId}>
//                       Current project #{existingProjectId} ({image.project_title || 'not in project list'})
//                     </option>
//                   )}
//                   {projects.map((project) => (
//                     <option key={project.id} value={String(project.id)}>
//                       {project.title} (ID: {project.id})
//                     </option>
//                   ))}
//                 </select>
//                 {projectsLoading && <small>Loading registered projects...</small>}
//                 {!projectsLoading && projectsError && <small className="agm-field-error">Project list unavailable: {projectsError}. Existing project association is preserved unless changed.</small>}
//               </label>
//               <label className="agm-field agm-order">
//                 <span>Display order</span>
//                 <input type="number" min="0" max="2147483647" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} disabled={submitting} required />
//               </label>
//             </section>
//           </div>
//           <footer className="agm-footer">
//             <span>Gallery ID: {image.id} · Visibility and featured flags will not change.</span>
//             <div className="agm-actions">
//               <button type="button" className="agm-cancel" onClick={close} disabled={submitting}>Cancel</button>
//               <button type="submit" className="agm-save" disabled={submitting || !title.trim()}>
//                 {submitting ? 'Saving changes...' : 'Save details ↗'}
//               </button>
//             </div>
//           </footer>
//         </form>
//       </div>
//     </dialog>
//   )
// }
import { useEffect, useRef, useState } from 'react'
import './GalleryEditModal.css'

function imageSrc(path) {
  if (typeof path !== 'string') return ''
  if (path.startsWith('/uploads/')) return path
  if (path.startsWith('uploads/')) return `/${path}`
  if (/^https?:\/\//i.test(path)) return path
  return ''
}

export default function GalleryEditModal({ image, token, onClose, onSaved, onLogout }) {
  const dialogRef = useRef(null)
  const [title, setTitle] = useState(image.title ?? '')
  const [caption, setCaption] = useState(image.caption ?? '')
  const [altText, setAltText] = useState(image.alt_text ?? '')
  const [projectId, setProjectId] = useState(image.project_id == null ? '' : String(image.project_id))
  const [displayOrder, setDisplayOrder] = useState(String(image.display_order ?? 0))
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(Boolean(token))
  const [projectsError, setProjectsError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    const previous = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
      // Do not call dialog.close() during cleanup: React Strict Mode replays effects.
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadProjects() {
      try {
        const response = await apiFetch('/api/admin/projects', {
          signal: controller.signal,
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
        if (response.status === 401 || response.status === 403) {
          if (!controller.signal.aborted) onLogout?.()
          return
        }
        const payload = await response.json().catch(() => null)
        if (!response.ok || payload?.success !== true || !Array.isArray(payload.projects)) {
          throw new Error(payload?.message || 'Unable to retrieve projects')
        }
        if (!controller.signal.aborted) setProjects(payload.projects)
      } catch (cause) {
        if (!controller.signal.aborted) setProjectsError(cause.message || 'Unable to retrieve projects')
      } finally {
        if (!controller.signal.aborted) setProjectsLoading(false)
      }
    }

    if (token) loadProjects()
    return () => controller.abort()
  }, [token, onLogout])

  const existingProjectId = image.project_id == null ? '' : String(image.project_id)
  const originalProjectMissing = existingProjectId && !projects.some((project) => String(project.id) === existingProjectId)
  const src = imageSrc(image.image_path)

  function close() {
    if (!submitting) onClose?.()
  }

  async function save(event) {
    event.preventDefault()
    if (submitting) return
    setError('')

    const normalizedTitle = title.trim()
    const normalizedCaption = caption.trim()
    const normalizedAlt = altText.trim()
    const parsedOrder = Number(displayOrder)

    if (!normalizedTitle || normalizedTitle.length > 200) {
      return setError('Title is required and must contain 200 characters or fewer.')
    }
    if (normalizedCaption.length > 1000) return setError('Caption must contain 1000 characters or fewer.')
    if (normalizedAlt.length > 255) return setError('Alternative text must contain 255 characters or fewer.')
    if (!Number.isSafeInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 2147483647 || !String(displayOrder).trim()) {
      return setError('Display order must be a non-negative whole number.')
    }
    if (!token) return setError('Administrator session is missing. Please sign in again.')
    if (projectId && !/^\d+$/.test(projectId)) return setError('Please select a valid project.')

    setSubmitting(true)
    try {
      const response = await apiFetch(`/api/admin/gallery/${image.id}`, {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: projectId === '' ? null : Number(projectId),
          title: normalizedTitle,
          caption: normalizedCaption,
          altText: normalizedAlt,
          displayOrder: parsedOrder,
        }),
      })
      if (response.status === 401 || response.status === 403) {
        onLogout?.()
        return
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.success !== true || !payload.image) {
        throw new Error(payload?.message || `Unable to update gallery details (HTTP ${response.status}).`)
      }
      onSaved?.(payload.image)
      onClose?.()
    } catch (cause) {
      setError(cause.message || 'Unable to save changes. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="agm-dialog"
      aria-labelledby="agm-title"
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="agm-shell">
        <header className="agm-header">
          <div>
            <span className="agm-eyebrow">SOVIET BUSINESS / MEDIA OPERATIONS</span>
            <h2 id="agm-title">Edit gallery details</h2>
            <p>Update the image information and project association without replacing the file.</p>
          </div>
          <button type="button" className="agm-close" aria-label="Close editor" onClick={close} disabled={submitting}>×</button>
        </header>
        <form onSubmit={save} noValidate>
          {error && <div className="agm-error" role="alert">{error}</div>}
          <div className="agm-body">
            <section className="agm-preview" aria-label="Existing gallery image">
              <span className="agm-eyebrow">GALLERY IMAGE #{image.id}</span>
              <div className="agm-picture">
                {src ? <img src={uploadUrl(src)} alt={image.alt_text || image.title || 'Current gallery image'} /> : (
                  <div className="agm-picture-empty">S.<small>IMAGE UNAVAILABLE</small></div>
                )}
              </div>
              <p>This edit changes metadata only. Use <strong>Replace image</strong> on the gallery card to upload a new file.</p>
              <div className="agm-current-flags">
                <span>{image.is_active === true || image.is_active === 1 ? 'Enabled' : 'Hidden'}</span>
                <span>{image.is_featured === true || image.is_featured === 1 ? 'Featured' : 'Standard'}</span>
              </div>
              <p>Use Controls on the gallery card to manage publication and featured settings.</p>
            </section>
            <section className="agm-fields" aria-labelledby="agm-details-heading">
              <span className="agm-eyebrow">IMAGE METADATA</span>
              <h3 id="agm-details-heading">Describe and organize</h3>
              <label className="agm-field">
                <span>Image title <strong>*</strong></span>
                <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required disabled={submitting} />
              </label>
              <label className="agm-field">
                <span>Caption</span>
                <textarea rows={3} value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} disabled={submitting} />
              </label>
              <label className="agm-field">
                <span>Alternative text</span>
                <input type="text" value={altText} onChange={(event) => setAltText(event.target.value)} maxLength={255} disabled={submitting} placeholder="Describe the image for screen readers" />
              </label>
              <label className="agm-field">
                <span>Associated project (optional)</span>
                <select value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={submitting || projectsLoading}>
                  <option value="">Standalone image (no project)</option>
                  {originalProjectMissing && (
                    <option value={existingProjectId}>
                      Current project #{existingProjectId} ({image.project_title || 'not in project list'})
                    </option>
                  )}
                  {projects.map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.title} (ID: {project.id})
                    </option>
                  ))}
                </select>
                {projectsLoading && <small>Loading registered projects...</small>}
                {!projectsLoading && projectsError && <small className="agm-field-error">Project list unavailable: {projectsError}. Existing project association is preserved unless changed.</small>}
              </label>
              <label className="agm-field agm-order">
                <span>Display order</span>
                <input type="number" min="0" max="2147483647" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} disabled={submitting} required />
              </label>
            </section>
          </div>
          <footer className="agm-footer">
            <span>Gallery ID: {image.id} · Visibility and featured flags will not change.</span>
            <div className="agm-actions">
              <button type="button" className="agm-cancel" onClick={close} disabled={submitting}>Cancel</button>
              <button type="submit" className="agm-save" disabled={submitting || !title.trim()}>
                {submitting ? 'Saving changes...' : 'Save details ↗'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
