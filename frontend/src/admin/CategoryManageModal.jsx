import { apiFetch } from "../config/api";

import { useEffect, useRef, useState } from 'react'
import './CategoryManageModal.css'

const API_URL = '/api/admin/service-categories'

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

export default function CategoryManageModal({
  category,
  serviceCount,
  token,
  onClose,
  onUnauthorized,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const isEditing = Boolean(category)

  const [form, setForm] = useState(() => ({
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    description: category?.description ?? '',
    isActive: category
      ? isEnabled(category.is_active)
      : true,
  }))

  const [slugEdited, setSlugEdited] = useState(isEditing)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [unauthorized, setUnauthorized] = useState(false)

  const [showDelete, setShowDelete] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] =
    useState('')

  // Native modal. Never close from effect cleanup.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const previousOverflow = document.body.style.overflow

    if (!dialog.open) {
      dialog.showModal()
    }

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
    setError('')
  }

  function handleNameChange(value) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugEdited ? current.slug : makeSlug(value),
    }))
    setError('')
  }

  function handleSlugChange(value) {
    setSlugEdited(true)

    updateField(
      'slug',
      value.toLowerCase().replace(/[^a-z0-9-]/g, '')
    )
  }

  async function sendRequest(url, options) {
    const response = await apiFetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
    })

    const result = await response.json().catch(() => null)

    if (response.status === 401 || response.status === 403) {
      setUnauthorized(true)
      throw new Error('Administrator session is not authorized.')
    }

    if (!response.ok || result?.success !== true) {
      throw new Error(
        result?.message ||
        `Request failed (HTTP ${response.status}).`
      )
    }

    return result
  }

  async function saveCategory(event) {
    event.preventDefault()

    if (busy || unauthorized) return

    const name = form.name.trim()
    const slug = form.slug.trim().toLowerCase()
    const description = form.description.trim()

    if (!name || !slug) {
      setError('Category name and slug are required.')
      return
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(
        'Use lowercase letters, numbers, and single hyphens in the slug.'
      )
      return
    }

    setBusy(true)
    setError('')

    try {
      const result = await sendRequest(
        isEditing
          ? `${API_URL}/${category.id}`
          : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          body: JSON.stringify({
            name,
            slug,
            description,
            isActive: form.isActive,
          }),
        }
      )

      onSaved?.(result.message)
      dialogRef.current?.close()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to save this category.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function deleteCategory() {
    if (!isEditing || busy || unauthorized) return

    if (serviceCount > 0) {
      setError(
        'This category contains services and cannot be deleted.'
      )
      return
    }

    if (deleteConfirmation.trim() !== category.slug) {
      setError('Enter the exact category slug to confirm deletion.')
      return
    }

    setBusy(true)
    setError('')

    try {
      const result = await sendRequest(
        `${API_URL}/${category.id}`,
        { method: 'DELETE' }
      )

      onSaved?.(result.message)
      dialogRef.current?.close()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to delete this category.'
      )
    } finally {
      setBusy(false)
    }
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget || busy) return

    const dialog = event.currentTarget
    const rect = dialog.getBoundingClientRect()

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom

    if (outside) {
      dialog.close()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="ascm-modal"
      aria-labelledby="ascm-title"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      onClick={handleBackdropClick}
    >
      <header className="ascm-header">
        <div>
          <span className="ascm-eyebrow">
            SOVIET BUSINESS / SERVICE CATALOGUE
          </span>

          <h3 id="ascm-title">
            {isEditing ? 'Manage category' : 'Create category'}
          </h3>

          <p>
            {isEditing
              ? 'Update category information and publication settings.'
              : 'Create a new category for organizing your services.'}
          </p>
        </div>

        <button
          type="button"
          className="ascm-close"
          aria-label="Close category management"
          disabled={busy}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </header>

      {isEditing && (
        <div className="ascm-summary">
          <div>
            <span>CATEGORY RECORD</span>
            <strong>{category.name}</strong>
            <small>/{category.slug}</small>
          </div>

          <div className="ascm-summary-count">
            <strong>{serviceCount}</strong>
            <span>
              {serviceCount === 1 ? 'Service' : 'Services'}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="ascm-error" role="alert">
          {error}
        </div>
      )}

      {unauthorized && (
        <div className="ascm-auth-error">
          <button type="button" onClick={onUnauthorized}>
            Return to login
          </button>
        </div>
      )}

      <form onSubmit={saveCategory}>
        <div className="ascm-content">
          <div className="ascm-section-heading">
            <span>01 / CATEGORY INFORMATION</span>
            <h4>Category details</h4>
          </div>

          <div className="ascm-field">
            <label htmlFor="ascm-name">
              Category name <span>*</span>
            </label>

            <input
              id="ascm-name"
              type="text"
              value={form.name}
              onChange={(event) =>
                handleNameChange(event.target.value)
              }
              placeholder="e.g. Electrical Installation"
              maxLength={120}
              disabled={busy || unauthorized}
              required
              autoFocus
            />
          </div>

          <div className="ascm-field">
            <label htmlFor="ascm-slug">
              URL slug <span>*</span>
            </label>

            <input
              id="ascm-slug"
              type="text"
              value={form.slug}
              onChange={(event) =>
                handleSlugChange(event.target.value)
              }
              placeholder="electrical-installation"
              maxLength={120}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              disabled={busy || unauthorized}
              required
            />

            <small>
              Used in public category URLs. Changing an
              existing slug can affect existing links.
            </small>
          </div>

          <div className="ascm-field">
            <label htmlFor="ascm-description">
              Category description
            </label>

            <textarea
              id="ascm-description"
              value={form.description}
              onChange={(event) =>
                updateField('description', event.target.value)
              }
              placeholder="Describe the services in this category..."
              rows={4}
              maxLength={1000}
              disabled={busy || unauthorized}
            />

            <small>
              {form.description.length} / 1000 characters
            </small>
          </div>

          <div className="ascm-section-heading ascm-settings-heading">
            <span>02 / WEBSITE VISIBILITY</span>
            <h4>Publication settings</h4>
          </div>

          <label className="ascm-toggle-row">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                updateField('isActive', event.target.checked)
              }
              disabled={busy || unauthorized}
            />

            <span className="ascm-toggle-content">
              <strong>Active category</strong>
              <small>
                Make this category and its active services
                eligible to appear on the public website.
              </small>
            </span>
          </label>

          {!form.isActive && (
            <div className="ascm-warning">
              Inactive categories and their associated services
              will not appear in public service listings.
              The records remain available to administrators.
            </div>
          )}

          <div className="ascm-form-actions">
            <button
              type="button"
              className="ascm-secondary"
              disabled={busy}
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="ascm-primary"
              disabled={busy || unauthorized}
            >
              {busy
                ? 'Processing...'
                : isEditing
                  ? 'Save category changes'
                  : 'Create category'}
            </button>
          </div>
        </div>
      </form>

      {isEditing && (
        <section className="ascm-danger-zone">
          <div className="ascm-section-heading">
            <span>03 / RECORD MANAGEMENT</span>
            <h4>Delete category</h4>
          </div>

          {serviceCount > 0 ? (
            <div className="ascm-delete-blocked">
              <strong>Deletion unavailable</strong>
              <p>
                This category contains {serviceCount}{' '}
                {serviceCount === 1 ? 'service' : 'services'}.
                Move or remove those services before
                deleting the category.
              </p>
            </div>
          ) : (
            <>
              <p className="ascm-danger-description">
                This category contains no services.
                Deleting it is permanent.
              </p>

              {!showDelete ? (
                <button
                  type="button"
                  className="ascm-danger-button"
                  onClick={() => setShowDelete(true)}
                  disabled={busy || unauthorized}
                >
                  Delete this category
                </button>
              ) : (
                <div className="ascm-delete-confirm">
                  <label htmlFor="ascm-delete-confirmation">
                    Type <strong>{category.slug}</strong>{' '}
                    to confirm deletion.
                  </label>

                  <input
                    id="ascm-delete-confirmation"
                    type="text"
                    value={deleteConfirmation}
                    onChange={(event) => {
                      setDeleteConfirmation(event.target.value)
                      setError('')
                    }}
                    disabled={busy || unauthorized}
                    autoComplete="off"
                  />

                  <div className="ascm-delete-actions">
                    <button
                      type="button"
                      className="ascm-secondary"
                      onClick={() => {
                        setShowDelete(false)
                        setDeleteConfirmation('')
                        setError('')
                      }}
                      disabled={busy}
                    >
                      Keep category
                    </button>

                    <button
                      type="button"
                      className="ascm-danger-button"
                      onClick={deleteCategory}
                      disabled={
                        busy ||
                        unauthorized ||
                        deleteConfirmation.trim() !== category.slug
                      }
                    >
                      {busy
                        ? 'Deleting...'
                        : 'Permanently delete'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </dialog>
  )
}
