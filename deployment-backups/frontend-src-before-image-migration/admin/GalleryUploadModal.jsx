import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './GalleryUploadModal.css'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSION = /\.(jpe?g|png|webp)$/i

function fileDescription(file) {
  if (!file) return ''
  const mb = (file.size / (1024 * 1024)).toFixed(2)
  return `${file.name} · ${mb} MB`
}

export default function GalleryUploadModal({ token, onClose, onUploaded, onLogout }) {
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const objectUrlRef = useRef('')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [altText, setAltText] = useState('')
  const [projectId, setProjectId] = useState('')
  const [isActive, setIsActive] = useState(false)
  const [isFeatured, setIsFeatured] = useState(false)
  const [displayOrder, setDisplayOrder] = useState('0')
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(Boolean(token))
  const [projectsError, setProjectsError] = useState(token ? '' : 'Administrator session is missing')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      // Do not call dialog.close() in cleanup: React Strict Mode runs effects twice.
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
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
        if (!controller.signal.aborted) {
          setProjects(payload.projects)
          setProjectsError('')
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setProjectsError(cause.message || 'Unable to retrieve projects')
        }
      } finally {
        if (!controller.signal.aborted) setProjectsLoading(false)
      }
    }

    if (token) loadProjects()

    return () => controller.abort()
  }, [token, onLogout])

  function chooseFile(event) {
    const selected = event.target.files?.[0] ?? null
    setError('')
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
    setPreviewUrl('')
    if (!selected) {
      setFile(null)
      return
    }
    if (!ACCEPTED_TYPES.has(selected.type) || !ACCEPTED_EXTENSION.test(selected.name)) {
      setFile(null)
      event.target.value = ''
      setError('Choose a JPEG, PNG, or WebP image file.')
      return
    }
    if (selected.size === 0) {
      setFile(null)
      event.target.value = ''
      setError('Choose a non-empty image file.')
      return
    }
    objectUrlRef.current = URL.createObjectURL(selected)
    setPreviewUrl(objectUrlRef.current)
    setFile(selected)
    if (!title.trim()) {
      setTitle(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 200))
    }
  }

  function close() {
    if (!submitting) onClose?.()
  }

  async function upload(event) {
    event.preventDefault()
    if (submitting) return
    setError('')

    const normalizedTitle = title.trim()
    const normalizedCaption = caption.trim()
    const normalizedAlt = altText.trim()
    const parsedOrder = Number(displayOrder)

    if (!file) return setError('Select an image before uploading.')
    if (!normalizedTitle || normalizedTitle.length > 200) {
      return setError('Title is required and must be 200 characters or fewer.')
    }
    if (normalizedCaption.length > 1000) return setError('Caption must be 1000 characters or fewer.')
    if (normalizedAlt.length > 255) return setError('Alternative text must be 255 characters or fewer.')
    if (!Number.isSafeInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 2147483647) {
      return setError('Display order must be a non-negative whole number.')
    }
    if (!token) return setError('Administrator session is missing. Please sign in again.')

    const body = new FormData()
    body.append('image', file)
    body.append('title', normalizedTitle)
    body.append('caption', normalizedCaption)
    body.append('altText', normalizedAlt)
    body.append('projectId', projectId)
    body.append('displayOrder', String(parsedOrder))
    body.append('isActive', String(isActive))
    body.append('isFeatured', String(isFeatured))

    setSubmitting(true)
    try {
      const response = await apiFetch('/api/admin/gallery', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      })
      if (response.status === 401 || response.status === 403) {
        onLogout?.()
        return
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.success !== true || !payload.image) {
        throw new Error(
          payload?.message ||
            (response.status === 413
              ? 'Image exceeds the server upload size limit.'
              : `Upload failed (HTTP ${response.status}).`)
        )
      }
      onUploaded?.(payload.image)
      onClose?.()
    } catch (cause) {
      setError(cause.message || 'Unable to upload image. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="agu-dialog"
      aria-labelledby="agu-title"
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="agu-shell">
        <header className="agu-heading">
          <div>
            <span className="agu-eyebrow">SOVIET BUSINESS / MEDIA OPERATIONS</span>
            <h2 id="agu-title">Upload gallery image</h2>
            <p>Add an image to your business gallery and choose how it appears on the public site.</p>
          </div>
          <button type="button" className="agu-close" onClick={close} disabled={submitting} aria-label="Close upload window">×</button>
        </header>

        <form onSubmit={upload} noValidate>
          {error && <div className="agu-error" role="alert">{error}</div>}

          <div className="agu-layout">
            <section className="agu-preview-column" aria-labelledby="agu-preview-heading">
              <div className="agu-section-label">01 / IMAGE FILE</div>
              <h3 id="agu-preview-heading">Choose an image</h3>
              <div className="agu-image-frame">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview of selected gallery upload" />
                ) : (
                  <div className="agu-image-empty">
                    <span aria-hidden="true">S.</span>
                    <p>Selected image preview</p>
                  </div>
                )}
              </div>
              <label className="agu-file-field" htmlFor="agu-file-input">
                <span>Gallery image <strong>*</strong></span>
                <input
                  id="agu-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={chooseFile}
                  disabled={submitting}
                  required
                />
              </label>
              <p className="agu-file-help">
                JPEG, PNG, or WebP. File contents and upload limits are validated by the backend.
              </p>
              {file && <p className="agu-file-selected">{fileDescription(file)}</p>}
            </section>

            <section className="agu-details-column" aria-labelledby="agu-details-heading">
              <div className="agu-section-label">02 / IMAGE DETAILS</div>
              <h3 id="agu-details-heading">Describe and organize</h3>
              <div className="agu-form-grid">
                <label className="agu-field agu-wide">
                  <span>Title <strong>*</strong></span>
                  <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder="e.g. Electrical installation completed" disabled={submitting} required />
                </label>
                <label className="agu-field agu-wide">
                  <span>Caption</span>
                  <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={3} placeholder="A short description of the work shown" disabled={submitting} />
                </label>
                <label className="agu-field agu-wide">
                  <span>Alternative text</span>
                  <input value={altText} onChange={(event) => setAltText(event.target.value)} maxLength={255} placeholder="Describe the image for screen readers" disabled={submitting} />
                </label>
                <label className="agu-field agu-wide">
                  <span>Link to project (optional)</span>
                  <select value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={submitting || projectsLoading}>
                    <option value="">Standalone gallery image</option>
                    {projects.map((project) => (
                      <option key={project.id} value={String(project.id)}>
                        {project.title} (ID: {project.id})
                      </option>
                    ))}
                  </select>
                  {projectsLoading && <small>Loading registered projects...</small>}
                  {!projectsLoading && projectsError && (
                    <small className="agu-field-error">Project list unavailable: {projectsError}. Standalone uploads still work.</small>
                  )}
                </label>
                <label className="agu-field">
                  <span>Display order</span>
                  <input type="number" min="0" max="2147483647" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} disabled={submitting} />
                </label>
              </div>
              <div className="agu-section-label agu-publishing-label">03 / PUBLICATION</div>
              <div className="agu-switches">
                <label className="agu-switch-row">
                  <span><strong>Publish immediately</strong><small>Leave off to review the image before it appears publicly.</small></span>
                  <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} disabled={submitting} />
                </label>
                <label className="agu-switch-row">
                  <span><strong>Featured image</strong><small>Eligible for the featured gallery when published.</small></span>
                  <input type="checkbox" checked={isFeatured} onChange={(event) => setIsFeatured(event.target.checked)} disabled={submitting} />
                </label>
              </div>
              <p className="agu-eligibility-note">A linked image is public only if the image, its project, and the project's category are all active.</p>
            </section>
          </div>

          <footer className="agu-footer">
            <span>New images start hidden unless you choose to publish.</span>
            <div className="agu-footer-actions">
              <button type="button" className="agu-cancel" onClick={close} disabled={submitting}>Cancel</button>
              <button type="submit" className="agu-submit" disabled={submitting || !file || !title.trim()}>
                {submitting ? 'Uploading image...' : 'Upload image ↗'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
