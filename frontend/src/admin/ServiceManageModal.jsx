import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useRef, useState } from 'react'
import './ServiceManageModal.css'

const API_URL = '/api/admin/services'

function isEnabled(value) {
  return value === true || value === 1 || value === 'true'
}

function makeSlug(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

function initialForm(service, categories) {
  const defaultCategory =
    categories.find((item) => isEnabled(item.is_active)) ?? categories[0]

  return {
    categoryId: String(service?.category_id ?? defaultCategory?.id ?? ''),
    name: service?.name ?? '',
    slug: service?.slug ?? '',
    shortDescription: service?.short_description ?? '',
    description: service?.description ?? '',
    pricingInfo: service?.pricing_info ?? '',
    displayOrder: String(service?.display_order ?? 0),
    isActive: service ? isEnabled(service.is_active) : true,
    isFeatured: service ? isEnabled(service.is_featured) : false,
  }
}

export default function ServiceManageModal({
  service,
  categories,
  token,
  onClose,
  onUnauthorized,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const imageInputRef = useRef(null)
  const previewObjectUrlRef = useRef(null)
  const isEditing = Boolean(service)

  const [form, setForm] = useState(() => initialForm(service, categories))
  const [slugEdited, setSlugEdited] = useState(isEditing)
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewFailed, setPreviewFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [unauthorized, setUnauthorized] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const previousOverflow = document.body.style.overflow

    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      // Do not close the dialog during Strict Mode effect cleanup.
    }
  }, [])

  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current)
      }
    }
  }, [])

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }

  function handleNameChange(value) {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: slugEdited ? previous.slug : makeSlug(value),
    }))
    setError('')
  }

  function handleSlugChange(value) {
    setSlugEdited(true)
    updateField('slug', value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  function clearPreview() {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current)
      previewObjectUrlRef.current = null
    }
    setPreviewUrl('')
    setImageFile(null)
    setPreviewFailed(false)
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  function chooseImage(event) {
    const file = event.target.files?.[0] ?? null
    clearPreview()
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a supported image file.')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    previewObjectUrlRef.current = objectUrl
    setImageFile(file)
    setPreviewUrl(objectUrl)
  }

  async function saveService(event) {
    event.preventDefault()
    if (saving || unauthorized) return

    const name = form.name.trim()
    const slug = form.slug.trim().toLowerCase()
    const categoryId = Number(form.categoryId)
    const displayOrder = Number(form.displayOrder.trim())

    if (!name || !slug) {
      setError('Service name and slug are required.')
      return
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError('Use lowercase letters, numbers and single hyphens in the slug.')
      return
    }

    if (!Number.isSafeInteger(categoryId) || categoryId <= 0 ||
      !categories.some((item) => Number(item.id) === categoryId)) {
      setError('Please select a valid service category.')
      return
    }

    if (!/^-?\d+$/.test(form.displayOrder.trim()) ||
      !Number.isSafeInteger(displayOrder) ||
      displayOrder < -2147483648 || displayOrder > 2147483647) {
      setError('Display order must be a whole number within the supported range.')
      return
    }

    const formData = new FormData()
    formData.append('categoryId', String(categoryId))
    formData.append('name', name)
    formData.append('slug', slug)
    formData.append('shortDescription', form.shortDescription.trim())
    formData.append('description', form.description.trim())
    formData.append('pricingInfo', form.pricingInfo.trim())
    formData.append('displayOrder', String(displayOrder))
    formData.append('isActive', String(form.isActive))
    formData.append('isFeatured', String(form.isFeatured))
    if (imageFile) formData.append('image', imageFile)

    setSaving(true)
    setError('')

    try {
      const response = await apiFetch(
        isEditing ? `${API_URL}/${service.id}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      )
      const result = await response.json().catch(() => null)

      if (response.status === 401 || response.status === 403) {
        setUnauthorized(true)
        throw new Error('Your administrator session is not authorized.')
      }

      if (!response.ok || result?.success !== true) {
        throw new Error(
          result?.message || `Unable to save service (HTTP ${response.status}).`
        )
      }

      onSaved?.(result.message || 'Service saved successfully.')
      dialogRef.current?.close()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to save this service.'
      )
    } finally {
      setSaving(false)
    }
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget || saving) return
    const rect = event.currentTarget.getBoundingClientRect()
    const outside = event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom
    if (outside) event.currentTarget.close()
  }

  const imageSource = previewUrl || service?.image_path || ''

  return (
    <dialog
      ref={dialogRef}
      className="assm-modal"
      aria-labelledby="assm-title"
      onClose={onClose}
      onCancel={(event) => { if (saving) event.preventDefault() }}
      onClick={handleBackdropClick}
    >
      <header className="assm-header">
        <div>
          <span className="assm-eyebrow">SOVIET BUSINESS / SERVICE CATALOGUE</span>
          <h3 id="assm-title">{isEditing ? 'Manage service' : 'Add new service'}</h3>
          <p>
            {isEditing
              ? 'Edit this service and its public website presentation.'
              : 'Create a service for your public website catalogue.'}
          </p>
        </div>
        <button
          type="button"
          className="assm-close"
          aria-label="Close service editor"
          disabled={saving}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </header>

      {isEditing && (
        <div className="assm-summary">
          <span>EDITING SERVICE</span>
          <strong>{service.name}</strong>
          <small>/{service.slug}</small>
        </div>
      )}

      {error && <p className="assm-error" role="alert">{error}</p>}
      {unauthorized && (
        <div className="assm-login">
          <button type="button" onClick={onUnauthorized}>Return to login</button>
        </div>
      )}

      <form className="assm-form" onSubmit={saveService}>
        <section className="assm-section">
          <span className="assm-section-label">01 / SERVICE IDENTITY</span>
          <h4>Service details</h4>

          <div className="assm-field">
            <label htmlFor="assm-category">Service category *</label>
            <select
              id="assm-category"
              value={form.categoryId}
              onChange={(event) => updateField('categoryId', event.target.value)}
              disabled={saving || unauthorized}
              required
            >
              <option value="">Choose a category</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{isEnabled(item.is_active) ? '' : ' (Inactive)'}
                </option>
              ))}
            </select>
            <small>Inactive categories keep their services hidden from the public website.</small>
          </div>

          <div className="assm-field-grid">
            <div className="assm-field">
              <label htmlFor="assm-name">Service name *</label>
              <input
                id="assm-name"
                value={form.name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="Residential Electrical Installation"
                disabled={saving || unauthorized}
                required
                maxLength={160}
              />
            </div>
            <div className="assm-field">
              <label htmlFor="assm-slug">URL slug *</label>
              <input
                id="assm-slug"
                value={form.slug}
                onChange={(event) => handleSlugChange(event.target.value)}
                placeholder="residential-electrical-installation"
                disabled={saving || unauthorized}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={120}
              />
            </div>
          </div>

          <div className="assm-field">
            <label htmlFor="assm-short-description">Short description</label>
            <textarea
              id="assm-short-description"
              rows={2}
              value={form.shortDescription}
              onChange={(event) => updateField('shortDescription', event.target.value)}
              placeholder="A concise overview for service cards..."
              disabled={saving || unauthorized}
              maxLength={500}
            />
          </div>
          <div className="assm-field">
            <label htmlFor="assm-description">Full service description</label>
            <textarea
              id="assm-description"
              rows={5}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Describe the service, benefits and scope of work..."
              disabled={saving || unauthorized}
            />
          </div>
          <div className="assm-field">
            <label htmlFor="assm-pricing">Pricing information</label>
            <textarea
              id="assm-pricing"
              rows={2}
              value={form.pricingInfo}
              onChange={(event) => updateField('pricingInfo', event.target.value)}
              placeholder="Quotation on request"
              disabled={saving || unauthorized}
              maxLength={500}
            />
          </div>
        </section>

        <section className="assm-section">
          <span className="assm-section-label">02 / IMAGE PRESENTATION</span>
          <h4>Service image</h4>
          <div className="assm-image-row">
            <div className="assm-image-frame">
              {imageSource && !previewFailed ? (
                <img
                  src={uploadUrl(imageSource)}
                  alt={form.name ? `Preview of ${form.name}` : 'Service preview'}
                  onError={() => setPreviewFailed(true)}
                />
              ) : (
                <span aria-hidden="true">S.</span>
              )}
            </div>
            <div className="assm-image-controls">
              <label htmlFor="assm-image">Upload image</label>
              <input
                id="assm-image"
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={chooseImage}
                disabled={saving || unauthorized}
              />
              <small>
                {isEditing
                  ? 'Leave empty to keep the existing image. Selecting a new file replaces it on save.'
                  : 'Select an image for this service. You can also add one later.'}
              </small>
              {imageFile && (
                <button
                  type="button"
                  className="assm-inline-button"
                  disabled={saving}
                  onClick={clearPreview}
                >
                  Cancel new image selection
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="assm-section">
          <span className="assm-section-label">03 / PUBLICATION SETTINGS</span>
          <h4>Visibility & placement</h4>
          <div className="assm-field assm-order-field">
            <label htmlFor="assm-order">Display order *</label>
            <input
              id="assm-order"
              type="number"
              step="1"
              value={form.displayOrder}
              onChange={(event) => updateField('displayOrder', event.target.value)}
              disabled={saving || unauthorized}
              required
            />
            <small>Lower numbers appear first in the service listing.</small>
          </div>
          <div className="assm-options">
            <label className="assm-option">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => updateField('isActive', event.target.checked)}
                disabled={saving || unauthorized}
              />
              <span>
                <strong>Active service</strong>
                <small>Eligible for publication when its category is active.</small>
              </span>
            </label>
            <label className="assm-option">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => updateField('isFeatured', event.target.checked)}
                disabled={saving || unauthorized}
              />
              <span>
                <strong>Featured service</strong>
                <small>Eligible for featured placement when publicly visible.</small>
              </span>
            </label>
          </div>
        </section>

        <footer className="assm-footer">
          <button
            type="button"
            className="assm-secondary"
            onClick={() => dialogRef.current?.close()}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="assm-primary"
            disabled={saving || unauthorized || categories.length === 0}
          >
            {saving ? 'Saving service...' : isEditing ? 'Save service changes' : 'Create service'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
