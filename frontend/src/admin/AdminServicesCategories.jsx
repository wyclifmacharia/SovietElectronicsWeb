import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";

// import { useEffect, useState } from 'react'
// import './AdminServicesCategories.css'
// import './AdminServiceActions.css'
// import CategoryManageModal from './CategoryManageModal.jsx'
// import ServiceManageModal from './ServiceManageModal.jsx'

// const PAGE_SIZE = 8

// function isEnabled(value) {
//   return value === true || value === 1 || value === 'true'
// }

// function display(value) {
//   return value === null || value === undefined || value === ''
//     ? '—'
//     : String(value)
// }

// function formatDate(value) {
//   if (!value) return '—'

//   const date = new Date(value)

//   if (Number.isNaN(date.getTime())) {
//     return display(value)
//   }

//   return new Intl.DateTimeFormat('en-KE', {
//     timeZone: 'Africa/Nairobi',
//     dateStyle: 'medium',
//   }).format(date)
// }

// function ServiceImage({ path, name }) {
//   const [failed, setFailed] = useState(false)

//   if (!path || failed) {
//     return (
//       <div className="asc-image-placeholder" aria-hidden="true">
//         S.
//       </div>
//     )
//   }

//   return (
//     <img
//       className="asc-service-image"
//       src={path}
//       alt={name}
//       loading="lazy"
//       onError={() => setFailed(true)}
//     />
//   )
// }

// function StatusLabel({ active, label }) {
//   return (
//     <span
//       className={
//         active
//           ? 'asc-status asc-status-active'
//           : 'asc-status asc-status-inactive'
//       }
//     >
//       <span className="asc-status-dot" />
//       {label ?? (active ? 'Active' : 'Inactive')}
//     </span>
//   )
// }

// export default function AdminServicesCategories({
//   token,
//   onLogout,
// }) {
//   const [activeTab, setActiveTab] = useState('services')
//   const [search, setSearch] = useState('')
//   const [filter, setFilter] = useState('all')
//   const [page, setPage] = useState(1)
//   const [refreshKey, setRefreshKey] = useState(0)
//   const [categoryDialog, setCategoryDialog] = useState(null)
//   const [categoryFeedback, setCategoryFeedback] = useState('')
//   const [serviceDialog, setServiceDialog] = useState(null)
//   const [serviceFeedback, setServiceFeedback] = useState('')

//   const [listing, setListing] = useState({
//     loading: true,
//     error: '',
//     unauthorized: false,
//     services: [],
//     categories: [],
//   })

//   // ==========================================
//   // LOAD SERVICES AND CATEGORIES
//   // ==========================================

//   useEffect(() => {
//     const controller = new AbortController()

//     async function loadData() {
//       try {
//         const options = {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//           cache: 'no-store',
//           signal: controller.signal,
//         }

//         const [servicesResponse, categoriesResponse] =
//           await Promise.all([
//             fetch('/api/admin/services', options),
//             fetch('/api/admin/service-categories', options),
//           ])

//         const [servicesData, categoriesData] =
//           await Promise.all([
//             servicesResponse.json().catch(() => null),
//             categoriesResponse.json().catch(() => null),
//           ])

//         if (controller.signal.aborted) return

//         if (
//           [401, 403].includes(servicesResponse.status) ||
//           [401, 403].includes(categoriesResponse.status)
//         ) {
//           setListing({
//             loading: false,
//             error: 'Your administrator session is not authorized.',
//             unauthorized: true,
//             services: [],
//             categories: [],
//           })
//           return
//         }

//         if (
//           !servicesResponse.ok ||
//           servicesData?.success !== true ||
//           !Array.isArray(servicesData.services)
//         ) {
//           throw new Error(
//             servicesData?.message ||
//             'Unable to retrieve service records.'
//           )
//         }

//         if (
//           !categoriesResponse.ok ||
//           categoriesData?.success !== true ||
//           !Array.isArray(categoriesData.categories)
//         ) {
//           throw new Error(
//             categoriesData?.message ||
//             'Unable to retrieve service categories.'
//           )
//         }

//         setListing({
//           loading: false,
//           error: '',
//           unauthorized: false,
//           services: servicesData.services,
//           categories: categoriesData.categories,
//         })
//       } catch (error) {
//         if (controller.signal.aborted) return

//         setListing((current) => ({
//           ...current,
//           loading: false,
//           error:
//             error instanceof Error
//               ? error.message
//               : 'Unable to retrieve services and categories.',
//           unauthorized: false,
//         }))
//       }
//     }

//     loadData()

//     return () => controller.abort()
//   }, [token, refreshKey])

//   // ==========================================
//   // TABLE CONTROLS
//   // ==========================================

//   function selectTab(tab) {
//     setActiveTab(tab)
//     setSearch('')
//     setFilter('all')
//     setPage(1)
//   }

//   function refreshData() {
//     setListing((current) => ({
//       ...current,
//       loading: true,
//       error: '',
//     }))

