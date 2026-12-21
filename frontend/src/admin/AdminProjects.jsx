import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useState } from 'react'
import './AdminProjects.css'
import ProjectManageModal from './ProjectManageModal.jsx'
import ProjectCoverModal from './ProjectCoverModal.jsx'
import ProjectControlsModal from './ProjectControlsModal.jsx'

const PAGE_SIZE = 8
const STATUSES = ['PLANNED', 'ONGOING', 'COMPLETED']

function isEnabled(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function valueText(value) {
  return value === null || value === undefined || value === ''
    ? '--'
    : String(value)
}

// SQL Date columns represent calendar dates, not local timestamps.
function projectDate(value) {
  if (!value) return '--'
  const part = String(value).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(part)) return valueText(value)
  const parsed = new Date(`${part}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return valueText(value)
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'UTC',
    dateStyle: 'medium',
  }).format(parsed)
}

function updatedDate(value) {
  if (!value) return '--'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return valueText(value)
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
  }).format(parsed)
}

function ProjectCover({ path, title }) {
  const [broken, setBroken] = useState(false)

  if (!path || broken) {
    return (
      <div className="apj-cover-placeholder" aria-label="No project cover image">
        <span aria-hidden="true">S.</span>
      </div>
    )
  }

  return (
    <img
      className="apj-cover"
      src={uploadUrl(path)}
      alt={`Cover for ${title}`}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  )
}

function ProjectStatus({ status }) {
  const normalized = STATUSES.includes(status) ? status : 'UNKNOWN'
  return (
    <span className={`apj-progress apj-progress-${normalized.toLowerCase()}`}>
      <span className="apj-progress-dot" aria-hidden="true" />
      {normalized.charAt(0) + normalized.slice(1).toLowerCase()}
    </span>
  )
}

export default function AdminProjects({ token, onLogout }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [projectEditor, setProjectEditor] = useState(null)
  const [coverEditor, setCoverEditor] = useState(null)
  const [controlsEditor, setControlsEditor] = useState(null)
  const [feedback, setFeedback] = useState('')

  const [data, setData] = useState({
    loading: true,
    error: '',
    unauthorized: false,
    projects: [],
    categories: [],
  })

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const options = {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: controller.signal,
        }

        const [projectResponse, categoryResponse] = await Promise.all([
          apiFetch('/api/admin/projects', options),
          apiFetch('/api/admin/service-categories', options),
        ])

        const [projectsResult, categoriesResult] = await Promise.all([
          projectResponse.json().catch(() => null),
          categoryResponse.json().catch(() => null),
        ])

        if (controller.signal.aborted) return

        if (
          [401, 403].includes(projectResponse.status) ||
          [401, 403].includes(categoryResponse.status)
        ) {
          setData({
            loading: false,
            error: 'Your administrator session is not authorized.',
            unauthorized: true,
            projects: [],
            categories: [],
          })
          return
        }

        const projects = projectsResult?.projects ?? projectsResult?.data?.projects
        const categories = categoriesResult?.categories

        if (
          !projectResponse.ok ||
          projectsResult?.success !== true ||
          !Array.isArray(projects)
        ) {
          throw new Error(
            projectsResult?.message || 'Unable to load the projects register.'
          )
        }

        if (
          !categoryResponse.ok ||
          categoriesResult?.success !== true ||
          !Array.isArray(categories)
        ) {
          throw new Error(
            categoriesResult?.message || 'Unable to load service categories.'
          )
        }

        setData({
          loading: false,
          error: '',
          unauthorized: false,
          projects,
          categories,
        })
      } catch (error) {
        if (controller.signal.aborted) return

        setData((current) => ({
          ...current,
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to load projects.',
          unauthorized: false,
        }))
      }
    }

    load()
    return () => controller.abort()
  }, [token, refreshKey])

  function refresh() {
    setData((current) => ({ ...current, loading: true, error: '' }))
    setRefreshKey((value) => value + 1)
  }

  function projectSaved(message) {
    setProjectEditor(null)
    setFeedback(message || 'Project saved successfully.')
    refresh()
  }

  function coverSaved(message) {
    setFeedback(message || 'Project cover image saved successfully.')
    refresh()
  }

  function controlsSaved(message) {
    setFeedback(message || 'Project controls updated successfully.')
    refresh()
  }

  function projectDeleted(message) {
    setControlsEditor(null)
    setFeedback(message || 'Project deleted successfully.')
    refresh()
  }

  function resetFilters() {
    setSearch('')
    setStatusFilter('all')
    setVisibilityFilter('all')
    setCategoryFilter('all')
    setFeaturedOnly(false)
    setPage(1)
  }

  const categoriesById = new Map(
    data.categories.map((category) => [String(category.id), category])
  )

  function categoryFor(project) {
    return categoriesById.get(String(project.category_id))
  }

  function isPublished(project) {
    const category = categoryFor(project)
    return isEnabled(project.is_active) && Boolean(category && isEnabled(category.is_active))
  }

  const total = data.projects.length
  const published = data.projects.filter(isPublished).length
  const featuredPublished = data.projects.filter(
    (project) => isPublished(project) && isEnabled(project.is_featured)
  ).length
  const completed = data.projects.filter(
    (project) => project.status === 'COMPLETED'
  ).length

  const normalizedSearch = search.trim().toLowerCase()

  const filtered = data.projects.filter((project) => {
    const haystack = [
      project.title,
      project.slug,
      project.id,
      project.category_name,
      project.category_id,
      project.client_name,
      project.location,
      project.short_description,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch = !normalizedSearch || haystack.includes(normalizedSearch)
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter
    const matchesCategory = categoryFilter === 'all' || String(project.category_id) === categoryFilter
    const publicVisible = isPublished(project)
    const matchesVisibility =
      visibilityFilter === 'all' ||
      (visibilityFilter === 'published' && publicVisible) ||
      (visibilityFilter === 'hidden' && !publicVisible)
    const matchesFeatured = !featuredOnly || isEnabled(project.is_featured)

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCategory &&
      matchesVisibility &&
      matchesFeatured
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visible = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  return (
    <section className="apj-section">
      <div className="apj-heading">
        <div>
          <span className="apj-eyebrow">PORTFOLIO MANAGEMENT / PROJECT REGISTER</span>
          <h2>Projects portfolio</h2>
          <p>
            Explore registered projects, track progress, and review which work
            is visible on the public website.
          </p>
        </div>
        <div className="apj-heading-actions">
          <button
            className="apj-refresh"
            type="button"
            disabled={data.loading}
            onClick={refresh}
          >
            <span aria-hidden="true">&#8635;</span> Refresh projects
          </button>
        </div>
      </div>

      {feedback && (
        <div className="apj-feedback" role="status">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} aria-label="Dismiss project notification">×</button>
        </div>
      )}

      {!data.loading && !data.error && (
        <div className="apj-metrics" aria-label="Project statistics">
          <div className="apj-metric">
            <span>TOTAL PROJECTS</span>
            <strong>{total}</strong>
            <small>Registered portfolio records</small>
          </div>
          <div className="apj-metric">
            <span>PUBLISHED</span>
            <strong>{published}</strong>
            <small>Visible with active categories</small>
          </div>
          <div className="apj-metric">
            <span>FEATURED &amp; PUBLISHED</span>
            <strong>{featuredPublished}</strong>
            <small>Eligible for featured placement</small>
          </div>
          <div className="apj-metric">
            <span>COMPLETED</span>
            <strong>{completed}</strong>
            <small>Projects marked completed</small>
          </div>
        </div>
      )}

      {data.loading && (
        <div className="apj-state" role="status">Loading projects and categories...</div>
      )}

      {!data.loading && data.error && (
        <div className="apj-state apj-error" role="alert">
          <p>{data.error}</p>
          <button type="button" onClick={data.unauthorized ? onLogout : refresh}>
            {data.unauthorized ? 'Return to login' : 'Try again'}
          </button>
        </div>
      )}

      {!data.loading && !data.error && (
        <div className="apj-panel">
          <div className="apj-panel-header">
            <div>
              <span>PROJECT REGISTER</span>
              <strong>{filtered.length} matching projects</strong>
            </div>
            <span>Page {safePage} of {totalPages}</span>
          </div>

          <div className="apj-toolbar">
            <div className="apj-field apj-search">
              <label htmlFor="apj-search">Search projects</label>
              <input
                id="apj-search"
                type="search"
                value={search}
                maxLength={120}
                placeholder="Project ID, category ID, title, client, location..."
                onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              />
            </div>

            <div className="apj-field">
              <label htmlFor="apj-status">Project progress</label>
              <select
                id="apj-status"
                value={statusFilter}
                onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}
              >
                <option value="all">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="apj-field">
              <label htmlFor="apj-visibility">Public visibility</label>
              <select
                id="apj-visibility"
                value={visibilityFilter}
                onChange={(event) => { setVisibilityFilter(event.target.value); setPage(1) }}
              >
                <option value="all">All projects</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            <div className="apj-field">
              <label htmlFor="apj-category">Category</label>
              <select
                id="apj-category"
                value={categoryFilter}
                onChange={(event) => { setCategoryFilter(event.target.value); setPage(1) }}
              >
                <option value="all">All categories</option>
                {data.categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="apj-extra-filters">
            <label className="apj-check">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(event) => { setFeaturedOnly(event.target.checked); setPage(1) }}
              />
              Featured flag only
            </label>
            <div className="apj-filter-actions">
              <button
                type="button"
                className="apj-add"
                disabled={data.loading || Boolean(data.error) || data.categories.length === 0}
                onClick={() => {
                  setFeedback('')
                  setProjectEditor({ project: null })
                }}
                title={data.categories.length === 0
                  ? 'A service category is required before adding a project'
                  : undefined}
              >
                <span aria-hidden="true">+</span> Add project
              </button>
              <button type="button" className="apj-clear" onClick={resetFilters}>
                Clear filters
              </button>
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="apj-empty">
              <strong>No matching projects</strong>
              <p>Try changing the search or filters, or refresh the register.</p>
            </div>
          ) : (
            <div className="apj-table-scroll">
              <table className="apj-table">
                <thead>
                  <tr>
                    <th scope="col">Project / ID</th>
                    <th scope="col">Category / ID</th>
                    <th scope="col">Progress</th>
                    <th scope="col">Visibility</th>
                    <th scope="col">Featured</th>
                    <th scope="col">Order</th>
                    <th scope="col">Last updated</th>
                    <th scope="col" className="apj-action-heading">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((project) => {
                    const category = categoryFor(project)
                    const publicVisible = isPublished(project)
                    const categoryActive = Boolean(category && isEnabled(category.is_active))

                    return (
                      <tr key={project.id}>
                        <td>
                          <div className="apj-project-cell">
                            <ProjectCover
                              key={project.cover_image_path || 'no-cover'}
                              path={project.cover_image_path}
                              title={project.title}
                            />
                            <div className="apj-project-information">
                              <strong>{valueText(project.title)}</strong>
                              <small>/{valueText(project.slug)}</small>
                              <small className="apj-record-id">
                                Project ID: <b>{valueText(project.id)}</b>
                              </small>
                              {project.location && <span>{project.location}</span>}
                              {project.completion_date && (
                                <small>Completed: {projectDate(project.completion_date)}</small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="apj-category-information">
                            <span>{valueText(project.category_name)}</span>
                            <small className="apj-record-id">
                              Category ID: <b>{valueText(project.category_id)}</b>
                            </small>
                          </div>
                        </td>
                        <td><ProjectStatus status={project.status} /></td>
                        <td>
                          <span className={publicVisible ? 'apj-public apj-public-on' : 'apj-public apj-public-off'}>
                            {publicVisible ? 'Published' : 'Hidden'}
                          </span>
                          {isEnabled(project.is_active) && !categoryActive && (
                            <small className="apj-visibility-note">Category inactive</small>
                          )}
                        </td>
                        <td>
                          <span className={isEnabled(project.is_featured) ? 'apj-featured-on' : 'apj-featured-off'}>
                            {isEnabled(project.is_featured) ? 'Featured' : 'Standard'}
                          </span>
                        </td>
                        <td>{valueText(project.display_order)}</td>
                        <td>{updatedDate(project.updated_at)}</td>
                        <td className="apj-actions-cell">
                          <div className="apj-row-actions">
                            <button
                              type="button"
                              className="apj-inline-edit"
                              aria-label={`Edit project ${project.title}`}
                              onClick={() => { setFeedback(''); setProjectEditor({ project }) }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="apj-cover-action"
                              aria-label={`Upload or replace the cover image for project ${project.title}`}
                              onClick={() => { setFeedback(''); setCoverEditor({ project }) }}
                            >
                              Cover
                            </button>
                            <button
                              type="button"
                              className="apj-controls-action"
                              aria-label={`Manage status, featured placement, visibility, and deletion for ${project.title}`}
                              onClick={() => {
                                setFeedback('')
                                setControlsEditor({ project, categoryActive })
                              }}
                            >
                              Controls
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="apj-pagination">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
            >
              Previous
            </button>
            <span>{safePage} / {totalPages}</span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {projectEditor !== null && (
        <ProjectManageModal
          key={projectEditor.project?.id ?? 'new-project'}
          project={projectEditor.project}
          categories={data.categories}
          token={token}
          onClose={() => setProjectEditor(null)}
          onUnauthorized={onLogout}
          onSaved={projectSaved}
        />
      )}

      {coverEditor !== null && (
        <ProjectCoverModal
          key={`project-cover-${coverEditor.project.id}`}
          project={coverEditor.project}
          token={token}
          onClose={() => setCoverEditor(null)}
          onUnauthorized={onLogout}
          onSaved={coverSaved}
        />
      )}

      {controlsEditor !== null && (
        <ProjectControlsModal
          key={`project-controls-${controlsEditor.project.id}`}
          project={controlsEditor.project}
          categoryActive={controlsEditor.categoryActive}
          token={token}
          onClose={() => setControlsEditor(null)}
          onUnauthorized={onLogout}
          onChanged={controlsSaved}
          onDeleted={projectDeleted}
        />
      )}
    </section>
  )
}
