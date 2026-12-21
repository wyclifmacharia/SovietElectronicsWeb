import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
// import { useEffect, useRef, useState } from 'react'
// import './ProjectsSection.css'


// // ==========================================
// // API RESPONSE HELPERS
// // ==========================================

// function firstText(...values) {
//   return values.find(
//     (value) =>
//       typeof value === 'string' &&
//       value.trim().length > 0
//   )?.trim() || ''
// }

// function extractProjects(payload) {
//   const containers = [
//     payload,
//     payload?.data,
//     payload?.result,
//     payload?.data?.data,
//   ]

//   for (const container of containers) {
//     if (Array.isArray(container)) return container

//     for (const key of [
//       'projects',
//       'items',
//       'records',
//       'results',
//       'rows',
//     ]) {
//       if (Array.isArray(container?.[key])) {
//         return container[key]
//       }
//     }
//   }

//   throw new Error('Unexpected Projects API response')
// }

// function safeImageUrl(value) {
//   const raw = typeof value === 'string'
//     ? value
//     : firstText(
//         value?.url,
//         value?.imageUrl,
//         value?.image_url,
//         value?.path
//       )

//   if (!raw) return null

//   if (raw.startsWith('/') && !raw.startsWith('//')) {
//     return raw
//   }

//   if (raw.startsWith('uploads/')) {
//     return `/${raw}`
//   }

//   try {
//     const url = new URL(raw)

//     if (url.protocol === 'http:' || url.protocol === 'https:') {
//       return url.href
//     }
//   } catch {
//     return null
//   }

//   return null
// }

// function normalizeProject(item, index) {
//   if (!item || typeof item !== 'object') return null

//   const title = firstText(
//     item.title,
//     item.name,
//     item.projectName,
//     item.project_name
//   )

//   if (!title) return null

//   const category = firstText(
//     item.categoryName,
//     item.category_name,
//     item.category?.name,
//     typeof item.category === 'string'
//       ? item.category
//       : null
//   )

//   const description = firstText(
//     item.shortDescription,
//     item.short_description,
//     item.summary,
//     item.description,
//     item.overview
//   )

//   const detailedDescription = firstText(
//     item.description,
//     item.overview,
//     item.about,
//     description
//   )

// const image = (
//   item.cover_image_path ??
//   item.coverImagePath ??
//   item.coverImageUrl ??
//   item.cover_image_url ??
//   item.coverUrl ??
//   item.cover_url ??
//   item.imageUrl ??
//   item.image_url ??
//   item.image ??
//   item.thumbnailUrl ??
//   item.thumbnail_url ??
//   item.images?.[0] ??
//   item.gallery?.[0]
// )
// return {
//   id: item.id ?? item.projectId ?? item.project_id ?? index,
//   title,
//   category,
//   description,
//   detailedDescription,

//   slug: firstText(item.slug),

//   location: firstText(
//     item.location,
//     item.projectLocation,
//     item.project_location
//   ),

//   status: firstText(item.status),

//   isFeatured: item.is_featured === true,

//   displayOrder:
//     Number.isFinite(Number(item.display_order))
//       ? Number(item.display_order)
//       : 999,

//   imageUrl: safeImageUrl(image),
// }
// //   return {
// //     id: item.id ?? item.projectId ?? item.project_id ?? index,
// //     title,
// //     category,
// //     description,
// //     detailedDescription,
// //     location: firstText(
// //       item.location,
// //       item.projectLocation,
// //       item.project_location
// //     ),
// //     imageUrl: safeImageUrl(image),
// //   }
// }

// // ==========================================
// // VISUAL COMPONENTS
// // ==========================================

// function ArrowIcon() {
//   return (
//     <svg
//       width="19"
//       height="19"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.7"
//       strokeLinecap="round"
//       strokeLinejoin="round"
//       aria-hidden="true"
//     >
//       <path d="M5 19 19 5" />
//       <path d="M8 5h11v11" />
//     </svg>
//   )
// }

// function ProjectArtwork({ project }) {
//   const [failed, setFailed] = useState(false)