//     setRefreshKey((value) => value + 1)
//   }

// function createNewCategory() {
//   setCategoryFeedback('')

//   setCategoryDialog({
//     category: null,
//     serviceCount: 0,
//   })
// }

// function manageCategory(category, serviceCount) {
//   setCategoryFeedback('')

//   setCategoryDialog({
//     category,
//     serviceCount,
//   })
// }

// function categorySaved(message) {
//   setCategoryFeedback(
//     message || 'Category changes saved successfully.'
//   )

//   refreshData()
// }

  

//   function createNewService() {
//     setServiceFeedback('')
//     setServiceDialog({ service: null })
//   }

//   function manageService(service) {
//     setServiceFeedback('')
//     setServiceDialog({ service })
//   }

//   function serviceSaved(message) {
//     setServiceFeedback(message || 'Service changes saved successfully.')
//     refreshData()
//   }

//   function resetFilters() {
//     setSearch('')
//     setFilter('all')
//     setPage(1)
//   }

//   function changePage(nextPage, totalPages) {
//     if (
//       listing.loading ||
//       nextPage < 1 ||
//       nextPage > totalPages
//     ) {
//       return
//     }

//     setPage(nextPage)
//   }

//   // ==========================================
//   // LIVE STATISTICS
//   // ==========================================

//   const services = listing.services
//   const categories = listing.categories

//   const activeServices = services.filter((item) =>
//     isEnabled(item.is_active)
//   ).length

//   const featuredServices = services.filter((item) =>
//     isEnabled(item.is_featured)
//   ).length

//   const activeCategories = categories.filter((item) =>
//     isEnabled(item.is_active)
//   ).length

//   // ==========================================
//   // CLIENT-SIDE SEARCH AND FILTERING
//   // ==========================================

//   const normalizedSearch = search.trim().toLowerCase()

//   const filteredServices = services.filter((service) => {
//     const content = [
//       service.name,
//       service.slug,
//       service.category_name,
//       service.short_description,
//       service.pricing_info,
//     ]
//       .filter(Boolean)
//       .join(' ')
//       .toLowerCase()

//     const matchesSearch =
//       !normalizedSearch ||
//       content.includes(normalizedSearch)

//     const active = isEnabled(service.is_active)
//     const featured = isEnabled(service.is_featured)

//     const matchesFilter =
//       filter === 'all' ||
//       (filter === 'active' && active) ||
//       (filter === 'inactive' && !active) ||
//       (filter === 'featured' && featured)

//     return matchesSearch && matchesFilter
//   })

//   const filteredCategories = categories.filter((category) => {
//     const content = [
//       category.name,
//       category.slug,
//       category.description,
//     ]
//       .filter(Boolean)
//       .join(' ')
//       .toLowerCase()

//     const matchesSearch =
//       !normalizedSearch ||
//       content.includes(normalizedSearch)

//     const active = isEnabled(category.is_active)

//     const matchesFilter =
//       filter === 'all' ||
//       (filter === 'active' && active) ||
//       (filter === 'inactive' && !active)

//     return matchesSearch && matchesFilter
//   })

//   const isServicesTab = activeTab === 'services'

//   const filteredRows = isServicesTab
//     ? filteredServices
//     : filteredCategories

//   const totalPages = Math.max(
//     1,
//     Math.ceil(filteredRows.length / PAGE_SIZE)
//   )

//   const visibleRows = filteredRows.slice(
//     (page - 1) * PAGE_SIZE,
//     page * PAGE_SIZE
//   )

//   // ==========================================
//   // RENDER ADMINISTRATOR PAGE
//   // ==========================================

//   return (
//     <section className="asc-section">

//       {/* PAGE HEADER */}

//       <div className="asc-page-header">
//         <div>
//           <span className="asc-eyebrow">
//             WEBSITE CONTENT / SERVICE CATALOGUE
//           </span>

//           <h2>Services & categories</h2>

//           <p>
//             Organize your business offerings, review service
//             availability, and maintain a structured catalogue.
//           </p>
//         </div>

//         <button
//           type="button"
//           className="asc-refresh"
//           onClick={refreshData}
//           disabled={listing.loading}
//         >
//           <span aria-hidden="true">↻</span>
//           Refresh catalogue
//         </button>
//       </div>
//       {categoryFeedback && (
//         <div className="asc-category-feedback" role="status" aria-live="polite">
//           {categoryFeedback}
//         </div>
//       )}
//       {serviceFeedback && (
//         <div className="asc-category-feedback" role="status" aria-live="polite">
//           {serviceFeedback}
//         </div>
//       )}

//       {/* LIVE SUMMARY */}

//       {!listing.loading && !listing.error && (
//         <div className="asc-summary-grid">
//           <div className="asc-summary-card">
//             <span>TOTAL SERVICES</span>
//             <strong>{services.length}</strong>
//             <small>Registered offerings</small>
//           </div>

