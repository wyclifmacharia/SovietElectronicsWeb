import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './ProjectControlsModal.css'

const STATUSES = ['PLANNED', 'ONGOING', 'COMPLETED']

function isEnabled(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function SwitchControl({ id, label, description, checked, disabled, onToggle }) {
  return (
    <div className="pco-toggle-row">
      <div className="pco-toggle-copy">
        <label id={`${id}-label`}>{label}</label>
        <p id={`${id}-description`}>{description}</p>
      </div>
      <button
        id={id}
        className="pco-switch"
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        data-on={checked ? 'true' : 'false'}
        disabled={disabled}
        onClick={onToggle}
      >
        <span className="pco-switch-thumb" aria-hidden="true" />
      </button>
    </div>
  )
}

export default function ProjectControlsModal({
  project,
  categoryActive,
  token,
  onClose,
  onUnauthorized,
  onChanged,
  onDeleted,
}) {
  const dialogRef = useRef(null)
  const [current, setCurrent] = useState({
    status: project.status,
    is_active: isEnabled(project.is_active),
    is_featured: isEnabled(project.is_featured),
  })
  const [draftStatus, setDraftStatus] = useState(project.status)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showDelete, setShowDelete] = useState(false)
  const [typedSlug, setTypedSlug] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    const previousOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      // Do not call dialog.close() in effect cleanup: Strict Mode replays effects.
    }
  }, [])

  function close() {
    if (!busy) onClose()
  }

  async function request(path, method, body) {
    const response = await apiFetch(`/api/admin/projects/${project.id}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const result = await response.json().catch(() => null)

    if (response.status === 401 || response.status === 403) {
      onUnauthorized()
      return null
    }
    if (!response.ok || result?.success !== true) {
      throw new Error(result?.message || `Project operation failed (HTTP ${response.status}).`)
    }
    return result
  }

  async function saveStatus() {
    if (busy || draftStatus === current.status) return
    if (!STATUSES.includes(draftStatus)) {
      setError('Choose a valid progress status.')
      return
    }
    setBusy('status')
    setError('')
    setSuccess('')
    try {
      const result = await request('/status', 'PATCH', { status: draftStatus })
      if (!result) return
      const nextStatus = result.project?.status ?? draftStatus
      setCurrent((previous) => ({ ...previous, status: nextStatus }))
      setDraftStatus(nextStatus)
      const message = result.message || 'Project progress updated successfully.'
      setSuccess(message)
      onChanged(message)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update project status.')
    } finally {
      setBusy('')
    }
  }

  async function toggle(field) {
    if (busy) return
    const isVisibility = field === 'is_active'
    const nextValue = !current[field]
    const path = isVisibility ? '/visibility' : '/featured'
    const inputName = isVisibility ? 'isActive' : 'isFeatured'
    setBusy(field)
    setError('')
    setSuccess('')
    try {
      const result = await request(path, 'PATCH', { [inputName]: nextValue })
      if (!result) return
      const serverValue = result.project?.[field]
      setCurrent((previous) => ({
        ...previous,
        [field]: serverValue === undefined ? nextValue : isEnabled(serverValue),
      }))
      const message = result.message || 'Project publication controls updated.'
      setSuccess(message)
      onChanged(message)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update project setting.')
    } finally {
      setBusy('')
    }
  }

  async function deleteProject() {
    if (busy || typedSlug !== project.slug || !acknowledged) return
    setBusy('delete')
    setError('')
    setSuccess('')
    try {
      const result = await request('', 'DELETE')
      if (!result) return
      onDeleted(result.message || 'Project deleted successfully.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to delete project.')
    } finally {
      setBusy('')
    }
  }

  const publicVisible = current.is_active && categoryActive
  const canDelete = typedSlug === project.slug && acknowledged && !busy

  return (
    <dialog
      ref={dialogRef}
      className="pco-dialog"
      aria-labelledby="pco-title"
      aria-describedby="pco-summary"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <div className="pco-panel">
        <header className="pco-header">
          <div>
            <span className="pco-eyebrow">SOVIET BUSINESS / PROJECT OPERATIONS</span>
            <h2 id="pco-title">Publication &amp; record controls<span>.</span></h2>
            <p id="pco-summary">Update progress, homepage placement, public visibility and permanent removal.</p>
          </div>
          <button type="button" className="pco-close" aria-label="Close project controls" disabled={Boolean(busy)} onClick={close}>×</button>
        </header>

        <div className="pco-project-identity">
          <div>
            <span>SELECTED PROJECT</span>
            <strong>{project.title}</strong>
            <small>Project ID: {project.id} · Category ID: {project.category_id}</small>
          </div>
          <span className="pco-slug">/{project.slug}</span>
        </div>

        <div className="pco-content">
          {error && <div className="pco-notice pco-notice-error" role="alert">{error}</div>}
          {success && <div className="pco-notice pco-notice-success" role="status">{success}</div>}

          <section className="pco-section" aria-labelledby="pco-status-heading">
            <div className="pco-section-head">
              <span>01 / PROJECT DELIVERY</span>
              <h3 id="pco-status-heading">Project progress</h3>
              <p>Progress describes the work stage; it does not publish or hide the project.</p>
            </div>
            <div className="pco-status-row">
              <div className="pco-status-field">
                <label htmlFor="pco-status">Progress status</label>
                <select id="pco-status" value={draftStatus} disabled={Boolean(busy)} onChange={(event) => setDraftStatus(event.target.value)}>
                  {STATUSES.map((status) => <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>)}
                </select>
              </div>
              <button type="button" className="pco-primary" disabled={Boolean(busy) || draftStatus === current.status} onClick={saveStatus}>
                {busy === 'status' ? 'Saving...' : 'Save progress'}
              </button>
            </div>
          </section>

          <section className="pco-section" aria-labelledby="pco-visibility-heading">
            <div className="pco-section-head">
              <span>02 / PUBLIC WEBSITE</span>
              <h3 id="pco-visibility-heading">Publication visibility</h3>
              <p>Visitors can see a project only when both the project and its category are active.</p>
            </div>
            <SwitchControl
              id="pco-visibility-switch"
              label={current.is_active ? 'Project enabled' : 'Project hidden'}
              description={current.is_active ? 'The project publication flag is enabled.' : 'The project is hidden from public listings.'}
              checked={current.is_active}
              disabled={Boolean(busy)}
              onToggle={() => toggle('is_active')}
            />
            {!categoryActive && (
              <p className="pco-warning" role="note">The parent category is inactive. This project remains hidden publicly even if its publication switch is ON.</p>
            )}
            <p className="pco-result">Effective website visibility: <strong>{publicVisible ? 'Published' : 'Hidden'}</strong></p>
          </section>

          <section className="pco-section" aria-labelledby="pco-featured-heading">
            <div className="pco-section-head">
              <span>03 / FEATURED PLACEMENT</span>
              <h3 id="pco-featured-heading">Featured project</h3>
              <p>Mark this project for featured placement. Public featured listings still require publication and an active category.</p>
            </div>
            <SwitchControl
              id="pco-featured-switch"
              label={current.is_featured ? 'Featured project' : 'Standard project'}
              description={current.is_featured ? 'The project has its featured flag set.' : 'No featured flag is set.'}
              checked={current.is_featured}
              disabled={Boolean(busy)}
              onToggle={() => toggle('is_featured')}
            />
          </section>

          <section className="pco-section pco-danger" aria-labelledby="pco-delete-heading">
            <div className="pco-section-head">
              <span>04 / PERMANENT REMOVAL</span>
              <h3 id="pco-delete-heading">Delete project</h3>
              <p>This permanently deletes the project record. If SQL Server rejects the deletion because of related records, no image is removed. After a successful deletion, the backend attempts cover-image cleanup.</p>
            </div>
            {!showDelete ? (
              <button type="button" className="pco-danger-trigger" disabled={Boolean(busy)} onClick={() => { setShowDelete(true); setError(''); setSuccess('') }}>
                Delete project...
              </button>
            ) : (
              <div className="pco-delete-confirm">
                <p>To permanently delete <strong>{project.title}</strong>, type its exact slug:</p>
                <code>{project.slug}</code>
                <label className="pco-delete-field" htmlFor="pco-delete-slug">Confirm project slug</label>
                <input
                  id="pco-delete-slug"
                  value={typedSlug}
                  onChange={(event) => setTypedSlug(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={Boolean(busy)}
                  placeholder="Type the exact slug"
                />
                <label className="pco-acknowledge">
                  <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} disabled={Boolean(busy)} />
                  <span>I understand this action permanently deletes the project and cannot be undone.</span>
                </label>
                <div className="pco-delete-actions">
                  <button type="button" className="pco-secondary" disabled={Boolean(busy)} onClick={() => { setShowDelete(false); setTypedSlug(''); setAcknowledged(false) }}>Cancel deletion</button>
                  <button type="button" className="pco-danger-confirm" disabled={!canDelete} onClick={deleteProject}>
                    {busy === 'delete' ? 'Deleting...' : 'Permanently delete'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <footer className="pco-footer">
          <span>Changes are saved to SQL Server immediately after confirmation.</span>
          <button type="button" className="pco-secondary" onClick={close} disabled={Boolean(busy)}>Close</button>
        </footer>
      </div>
    </dialog>
  )
}