//   if (project.imageUrl && !failed) {
//     return (
//       <img
//         src={project.imageUrl}
//         alt=""
//         loading="lazy"
//         decoding="async"
//         onError={() => setFailed(true)}
//       />
//     )
//   }

//   return (
//     <div className="pf-artwork" aria-hidden="true">
//       <div className="pf-artwork-grid" />
//       <div className="pf-artwork-circle" />
//       <div className="pf-artwork-diamond" />
//       <span className="pf-artwork-letter">S</span>
//     </div>
//   )
// }

// function ProjectCard({ project, index, isLead, onOpen }) {
//   return (
//     <article className={`pf-card ${isLead ? 'pf-card-lead' : ''}`}>
//       <button
//         type="button"
//         className="pf-card-visual"
//         onClick={() => onOpen(project)}
//         aria-label={`View details for ${project.title}`}
//       >
//         <ProjectArtwork project={project} />

//         <span className="pf-card-number">
//           PROJECT / {String(index + 1).padStart(2, '0')}
//         </span>

//         <span className="pf-card-view">
//           View project
//           <ArrowIcon />
//         </span>
//       </button>

//       <div className="pf-card-information">
//         <div>
//           <span className="pf-card-category">
//             {project.category || 'OUR WORK'}
//           </span>

//           <h3>{project.title}</h3>

//           {project.description && (
//             <p>{project.description}</p>
//           )}
//         </div>

//         <button
//           type="button"
//           className="pf-card-more"
//           aria-label={`Explore ${project.title}`}
//           onClick={() => onOpen(project)}
//         >
//           <ArrowIcon />
//         </button>
//       </div>
//     </article>
//   )
// }

// // ==========================================
// // PROJECTS SECTION
// // ==========================================

// export default function ProjectsSection() {
//   const [projects, setProjects] = useState([])
//   const [status, setStatus] = useState('loading')
//   const [category, setCategory] = useState('All')
//   const [visibleCount, setVisibleCount] = useState(6)
//   const [selectedProject, setSelectedProject] = useState(null)
//   const [retryCount, setRetryCount] = useState(0)

//   const dialogRef = useRef(null)

//   useEffect(() => {
//     const controller = new AbortController()

//     async function loadProjects() {
//       try {
//         const response = await fetch('/api/projects', {
//           signal: controller.signal,
//         })

//         if (!response.ok) {
//           throw new Error(
//             `Projects API returned HTTP ${response.status}`
//           )
//         }

//         const payload = await response.json()

//         if (payload?.success === false) {
//           throw new Error('Projects API reported failure')
//         }

//         const records = extractProjects(payload)

//         const normalized = records
//           .map(normalizeProject)
//           .filter(Boolean)

//         if (records.length && !normalized.length) {
//           throw new Error(
//             'Projects returned, but project titles were not recognized'
//           )
//         }

//         setProjects(normalized)
//         setStatus('success')
//       } catch (error) {
//         if (controller.signal.aborted) return

//         console.error('Projects loading error:', error)
//         setStatus('error')
//       }
//     }

//     loadProjects()

//     return () => controller.abort()
//   }, [retryCount])

//   // Native HTML dialog provides focus management and Escape handling.
//   useEffect(() => {
//     const dialog = dialogRef.current

//     if (!dialog) return

//     if (selectedProject && !dialog.open) {
//       dialog.showModal()
//     } else if (!selectedProject && dialog.open) {
//       dialog.close()
//     }
//   }, [selectedProject])

//   const categories = [
//     'All',
//     ...Array.from(
//       new Set(
//         projects.map((project) => project.category).filter(Boolean)
//       )
//     ).sort((a, b) => a.localeCompare(b)),
//   ]

//   const filteredProjects = category === 'All'
//     ? projects
//     : projects.filter((project) => project.category === category)

//   const visibleProjects = filteredProjects.slice(0, visibleCount)

//   function chooseCategory(nextCategory) {
//     setCategory(nextCategory)
//     setVisibleCount(6)
//   }

//   function retry() {
//     setStatus('loading')
//     setRetryCount((count) => count + 1)
//   }

