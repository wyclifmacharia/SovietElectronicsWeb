import { apiFetch } from "../config/api";
// import { useEffect, useRef, useState } from 'react'
// import './ServiceControlsModal.css'

// const API_URL = '/api/admin/services'

// function isEnabled(value) {
//   return value === true || value === 1 || value === 'true'
// }

// export default function ServiceControlsModal({
//   service,
//   categoryActive,
//   token,
//   onClose,
//   onUnauthorized,
//   onChanged,
//   onDeleted,
// }) {
//   const dialogRef = useRef(null)
//   const [current, setCurrent] = useState(service)
//   const [busy, setBusy] = useState('')
//   const [error, setError] = useState('')
//   const [success, setSuccess] = useState('')
//   const [unauthorized, setUnauthorized] = useState(false)
//   const [showDelete, setShowDelete] = useState(false)
//   const [deleteSlug, setDeleteSlug] = useState('')
//   const [deleteAcknowledged, setDeleteAcknowledged] = useState(false)

//   useEffect(() => {
//     const dialog = dialogRef.current
//     if (!dialog) return

//     const previousOverflow = document.body.style.overflow
//     if (!dialog.open) dialog.showModal()
//     document.body.style.overflow = 'hidden'

//     return () => {
//       // Do not call dialog.close() in cleanup: React Strict Mode may
//       // run cleanup during development and remove the dialog onClose.
//       document.body.style.overflow = previousOverflow
//     }
//   }, [])

//   const isActive = isEnabled(current.is_active)
//   const isFeatured = isEnabled(current.is_featured)
//   const canSubmitDelete =
//     deleteSlug === current.slug && deleteAcknowledged && !busy && !unauthorized

//   async function request(url, options) {
//     const response = await fetch(url, {
//       cache: 'no-store',
//       ...options,
//       headers: {
//         Authorization: `Bearer ${token}`,
//         ...(options.body ? { 'Content-Type': 'application/json' } : {}),
//       },
//     })

//     const result = await response.json().catch(() => null)

//     if (response.status === 401 || response.status === 403) {
//       setUnauthorized(true)
//       throw new Error('Your administrator session is not authorized.')
//     }

//     if (!response.ok || result?.success !== true) {
//       const failure = new Error(
//         result?.message || `Operation failed (HTTP ${response.status}).`
//       )
//       failure.status = response.status
//       throw failure
//     }

//     return result
//   }

//   async function changeSetting(field, endpoint, nextValue) {
//     if (busy || unauthorized) return
//     setBusy(field)
//     setError('')
//     setSuccess('')

//     try {
//       const result = await request(`${API_URL}/${current.id}/${endpoint}`, {
//         method: 'PATCH',
//         body: JSON.stringify({ [field]: nextValue }),
//       })

//       const serverValue = result.service?.[field]
//       setCurrent((old) => ({
//         ...old,
//         [field]: serverValue === undefined ? nextValue : isEnabled(serverValue),
//       }))
//       setSuccess(result.message || 'Service setting updated successfully.')
//       onChanged?.(result.message)
//     } catch (failure) {
//       setError(failure.message || 'Unable to update this setting.')
//     } finally {
//       setBusy('')
//     }
//   }

//   async function deleteService() {
//     if (!canSubmitDelete) return
//     setBusy('delete')
//     setError('')
//     setSuccess('')

//     try {
//       const result = await request(`${API_URL}/${current.id}`, {
//         method: 'DELETE',
//       })
//       onDeleted?.(result.message || 'Service deleted successfully.')
//       dialogRef.current?.close()
//     } catch (failure) {
//       setError(failure.message || 'Unable to delete this service.')
//     } finally {
//       setBusy('')
//     }
//   }

//   function handleBackdropClick(event) {
//     if (event.target !== event.currentTarget || busy) return
//     const rect = event.currentTarget.getBoundingClientRect()
//     const outside =
//       event.clientX < rect.left || event.clientX > rect.right ||
//       event.clientY < rect.top || event.clientY > rect.bottom
//     if (outside) event.currentTarget.close()
//   }

//   return (
//     <dialog
//       ref={dialogRef}
//       className="ascop-modal"
//       aria-labelledby="ascop-title"
//       onClose={onClose}
//       onCancel={(event) => { if (busy) event.preventDefault() }}
//       onClick={handleBackdropClick}
//     >
//       <header className="ascop-header">
//         <div>
//           <span className="ascop-eyebrow">SOVIET BUSINESS / SERVICE OPERATIONS</span>
//           <h3 id="ascop-title">Publication & record controls</h3>
//           <p>Manage visibility, featured placement, and permanent deletion.</p>
//         </div>
//         <button
//           type="button"
//           className="ascop-close"
//           aria-label="Close service controls"
//           disabled={Boolean(busy)}
//           onClick={() => dialogRef.current?.close()}
//         >
//           ×
//         </button>
//       </header>

