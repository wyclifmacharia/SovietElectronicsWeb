import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './GalleryReplaceModal.css'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSION = /\.(jpe?g|png|webp)$/i

function safeImageUrl(path) {
  if (typeof path !== 'string') return ''
  if (path.startsWith('/uploads/')) return path
  if (path.startsWith('uploads/')) return `/${path}`
  if (/^https?:\/\//i.test(path)) return path
  return ''
}

export default function GalleryReplaceModal({ image, token, onClose, onReplaced, onLogout }) {
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const objectUrlRef = useRef('')
  const [current, setCurrent] = useState(image)
  const [selectedFile, setSelectedFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    const oldOverflow = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = oldOverflow
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      // Do not call dialog.close() here; Strict Mode remounts effects in development.
    }
  }, [])

  function changeFile(event) {
    const file = event.target.files?.[0] ?? null
    setError('')
    setSuccess('')
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
    setPreview('')
    setSelectedFile(null)
    if (!file) return

    if (!ACCEPTED_TYPES.has(file.type) || !ACCEPTED_EXTENSION.test(file.name)) {
      setError('Select a valid JPEG, PNG, or WebP image file.')
      event.target.value = ''
      return
    }
    if (file.size === 0) {
      setError('The selected image is empty.')
      event.target.value = ''
      return
    }
    objectUrlRef.current = URL.createObjectURL(file)
    setPreview(objectUrlRef.current)
    setSelectedFile(file)
  }

  function close() {
    if (!busy) onClose?.()
  }

  async function replace(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setSuccess('')

    if (!selectedFile) return setError('Choose a replacement image before uploading.')
    if (!token) return setError('Administrator session is missing. Please sign in again.')

    const body = new FormData()
    body.append('image', selectedFile)

    setBusy(true)
    try {
      const response = await apiFetch(`/api/admin/gallery/${current.id}/image`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      })
      if (response.status === 401 || response.status === 403) {
        onLogout?.()
        return
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.success !== true || !payload.image?.image_path) {
        throw new Error(payload?.message || (response.status === 413
          ? 'Image exceeds the server upload size limit.'
          : `Unable to replace image (HTTP ${response.status}).`))
      }

      // Server response uses snake_case, exactly as the gallery list does.
      setCurrent((old) => ({ ...old, ...payload.image }))
      setBroken(false)
      setSelectedFile(null)
      setPreview('')
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = ''
      }
      if (fileInputRef.current) fileInputRef.current.value = ''
      setSuccess('Image replaced successfully. The saved cover is shown on the left and the Gallery register is refreshing.')
      onReplaced?.(payload.image)
    } catch (cause) {
      setError(cause.message || 'Unable to replace image. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const oldPath = safeImageUrl(current.image_path)

  return (
    <dialog
      ref={dialogRef}
      className="agr-dialog"
      aria-labelledby="agr-title"
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="agr-shell">
        <header className="agr-header">
          <div>
            <span className="agr-eyebrow">SOVIET BUSINESS / MEDIA OPERATIONS</span>
            <h2 id="agr-title">Replace gallery image</h2>
            <p>Gallery #{current.id} · {current.title || 'Untitled image'}</p>
          </div>
          <button type="button" className="agr-close" aria-label="Close image replacement" onClick={close} disabled={busy}>×</button>
        </header>
        <form onSubmit={replace} noValidate>
          <div className="agr-content">
            {error && <div className="agr-message agr-error" role="alert">{error}</div>}
            {success && <div className="agr-message agr-success" role="status">{success}</div>}
            <div className="agr-grid">
              <section className="agr-pane" aria-label="Current saved gallery image">
                <span className="agr-eyebrow">01 / CURRENT IMAGE</span>
                <div className="agr-image-frame">
                  {oldPath && !broken ? (
                    <img src={uploadUrl(oldPath)} alt={current.alt_text || current.title || 'Existing gallery image'} onError={() => setBroken(true)} />
                  ) : (
                    <div className="agr-empty"><span>S.</span><small>IMAGE UNAVAILABLE</small></div>
                  )}
                </div>
                <p>The image currently stored for this gallery record.</p>
              </section>
              <section className="agr-pane" aria-label="Selected replacement image">
                <span className="agr-eyebrow">02 / REPLACEMENT IMAGE</span>
                <div className="agr-image-frame">
                  {preview ? (
                    <img src={preview} alt="Preview of selected replacement image" />
                  ) : (
                    <div className="agr-empty"><span>+</span><small>SELECT AN IMAGE</small></div>
                  )}
                </div>
                <label className="agr-file">
                  <span>Choose new image <strong>*</strong></span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={changeFile}
                    disabled={busy}
                  />
                </label>
                {selectedFile && (
                  <p className="agr-file-name">{selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                )}
              </section>
            </div>
            <p className="agr-note">
              The backend checks the actual file signature, saves the new image path to SQL Server,
              and attempts to remove the previous file only after the database update succeeds.
              Image title, caption, project association, visibility, and featured settings are preserved.
            </p>
          </div>
          <footer className="agr-footer">
            <span>Allowed formats: JPEG, PNG and WebP. Server upload limits apply.</span>
            <div className="agr-actions">
              <button type="button" className="agr-cancel" onClick={close} disabled={busy}>Close</button>
              <button type="submit" className="agr-submit" disabled={busy || !selectedFile}>
                {busy ? 'Replacing image...' : 'Replace image ↗'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
