import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './ProjectCoverModal.css'

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function formattedSize(bytes) {
  if (!Number.isFinite(bytes)) return '--'
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function ProjectCoverModal({
  project,
  token,
  onClose,
  onUnauthorized,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const objectUrlRef = useRef('')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [currentPath, setCurrentPath] = useState(project.cover_image_path || '')
  const [currentImageBroken, setCurrentImageBroken] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    const previousOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      // Do not call dialog.close() here; React Strict Mode replays effects.
    }
  }, [])

  useEffect(() => () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
  }, [])

  function replaceSelectedFile(nextFile) {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
    if (!nextFile) {
      setFile(null)
      setPreviewUrl('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    const url = URL.createObjectURL(nextFile)
    objectUrlRef.current = url
    setFile(nextFile)
    setPreviewUrl(url)
  }

  function chooseFile(event) {
    const nextFile = event.target.files?.[0] || null
    setError('')
    setSuccess('')
    if (!nextFile) {
      replaceSelectedFile(null)
      return
    }
    if (!IMAGE_TYPES.has(nextFile.type)) {
      replaceSelectedFile(null)
      setError('Select a JPG, PNG or WebP image. Other formats are not supported by this editor.')
      return
    }
    if (!nextFile.size) {
      replaceSelectedFile(null)
      setError('The selected image is empty. Choose another file.')
      return
    }
    replaceSelectedFile(nextFile)
  }

  function requestClose() {
    if (!saving) onClose()
  }

  async function upload(event) {
    event.preventDefault()
    if (saving) return
    if (!file) {
      setError('Choose a new project cover image before uploading.')
      return
    }

    const formData = new FormData()
    formData.append('image', file)
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await apiFetch(`/api/admin/projects/${project.id}/cover-image`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        // Do not set Content-Type manually: the browser supplies the multipart boundary.
        body: formData,
      })
      const result = await response.json().catch(() => null)

      if (response.status === 401 || response.status === 403) {
        onUnauthorized()
        return
      }
      if (!response.ok || result?.success !== true) {
        throw new Error(result?.message || `Could not upload the cover image (HTTP ${response.status}).`)
      }

      const nextPath = result.project?.cover_image_path
      if (typeof nextPath === 'string' && nextPath) {
        setCurrentPath(nextPath)
        setCurrentImageBroken(false)
      }
      replaceSelectedFile(null)
      const message = result.message || 'Project cover image saved successfully.'
      setSuccess(message)
      // The parent refreshes the list, retaining the current modal and image preview.
      onSaved(message)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload the cover image.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="pcm-dialog"
      aria-labelledby="pcm-heading"
      aria-describedby="pcm-summary"
      onCancel={(event) => { event.preventDefault(); requestClose() }}
    >
      <div className="pcm-modal">
        <header className="pcm-header">
          <div>
            <span className="pcm-eyebrow">SOVIET BUSINESS / PORTFOLIO MEDIA</span>
            <h2 id="pcm-heading">Project cover image<span>.</span></h2>
            <p id="pcm-summary">Upload a new cover or replace the current image without changing project details.</p>
          </div>
          <button type="button" className="pcm-close" aria-label="Close cover image editor" onClick={requestClose} disabled={saving}>×</button>
        </header>

        <div className="pcm-identity">
          <div>
            <span>SELECTED PROJECT</span>
            <strong>{project.title}</strong>
            <small>Project ID: {project.id} · Category ID: {project.category_id}</small>
          </div>
          <span className="pcm-slug">/{project.slug}</span>
        </div>

        <form onSubmit={upload}>
          <div className="pcm-body">
            {error && <div className="pcm-alert pcm-alert-error" role="alert">{error}</div>}
            {success && <div className="pcm-alert pcm-alert-success" role="status">{success}</div>}

            <div className="pcm-compare">
              <section className="pcm-preview-card" aria-label="Current project cover">
                <div className="pcm-preview-label">01 / CURRENT COVER</div>
                <div className="pcm-preview-window">
                  {currentPath && !currentImageBroken ? (
                    <img src={uploadUrl(currentPath)} alt={`Current cover for ${project.title}`} onError={() => setCurrentImageBroken(true)} />
                  ) : (
                    <div className="pcm-placeholder">
                      <span aria-hidden="true">S.</span>
                      <strong>No cover image</strong>
                      <small>Your project has no visible cover yet.</small>
                    </div>
                  )}
                </div>
                <p>{currentPath && !currentImageBroken ? 'Currently saved on the server' : 'Upload a cover to complete your project presentation.'}</p>
              </section>
              <section className="pcm-preview-card pcm-preview-new" aria-label="Selected replacement cover">
                <div className="pcm-preview-label">02 / NEW COVER PREVIEW</div>
                <div className="pcm-preview-window">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview of selected replacement cover" />
                  ) : (
                    <div className="pcm-placeholder">
                      <span aria-hidden="true">+</span>
                      <strong>Choose a replacement</strong>
                      <small>A preview will appear here before upload.</small>
                    </div>
                  )}
                </div>
                <p>{file ? `${file.name} · ${formattedSize(file.size)}` : 'No new image selected'}</p>
              </section>
            </div>

            <div className="pcm-upload-section">
              <label htmlFor="pcm-file">Select image</label>
              <input
                id="pcm-file"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={chooseFile}
                disabled={saving}
              />
              <p>JPG, PNG, or WebP. The backend enforces its configured upload-size limit.</p>
              {file && (
                <button type="button" className="pcm-clear" onClick={() => replaceSelectedFile(null)} disabled={saving}>
                  Clear selected image
                </button>
              )}
            </div>

            <div className="pcm-note">
              <strong>How replacement works</strong>
              <p>Your new image is saved by the backend first. The previous cover is removed after the SQL Server update succeeds. This form does not change publication status, featured status, or any other project field.</p>
            </div>
          </div>

          <footer className="pcm-footer">
            <button type="button" className="pcm-cancel" onClick={requestClose} disabled={saving}>Close</button>
            <button type="submit" className="pcm-submit" disabled={saving || !file}>
              {saving ? 'Uploading image…' : currentPath ? 'Replace cover image' : 'Upload cover image'}
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