//       <div className="ascop-service">
//         <span>SERVICE RECORD</span>
//         <strong>{current.name}</strong>
//         <small>/{current.slug}</small>
//       </div>

//       {error && <div className="ascop-alert ascop-error" role="alert">{error}</div>}
//       {success && <div className="ascop-alert ascop-success" role="status">{success}</div>}
//       {unauthorized && (
//         <div className="ascop-auth">
//           <button type="button" onClick={onUnauthorized}>Return to login</button>
//         </div>
//       )}

//       <section className="ascop-section">
//         <span className="ascop-label">01 / PUBLIC WEBSITE</span>
//         <h4>Service visibility</h4>
//         <p>Control whether the service is eligible to appear on the public site.</p>
//         <div className="ascop-setting-row">
//           <div>
//             <strong>{isActive ? 'Active service' : 'Inactive service'}</strong>
//             <small>{isActive ? 'The service is enabled.' : 'The service is hidden from public listings.'}</small>
//           </div>
//           <button
//             type="button"
//             className={isActive ? 'ascop-switch ascop-switch-on' : 'ascop-switch'}
//             role="switch"
//             aria-checked={isActive}
//             aria-label="Active service"
//             disabled={Boolean(busy) || unauthorized}
//             onClick={() => changeSetting('isActive', 'status', !isActive)}
//           >
//             <span />
//           </button>
//         </div>
//         {!categoryActive && (
//           <div className="ascop-warning">
//             The associated category is inactive. Even an active service remains
//             hidden until its category is activated.
//           </div>
//         )}
//       </section>

//       <section className="ascop-section">
//         <span className="ascop-label">02 / FEATURED PLACEMENT</span>
//         <h4>Featured service</h4>
//         <p>Choose whether this service is eligible for the featured listing.</p>
//         <div className="ascop-setting-row">
//           <div>
//             <strong>{isFeatured ? 'Featured' : 'Standard service'}</strong>
//             <small>{isFeatured ? 'Featured flag is enabled.' : 'No featured flag set.'}</small>
//           </div>
//           <button
//             type="button"
//             className={isFeatured ? 'ascop-switch ascop-switch-on' : 'ascop-switch'}
//             role="switch"
//             aria-checked={isFeatured}
//             aria-label="Featured service"
//             disabled={Boolean(busy) || unauthorized}
//             onClick={() => changeSetting('isFeatured', 'featured', !isFeatured)}
//           >
//             <span />
//           </button>
//         </div>
//         {isFeatured && (!isActive || !categoryActive) && (
//           <div className="ascop-warning">
//             The featured flag is saved, but this service will not appear in
//             public featured listings until both service and category are active.
//           </div>
//         )}
//       </section>

//       <section className="ascop-section ascop-danger">
//         <span className="ascop-label">03 / PERMANENT REMOVAL</span>
//         <h4>Delete service</h4>
//         <p>Deletion permanently removes this service record. The backend also
//           removes the stored image following successful database deletion.
//           Related records or database constraints may prevent deletion.
//         </p>

//         {!showDelete ? (
//           <button
//             type="button"
//             className="ascop-danger-button"
//             disabled={Boolean(busy) || unauthorized}
//             onClick={() => { setShowDelete(true); setError(''); setSuccess('') }}
//           >
//             Delete service...
//           </button>
//         ) : (
//           <div className="ascop-delete-panel">
//             <label htmlFor="ascop-delete-slug">
//               Enter the exact slug <strong>{current.slug}</strong> to confirm:
//             </label>
//             <input
//               id="ascop-delete-slug"
//               type="text"
//               value={deleteSlug}
//               autoComplete="off"
//               spellCheck={false}
//               disabled={Boolean(busy) || unauthorized}
//               onChange={(event) => setDeleteSlug(event.target.value)}
//             />
//             <label className="ascop-acknowledge">
//               <input
//                 type="checkbox"
//                 checked={deleteAcknowledged}
//                 disabled={Boolean(busy) || unauthorized}
//                 onChange={(event) => setDeleteAcknowledged(event.target.checked)}
//               />
//               I understand that this deletion is permanent.
//             </label>
//             <div className="ascop-delete-actions">
//               <button
//                 type="button"
//                 className="ascop-cancel-button"
//                 disabled={Boolean(busy)}
//                 onClick={() => {
//                   setShowDelete(false)
//                   setDeleteSlug('')
//                   setDeleteAcknowledged(false)
//                 }}
//               >
//                 Keep service
//               </button>
//               <button
//                 type="button"
//                 className="ascop-danger-button"
//                 disabled={!canSubmitDelete}
//                 onClick={deleteService}
//               >
//                 {busy === 'delete' ? 'Deleting...' : 'Permanently delete'}
//               </button>
//             </div>
//           </div>
//         )}
//       </section>
//       <footer className="ascop-footer">
//         <button type="button" disabled={Boolean(busy)} onClick={() => dialogRef.current?.close()}>
//           Close controls
//         </button>
//       </footer>
//     </dialog>
//   )
// }
import { useEffect, useRef, useState } from 'react'
import './ServiceControlsModal.css'

