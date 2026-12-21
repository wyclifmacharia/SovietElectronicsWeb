import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
// import { useEffect, useMemo, useState } from 'react'
// import './AdminGallery.css'
// import GalleryUploadModal from './GalleryUploadModal.jsx'
// import GalleryEditModal from './GalleryEditModal.jsx'
// import GalleryReplaceModal from './GalleryReplaceModal.jsx'

// const PAGE_SIZE = 9

// function flagIsOn(value) {
//   return value === true || value === 1 || value === '1' || value === 'true'
// }

// function formatDate(value) {
//   if (!value) return 'Not available'
//   const date = new Date(value)
//   if (Number.isNaN(date.getTime())) return 'Not available'
//   return new Intl.DateTimeFormat('en-GB', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//   }).format(date)
// }

// function safeImageUrl(path) {
//   if (typeof path !== 'string') return ''
//   if (path.startsWith('/uploads/')) return path
//   if (path.startsWith('uploads/')) return `/${path}`
//   if (/^https?:\/\//i.test(path)) return path
//   return ''
// }

// function GalleryThumbnail({ image }) {
//   const [broken, setBroken] = useState(false)
//   const src = safeImageUrl(image.image_path)

//   return (
//     <div className="agl-thumbnail">
//       {src && !broken ? (
//         <img
//           src={src}
//           alt={image.alt_text || image.title || 'Gallery image'}
//           loading="lazy"
//           onError={() => setBroken(true)}
//         />
//       ) : (
//         <div className="agl-thumbnail-fallback" aria-label="Image unavailable">
//           <span aria-hidden="true">S.</span>
//           <small>IMAGE UNAVAILABLE</small>
//         </div>
//       )}
//       <div className="agl-thumbnail-index">IMAGE #{image.id}</div>
//     </div>
//   )
// }

// function GalleryCard({ image, onEdit, onReplace }) {
//   const active = flagIsOn(image.is_active)
//   const featured = flagIsOn(image.is_featured)
//   const linked = image.project_id !== null && image.project_id !== undefined

//   return (
//     <article className="agl-card">
//       <GalleryThumbnail key={`${image.id}-${image.image_path ?? ''}`} image={image} />
//       <div className="agl-card-body">
//         <div className="agl-badges">
//           <span className={active ? 'agl-badge agl-badge-active' : 'agl-badge agl-badge-hidden'}>
//             {active ? 'Enabled' : 'Hidden'}
//           </span>
//           {featured && <span className="agl-badge agl-badge-featured">Featured</span>}
//         </div>
//         <h3 title={image.title}>{image.title || 'Untitled image'}</h3>
//         <p className="agl-card-caption">
//           {image.caption || 'No caption has been added to this image.'}
//         </p>
//         <dl className="agl-metadata">
//           <div>
//             <dt>Gallery ID</dt>
//             <dd>{image.id}</dd>
//           </div>
//           <div>
//             <dt>Display order</dt>
//             <dd>{image.display_order ?? 0}</dd>
//           </div>
//           <div className="agl-metadata-wide">
//             <dt>Project</dt>
//             <dd>
//               {linked
//                 ? `${image.project_title || 'Linked project'} (ID: ${image.project_id})`
//                 : 'Standalone image (no project)'}
//             </dd>
//           </div>
//           <div className="agl-metadata-wide">
//             <dt>Updated</dt>
//             <dd>{formatDate(image.updated_at ?? image.created_at)}</dd>
//           </div>
//         </dl>
//         <div className="agl-card-actions" aria-label={`Actions for gallery image ${image.id}`}>
//           <button
//             type="button"
//             className="agl-edit-action"
//             onClick={() => onEdit(image)}
//             aria-label={`Edit details for gallery image ${image.id}: ${image.title || 'Untitled image'}`}
//           >
//             Edit details
//           </button>
//           <button
//             type="button"
//             className="agl-replace-action"
//             onClick={() => onReplace(image)}
//             aria-label={`Replace image file for gallery image ${image.id}: ${image.title || 'Untitled image'}`}
//           >
//             Replace image
//           </button>
//         </div>
//       </div>
//     </article>
//   )
// }