//           <div className="asc-summary-card">
//             <span>ACTIVE SERVICES</span>
//             <strong>{activeServices}</strong>
//             <small>Enabled service records</small>
//           </div>

//           <div className="asc-summary-card">
//             <span>FEATURED SERVICES</span>
//             <strong>{featuredServices}</strong>
//             <small>Marked for promotion</small>
//           </div>

//           <div className="asc-summary-card">
//             <span>ACTIVE CATEGORIES</span>
//             <strong>{activeCategories}</strong>
//             <small>Of {categories.length} categories</small>
//           </div>
//         </div>
//       )}

//       {/* LOADING AND ERROR STATES */}

//       {listing.loading && (
//         <div className="asc-state" role="status">
//           Loading your services and categories...
//         </div>
//       )}

//       {!listing.loading && listing.error && (
//         <div className="asc-state asc-state-error" role="alert">
//           <p>{listing.error}</p>

//           <button
//             type="button"
//             onClick={
//               listing.unauthorized
//                 ? onLogout
//                 : refreshData
//             }
//           >
//             {listing.unauthorized
//               ? 'Return to login'
//               : 'Try again'}
//           </button>
//         </div>
//       )}

//       {/* SERVICES AND CATEGORIES TABS */}

//       {!listing.loading && !listing.error && (
//         <div className="asc-panel">

//           <div className="asc-tab-bar">
//             <div className="asc-tabs">
//               <button
//                 type="button"
//                 className={
//                   isServicesTab
//                     ? 'asc-tab asc-tab-active'
//                     : 'asc-tab'
//                 }
//                 aria-pressed={isServicesTab}
//                 onClick={() => selectTab('services')}
//               >
//                 Services
//                 <span>{services.length}</span>
//               </button>

//               <button
//                 type="button"
//                 className={
//                   !isServicesTab
//                     ? 'asc-tab asc-tab-active'
//                     : 'asc-tab'
//                 }
//                 aria-pressed={!isServicesTab}
//                 onClick={() => selectTab('categories')}
//               >
//                 Categories
//                 <span>{categories.length}</span>
//               </button>
//             </div>

//             {/* <span className="asc-tab-caption">
//               {isServicesTab
//                 ? 'SERVICE REGISTER'
//                 : 'CATEGORY REGISTER'}
//             </span> */}

// <div className="asc-tab-tools">
//   <span className="asc-tab-caption">
//     {isServicesTab
//       ? 'SERVICE REGISTER'
//       : 'CATEGORY REGISTER'}
//   </span>

//   {isServicesTab ? (
//     <button
//       type="button"
//       className="asc-add-category"
//       onClick={createNewService}
//       disabled={categories.length === 0}
//       title={categories.length === 0 ? 'Create a category first' : 'Create service'}
//     >
//       <span aria-hidden="true">+</span>
//       Add service
//     </button>
//   ) : (
//     <button
//       type="button"
//       className="asc-add-category"
//       onClick={createNewCategory}
//     >
//       <span aria-hidden="true">+</span>
//       Add category
//     </button>
//   )}
// </div>


//           </div>

//           {/* SEARCH AND FILTERS */}

//           <div className="asc-toolbar">
//             <div className="asc-search">
//               <label htmlFor="asc-search">
//                 Search {isServicesTab ? 'services' : 'categories'}
//               </label>

//               <input
//                 id="asc-search"
//                 type="search"
//                 value={search}
//                 onChange={(event) => {
//                   setSearch(event.target.value)
//                   setPage(1)
//                 }}
//                 placeholder={
//                   isServicesTab
//                     ? 'Service, category, description...'
//                     : 'Category name, slug, description...'
//                 }
//               />
//             </div>

//             <div className="asc-filter">
//               <label htmlFor="asc-filter">
//                 Visibility filter
//               </label>

//               <select
//                 id="asc-filter"
//                 value={filter}
//                 onChange={(event) => {
//                   setFilter(event.target.value)
//                   setPage(1)
//                 }}
//               >
//                 <option value="all">All records</option>
//                 <option value="active">Active only</option>
//                 <option value="inactive">Inactive only</option>

//                 {isServicesTab && (
//                   <option value="featured">
//                     Featured only
//                   </option>
//                 )}
//               </select>
//             </div>

//             <button
//               type="button"
//               className="asc-clear"
//               onClick={resetFilters}
//             >
//               Clear filters
//             </button>
//           </div>

//           {/* REGISTER HEADER */}

//           <div className="asc-register-heading">
//             <div>
//               <span>
//                 {isServicesTab
//                   ? 'BUSINESS SERVICES'
//                   : 'SERVICE CATEGORIES'}
//               </span>

//               <strong>
//                 {filteredRows.length} matching records
//               </strong>
//             </div>

//             <span>
//               Page {page} of {totalPages}
//             </span>
//           </div>

//           {/* SERVICES TABLE */}