const API_URL = '/api/admin/services'

function isEnabled(value) {
  return value === true || value === 1 || value === 'true'
}

export default function ServiceControlsModal({
  service,
  categoryActive,
  token,
  onClose,
  onUnauthorized,
  onChanged,
  onDeleted,
}) {
  const dialogRef = useRef(null)
  const [current, setCurrent] = useState(service)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [unauthorized, setUnauthorized] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleteSlug, setDeleteSlug] = useState('')
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const previousOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      // Do not call dialog.close() in cleanup: React Strict Mode may
      // run cleanup during development and remove the dialog onClose.
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const isActive = isEnabled(current.is_active)
  const isFeatured = isEnabled(current.is_featured)
  const canSubmitDelete =
    deleteSlug === current.slug && deleteAcknowledged && !busy && !unauthorized

  async function request(url, options) {
    const response = await apiFetch(url, {
      cache: 'no-store',
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
    })

    const result = await response.json().catch(() => null)

    if (response.status === 401 || response.status === 403) {
      setUnauthorized(true)
      throw new Error('Your administrator session is not authorized.')
    }

    if (!response.ok || result?.success !== true) {
      const failure = new Error(
        result?.message || `Operation failed (HTTP ${response.status}).`
      )
      failure.status = response.status
      throw failure
    }

    return result
  }

  async function changeSetting(field, endpoint, nextValue) {
    if (busy || unauthorized) return
    setBusy(field)
    setError('')
    setSuccess('')

    try {
      const result = await request(`${API_URL}/${current.id}/${endpoint}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: nextValue }),
      })

      // Requests use camelCase (isActive / isFeatured), while the
      // backend returns SQL Server fields (is_active / is_featured).
      // The switches also read those snake_case properties.
      const stateField = field === 'isActive' ? 'is_active' : 'is_featured'
      const serverValue = result.service?.[stateField]

      setCurrent((old) => ({
        ...old,
        [stateField]: serverValue === undefined
          ? nextValue
          : isEnabled(serverValue),
      }))
      setSuccess(result.message || 'Service setting updated successfully.')
      onChanged?.(result.message)
    } catch (failure) {
      setError(failure.message || 'Unable to update this setting.')
    } finally {
      setBusy('')
    }
  }

  async function deleteService() {
    if (!canSubmitDelete) return
    setBusy('delete')
    setError('')
    setSuccess('')

    try {
      const result = await request(`${API_URL}/${current.id}`, {
        method: 'DELETE',
      })
      onDeleted?.(result.message || 'Service deleted successfully.')
      dialogRef.current?.close()
    } catch (failure) {
      setError(failure.message || 'Unable to delete this service.')
    } finally {
      setBusy('')
    }
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget || busy) return
    const rect = event.currentTarget.getBoundingClientRect()
    const outside =
      event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom
    if (outside) event.currentTarget.close()
  }

  return (
    <dialog
      ref={dialogRef}
      className="ascop-modal"
      aria-labelledby="ascop-title"
      onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault() }}
      onClick={handleBackdropClick}
    >
      <header className="ascop-header">
        <div>
          <span className="ascop-eyebrow">SOVIET BUSINESS / SERVICE OPERATIONS</span>
          <h3 id="ascop-title">Publication & record controls</h3>
          <p>Manage visibility, featured placement, and permanent deletion.</p>
        </div>
        <button
          type="button"
          className="ascop-close"
          aria-label="Close service controls"
          disabled={Boolean(busy)}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </header>

      <div className="ascop-service">
        <span>SERVICE RECORD</span>
        <strong>{current.name}</strong>
        <small>/{current.slug}</small>
      </div>

      {error && <div className="ascop-alert ascop-error" role="alert">{error}</div>}
      {success && <div className="ascop-alert ascop-success" role="status">{success}</div>}
      {unauthorized && (
        <div className="ascop-auth">
          <button type="button" onClick={onUnauthorized}>Return to login</button>
        </div>
      )}

      <section className="ascop-section">
        <span className="ascop-label">01 / PUBLIC WEBSITE</span>
        <h4>Service visibility</h4>
        <p>Control whether the service is eligible to appear on the public site.</p>
        <div className="ascop-setting-row">
          <div>
            <strong>{isActive ? 'Active service' : 'Inactive service'}</strong>
            <small>{isActive ? 'The service is enabled.' : 'The service is hidden from public listings.'}</small>
          </div>
          <button
            type="button"
            className={isActive ? 'ascop-switch ascop-switch-on' : 'ascop-switch'}
            role="switch"
            aria-checked={isActive}
            aria-label="Active service"
            disabled={Boolean(busy) || unauthorized}
            onClick={() => changeSetting('isActive', 'status', !isActive)}
          >
            <span />
          </button>
        </div>
        {!categoryActive && (
          <div className="ascop-warning">
            The associated category is inactive. Even an active service remains
            hidden until its category is activated.
          </div>
        )}
      </section>

      <section className="ascop-section">
        <span className="ascop-label">02 / FEATURED PLACEMENT</span>
        <h4>Featured service</h4>
        <p>Choose whether this service is eligible for the featured listing.</p>
        <div className="ascop-setting-row">
          <div>
            <strong>{isFeatured ? 'Featured' : 'Standard service'}</strong>
            <small>{isFeatured ? 'Featured flag is enabled.' : 'No featured flag set.'}</small>
          </div>
          <button
            type="button"
            className={isFeatured ? 'ascop-switch ascop-switch-on' : 'ascop-switch'}
            role="switch"
            aria-checked={isFeatured}
            aria-label="Featured service"
            disabled={Boolean(busy) || unauthorized}
            onClick={() => changeSetting('isFeatured', 'featured', !isFeatured)}
          >
            <span />
          </button>
        </div>
        {isFeatured && (!isActive || !categoryActive) && (
          <div className="ascop-warning">
            The featured flag is saved, but this service will not appear in
            public featured listings until both service and category are active.
          </div>
        )}
      </section>

      <section className="ascop-section ascop-danger">
        <span className="ascop-label">03 / PERMANENT REMOVAL</span>
        <h4>Delete service</h4>
        <p>Deletion permanently removes this service record. The backend also
          removes the stored image following successful database deletion.
          Related records or database constraints may prevent deletion.
        </p>

        {!showDelete ? (
          <button
            type="button"
            className="ascop-danger-button"
            disabled={Boolean(busy) || unauthorized}
            onClick={() => { setShowDelete(true); setError(''); setSuccess('') }}
          >
            Delete service...
          </button>
        ) : (
          <div className="ascop-delete-panel">
            <label htmlFor="ascop-delete-slug">
              Enter the exact slug <strong>{current.slug}</strong> to confirm:
            </label>
            <input
              id="ascop-delete-slug"
              type="text"
              value={deleteSlug}
              autoComplete="off"
              spellCheck={false}
              disabled={Boolean(busy) || unauthorized}
              onChange={(event) => setDeleteSlug(event.target.value)}
            />
            <label className="ascop-acknowledge">
              <input
                type="checkbox"
                checked={deleteAcknowledged}
                disabled={Boolean(busy) || unauthorized}
                onChange={(event) => setDeleteAcknowledged(event.target.checked)}
              />
              I understand that this deletion is permanent.
            </label>
            <div className="ascop-delete-actions">
              <button
                type="button"
                className="ascop-cancel-button"
                disabled={Boolean(busy)}
                onClick={() => {
                  setShowDelete(false)
                  setDeleteSlug('')
                  setDeleteAcknowledged(false)
                }}
              >
                Keep service
              </button>
              <button
                type="button"
                className="ascop-danger-button"
                disabled={!canSubmitDelete}
                onClick={deleteService}
              >
                {busy === 'delete' ? 'Deleting...' : 'Permanently delete'}
              </button>
            </div>
          </div>
        )}
      </section>
      <footer className="ascop-footer">
        <button type="button" disabled={Boolean(busy)} onClick={() => dialogRef.current?.close()}>
          Close controls
        </button>
      </footer>
    </dialog>
  )
}

