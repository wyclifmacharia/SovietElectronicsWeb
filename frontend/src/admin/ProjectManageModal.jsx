import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './ProjectManageModal.css'

const API_URL = '/api/admin/projects'
const STATUS_OPTIONS = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
]

function isEnabled(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function makeSlug(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 220)
    .replace(/-+$/, '')
}

function dateField(value) {
  if (!value) return ''
  const date = String(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''
}

function validDate(value) {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function initialForm(project, categories) {
  const defaultCategory =
    categories.find((category) => isEnabled(category.is_active)) ?? categories[0]

  return {
    categoryId: String(project?.category_id ?? defaultCategory?.id ?? ''),
    title: project?.title ?? '',
    slug: project?.slug ?? '',
    shortDescription: project?.short_description ?? '',
    description: project?.description ?? '',
    clientName: project?.client_name ?? '',
    location: project?.location ?? '',
    status: project?.status ?? 'PLANNED',
    startDate: dateField(project?.start_date),
    completionDate: dateField(project?.completion_date),
    displayOrder: String(project?.display_order ?? 0),
    // New projects start hidden until the administrator deliberately publishes them.
    // When editing, retain both existing flags: PUT writes the full project record.
    isActive: project ? isEnabled(project.is_active) : false,
    isFeatured: project ? isEnabled(project.is_featured) : false,
  }
}

export default function ProjectManageModal({
  project,
  categories,
  token,
  onClose,
  onUnauthorized,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const editing = Boolean(project)
  const [form, setForm] = useState(() => initialForm(project, categories))
  const [slugEdited, setSlugEdited] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    const oldOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = oldOverflow
      // Do not close the dialog here: React Strict Mode runs effect cleanup twice.
    }
  }, [])

  function change(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }

  function changeTitle(value) {
    setForm((previous) => ({
      ...previous,
      title: value,
      slug: slugEdited ? previous.slug : makeSlug(value),
    }))
    setError('')
  }

  function changeSlug(value) {
    setSlugEdited(true)
    change('slug', value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  function requestClose() {
    if (!saving) onClose()
  }

  async function saveProject(event) {
    event.preventDefault()
    if (saving) return

    const title = form.title.trim()
    const slug = form.slug.trim().toLowerCase()
    const categoryId = Number(form.categoryId)
    const orderText = form.displayOrder.trim()
    const displayOrder = Number(orderText)
    const shortDescription = form.shortDescription.trim()
    const description = form.description.trim()
    const clientName = form.clientName.trim()
    const location = form.location.trim()

    if (!title || !slug) {
      setError('Project title and slug are required.')
      return
    }
    if (title.length > 200 || slug.length > 220) {
      setError('Project title must be at most 200 characters and slug at most 220.')
      return
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError('Slug must use lowercase letters, numbers, and single hyphens.')
      return
    }
    if (!Number.isSafeInteger(categoryId) || categoryId <= 0 ||
        !categories.some((category) => Number(category.id) === categoryId)) {
      setError('Select an existing service category.')
      return
    }
    if (shortDescription.length > 500 || clientName.length > 150 || location.length > 200) {
      setError('Check field limits: summary 500, client 150, location 200 characters.')
      return
    }
    if (!STATUS_OPTIONS.some((option) => option.value === form.status)) {
      setError('Choose a valid project progress status.')
      return
    }
    if (!validDate(form.startDate) || !validDate(form.completionDate)) {
      setError('Enter valid dates using YYYY-MM-DD.')
      return
    }
    if (form.startDate && form.completionDate && form.completionDate < form.startDate) {
      setError('Completion date cannot be earlier than start date.')
      return
    }
    if (!/^\d+$/.test(orderText) || !Number.isSafeInteger(displayOrder) ||
        displayOrder < 0 || displayOrder > 2147483647) {
      setError('Display order must be a whole number from 0 to 2147483647.')
      return
    }

    // The backend PUT endpoint updates all fields. Never omit existing visibility
    // and featured flags, otherwise it may reset them to its defaults.
    const payload = {
      categoryId,
      title,
      slug,
      shortDescription,
      description,
      clientName,
      location,
      status: form.status,
      startDate: form.startDate || null,
      completionDate: form.completionDate || null,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      displayOrder,
    }

    setSaving(true)
    setError('')

    try {
      const response = await apiFetch(
        editing ? `${API_URL}/${project.id}` : API_URL,
        {
          method: editing ? 'PUT' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      )
      const result = await response.json().catch(() => null)

      if (response.status === 401 || response.status === 403) {
        onUnauthorized()
        return
      }

      if (!response.ok || result?.success !== true || !result?.project) {
        throw new Error(result?.message || 'Unable to save the project. Try again.')
      }

      onSaved(result.message || (editing ? 'Project updated successfully.' : 'Project created successfully.'))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save the project.')
    } finally {
      setSaving(false)
    }
  }

  const selectedCategory = categories.find(
    (category) => String(category.id) === form.categoryId
  )
  const categoryInactive = selectedCategory && !isEnabled(selectedCategory.is_active)

  return (
    <dialog
      ref={dialogRef}
      className="pme-dialog"
      aria-labelledby="pme-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
    >
      <div className="pme-modal">
        <header className="pme-header">
          <div>
            <span className="pme-eyebrow">SOVIET BUSINESS / PROJECT EDITOR</span>
            <h2 id="pme-dialog-title">{editing ? 'Edit project' : 'Add a project'}<span>.</span></h2>
            <p>{editing
              ? 'Update project details while preserving its existing publication settings.'
              : 'Register new portfolio work. You can add its cover image after creation.'}</p>
          </div>
          <button type="button" className="pme-close" onClick={requestClose} disabled={saving} aria-label="Close project editor">
            ×
          </button>
        </header>

        <form onSubmit={saveProject} noValidate>
          <div className="pme-content">
            {error && <div className="pme-error" role="alert">{error}</div>}

            <div className="pme-section-title">
              <strong>Project identity</strong>
              <span>Core information used across your portfolio</span>
            </div>

            <div className="pme-form-grid">
              <label className="pme-field pme-span-2">
                <span>Project title <b>*</b></span>
                <input autoFocus type="text" value={form.title} maxLength={200} onChange={(event) => changeTitle(event.target.value)} placeholder="e.g. Riverside Apartment Electrical Installation" required />
              </label>
              <label className="pme-field">
                <span>URL slug <b>*</b></span>
                <input type="text" value={form.slug} maxLength={220} onChange={(event) => changeSlug(event.target.value)} placeholder="riverside-apartment-electrical" required />
                <small>Unique, lowercase and hyphen-separated.</small>
              </label>
              <label className="pme-field">
                <span>Service category <b>*</b></span>
                <select value={form.categoryId} onChange={(event) => change('categoryId', event.target.value)} required>
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}{isEnabled(category.is_active) ? '' : ' (inactive)'}
                    </option>
                  ))}
                </select>
              </label>
              {categoryInactive && (
                <p className="pme-warning pme-span-2">This category is inactive. Projects linked to it will not appear publicly until the category is activated, even if the project is published.</p>
              )}
              <label className="pme-field pme-span-2">
                <span>Short description</span>
                <textarea value={form.shortDescription} maxLength={500} rows={2} onChange={(event) => change('shortDescription', event.target.value)} placeholder="An engaging summary of the work" />
                <small>{form.shortDescription.length} / 500 characters</small>
              </label>
              <label className="pme-field pme-span-2">
                <span>Full project description</span>
                <textarea value={form.description} rows={4} onChange={(event) => change('description', event.target.value)} placeholder="Scope, highlights, approach, outcomes..." />
              </label>
            </div>

            <div className="pme-section-title">
              <strong>Project details</strong>
              <span>Client, delivery stage, location and scheduling</span>
            </div>

            <div className="pme-form-grid">
              <label className="pme-field">
                <span>Client name</span>
                <input value={form.clientName} maxLength={150} onChange={(event) => change('clientName', event.target.value)} placeholder="Client or organisation" />
              </label>
              <label className="pme-field">
                <span>Location</span>
                <input value={form.location} maxLength={200} onChange={(event) => change('location', event.target.value)} placeholder="City, area or site" />
              </label>
              <label className="pme-field">
                <span>Progress status</span>
                <select value={form.status} onChange={(event) => change('status', event.target.value)}>
                  {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="pme-field">
                <span>Display order</span>
                <input type="number" min={0} max={2147483647} step={1} value={form.displayOrder} onChange={(event) => change('displayOrder', event.target.value)} />
                <small>Lower numbers appear first.</small>
              </label>
              <label className="pme-field">
                <span>Start date</span>
                <input type="date" value={form.startDate} onChange={(event) => change('startDate', event.target.value)} />
              </label>
              <label className="pme-field">
                <span>Completion date</span>
                <input type="date" value={form.completionDate} min={form.startDate || undefined} onChange={(event) => change('completionDate', event.target.value)} />
              </label>
            </div>

            <div className="pme-section-title">
              <strong>Website publication</strong>
              <span>These values are saved with the project record</span>
            </div>

            <div className="pme-choices">
              <label className="pme-choice">
                <span className="pme-choice-text"><strong>Publish project</strong><small>Show on the public website when its category is active.</small></span>
                <input type="checkbox" checked={form.isActive} onChange={(event) => change('isActive', event.target.checked)} />
              </label>
              <label className="pme-choice">
                <span className="pme-choice-text"><strong>Feature project</strong><small>Eligible for featured sections only when publicly visible.</small></span>
                <input type="checkbox" checked={form.isFeatured} onChange={(event) => change('isFeatured', event.target.checked)} />
              </label>
            </div>

            <div className="pme-note">
              <strong>Cover images are managed separately.</strong> This editor saves the project record. The next phase adds the dedicated cover-image upload and replacement tools.
            </div>
          </div>

          <footer className="pme-footer">
            <span><b>*</b> Required fields</span>
            <div>
              <button type="button" className="pme-cancel" onClick={requestClose} disabled={saving}>Cancel</button>
              <button type="submit" className="pme-save" disabled={saving || categories.length === 0}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