//           {isServicesTab && visibleRows.length > 0 && (
//             <div className="asc-table-scroll">
//               <table className="asc-table">
//                 <thead>
//                   <tr>
//                     <th scope="col">Service</th>
//                     <th scope="col">Category</th>
//                     <th scope="col">Order</th>
//                     <th scope="col">Status</th>
//                     <th scope="col">Featured</th>
//                     <th scope="col">Updated</th>
//                     <th scope="col">Service actions</th>
//                     <th scope="col">Category actions</th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {visibleRows.map((service) => {
//                     const category = categories.find(
//                       (item) =>
//                         Number(item.id) ===
//                         Number(service.category_id)
//                     )

//                     // This button manages the category associated with this service.
//                     // Count all linked services, not just filtered/visible rows.
//                     const serviceCount = services.filter(
//                       (item) =>
//                         Number(item.category_id) ===
//                         Number(service.category_id)
//                     ).length

//                     const active = isEnabled(service.is_active)
//                     const featured = isEnabled(service.is_featured)

//                     const categoryActive =
//                       category
//                         ? isEnabled(category.is_active)
//                         : false

//                     return (
//                       <tr key={service.id}>
//                         <td>
//                           <div className="asc-service-cell">
//                             <ServiceImage
//                               key={service.image_path || 'empty'}
//                               path={service.image_path}
//                               name={service.name}
//                             />

//                             <div>
//                               <strong>
//                                 {display(service.name)}
//                               </strong>

//                               <small>
//                                 /{display(service.slug)}
//                               </small>

//                               {service.short_description && (
//                                 <p>
//                                   {service.short_description}
//                                 </p>
//                               )}
//                             </div>
//                           </div>
//                         </td>

//                         <td>
//                           {display(service.category_name)}
//                         </td>

//                         <td>
//                           {display(service.display_order)}
//                         </td>

//                         <td>
//                           <StatusLabel active={active} />

//                           {active && !categoryActive && (
//                             <small className="asc-category-warning">
//                               Category inactive
//                             </small>
//                           )}
//                         </td>

//                         <td>
//                           <span
//                             className={
//                               featured
//                                 ? 'asc-featured asc-featured-yes'
//                                 : 'asc-featured'
//                             }
//                           >
//                             {featured ? '★ Featured' : 'Standard'}
//                           </span>
//                         </td>

//                         <td>
//                           {formatDate(service.updated_at)}
//                         </td>

//                         <td>
//                           <button
//                             type="button"
//                             className="asc-manage-service"
//                             onClick={() => manageService(service)}
//                           >
//                             Manage service ↗
//                           </button>
//                         </td>

//                         <td>
//                           <button
//                             type="button"
//                             className="asc-manage-category"
//                             disabled={!category}
//                             onClick={() => {
//                               if (category) {
//                                 manageCategory(category, serviceCount)
//                               }
//                             }}
//                             title={category
//                               ? `Manage ${category.name} category`
//                               : 'Associated category unavailable'}
//                           >
//                             Manage category
//                           </button>
//                         </td>
//                       </tr>
//                     )
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {/* CATEGORIES TABLE */}

//           {!isServicesTab && visibleRows.length > 0 && (
//             <div className="asc-table-scroll">
//               <table className="asc-table asc-category-table">
//                 <thead>
//                   <tr>
//                     <th scope="col">Category</th>
//                     <th scope="col">Description</th>
//                     <th scope="col">Services</th>
//                     <th scope="col">Status</th>
//                     <th scope="col">Updated</th>
//                     <th scope="col">Actions</th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {visibleRows.map((category) => {
//                     const serviceCount = services.filter(
//                       (service) =>
//                         Number(service.category_id) ===
//                         Number(category.id)
//                     ).length

//                     return (
//                       <tr key={category.id}>
//                         <td>
//                           <strong className="asc-category-name">
//                             {display(category.name)}
//                           </strong>

//                           <small className="asc-category-slug">
//                             /{display(category.slug)}
//                           </small>
//                         </td>

//                         <td>
//                           <span className="asc-description">
//                             {display(category.description)}
//                           </span>
//                         </td>

//                         <td>{serviceCount}</td>

//                         <td>
//                           <StatusLabel
//                             active={isEnabled(category.is_active)}
//                           />
//                         </td>

//                         <td>
//                           {formatDate(category.updated_at)}
//                         </td>

//                         <td>
//                           <button
//                             type="button"
//                             className="asc-manage-category"
//                             onClick={() => manageCategory(category, serviceCount)}
//                           >
//                             Manage category ↗
//                           </button>
//                         </td>
//                       </tr>
//                     )
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {/* EMPTY STATE */}

//           {visibleRows.length === 0 && (
//             <div className="asc-empty">
//               <strong>No matching records</strong>

//               <p>
//                 No {isServicesTab ? 'services' : 'categories'}
//                 {' '}match your current selection.
//               </p>