// export default function AdminGallery({ token, onLogout }) {
//   const [records, setRecords] = useState({
//     images: [],
//     loading: true,
//     error: '',
//     fetchedAt: null,
//   })
//   const [refreshKey, setRefreshKey] = useState(0)
//   const [search, setSearch] = useState('')
//   const [visibility, setVisibility] = useState('all')
//   const [projectId, setProjectId] = useState('all')
//   const [featuredOnly, setFeaturedOnly] = useState(false)
//   const [page, setPage] = useState(1)
//   const [uploadOpen, setUploadOpen] = useState(false)
//   const [uploadMessage, setUploadMessage] = useState('')
//   const [editTarget, setEditTarget] = useState(null)
//   const [replaceTarget, setReplaceTarget] = useState(null)

//   useEffect(() => {
//     const controller = new AbortController()

//     async function loadGallery() {
//       try {
//         const response = await fetch('/api/admin/gallery', {
//           method: 'GET',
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
//         if (!response.ok || payload?.success !== true) {
//           throw new Error(payload?.message || `Gallery request failed (${response.status})`)
//         }
//         if (!Array.isArray(payload.images)) {
//           throw new Error('Gallery API returned an unexpected response format')
//         }

//         if (!controller.signal.aborted) {
//           setRecords({
//             images: payload.images,
//             loading: false,
//             error: '',
//             fetchedAt: new Date(),
//           })
//         }
//       } catch (error) {
//         if (!controller.signal.aborted) {
//           setRecords((current) => ({
//             ...current,
//             loading: false,
//             error: error.message || 'Unable to load gallery records',
//           }))
//         }
//       }
//     }

//     if (token) loadGallery()

//     return () => controller.abort()
//   }, [token, onLogout, refreshKey])

//   const images = records.images

//   const projects = useMemo(() => {
//     const linked = new Map()
//     for (const item of images) {
//       if (item.project_id !== null && item.project_id !== undefined) {
//         const id = String(item.project_id)
//         if (!linked.has(id)) {
//           linked.set(id, item.project_title || `Project ${id}`)
//         }
//       }
//     }
//     return [...linked.entries()].sort((a, b) => a[1].localeCompare(b[1]))
//   }, [images])

//   const filteredImages = useMemo(() => {
//     const needle = search.trim().toLowerCase()

//     return images.filter((image) => {
//       const active = flagIsOn(image.is_active)
//       if (visibility === 'enabled' && !active) return false
//       if (visibility === 'hidden' && active) return false
//       if (featuredOnly && !flagIsOn(image.is_featured)) return false

//       if (projectId === 'standalone' && image.project_id != null) return false
//       if (
//         projectId !== 'all' &&
//         projectId !== 'standalone' &&
//         String(image.project_id ?? '') !== projectId
//       ) return false

//       if (!needle) return true
//       const fields = [
//         image.id,
//         image.project_id,
//         image.title,
//         image.caption,
//         image.alt_text,
//         image.project_title,
//         image.project_slug,
//       ]
//       return fields.some((value) => String(value ?? '').toLowerCase().includes(needle))
//     })
//   }, [images, search, visibility, projectId, featuredOnly])

//   const stats = useMemo(() => ({
//     total: images.length,
//     enabled: images.filter((image) => flagIsOn(image.is_active)).length,
//     featured: images.filter((image) => flagIsOn(image.is_featured)).length,
//     linked: images.filter((image) => image.project_id != null).length,
//   }), [images])

//   const pageCount = Math.max(1, Math.ceil(filteredImages.length / PAGE_SIZE))
//   const currentPage = Math.min(page, pageCount)
//   const visibleImages = filteredImages.slice(
//     (currentPage - 1) * PAGE_SIZE,
//     currentPage * PAGE_SIZE
//   )

//   function refreshGallery() {
//     setRecords((current) => ({ ...current, loading: true, error: '' }))
//     setRefreshKey((value) => value + 1)
//   }

//   function galleryUploaded(image) {
//     setUploadMessage(`Image #${image.id} uploaded successfully. Refreshing gallery records...`)
//     resetFilters()
//     refreshGallery()
//   }

//   function galleryDetailsSaved(image) {
//     setUploadMessage(`Image #${image.id} details updated successfully. Refreshing gallery records...`)
//     refreshGallery()
//   }

//   function galleryImageReplaced(image) {
//     setUploadMessage(`Image #${image.id} replaced successfully. Refreshing gallery records...`)
//     refreshGallery()
//   }

