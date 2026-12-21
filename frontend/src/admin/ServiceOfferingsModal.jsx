import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './ServiceOfferingsModal.css'

const emptyForm = { title: '', detail: '', displayOrder: '0', isActive: true }

function normalize(record) {
  return {
    title: String(record.title || ''),
    detail: String(record.detail || ''),
    displayOrder: String(record.display_order ?? 0),
    isActive: record.is_active === true || record.is_active === 1,
  }
}

function validate(form) {
  if (form.title.trim().length < 2 || form.title.trim().length > 160) {
    return 'Offering name must contain 2–160 characters.'
  }
  if (form.detail.trim().length > 240) {
    return 'Description must not exceed 240 characters.'
  }
  const order = Number(form.displayOrder)
  if (!Number.isInteger(order) || order < 0 || order > 9999) {
    return 'Display order must be a whole number between 0 and 9999.'
  }
  return ''
}

export default function ServiceOfferingsModal({ service, token, onClose, onUnauthorized }) {
  const firstField = useRef(null)
  const [offerings, setOfferings] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [newForm, setNewForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(emptyForm)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    firstField.current?.focus()
    const onEscape = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onEscape)
    return () => document.removeEventListener('keydown', onEscape)
  }, [onClose, busy])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await apiFetch('/api/admin/services/offerings', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: controller.signal,
        })
        const payload = await response.json().catch(() => null)
        if (controller.signal.aborted) return
        if (response.status === 401) {
          onUnauthorized()
          return
        }
        if (!response.ok || payload?.success !== true || !Array.isArray(payload.offerings)) {
          throw new Error(payload?.message || 'Unable to load offerings.')
        }
        setOfferings(payload.offerings
          .filter((item) => Number(item.service_id) === Number(service.id))
          .sort((a, b) => Number(a.display_order) - Number(b.display_order) || Number(a.id) - Number(b.id)))
        setError('')
      } catch (problem) {
        if (!controller.signal.aborted) {
          setError(problem instanceof Error ? problem.message : 'Unable to load offerings.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [token, service.id, reloadKey, onUnauthorized])

  async function send(path, method, body) {
    const response = await apiFetch(path, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const payload = await response.json().catch(() => null)
    if (response.status === 401) {
      onUnauthorized()
      throw new Error('Administrator session expired.')
    }
    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.message || 'Unable to save the offering.')
    }
    return payload
  }

  async function createOffering(event) {
    event.preventDefault()
    const problem = validate(newForm)
    if (problem) { setError(problem); return }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await send('/api/admin/services/offerings', 'POST', {
        serviceId: Number(service.id),
        title: newForm.title.trim(),
        detail: newForm.detail.trim() || null,
        displayOrder: Number(newForm.displayOrder),
        isActive: Boolean(newForm.isActive),
      })
      setNewForm(emptyForm)
      setMessage('Offering added. Active offerings appear on the public service card.')
      setReloadKey((value) => value + 1)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to create offering.')
    } finally { setBusy(false) }
  }

  async function updateOffering(id, form) {
    const problem = validate(form)
    if (problem) { setError(problem); return }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await send(`/api/admin/services/offerings/${encodeURIComponent(id)}`, 'PATCH', {
        title: form.title.trim(),
        detail: form.detail.trim() || null,
        displayOrder: Number(form.displayOrder),
        isActive: Boolean(form.isActive),
      })
      setEditing(null)
      setMessage('Offering saved successfully.')
      setReloadKey((value) => value + 1)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to save offering.')
    } finally { setBusy(false) }
  }

  function beginEdit(offering) {
    setEditing(offering.id)
    setEditForm(normalize(offering))
    setError('')
    setMessage('')
  }

  async function toggleOffering(offering) {
    await updateOffering(offering.id, {
      ...normalize(offering),
      isActive: !(offering.is_active === true || offering.is_active === 1),
    })
  }

  return (
    <div className="som-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onClose()
    }}>
      <section className="som-dialog" role="dialog" aria-modal="true" aria-labelledby="som-title">
        <header className="som-head">
          <div>
            <span>WEBSITE SERVICES / HOVER CONTENT</span>
            <h2 id="som-title">Manage service offerings.</h2>
            <p>{service.name} — customers see active offerings when they hover or focus this card.</p>
          </div>
          <button type="button" className="som-close" onClick={onClose} disabled={busy} aria-label="Close offerings manager">×</button>
        </header>

        <div className="som-body">
          {error && <p className="som-alert som-error" role="alert">{error}</p>}
          {message && <p className="som-alert som-success" role="status">{message}</p>}
          <div className="som-subhead">
            <h3>Configured offerings</h3>
            <span>{offerings.length} record{offerings.length === 1 ? '' : 's'}</span>
          </div>
          {loading ? <p className="som-empty" role="status">Loading service offerings…</p> : (
            offerings.length ? (
              <div className="som-records">
                {offerings.map((offering) => (
                  <div className="som-record" key={offering.id}>
                    {editing === offering.id ? (
                      <form className="som-edit-grid" onSubmit={(event) => { event.preventDefault(); updateOffering(offering.id, editForm) }}>
                        <label>Offering name<input required maxLength={160} minLength={2} value={editForm.title} onChange={(event) => setEditForm((old) => ({ ...old, title: event.target.value }))} disabled={busy}/></label>
                        <label>Short detail<input maxLength={240} value={editForm.detail} onChange={(event) => setEditForm((old) => ({ ...old, detail: event.target.value }))} disabled={busy}/></label>
                        <label>Display order<input type="number" min="0" max="9999" step="1" value={editForm.displayOrder} onChange={(event) => setEditForm((old) => ({ ...old, displayOrder: event.target.value }))} disabled={busy}/></label>
                        <label className="som-check"><input type="checkbox" checked={editForm.isActive} onChange={(event) => setEditForm((old) => ({ ...old, isActive: event.target.checked }))} disabled={busy}/> Visible on website</label>
                        <div className="som-edit-actions"><button type="submit" disabled={busy}>Save changes</button><button type="button" className="som-secondary" onClick={() => setEditing(null)} disabled={busy}>Cancel</button></div>
                      </form>
                    ) : (
                      <>
                        <div className="som-record-title"><strong>{offering.title}</strong><span className={offering.is_active ? 'som-active' : 'som-inactive'}>{offering.is_active ? 'ACTIVE' : 'HIDDEN'}</span></div>
                        {offering.detail && <p>{offering.detail}</p>}
                        <small>Display order {offering.display_order}</small>
                        <div className="som-actions">
                          <button type="button" className="som-secondary" onClick={() => beginEdit(offering)} disabled={busy}>Edit</button>
                          <button type="button" className="som-secondary" onClick={() => toggleOffering(offering)} disabled={busy}>{offering.is_active ? 'Hide from website' : 'Make visible'}</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : <p className="som-empty">No offerings yet. Add the first one below.</p>
          )}

          <form className="som-create" onSubmit={createOffering}>
            <div className="som-subhead"><h3>Add an offering</h3><span>ASSOCIATED WITH THIS SERVICE</span></div>
            <div className="som-form-grid">
              <label>Offering name *<input ref={firstField} required minLength={2} maxLength={160} placeholder="e.g. Installation & setup" value={newForm.title} onChange={(event) => setNewForm((old) => ({ ...old, title: event.target.value }))} disabled={busy}/></label>
              <label>Optional short detail<input maxLength={240} placeholder="Brief detail shown in the hover preview" value={newForm.detail} onChange={(event) => setNewForm((old) => ({ ...old, detail: event.target.value }))} disabled={busy}/></label>
              <label>Display order<input type="number" min="0" max="9999" step="1" value={newForm.displayOrder} onChange={(event) => setNewForm((old) => ({ ...old, displayOrder: event.target.value }))} disabled={busy}/></label>
              <label className="som-check"><input type="checkbox" checked={newForm.isActive} onChange={(event) => setNewForm((old) => ({ ...old, isActive: event.target.checked }))} disabled={busy}/> Visible on website</label>
            </div>
            <div className="som-foot"><span>Changes are shown on the homepage after it reloads.</span><button type="submit" disabled={busy || loading}>{busy ? 'Saving…' : '+ Add offering'}</button></div>
          </form>
        </div>
      </section>
    </div>
  )
}