//               {(search || filter !== 'all') && (
//                 <button
//                   type="button"
//                   onClick={resetFilters}
//                 >
//                   Clear filters
//                 </button>
//               )}
//             </div>
//           )}

//           {/* PAGINATION */}

//           <div className="asc-pagination">
//             <button
//               type="button"
//               disabled={page <= 1}
//               onClick={() =>
//                 changePage(page - 1, totalPages)
//               }
//             >
//               ← Previous
//             </button>

//             <span>{page} / {totalPages}</span>

//             <button
//               type="button"
//               disabled={page >= totalPages}
//               onClick={() =>
//                 changePage(page + 1, totalPages)
//               }
//             >
//               Next →
//             </button>
//           </div>

//         </div>
      
//       )}

//       {serviceDialog !== null && (
//         <ServiceManageModal
//           key={serviceDialog.service ? `service-${serviceDialog.service.id}` : 'new-service'}
//           service={serviceDialog.service}
//           categories={categories}
//           token={token}
//           onClose={() => setServiceDialog(null)}
//           onUnauthorized={onLogout}
//           onSaved={serviceSaved}
//         />
//       )}

//       {categoryDialog !== null && (
//         <CategoryManageModal
//           key={
//             categoryDialog.category
//               ? `category-${categoryDialog.category.id}`
//               : 'new-category'
//           }
//           category={categoryDialog.category}
//           serviceCount={categoryDialog.serviceCount}
//           token={token}
//           onClose={() => setCategoryDialog(null)}
//           onUnauthorized={onLogout}
//           onSaved={categorySaved}
//         />
//       )}
//     </section>
//   )
// }


import { useEffect, useState } from 'react'
import './AdminServicesCategories.css'
import './AdminServiceActions.css'
import CategoryManageModal from './CategoryManageModal.jsx'
import ServiceManageModal from './ServiceManageModal.jsx'
import ServiceOfferingsModal from './ServiceOfferingsModal.jsx'
import ServiceControlsModal from './ServiceControlsModal.jsx'

const PAGE_SIZE = 8

function isEnabled(value) {
  return value === true || value === 1 || value === 'true'
}

function display(value) {
  return value === null || value === undefined || value === ''
    ? '—'
    : String(value)
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return display(value)
  }

  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
  }).format(date)
}