//   function resetFilters() {
//     setSearch('')
//     setVisibility('all')
//     setProjectId('all')
//     setFeaturedOnly(false)
//     setPage(1)
//   }

//   return (
//     <section className="agl-page" aria-labelledby="agl-title">
//       <header className="agl-heading">
//         <div>
//           <span className="agl-eyebrow">SOVIET BUSINESS / MEDIA LIBRARY</span>
//           <h2 id="agl-title">Gallery management</h2>
//           <p>Browse uploaded imagery, inspect linked projects, and review publication settings.</p>
//         </div>
//         <button
//           className="agl-refresh"
//           type="button"
//           onClick={refreshGallery}
//           disabled={records.loading}
//         >
//           <span aria-hidden="true">&#8635;</span> Refresh gallery
//         </button>
//       </header>

//       <div className="agl-stats" aria-label="Gallery statistics">
//         <div className="agl-stat agl-stat-primary">
//           <span>Total images</span><strong>{stats.total}</strong><small>Gallery records</small>
//         </div>
//         <div className="agl-stat">
//           <span>Enabled</span><strong>{stats.enabled}</strong><small>Gallery visibility flag</small>
//         </div>
//         <div className="agl-stat">
//           <span>Featured</span><strong>{stats.featured}</strong><small>Featured image flag</small>
//         </div>
//         <div className="agl-stat">
//           <span>Project-linked</span><strong>{stats.linked}</strong><small>Associated with a project</small>
//         </div>
//       </div>

//       <div className="agl-register">
//         <div className="agl-register-top">
//           <div>
//             <span className="agl-eyebrow">GALLERY REGISTER</span>
//             <h3>{filteredImages.length} matching {filteredImages.length === 1 ? 'image' : 'images'}</h3>
//           </div>
//           <span className="agl-page-count">Page {currentPage} of {pageCount}</span>
//         </div>

//         <div className="agl-filters">
//           <label className="agl-field agl-field-search">
//             <span>Search gallery</span>
//             <input
//               type="search"
//               value={search}
//               placeholder="Gallery ID, project ID, title, caption..."
//               onChange={(event) => { setSearch(event.target.value); setPage(1) }}
//             />
//           </label>

//           <label className="agl-field">
//             <span>Visibility flag</span>
//             <select
//               value={visibility}
//               onChange={(event) => { setVisibility(event.target.value); setPage(1) }}
//             >
//               <option value="all">All images</option>
//               <option value="enabled">Enabled</option>
//               <option value="hidden">Hidden</option>
//             </select>
//           </label>

//           <label className="agl-field">
//             <span>Linked project</span>
//             <select
//               value={projectId}
//               onChange={(event) => { setProjectId(event.target.value); setPage(1) }}
//             >
//               <option value="all">All projects</option>
//               <option value="standalone">Standalone images</option>
//               {projects.map(([id, name]) => (
//                 <option key={id} value={id}>{name} (ID: {id})</option>
//               ))}
//             </select>
//           </label>

//           <div className="agl-filter-footer">
//             <label className="agl-checkbox">
//               <input
//                 type="checkbox"
//                 checked={featuredOnly}
//                 onChange={(event) => { setFeaturedOnly(event.target.checked); setPage(1) }}
//               />
//               Featured flag only
//             </label>
//             <div className="agl-filter-actions">
//               <button type="button" className="agl-add-image" onClick={() => { setUploadMessage(''); setUploadOpen(true) }}>+ Upload image</button>
//               <button type="button" className="agl-clear" onClick={resetFilters}>Clear filters</button>
//             </div>
//           </div>
//         </div>

//         {uploadMessage && (
//           <div className="agl-success" role="status">{uploadMessage}</div>
//         )}

//         {!token ? (
//           <div className="agl-state agl-error" role="alert">Administrator session is missing. Please sign in again.</div>
//         ) : records.loading ? (
//           <div className="agl-state" role="status">Loading gallery images...</div>
//         ) : records.error ? (
//           <div className="agl-state agl-error" role="alert">
//             <p>{records.error}</p>
//             <button type="button" onClick={refreshGallery}>
//               Try again
//             </button>
//           </div>
//         ) : filteredImages.length === 0 ? (
//           <div className="agl-state" role="status">
//             {images.length === 0
//               ? 'No gallery images have been uploaded yet.'
//               : 'No gallery images match the selected filters.'}
//           </div>
//         ) : (
//           <div className="agl-grid">
//             {visibleImages.map((image) => (
//               <GalleryCard
//                 key={image.id}
//                 image={image}
//                 onEdit={setEditTarget}
//                 onReplace={setReplaceTarget}
//               />
//             ))}
//           </div>
//         )}

