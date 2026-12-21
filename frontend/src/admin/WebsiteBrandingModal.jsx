import { uploadUrl } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './WebsiteBrandingModal.css'

const MAX_FILE_SIZE = 2 * 1024 * 1024
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp'])

function isSupportedImage(bytes, type) {
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
  const webp = bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  return (type === 'image/jpeg' && jpeg) || (type === 'image/png' && png) || (type === 'image/webp' && webp)
}

function readableSize(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function WebsiteBrandingModal({ kind, operation, currentUrl, onClose, onUpload, onRemove }) {
  const label = kind === 'favicon' ? 'favicon' : 'logo'
  const title = label === 'favicon' ? 'Website favicon' : 'Company logo'
  const removing = operation === 'remove'
  const expectedConfirmation = `REMOVE ${label.toUpperCase()}`
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [validating, setValidating] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const fileInputRef = useRef(null)
  const confirmInputRef = useRef(null)
  const dialogRef = useRef(null)
  const selectionIdRef = useRef(0)

  useEffect(() => {
    const previousFocus = document.activeElement
    if (removing) confirmInputRef.current?.focus()
    else fileInputRef.current?.focus()
    return () => {
      selectionIdRef.current += 1
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [removing])

  useEffect(() => {
    if (!previewUrl) return undefined
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  async function handleFileChange(event) {
    const candidate = event.target.files?.[0] || null
    const selectionId = ++selectionIdRef.current
    setSelectedFile(null)
    setPreviewUrl('')
    setError('')
    if (!candidate) return

    if (!ALLOWED_MIME.has(candidate.type)) {
      setError('Choose a PNG, JPEG, or WebP image. SVG, GIF, and ICO files are not supported by this API.')
      return
    }
    if (candidate.size === 0 || candidate.size > MAX_FILE_SIZE) {
      setError('The image must be nonempty and no larger than 2 MB.')
      return
    }

    setValidating(true)
    try {
      const bytes = new Uint8Array(await candidate.slice(0, 12).arrayBuffer())
      if (selectionId !== selectionIdRef.current) return
      if (!isSupportedImage(bytes, candidate.type)) {
        setError('The file content does not match a supported PNG, JPEG, or WebP image.')
        return
      }
      setSelectedFile(candidate)
      setPreviewUrl(URL.createObjectURL(candidate))
    } catch {
      if (selectionId === selectionIdRef.current) setError('Could not read this image. Select another file.')
    } finally {
      if (selectionId === selectionIdRef.current) setValidating(false)
    }
  }

  function closeSafely() {
    if (busy || validating) return
    if (selectedFile && !removing && !window.confirm('Discard the selected image without uploading?')) return
    onClose()
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeSafely()
      return
    }
    if (event.key !== 'Tab' || !dialogRef.current) return
    const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')]
    if (!focusable.length) return
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault()
      focusable[focusable.length - 1].focus()
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault()
      focusable[0].focus()
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (busy || validating) return
    if (!removing && !selectedFile) {
      setError('Select a valid image before uploading.')
      return
    }
    if (removing && (!acknowledged || confirmation !== expectedConfirmation)) {
      setError(`Type ${expectedConfirmation} and acknowledge the removal to continue.`)
      return
    }
    setBusy(true)
    setError('')
    try {
      if (removing) await onRemove(kind)
      else await onUpload(kind, selectedFile)
      // Parent replaces settings with the server response and closes this modal on success.
    } catch (caught) {
      setError(caught?.message || `Unable to ${removing ? 'remove' : 'upload'} the ${label}.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="awbm-backdrop">
      <div
        ref={dialogRef}
        className="awbm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="awbm-title"
        aria-describedby="awbm-description"
        onKeyDown={handleKeyDown}
      >
        <header className="awbm-header">
          <div>
            <span className="awbm-eyebrow">WEBSITE SETTINGS / VISUAL IDENTITY</span>
            <h2 id="awbm-title">{removing ? `Remove ${title.toLowerCase()}.` : `${currentUrl ? 'Replace' : 'Upload'} ${title.toLowerCase()}.`}</h2>
            <p id="awbm-description">
              {removing
                ? 'This removes the saved brand asset. The other company settings will remain unchanged.'
                : 'Choose one image. Its new address is saved only after the backend confirms success.'}
            </p>
          </div>
          <button type="button" className="awbm-close" onClick={closeSafely} disabled={busy || validating} aria-label="Close branding dialog">×</button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="awbm-body">
            <div className="awbm-previews">
              <div className="awbm-image-panel">
                <span className="awbm-panel-label">CURRENT {label.toUpperCase()}</span>
                <div className={`awbm-visual${label === 'favicon' ? ' awbm-visual-small' : ''}`}>
                  {currentUrl ? <img src={uploadUrl(currentUrl)} alt={`Current ${label}`} /> : <span>Not configured</span>}
                </div>
              </div>
              {!removing && (
                <div className="awbm-image-panel">
                  <span className="awbm-panel-label">SELECTED IMAGE</span>
                  <div className={`awbm-visual awbm-visual-next${label === 'favicon' ? ' awbm-visual-small' : ''}`}>
                    {previewUrl ? <img src={previewUrl} alt={`New ${label} preview`} /> : <span>Image preview</span>}
                  </div>
                </div>
              )}
            </div>

            {removing ? (
              <div className="awbm-remove-section">
                <p className="awbm-warning">Remove the current {label} only if you intend to leave this brand asset unset. If your public site displays this file, it may fall back to its default branding.</p>
                <label htmlFor="awbm-confirmation">Type <strong>{expectedConfirmation}</strong> to authorize removal.</label>
                <input
                  id="awbm-confirmation"
                  ref={confirmInputRef}
                  value={confirmation}
                  onChange={(event) => { setConfirmation(event.target.value); setError('') }}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                />
                <label className="awbm-acknowledge">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(event) => { setAcknowledged(event.target.checked); setError('') }}
                    disabled={busy}
                  />
                  I understand that the existing {label} will be removed.
                </label>
              </div>
            ) : (
              <div className="awbm-input-section">
                <label htmlFor="awbm-file">Select image file</label>
                <input
                  id="awbm-file"
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  disabled={busy || validating}
                />
                <p>One PNG, JPEG, or WebP image · Maximum 2 MB · SVG and ICO are not supported.</p>
                {selectedFile && <div className="awbm-file-info"><strong>{selectedFile.name}</strong><span>{readableSize(selectedFile.size)}</span></div>}
                {validating && <p role="status">Checking image file…</p>}
              </div>
            )}

            {error && <div className="awbm-error" role="alert">{error}</div>}
          </div>

          <footer className="awbm-footer">
            <button type="button" className="awbm-secondary" onClick={closeSafely} disabled={busy || validating}>Cancel</button>
            <button
              type="submit"
              className={`awbm-primary${removing ? ' awbm-danger' : ''}`}
              disabled={busy || validating || (removing ? !acknowledged || confirmation !== expectedConfirmation : !selectedFile)}
            >
              {busy ? 'Saving…' : removing ? `Remove ${label}` : `${currentUrl ? 'Replace' : 'Upload'} ${label}`}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}