//   return (
//     <section
//       className="pf-section"
//       id="projects"
//       aria-labelledby="pf-title"
//     >
//       <div className="pf-container">
//         <div className="pf-heading-top">
//           <span className="pf-eyebrow">
//             <span>02 /</span> OUR PORTFOLIO
//           </span>

//           <span className="pf-heading-meta">
//             SOVIET BUSINESS / SELECTED WORK
//           </span>
//         </div>

//         <div className="pf-heading-grid">
//           <h2 id="pf-title">
//             Proof is in
//             <span>the work.</span>
//           </h2>

//           <div className="pf-heading-side">
//             <span className="pf-line" />

//             <p>
//               Explore the projects behind our portfolio.
//               Real work, thoughtfully presented.
//             </p>
//           </div>
//         </div>

//         {status === 'loading' && (
//           <div className="pf-loading" role="status">
//             <div className="pf-skeleton" />
//             <div className="pf-skeleton" />
//             <span className="pf-screen-reader">
//               Loading projects.
//             </span>
//           </div>
//         )}

//         {status === 'error' && (
//           <div className="pf-message" role="alert">
//             <h3>Our projects couldn't be loaded.</h3>
//             <p>
//               Please check the connection and try again.
//             </p>
//             <button
//               className="pf-retry-button"
//               type="button"
//               onClick={retry}
//             >
//               Try again <ArrowIcon />
//             </button>
//           </div>
//         )}

//         {status === 'success' && (
//           <>
//             {projects.length > 0 ? (
//               <>
//                 <div className="pf-filter-bar">
//                   <div
//                     className="pf-filters"
//                     role="group"
//                     aria-label="Filter projects by category"
//                   >
//                     {categories.map((item) => (
//                       <button
//                         key={item}
//                         type="button"
//                         className={
//                           category === item
//                             ? 'pf-filter active'
//                             : 'pf-filter'
//                         }
//                         aria-pressed={category === item}
//                         onClick={() => chooseCategory(item)}
//                       >
//                         {item}
//                       </button>
//                     ))}
//                   </div>

//                   <span className="pf-count">
//                     {filteredProjects.length} PROJECTS
//                   </span>
//                 </div>

//                 {visibleProjects.length > 0 ? (
//                   <div className="pf-grid">
//                     {visibleProjects.map((project, index) => (
//                       <ProjectCard
//                         key={`${project.id}-${index}`}
//                         project={project}
//                         index={index}
//                         isLead={
//                           index === 0 && visibleProjects.length > 1
//                         }
//                         onOpen={setSelectedProject}
//                       />
//                     ))}
//                   </div>
//                 ) : (
//                   <div className="pf-message">
//                     <h3>No projects in this category.</h3>
//                     <p>
//                       Select another category to explore our work.
//                     </p>
//                   </div>
//                 )}

//                 <div className="pf-bottom">
//                   <span>
//                     SHOWING {visibleProjects.length} OF{' '}
//                     {filteredProjects.length}
//                   </span>

//                   {visibleCount < filteredProjects.length && (
//                     <button
//                       className="pf-load-more"
//                       type="button"
//                       onClick={() =>
//                         setVisibleCount((count) => count + 6)
//                       }
//                     >
//                       Explore more projects
//                       <ArrowIcon />
//                     </button>
//                   )}
//                 </div>
//               </>
//             ) : (
//               <div className="pf-message">
//                 <h3>Our project portfolio is being prepared.</h3>
//                 <p>
//                   Published projects will appear here
//                   when they are available.
//                 </p>
//               </div>
//             )}
//           </>
//         )}
//       </div>

//       {/* ACCESSIBLE NATIVE PROJECT DETAILS MODAL */}
//       <dialog
//         ref={dialogRef}
//         className="pf-dialog"
//         aria-labelledby="pf-dialog-title"
//         onClose={() => setSelectedProject(null)}
//         onClick={(event) => {
//           if (event.target === event.currentTarget) {
//             event.currentTarget.close()
//           }
//         }}
//       >
//         {selectedProject && (
//           <div className="pf-dialog-panel">
//             <div className="pf-dialog-image">
//               <ProjectArtwork project={selectedProject} />