//         <footer className="agl-register-footer">
//           <button
//             className="agl-pagination-button"
//             type="button"
//             disabled={records.loading || currentPage <= 1}
//             onClick={() => setPage(currentPage - 1)}
//           >
//             Previous
//           </button>
//           <div className="agl-footer-info">
//             <span>{filteredImages.length === 0 ? '0' : `${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, filteredImages.length)}`} of {filteredImages.length}</span>
//             {records.fetchedAt && <small>Latest refresh: {records.fetchedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</small>}
//           </div>
//           <button
//             className="agl-pagination-button"
//             type="button"
//             disabled={records.loading || currentPage >= pageCount}
//             onClick={() => setPage(currentPage + 1)}
//           >
//             Next
//           </button>
//         </footer>
//       </div>
//       <p className="agl-visibility-note">
//         Note: an enabled gallery image linked to a project appears on the public website only when
//         the linked project and its service category are also active.
//       </p>
//       {editTarget && (
//         <GalleryEditModal
//           key={`gallery-edit-${editTarget.id}`}
//           image={editTarget}
//           token={token}
//           onLogout={onLogout}
//           onClose={() => setEditTarget(null)}
//           onSaved={galleryDetailsSaved}
//         />
//       )}
//       {replaceTarget && (
//         <GalleryReplaceModal
//           key={`gallery-replace-${replaceTarget.id}`}
//           image={replaceTarget}
//           token={token}
//           onLogout={onLogout}
//           onClose={() => setReplaceTarget(null)}
//           onReplaced={galleryImageReplaced}
//         />
//       )}
//       {uploadOpen && (
//         <GalleryUploadModal
//           token={token}
//           onLogout={onLogout}
//           onClose={() => setUploadOpen(false)}
//           onUploaded={galleryUploaded}
//         />
//       )}
//     </section>
//   )
// }

import { useEffect, useMemo, useState } from 'react'
import './AdminGallery.css'
import GalleryUploadModal from './GalleryUploadModal.jsx'
import GalleryEditModal from './GalleryEditModal.jsx'
import GalleryReplaceModal from './GalleryReplaceModal.jsx'
import GalleryControlsModal from './GalleryControlsModal.jsx'

const PAGE_SIZE = 9

