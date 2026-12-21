import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './GalleryControlsModal.css'

function flagIsOn(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function safeImageUrl(path) {
  if (typeof path !== 'string') return ''
  if (path.startsWith('/uploads/')) return path
  if (path.startsWith('uploads/')) return `/${path}`
  if (/^https?:\/\//i.test(path)) return path
  return ''
}

export default function GalleryControlsModal({ image, token, onClose, onUpdated, onDeleted, onLogout }) {
  const dialogRef = useRef(null)
  const [current, setCurrent] = useState(image)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [acknowledge, setAcknowledge] = useState(false)
  const [broken, setBroken] = useState(false)

  const active = flagIsOn(current.is_active)
  const featured = flagIsOn(current.is_featured)
  const linked = current.project_id != null
  const confirmationPhrase = `DELETE ${current.id}`
  const deletionAllowed = !busy && confirmation.trim() === confirmationPhrase && acknowledge

  useEffect(() => {
    const dialog = dialogRef.current
    const priorOverflow = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = priorOverflow
      // Avoid dialog.close() in cleanup: React Strict Mode may replay effects.
    }
  }, [])

  function close() {
    if (!busy) onClose?.()
  }

  async function updateFlag(kind) {
    if (busy || !token) {
      if (!token) setError('Administrator session is missing. Please sign in again.')
      return
    }
    const visibility = kind === 'visibility'
    const property = visibility ? 'is_active' : 'is_featured'
    const jsonField = visibility ? 'isActive' : 'isFeatured'
    const nextValue = !flagIsOn(current[property])

    setBusy(kind)
    setError('')
    setSuccess('')
    try {
      const response = await apiFetch(`/api/admin/gallery/${current.id}/${kind}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ [jsonField]: nextValue }),
      })
      if (response.status === 401 || response.status === 403) {
        onLogout?.()
        return
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.success !== true || !payload.image ||
          String(payload.image.id) !== String(current.id) ||
          flagIsOn(payload.image[property]) !== nextValue) {
        throw new Error(payload?.message || `Unable to update image ${kind} (HTTP ${response.status}).`)
      }
      // Update only after server confirmation; PATCH responses omit some metadata.
      setCurrent((existing) => ({ ...existing, ...payload.image }))
      setSuccess(payload.message || `${visibility ? 'Visibility' : 'Featured setting'} updated successfully.`)
      onUpdated?.(payload.image, payload.message)
    } catch (cause) {
      setError(cause.message || 'The operation failed. Please try again.')
    } finally {
      setBusy('')
    }
  }

  async function deleteImage() {
    if (!deletionAllowed) return
    if (!token) {
      setError('Administrator session is missing. Please sign in again.')
      return
    }
    setBusy('delete')
    setError('')
    setSuccess('')
    try {
      const response = await apiFetch(`/api/admin/gallery/${current.id}`, {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.status === 401 || response.status === 403) {
        onLogout?.()
        return
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.success !== true ||
          String(payload.image?.id) !== String(current.id)) {
        throw new Error(payload?.message || `Unable to delete gallery image (HTTP ${response.status}).`)
      }
      // SQL record has been deleted; cleanup may still need manual investigation.
      onDeleted?.({
        id: current.id,
        fileCleanupConfirmed: payload.fileCleanupConfirmed === true,
      })
    } catch (cause) {
      setError(cause.message || 'Deletion failed. The gallery image was not removed.')
    } finally {
      setBusy('')
    }
  }

  const imageUrl = safeImageUrl(current.image_path)

  return (
    <dialog
      ref={dialogRef}
      className="gcm-dialog"
      aria-labelledby="gcm-title"
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="gcm-shell">
        <header className="gcm-header">
          <div>
            <span className="gcm-eyebrow">SOVIET BUSINESS / GALLERY OPERATIONS</span>
            <h2 id="gcm-title">Gallery image controls</h2>
            <p>Image #{current.id} · {current.title || 'Untitled image'}</p>
          </div>
          <button type="button" className="gcm-close" aria-label="Close gallery controls" onClick={close} disabled={Boolean(busy)}>×</button>
        </header>

        <div className="gcm-content">
          {error && <div className="gcm-message gcm-error" role="alert">{error}</div>}
          {success && <div className="gcm-message gcm-success" role="status">{success}</div>}

          <div className="gcm-summary">
            <div className="gcm-image">
              {imageUrl && !broken
                ? <img src={uploadUrl(imageUrl)} alt={current.alt_text || current.title || 'Gallery image'} onError={() => setBroken(true)} />
                : <div className="gcm-image-empty">S.<small>IMAGE UNAVAILABLE</small></div>}
            </div>
            <div className="gcm-image-details">
              <span className="gcm-eyebrow">GALLERY RECORD #{current.id}</span>
              <h3>{current.title || 'Untitled image'}</h3>
              <p>{linked
                ? `Linked to ${current.project_title || 'project'} (ID: ${current.project_id})`
                : 'Standalone image — no linked project'}</p>
              <div className="gcm-statuses">
                <span className={active ? 'gcm-status gcm-status-on' : 'gcm-status gcm-status-off'}>{active ? 'Enabled' : 'Hidden'}</span>
                <span className={featured ? 'gcm-status gcm-status-featured' : 'gcm-status gcm-status-off'}>{featured ? 'Featured' : 'Standard'}</span>
              </div>
            </div>
          </div>

          <section className="gcm-setting" aria-labelledby="gcm-visibility-title">
            <div>
              <span className="gcm-eyebrow">01 / PUBLICATION</span>
              <h3 id="gcm-visibility-title">Image visibility</h3>
              <p>{active
                ? 'This image is enabled for public display, subject to linked project/category visibility.'
                : 'This image is hidden from the public gallery.'}</p>
            </div>
            <button
              className={active ? 'gcm-action gcm-action-muted' : 'gcm-action gcm-action-primary'}
              type="button"
              disabled={Boolean(busy)}
              onClick={() => updateFlag('visibility')}
            >
              {busy === 'visibility' ? 'Saving...' : active ? 'Hide image' : 'Publish image'}
            </button>
          </section>

          <section className="gcm-setting" aria-labelledby="gcm-featured-title">
            <div>
              <span className="gcm-eyebrow">02 / CURATION</span>
              <h3 id="gcm-featured-title">Featured placement</h3>
              <p>{featured
                ? 'This image is marked Featured. It appears in the public featured feed only when eligible for publication.'
                : 'This image is not currently marked Featured.'}</p>
            </div>
            <button
              className={featured ? 'gcm-action gcm-action-muted' : 'gcm-action gcm-action-primary'}
              type="button"
              disabled={Boolean(busy)}
              onClick={() => updateFlag('featured')}
            >
              {busy === 'featured' ? 'Saving...' : featured ? 'Remove featured' : 'Mark featured'}
            </button>
          </section>

          <p className="gcm-note">
            A linked image appears on the public website only when the image, linked project,
            and the project's service category are all active. The Featured flag does not override this restriction.
          </p>

          <section className="gcm-danger" aria-labelledby="gcm-danger-title">
            <div className="gcm-danger-top">
              <div>
                <span className="gcm-eyebrow">03 / DANGER ZONE</span>
                <h3 id="gcm-danger-title">Permanently delete image</h3>
                <p>Removes the SQL Server gallery record and attempts to delete its uploaded file. This cannot be undone.</p>
              </div>
              {!deleteOpen && (
                <button type="button" className="gcm-delete-open" onClick={() => { setDeleteOpen(true); setError(''); setSuccess('') }} disabled={Boolean(busy)}>
                  Delete image
                </button>
              )}
            </div>
            {deleteOpen && (
              <div className="gcm-delete-confirm">
                <p>To confirm permanent deletion of image <strong>#{current.id}</strong>, enter <strong>{confirmationPhrase}</strong> exactly and acknowledge the irreversible change.</p>
                <label className="gcm-delete-label" htmlFor={`gcm-confirm-${current.id}`}>
                  Type <strong>{confirmationPhrase}</strong>
                </label>
                <input
                  id={`gcm-confirm-${current.id}`}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder={confirmationPhrase}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={Boolean(busy)}
                />
                <label className="gcm-acknowledge">
                  <input
                    type="checkbox"
                    checked={acknowledge}
                    onChange={(event) => setAcknowledge(event.target.checked)}
                    disabled={Boolean(busy)}
                  />
                  I understand this removes the database record and may delete the physical image file.
                </label>
                <div className="gcm-delete-actions">
                  <button type="button" className="gcm-delete-cancel" onClick={() => { setDeleteOpen(false); setConfirmation(''); setAcknowledge(false) }} disabled={Boolean(busy)}>Cancel</button>
                  <button type="button" className="gcm-delete-final" onClick={deleteImage} disabled={!deletionAllowed}>
                    {busy === 'delete' ? 'Deleting...' : 'Permanently delete image'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
        <footer className="gcm-footer">
          <span>Changes are saved directly to SQL Server after confirmation.</span>
          <button type="button" className="gcm-done" disabled={Boolean(busy)} onClick={close}>Close controls</button>
        </footer>
      </div>
    </dialog>
  )
}