//               <button
//                 className="pf-dialog-close"
//                 type="button"
//                 aria-label="Close project details"
//                 onClick={() => dialogRef.current?.close()}
//               >
//                 ×
//               </button>
//             </div>

//             <div className="pf-dialog-body">
//               <span className="pf-dialog-category">
//                 {selectedProject.category || 'SOVIET BUSINESS / PROJECT'}
//               </span>

//               <h2 id="pf-dialog-title">
//                 {selectedProject.title}
//               </h2>

//               {selectedProject.detailedDescription ? (
//                 <p>{selectedProject.detailedDescription}</p>
//               ) : (
//                 <p>
//                   Contact our team to learn more about
//                   this project.
//                 </p>
//               )}

//               {selectedProject.location && (
//                 <div className="pf-dialog-location">
//                   <span>LOCATION</span>
//                   <strong>{selectedProject.location}</strong>
//                 </div>
//               )}

//               <a
//                 href="#contact"
//                 className="pf-dialog-contact"
//                 onClick={() => dialogRef.current?.close()}
//               >
//                 Discuss a similar project
//                 <ArrowIcon />
//               </a>
//             </div>
//           </div>
//         )}
//       </dialog>
//     </section>
//   )
// }
import { useEffect, useRef, useState } from 'react'
import './ProjectsSection.css'
import ProjectGalleryAction from './ProjectGalleryAction.jsx'

// ==========================================
// API RESPONSE HELPERS
// ==========================================

function firstText(...values) {
  return values.find(
    (value) =>
      typeof value === 'string' &&
      value.trim().length > 0
  )?.trim() || ''
}

function extractProjects(payload) {
  const containers = [
    payload,
    payload?.data,
    payload?.result,
    payload?.data?.data,
  ]

  for (const container of containers) {
    if (Array.isArray(container)) return container

    for (const key of [
      'projects',
      'items',
      'records',
      'results',
      'rows',
    ]) {
      if (Array.isArray(container?.[key])) {
        return container[key]
      }
    }
  }

  throw new Error('Unexpected Projects API response')
}

function safeImageUrl(value) {
  const raw = typeof value === 'string'
    ? value
    : firstText(
        value?.url,
        value?.imageUrl,
        value?.image_url,
        value?.path
      )

  if (!raw) return null

  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }

  if (raw.startsWith('uploads/')) {
    return `/${raw}`
  }

  try {
    const url = new URL(raw)

    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.href
    }
  } catch {
    return null
  }

  return null
}

function normalizeProject(item, index) {
  if (!item || typeof item !== 'object') return null

  const title = firstText(
    item.title,
    item.name,
    item.projectName,
    item.project_name
  )

  if (!title) return null

  const category = firstText(
    item.categoryName,
    item.category_name,
    item.category?.name,
    typeof item.category === 'string'
      ? item.category
      : null
  )

  const description = firstText(
    item.shortDescription,
    item.short_description,
    item.summary,
    item.description,
    item.overview
  )

  const detailedDescription = firstText(
    item.description,
    item.overview,
    item.about,
    description
  )

const image = (
  item.cover_image_path ??
  item.coverImagePath ??
  item.coverImageUrl ??
  item.cover_image_url ??
  item.coverUrl ??
  item.cover_url ??
  item.imageUrl ??
  item.image_url ??
  item.image ??
  item.thumbnailUrl ??
  item.thumbnail_url ??
  item.images?.[0] ??
  item.gallery?.[0]
)
return {
  id: item.id ?? item.projectId ?? item.project_id ?? index,
  title,
  category,
  description,
  detailedDescription,

  slug: firstText(item.slug),

  location: firstText(
    item.location,
    item.projectLocation,
    item.project_location
  ),

  status: firstText(item.status),

  isFeatured: item.is_featured === true,

  displayOrder:
    Number.isFinite(Number(item.display_order))
      ? Number(item.display_order)
      : 999,

  imageUrl: safeImageUrl(image),
}
//   return {
//     id: item.id ?? item.projectId ?? item.project_id ?? index,
//     title,
//     category,
//     description,
//     detailedDescription,
//     location: firstText(
//       item.location,
//       item.projectLocation,
//       item.project_location
//     ),
//     imageUrl: safeImageUrl(image),
//   }
}