function ServiceImage({ path, name }) {
  const [failed, setFailed] = useState(false)

  if (!path || failed) {
    return (
      <div className="asc-image-placeholder" aria-hidden="true">
        S.
      </div>
    )
  }

  return (
    <img
      className="asc-service-image"
      src={uploadUrl(path)}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

function StatusLabel({ active, label }) {
  return (
    <span
      className={
        active
          ? 'asc-status asc-status-active'
          : 'asc-status asc-status-inactive'
      }
    >
      <span className="asc-status-dot" />
      {label ?? (active ? 'Active' : 'Inactive')}
    </span>
  )
}

export default function AdminServicesCategories({
  token,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('services')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [categoryDialog, setCategoryDialog] = useState(null)
  const [categoryFeedback, setCategoryFeedback] = useState('')
  const [serviceDialog, setServiceDialog] = useState(null)
  const [serviceFeedback, setServiceFeedback] = useState('')
  const [offeringsService, setOfferingsService] = useState(null)
  const [serviceControls, setServiceControls] = useState(null)

  const [listing, setListing] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    services: [],
    categories: [],
  })

  // ==========================================
  // LOAD SERVICES AND CATEGORIES
  // ==========================================

  useEffect(() => {
    const controller = new AbortController()

    async function loadData() {
      try {
        const options = {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
          signal: controller.signal,
        }

        const [servicesResponse, categoriesResponse] =
          await Promise.all([
            apiFetch('/api/admin/services', options),
            apiFetch('/api/admin/service-categories', options),
          ])

        const [servicesData, categoriesData] =
          await Promise.all([
            servicesResponse.json().catch(() => null),
            categoriesResponse.json().catch(() => null),
          ])

        if (controller.signal.aborted) return

        if (
          [401, 403].includes(servicesResponse.status) ||
          [401, 403].includes(categoriesResponse.status)
        ) {
          setListing({
            loading: false,
            error: 'Your administrator session is not authorized.',
            unauthorized: true,
            services: [],
            categories: [],
          })
          return
        }

        if (
          !servicesResponse.ok ||
          servicesData?.success !== true ||
          !Array.isArray(servicesData.services)
        ) {
          throw new Error(
            servicesData?.message ||
            'Unable to retrieve service records.'
          )
        }

        if (
          !categoriesResponse.ok ||
          categoriesData?.success !== true ||
          !Array.isArray(categoriesData.categories)
        ) {
          throw new Error(
            categoriesData?.message ||
            'Unable to retrieve service categories.'
          )
        }

        setListing({
          loading: false,
          error: '',
          unauthorized: false,
          services: servicesData.services,
          categories: categoriesData.categories,
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setListing((current) => ({
          ...current,
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unable to retrieve services and categories.',
          unauthorized: false,
        }))
      }
    }

    loadData()

    return () => controller.abort()
  }, [token, refreshKey])

  // ==========================================
  // TABLE CONTROLS
  // ==========================================

  function selectTab(tab) {
    setActiveTab(tab)
    setSearch('')
    setFilter('all')
    setPage(1)
  }

  function refreshData() {
    setListing((current) => ({
      ...current,
      loading: true,
      error: '',
    }))

    setRefreshKey((value) => value + 1)
  }

function createNewCategory() {
  setCategoryFeedback('')

  setCategoryDialog({
    category: null,
    serviceCount: 0,
  })
}

function manageCategory(category, serviceCount) {
  setCategoryFeedback('')

  setCategoryDialog({
    category,
    serviceCount,
  })
}

function categorySaved(message) {
  setCategoryFeedback(
    message || 'Category changes saved successfully.'
  )

  refreshData()
}

  

  function createNewService() {
    setServiceFeedback('')
    setServiceDialog({ service: null })
  }

  function manageService(service) {
    setServiceFeedback('')
    setServiceDialog({ service })
  }

  function manageServiceControls(service, categoryActive) {
    setServiceFeedback('')
    setServiceControls({ service, categoryActive })
  }

  function serviceControlsChanged(message) {
    setServiceFeedback(message || 'Service settings updated successfully.')
    refreshData()
  }

  function serviceSaved(message) {
    setServiceFeedback(message || 'Service changes saved successfully.')
    refreshData()
  }

  function resetFilters() {
    setSearch('')
    setFilter('all')
    setPage(1)
  }

  function changePage(nextPage, totalPages) {
    if (
      listing.loading ||
      nextPage < 1 ||
      nextPage > totalPages
    ) {
      return
    }

    setPage(nextPage)
  }

  // ==========================================
  // LIVE STATISTICS
  // ==========================================

  const services = listing.services
  const categories = listing.categories

  const activeServices = services.filter((item) =>
    isEnabled(item.is_active)
  ).length

  const featuredServices = services.filter((item) =>
    isEnabled(item.is_featured)
  ).length

  const activeCategories = categories.filter((item) =>
    isEnabled(item.is_active)
  ).length

  // ==========================================
  // CLIENT-SIDE SEARCH AND FILTERING
  // ==========================================

  const normalizedSearch = search.trim().toLowerCase()

  const filteredServices = services.filter((service) => {
    const content = [
      service.name,
      service.slug,
      service.category_name,
      service.short_description,
      service.pricing_info,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      !normalizedSearch ||
      content.includes(normalizedSearch)

    const active = isEnabled(service.is_active)
    const featured = isEnabled(service.is_featured)

    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && active) ||
      (filter === 'inactive' && !active) ||
      (filter === 'featured' && featured)

    return matchesSearch && matchesFilter
  })

  const filteredCategories = categories.filter((category) => {
    const content = [
      category.name,
      category.slug,
      category.description,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      !normalizedSearch ||
      content.includes(normalizedSearch)

    const active = isEnabled(category.is_active)

    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && active) ||
      (filter === 'inactive' && !active)

    return matchesSearch && matchesFilter
  })

  const isServicesTab = activeTab === 'services'

  const filteredRows = isServicesTab
    ? filteredServices
    : filteredCategories

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / PAGE_SIZE)
  )

  const visibleRows = filteredRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  )

  // ==========================================
  // RENDER ADMINISTRATOR PAGE
  // ==========================================

  return (
    <section className="asc-section">

      {/* PAGE HEADER */}

      <div className="asc-page-header">
        <div>
          <span className="asc-eyebrow">
            WEBSITE CONTENT / SERVICE CATALOGUE
          </span>

          <h2>Services & categories</h2>

          <p>
            Organize your business offerings, review service
            availability, and maintain a structured catalogue.
          </p>
        </div>

        <button
          type="button"
          className="asc-refresh"
          onClick={refreshData}
          disabled={listing.loading}
        >
          <span aria-hidden="true">↻</span>
          Refresh catalogue
        </button>
      </div>
      {categoryFeedback && (
        <div className="asc-category-feedback" role="status" aria-live="polite">
          {categoryFeedback}
        </div>
      )}
      {serviceFeedback && (
        <div className="asc-category-feedback" role="status" aria-live="polite">
          {serviceFeedback}
        </div>
      )}

      {/* LIVE SUMMARY */}

      {!listing.loading && !listing.error && (
        <div className="asc-summary-grid">
          <div className="asc-summary-card">
            <span>TOTAL SERVICES</span>
            <strong>{services.length}</strong>
            <small>Registered offerings</small>
          </div>

          <div className="asc-summary-card">
            <span>ACTIVE SERVICES</span>
            <strong>{activeServices}</strong>
            <small>Enabled service records</small>
          </div>

          <div className="asc-summary-card">
            <span>FEATURED SERVICES</span>
            <strong>{featuredServices}</strong>
            <small>Marked for promotion</small>
          </div>

          <div className="asc-summary-card">
            <span>ACTIVE CATEGORIES</span>
            <strong>{activeCategories}</strong>
            <small>Of {categories.length} categories</small>
          </div>
        </div>
      )}

      {/* LOADING AND ERROR STATES */}

      {listing.loading && (
        <div className="asc-state" role="status">
          Loading your services and categories...
        </div>
      )}

      {!listing.loading && listing.error && (
        <div className="asc-state asc-state-error" role="alert">
          <p>{listing.error}</p>

          <button
            type="button"
            onClick={
              listing.unauthorized
                ? onLogout
                : refreshData
            }
          >
            {listing.unauthorized
              ? 'Return to login'
              : 'Try again'}
          </button>
        </div>
      )}

      {/* SERVICES AND CATEGORIES TABS */}

      {!listing.loading && !listing.error && (
        <div className="asc-panel">

          <div className="asc-tab-bar">
            <div className="asc-tabs">
              <button
                type="button"
                className={
                  isServicesTab
                    ? 'asc-tab asc-tab-active'
                    : 'asc-tab'
                }
                aria-pressed={isServicesTab}
                onClick={() => selectTab('services')}
              >
                Services
                <span>{services.length}</span>
              </button>

              <button
                type="button"
                className={
                  !isServicesTab
                    ? 'asc-tab asc-tab-active'
                    : 'asc-tab'
                }
                aria-pressed={!isServicesTab}
                onClick={() => selectTab('categories')}
              >
                Categories
                <span>{categories.length}</span>
              </button>
            </div>

            {/* <span className="asc-tab-caption">
              {isServicesTab
                ? 'SERVICE REGISTER'
                : 'CATEGORY REGISTER'}
            </span> */}

<div className="asc-tab-tools">
  <span className="asc-tab-caption">
    {isServicesTab
      ? 'SERVICE REGISTER'
      : 'CATEGORY REGISTER'}
  </span>

  {isServicesTab ? (
    <button
      type="button"
      className="asc-add-category"
      onClick={createNewService}
      disabled={categories.length === 0}
      title={categories.length === 0 ? 'Create a category first' : 'Create service'}
    >
      <span aria-hidden="true">+</span>
      Add service
    </button>
  ) : (
    <button
      type="button"
      className="asc-add-category"
      onClick={createNewCategory}
    >
      <span aria-hidden="true">+</span>
      Add category
    </button>
  )}
</div>


          </div>

          {/* SEARCH AND FILTERS */}

          <div className="asc-toolbar">
            <div className="asc-search">
              <label htmlFor="asc-search">
                Search {isServicesTab ? 'services' : 'categories'}
              </label>

              <input
                id="asc-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder={
                  isServicesTab
                    ? 'Service, category, description...'
                    : 'Category name, slug, description...'
                }
              />
            </div>

            <div className="asc-filter">
              <label htmlFor="asc-filter">
                Visibility filter
              </label>

              <select
                id="asc-filter"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value)
                  setPage(1)
                }}
              >
                <option value="all">All records</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>

                {isServicesTab && (
                  <option value="featured">
                    Featured only
                  </option>
                )}
              </select>
            </div>

            <button
              type="button"
              className="asc-clear"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          </div>

          {/* REGISTER HEADER */}

          <div className="asc-register-heading">
            <div>
              <span>
                {isServicesTab
                  ? 'BUSINESS SERVICES'
                  : 'SERVICE CATEGORIES'}
              </span>

              <strong>
                {filteredRows.length} matching records
              </strong>
            </div>

            <span>
              Page {page} of {totalPages}
            </span>
          </div>

          {/* SERVICES TABLE */}

          {isServicesTab && visibleRows.length > 0 && (
            <div className="asc-table-scroll">
              <table className="asc-table">
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Category</th>
                    <th scope="col">Order</th>
                    <th scope="col">Status</th>
                    <th scope="col">Featured</th>
                    <th scope="col">Updated</th>
                    <th scope="col">Service actions</th>
                    <th scope="col">Category actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((service) => {
                    const category = categories.find(
                      (item) =>
                        Number(item.id) ===
                        Number(service.category_id)
                    )

                    // This button manages the category associated with this service.
                    // Count all linked services, not just filtered/visible rows.
                    const serviceCount = services.filter(
                      (item) =>
                        Number(item.category_id) ===
                        Number(service.category_id)
                    ).length

                    const active = isEnabled(service.is_active)
                    const featured = isEnabled(service.is_featured)

                    const categoryActive =
                      category
                        ? isEnabled(category.is_active)
                        : false

                    return (
                      <tr key={service.id}>
                        <td>
                          <div className="asc-service-cell">
                            <ServiceImage
                              key={service.image_path || 'empty'}
                              path={service.image_path}
                              name={service.name}
                            />

                            <div>
                              <strong>
                                {display(service.name)}
                              </strong>

                              <small>
                                /{display(service.slug)}
                              </small>

                              {service.short_description && (
                                <p>
                                  {service.short_description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          {display(service.category_name)}
                        </td>

                        <td>
                          {display(service.display_order)}
                        </td>

                        <td>
                          <StatusLabel active={active} />

                          {active && !categoryActive && (
                            <small className="asc-category-warning">
                              Category inactive
                            </small>
                          )}
                        </td>

                        <td>
                          <span
                            className={
                              featured
                                ? 'asc-featured asc-featured-yes'
                                : 'asc-featured'
                            }
                          >
                            {featured ? '★ Featured' : 'Standard'}
                          </span>
                        </td>

                        <td>
                          {formatDate(service.updated_at)}
                        </td>

                        <td>
                          <div className="asc-service-row-actions">
                            <button
                              type="button"
                              className="asc-quick-controls asc-offerings-action"
                              onClick={() => setOfferingsService(service)}
                            >
                              Offerings ↗
                            </button>
                            <button
                              type="button"
                              className="asc-manage-service"
                              onClick={() => manageService(service)}
                            >
                              Edit ↗
                            </button>
                            <button
                              type="button"
                              className="asc-quick-controls"
                              onClick={() => manageServiceControls(service, categoryActive)}
                            >
                               Delete ↗
                            </button>
                          </div>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="asc-manage-category"
                            disabled={!category}
                            onClick={() => {
                              if (category) {
                                manageCategory(category, serviceCount)
                              }
                            }}
                            title={category
                              ? `Manage ${category.name} category`
                              : 'Associated category unavailable'}
                          >
                            Category
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* CATEGORIES TABLE */}

          {!isServicesTab && visibleRows.length > 0 && (
            <div className="asc-table-scroll">
              <table className="asc-table asc-category-table">
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Description</th>
                    <th scope="col">Services</th>
                    <th scope="col">Status</th>
                    <th scope="col">Updated</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((category) => {
                    const serviceCount = services.filter(
                      (service) =>
                        Number(service.category_id) ===
                        Number(category.id)
                    ).length

                    return (
                      <tr key={category.id}>
                        <td>
                          <strong className="asc-category-name">
                            {display(category.name)}
                          </strong>

                          <small className="asc-category-slug">
                            /{display(category.slug)}
                          </small>
                        </td>

                        <td>
                          <span className="asc-description">
                            {display(category.description)}
                          </span>
                        </td>

                        <td>{serviceCount}</td>

                        <td>
                          <StatusLabel
                            active={isEnabled(category.is_active)}
                          />
                        </td>

                        <td>
                          {formatDate(category.updated_at)}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="asc-manage-category"
                            onClick={() => manageCategory(category, serviceCount)}
                          >
                            Manage category ↗
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* EMPTY STATE */}

          {visibleRows.length === 0 && (
            <div className="asc-empty">
              <strong>No matching records</strong>

              <p>
                No {isServicesTab ? 'services' : 'categories'}
                {' '}match your current selection.
              </p>

              {(search || filter !== 'all') && (
                <button
                  type="button"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* PAGINATION */}

          <div className="asc-pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() =>
                changePage(page - 1, totalPages)
              }
            >
              ← Previous
            </button>

            <span>{page} / {totalPages}</span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() =>
                changePage(page + 1, totalPages)
              }
            >
              Next →
            </button>
          </div>

        </div>
      
      )}

      {serviceDialog !== null && (
        <ServiceManageModal
          key={serviceDialog.service ? `service-${serviceDialog.service.id}` : 'new-service'}
          service={serviceDialog.service}
          categories={categories}
          token={token}
          onClose={() => setServiceDialog(null)}
          onUnauthorized={onLogout}
          onSaved={serviceSaved}
        />
      )}

      {offeringsService !== null && (
        <ServiceOfferingsModal
          key={`service-offerings-${offeringsService.id}`}
          service={offeringsService}
          token={token}
          onClose={() => setOfferingsService(null)}
          onUnauthorized={onLogout}
        />
      )}

      {serviceControls !== null && (
        <ServiceControlsModal
          key={`service-controls-${serviceControls.service.id}`}
          service={serviceControls.service}
          categoryActive={serviceControls.categoryActive}
          token={token}
          onClose={() => setServiceControls(null)}
          onUnauthorized={onLogout}
          onChanged={serviceControlsChanged}
          onDeleted={serviceControlsChanged}
        />
      )}

      {categoryDialog !== null && (
        <CategoryManageModal
          key={
            categoryDialog.category
              ? `category-${categoryDialog.category.id}`
              : 'new-category'
          }
          category={categoryDialog.category}
          serviceCount={categoryDialog.serviceCount}
          token={token}
          onClose={() => setCategoryDialog(null)}
          onUnauthorized={onLogout}
          onSaved={categorySaved}
        />
      )}
    </section>
  )
}