function flagIsOn(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function formatDate(value) {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function safeImageUrl(path) {
  if (typeof path !== 'string') return ''
  if (path.startsWith('/uploads/')) return path
  if (path.startsWith('uploads/')) return `/${path}`
  if (/^https?:\/\//i.test(path)) return path
  return ''
}

function GalleryThumbnail({ image }) {
  const [broken, setBroken] = useState(false)
  const src = safeImageUrl(image.image_path)

  return (
    <div className="agl-thumbnail">
      {src && !broken ? (
        <img
          src={uploadUrl(src)}
          alt={image.alt_text || image.title || 'Gallery image'}
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="agl-thumbnail-fallback" aria-label="Image unavailable">
          <span aria-hidden="true">S.</span>
          <small>IMAGE UNAVAILABLE</small>
        </div>
      )}
      <div className="agl-thumbnail-index">IMAGE #{image.id}</div>
    </div>
  )
}

function GalleryCard({ image, onEdit, onReplace, onControls }) {
  const active = flagIsOn(image.is_active)
  const featured = flagIsOn(image.is_featured)
  const linked = image.project_id !== null && image.project_id !== undefined

  return (
    <article className="agl-card">
      <GalleryThumbnail key={`${image.id}-${image.image_path ?? ''}`} image={image} />
      <div className="agl-card-body">
        <div className="agl-badges">
          <span className={active ? 'agl-badge agl-badge-active' : 'agl-badge agl-badge-hidden'}>
            {active ? 'Enabled' : 'Hidden'}
          </span>
          {featured && <span className="agl-badge agl-badge-featured">Featured</span>}
        </div>
        <h3 title={image.title}>{image.title || 'Untitled image'}</h3>
        <p className="agl-card-caption">
          {image.caption || 'No caption has been added to this image.'}
        </p>
        <dl className="agl-metadata">
          <div>
            <dt>Gallery ID</dt>
            <dd>{image.id}</dd>
          </div>
          <div>
            <dt>Display order</dt>
            <dd>{image.display_order ?? 0}</dd>
          </div>
          <div className="agl-metadata-wide">
            <dt>Project</dt>
            <dd>
              {linked
                ? `${image.project_title || 'Linked project'} (ID: ${image.project_id})`
                : 'Standalone image (no project)'}
            </dd>
          </div>
          <div className="agl-metadata-wide">
            <dt>Updated</dt>
            <dd>{formatDate(image.updated_at ?? image.created_at)}</dd>
          </div>
        </dl>
        <div className="agl-card-actions" aria-label={`Actions for gallery image ${image.id}`}>
          <button
            type="button"
            className="agl-edit-action"
            onClick={() => onEdit(image)}
            aria-label={`Edit details for gallery image ${image.id}: ${image.title || 'Untitled image'}`}
          >
            Edit details
          </button>
          <button
            type="button"
            className="agl-replace-action"
            onClick={() => onReplace(image)}
            aria-label={`Replace image file for gallery image ${image.id}: ${image.title || 'Untitled image'}`}
          >
            Replace image
          </button>
          <button
            type="button"
            className="agl-controls-action"
            onClick={() => onControls(image)}
            aria-label={`Manage visibility, featured status, or deletion for gallery image ${image.id}: ${image.title || 'Untitled image'}`}
          >
            Controls
          </button>
        </div>
      </div>
    </article>
  )
}

export default function AdminGallery({ token, onLogout }) {
  const [records, setRecords] = useState({
    images: [],
    loading: true,
    error: '',
    fetchedAt: null,
  })
  const [refreshKey, setRefreshKey] = useState(0)
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState('all')
  const [projectId, setProjectId] = useState('all')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadMessage, setUploadMessage] = useState('')
  const [editTarget, setEditTarget] = useState(null)
  const [replaceTarget, setReplaceTarget] = useState(null)
  const [controlsTarget, setControlsTarget] = useState(null)
  const [operationWarning, setOperationWarning] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadGallery() {
      try {
        const response = await apiFetch('/api/admin/gallery', {
          method: 'GET',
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
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.message || `Gallery request failed (${response.status})`)
        }
        if (!Array.isArray(payload.images)) {
          throw new Error('Gallery API returned an unexpected response format')
        }

        if (!controller.signal.aborted) {
          setRecords({
            images: payload.images,
            loading: false,
            error: '',
            fetchedAt: new Date(),
          })
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRecords((current) => ({
            ...current,
            loading: false,
            error: error.message || 'Unable to load gallery records',
          }))
        }
      }
    }

    if (token) loadGallery()

    return () => controller.abort()
  }, [token, onLogout, refreshKey])

  const images = records.images

  const projects = useMemo(() => {
    const linked = new Map()
    for (const item of images) {
      if (item.project_id !== null && item.project_id !== undefined) {
        const id = String(item.project_id)
        if (!linked.has(id)) {
          linked.set(id, item.project_title || `Project ${id}`)
        }
      }
    }
    return [...linked.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [images])

  const filteredImages = useMemo(() => {
    const needle = search.trim().toLowerCase()

    return images.filter((image) => {
      const active = flagIsOn(image.is_active)
      if (visibility === 'enabled' && !active) return false
      if (visibility === 'hidden' && active) return false
      if (featuredOnly && !flagIsOn(image.is_featured)) return false

      if (projectId === 'standalone' && image.project_id != null) return false
      if (
        projectId !== 'all' &&
        projectId !== 'standalone' &&
        String(image.project_id ?? '') !== projectId
      ) return false

      if (!needle) return true
      const fields = [
        image.id,
        image.project_id,
        image.title,
        image.caption,
        image.alt_text,
        image.project_title,
        image.project_slug,
      ]
      return fields.some((value) => String(value ?? '').toLowerCase().includes(needle))
    })
  }, [images, search, visibility, projectId, featuredOnly])

  const stats = useMemo(() => ({
    total: images.length,
    enabled: images.filter((image) => flagIsOn(image.is_active)).length,
    featured: images.filter((image) => flagIsOn(image.is_featured)).length,
    linked: images.filter((image) => image.project_id != null).length,
  }), [images])

  const pageCount = Math.max(1, Math.ceil(filteredImages.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visibleImages = filteredImages.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  function refreshGallery() {
    setRecords((current) => ({ ...current, loading: true, error: '' }))
    setRefreshKey((value) => value + 1)
  }

  function galleryUploaded(image) {
    setOperationWarning('')
    setUploadMessage(`Image #${image.id} uploaded successfully. Refreshing gallery records...`)
    resetFilters()
    refreshGallery()
  }

  function galleryDetailsSaved(image) {
    setOperationWarning('')
    setUploadMessage(`Image #${image.id} details updated successfully. Refreshing gallery records...`)
    refreshGallery()
  }

  function galleryImageReplaced(image) {
    setOperationWarning('')
    setUploadMessage(`Image #${image.id} replaced successfully. Refreshing gallery records...`)
    refreshGallery()
  }

  function galleryFlagsChanged(image, message) {
    // PATCH responses are intentionally partial; preserve title/caption/project labels.
    setRecords((current) => ({
      ...current,
      images: current.images.map((item) =>
        String(item.id) === String(image.id) ? { ...item, ...image } : item
      ),
    }))
    setControlsTarget((current) =>
      current && String(current.id) === String(image.id)
        ? { ...current, ...image }
        : current
    )
    setUploadMessage(message || `Gallery image #${image.id} updated successfully.`)
    setOperationWarning('')
  }

  function galleryImageDeleted({ id, fileCleanupConfirmed }) {
    // Remove the card immediately only AFTER the server has deleted its SQL record.
    setRecords((current) => ({
      ...current,
      images: current.images.filter((item) => String(item.id) !== String(id)),
    }))
    setControlsTarget(null)
    if (fileCleanupConfirmed) {
      setUploadMessage(`Gallery image #${id} and its uploaded file were deleted successfully.`)
      setOperationWarning('')
    } else {
      setUploadMessage('')
      setOperationWarning(
        `Gallery image #${id} was removed from SQL Server, but physical file cleanup could not be confirmed. Check the backend logs and uploads/gallery directory.`
      )
    }
  }

  function resetFilters() {
    setSearch('')
    setVisibility('all')
    setProjectId('all')
    setFeaturedOnly(false)
    setPage(1)
  }

  return (
    <section className="agl-page" aria-labelledby="agl-title">
      <header className="agl-heading">
        <div>
          <span className="agl-eyebrow">SOVIET BUSINESS / MEDIA LIBRARY</span>
          <h2 id="agl-title">Gallery management</h2>
          <p>Browse uploaded imagery, inspect linked projects, and review publication settings.</p>
        </div>
        <button
          className="agl-refresh"
          type="button"
          onClick={refreshGallery}
          disabled={records.loading}
        >
          <span aria-hidden="true">&#8635;</span> Refresh gallery
        </button>
      </header>

      <div className="agl-stats" aria-label="Gallery statistics">
        <div className="agl-stat agl-stat-primary">
          <span>Total images</span><strong>{stats.total}</strong><small>Gallery records</small>
        </div>
        <div className="agl-stat">
          <span>Enabled</span><strong>{stats.enabled}</strong><small>Gallery visibility flag</small>
        </div>
        <div className="agl-stat">
          <span>Featured</span><strong>{stats.featured}</strong><small>Featured image flag</small>
        </div>
        <div className="agl-stat">
          <span>Project-linked</span><strong>{stats.linked}</strong><small>Associated with a project</small>
        </div>
      </div>

      <div className="agl-register">
        <div className="agl-register-top">
          <div>
            <span className="agl-eyebrow">GALLERY REGISTER</span>
            <h3>{filteredImages.length} matching {filteredImages.length === 1 ? 'image' : 'images'}</h3>
          </div>
          <span className="agl-page-count">Page {currentPage} of {pageCount}</span>
        </div>

        <div className="agl-filters">
          <label className="agl-field agl-field-search">
            <span>Search gallery</span>
            <input
              type="search"
              value={search}
              placeholder="Gallery ID, project ID, title, caption..."
              onChange={(event) => { setSearch(event.target.value); setPage(1) }}
            />
          </label>

          <label className="agl-field">
            <span>Visibility flag</span>
            <select
              value={visibility}
              onChange={(event) => { setVisibility(event.target.value); setPage(1) }}
            >
              <option value="all">All images</option>
              <option value="enabled">Enabled</option>
              <option value="hidden">Hidden</option>
            </select>
          </label>

          <label className="agl-field">
            <span>Linked project</span>
            <select
              value={projectId}
              onChange={(event) => { setProjectId(event.target.value); setPage(1) }}
            >
              <option value="all">All projects</option>
              <option value="standalone">Standalone images</option>
              {projects.map(([id, name]) => (
                <option key={id} value={id}>{name} (ID: {id})</option>
              ))}
            </select>
          </label>

          <div className="agl-filter-footer">
            <label className="agl-checkbox">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(event) => { setFeaturedOnly(event.target.checked); setPage(1) }}
              />
              Featured flag only
            </label>
            <div className="agl-filter-actions">
              <button type="button" className="agl-add-image" onClick={() => { setUploadMessage(''); setUploadOpen(true) }}>+ Upload image</button>
              <button type="button" className="agl-clear" onClick={resetFilters}>Clear filters</button>
            </div>
          </div>
        </div>

        {uploadMessage && (
          <div className="agl-success" role="status">{uploadMessage}</div>
        )}
        {operationWarning && (
          <div className="agl-operation-warning" role="alert">{operationWarning}</div>
        )}

        {!token ? (
          <div className="agl-state agl-error" role="alert">Administrator session is missing. Please sign in again.</div>
        ) : records.loading ? (
          <div className="agl-state" role="status">Loading gallery images...</div>
        ) : records.error ? (
          <div className="agl-state agl-error" role="alert">
            <p>{records.error}</p>
            <button type="button" onClick={refreshGallery}>
              Try again
            </button>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="agl-state" role="status">
            {images.length === 0
              ? 'No gallery images have been uploaded yet.'
              : 'No gallery images match the selected filters.'}
          </div>
        ) : (
          <div className="agl-grid">
            {visibleImages.map((image) => (
              <GalleryCard
                key={image.id}
                image={image}
                onEdit={setEditTarget}
                onReplace={setReplaceTarget}
                onControls={setControlsTarget}
              />
            ))}
          </div>
        )}

        <footer className="agl-register-footer">
          <button
            className="agl-pagination-button"
            type="button"
            disabled={records.loading || currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </button>
          <div className="agl-footer-info">
            <span>{filteredImages.length === 0 ? '0' : `${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, filteredImages.length)}`} of {filteredImages.length}</span>
            {records.fetchedAt && <small>Latest refresh: {records.fetchedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</small>}
          </div>
          <button
            className="agl-pagination-button"
            type="button"
            disabled={records.loading || currentPage >= pageCount}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </button>
        </footer>
      </div>
      <p className="agl-visibility-note">
        Note: an enabled gallery image linked to a project appears on the public website only when
        the linked project and its service category are also active.
      </p>
      {editTarget && (
        <GalleryEditModal
          key={`gallery-edit-${editTarget.id}`}
          image={editTarget}
          token={token}
          onLogout={onLogout}
          onClose={() => setEditTarget(null)}
          onSaved={galleryDetailsSaved}
        />
      )}
      {replaceTarget && (
        <GalleryReplaceModal
          key={`gallery-replace-${replaceTarget.id}`}
          image={replaceTarget}
          token={token}
          onLogout={onLogout}
          onClose={() => setReplaceTarget(null)}
          onReplaced={galleryImageReplaced}
        />
      )}
      {controlsTarget && (
        <GalleryControlsModal
          key={`gallery-controls-${controlsTarget.id}`}
          image={controlsTarget}
          token={token}
          onLogout={onLogout}
          onClose={() => setControlsTarget(null)}
          onUpdated={galleryFlagsChanged}
          onDeleted={galleryImageDeleted}
        />
      )}
      {uploadOpen && (
        <GalleryUploadModal
          token={token}
          onLogout={onLogout}
          onClose={() => setUploadOpen(false)}
          onUploaded={galleryUploaded}
        />
      )}
    </section>
  )
}