// ==========================================
// VISUAL COMPONENTS
// ==========================================

function ArrowIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 19 19 5" />
      <path d="M8 5h11v11" />
    </svg>
  )
}

function ProjectArtwork({ project }) {
  const [failed, setFailed] = useState(false)

  if (project.imageUrl && !failed) {
    return (
      <img
        src={uploadUrl(project.imageUrl)}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div className="pf-artwork" aria-hidden="true">
      <div className="pf-artwork-grid" />
      <div className="pf-artwork-circle" />
      <div className="pf-artwork-diamond" />
      <span className="pf-artwork-letter">S</span>
    </div>
  )
}

function ProjectCard({ project, index, isLead, onOpen }) {
  return (
    <article className={`pf-card ${isLead ? 'pf-card-lead' : ''}`}>
      <button
        type="button"
        className="pf-card-visual"
        onClick={() => onOpen(project)}
        aria-label={`View details for ${project.title}`}
      >
        <ProjectArtwork project={project} />

        <span className="pf-card-number">
          PROJECT / {String(index + 1).padStart(2, '0')}
        </span>

        <span className="pf-card-view">
          View project
          <ArrowIcon />
        </span>
      </button>

      <div className="pf-card-information">
        <div>
          <span className="pf-card-category">
            {project.category || 'OUR WORK'}
          </span>

          <h3>{project.title}</h3>

          {project.description && (
            <p>{project.description}</p>
          )}
        </div>

        <button
          type="button"
          className="pf-card-more"
          aria-label={`Explore ${project.title}`}
          onClick={() => onOpen(project)}
        >
          <ArrowIcon />
        </button>
      </div>
    </article>
  )
}

// ==========================================
// PROJECTS SECTION
// ==========================================

export default function ProjectsSection() {
  const [projects, setProjects] = useState([])
  const [status, setStatus] = useState('loading')
  const [category, setCategory] = useState('All')
  const [visibleCount, setVisibleCount] = useState(6)
  const [selectedProject, setSelectedProject] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  const dialogRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadProjects() {
      try {
        const response = await apiFetch('/api/projects', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            `Projects API returned HTTP ${response.status}`
          )
        }

        const payload = await response.json()

        if (payload?.success === false) {
          throw new Error('Projects API reported failure')
        }

        const records = extractProjects(payload)

        const normalized = records
          .map(normalizeProject)
          .filter(Boolean)

        if (records.length && !normalized.length) {
          throw new Error(
            'Projects returned, but project titles were not recognized'
          )
        }

        setProjects(normalized)
        setStatus('success')
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Projects loading error:', error)
        setStatus('error')
      }
    }

    loadProjects()

    return () => controller.abort()
  }, [retryCount])

  // Native HTML dialog provides focus management and Escape handling.
  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (selectedProject && !dialog.open) {
      dialog.showModal()
    } else if (!selectedProject && dialog.open) {
      dialog.close()
    }
  }, [selectedProject])

  const categories = [
    'All',
    ...Array.from(
      new Set(
        projects.map((project) => project.category).filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b)),
  ]

  const filteredProjects = category === 'All'
    ? projects
    : projects.filter((project) => project.category === category)

  const visibleProjects = filteredProjects.slice(0, visibleCount)

  function chooseCategory(nextCategory) {
    setCategory(nextCategory)
    setVisibleCount(6)
  }

  function retry() {
    setStatus('loading')
    setRetryCount((count) => count + 1)
  }

  return (
    <section
      className="pf-section"
      id="projects"
      aria-labelledby="pf-title"
    >
      <div className="pf-container">
        <div className="pf-heading-top">
          <span className="pf-eyebrow">
            <span>02 /</span> OUR PORTFOLIO
          </span>

          <span className="pf-heading-meta">
            SOVIET BUSINESS / SELECTED WORK
          </span>
        </div>

        <div className="pf-heading-grid">
          <h2 id="pf-title">
            Proof is in
            <span>the work.</span>
          </h2>

          <div className="pf-heading-side">
            <span className="pf-line" />

            <p>
              Explore the projects behind our portfolio.
              Real work, thoughtfully presented.
            </p>
          </div>
        </div>

        {status === 'loading' && (
          <div className="pf-loading" role="status">
            <div className="pf-skeleton" />
            <div className="pf-skeleton" />
            <span className="pf-screen-reader">
              Loading projects.
            </span>
          </div>
        )}

        {status === 'error' && (
          <div className="pf-message" role="alert">
            <h3>Our projects couldn't be loaded.</h3>
            <p>
              Please check the connection and try again.
            </p>
            <button
              className="pf-retry-button"
              type="button"
              onClick={retry}
            >
              Try again <ArrowIcon />
            </button>
          </div>
        )}

        {status === 'success' && (
          <>
            {projects.length > 0 ? (
              <>
                <div className="pf-filter-bar">
                  <div
                    className="pf-filters"
                    role="group"
                    aria-label="Filter projects by category"
                  >
                    {categories.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={
                          category === item
                            ? 'pf-filter active'
                            : 'pf-filter'
                        }
                        aria-pressed={category === item}
                        onClick={() => chooseCategory(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>

                  <span className="pf-count">
                    {filteredProjects.length} PROJECTS
                  </span>
                </div>

                {visibleProjects.length > 0 ? (
                  <div className="pf-grid">
                    {visibleProjects.map((project, index) => (
                      <ProjectCard
                        key={`${project.id}-${index}`}
                        project={project}
                        index={index}
                        isLead={
                          index === 0 && visibleProjects.length > 1
                        }
                        onOpen={setSelectedProject}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="pf-message">
                    <h3>No projects in this category.</h3>
                    <p>
                      Select another category to explore our work.
                    </p>
                  </div>
                )}

                <div className="pf-bottom">
                  <span>
                    SHOWING {visibleProjects.length} OF{' '}
                    {filteredProjects.length}
                  </span>

                  {visibleCount < filteredProjects.length && (
                    <button
                      className="pf-load-more"
                      type="button"
                      onClick={() =>
                        setVisibleCount((count) => count + 6)
                      }
                    >
                      Explore more projects
                      <ArrowIcon />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="pf-message">
                <h3>Our project portfolio is being prepared.</h3>
                <p>
                  Published projects will appear here
                  when they are available.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* ACCESSIBLE NATIVE PROJECT DETAILS MODAL */}
      <dialog
        ref={dialogRef}
        className="pf-dialog"
        aria-labelledby="pf-dialog-title"
        onClose={() => setSelectedProject(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close()
          }
        }}
      >
        {selectedProject && (
          <div className="pf-dialog-panel">
            <div className="pf-dialog-image">
              <ProjectArtwork project={selectedProject} />

              <button
                className="pf-dialog-close"
                type="button"
                aria-label="Close project details"
                onClick={() => dialogRef.current?.close()}
              >
                ×
              </button>
            </div>

            <div className="pf-dialog-body">
              <span className="pf-dialog-category">
                {selectedProject.category || 'SOVIET BUSINESS / PROJECT'}
              </span>

              <h2 id="pf-dialog-title">
                {selectedProject.title}
              </h2>

              {selectedProject.detailedDescription ? (
                <p>{selectedProject.detailedDescription}</p>
              ) : (
                <p>
                  Contact our team to learn more about
                  this project.
                </p>
              )}

              {selectedProject.location && (
                <div className="pf-dialog-location">
                  <span>LOCATION</span>
                  <strong>{selectedProject.location}</strong>
                </div>
              )}

              {/* Gallery action belongs inside the selected-project dialog,
                  never inside the project card's image button. */}
              <ProjectGalleryAction project={selectedProject} />

              <a
                href="#contact"
                className="pf-dialog-contact"
                onClick={() => dialogRef.current?.close()}
              >
                Discuss a similar project
                <ArrowIcon />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}