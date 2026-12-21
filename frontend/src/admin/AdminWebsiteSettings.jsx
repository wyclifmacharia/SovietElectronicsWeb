import { uploadUrl } from "../config/api";
import { apiFetch } from "../config/api";
import { useEffect, useState } from 'react'
import './AdminWebsiteSettings.css'
import WebsiteProfileEditModal from './WebsiteProfileEditModal.jsx'
import WebsiteSettingsEditModal from './WebsiteSettingsEditModal.jsx'
import WebsiteBrandingModal from './WebsiteBrandingModal.jsx'
import WebsitePublicationModal from './WebsitePublicationModal.jsx'

const SETTINGS_ENDPOINT = '/api/admin/website-settings'

function hasValue(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function displayValue(value, fallback = 'Not configured') {
  return hasValue(value) ? value : fallback
}

function isOn(value) {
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
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// Informational only. The Express backend is the authority on publishing.
function getMissingPublicationFields(settings) {
  const missing = []
  if (!hasValue(settings.businessName)) missing.push('Business name')
  if (!hasValue(settings.aboutSummary)) missing.push('About summary')
  if (!hasValue(settings.contactEmail) && !hasValue(settings.contactPhone)) {
    missing.push('Contact email or contact phone')
  }
  return missing
}

function assetUrl(value) {
  if (!hasValue(value)) return null
  const clean = value.trim()
  if (clean.startsWith('/') && !clean.startsWith('//')) return clean
  try {
    const url = new URL(clean)
    return url.protocol === 'https:' || url.protocol === 'http:' ? clean : null
  } catch {
    return null
  }
}

async function fetchSettings(token, signal) {
  const response = await apiFetch(SETTINGS_ENDPOINT, {
    method: 'GET',
    cache: 'no-store',
    signal,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401 || response.status === 403) {
    const error = new Error('Your administrator session has expired. Please sign in again.')
    error.isAuthError = true
    throw error
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.message || `Website settings request failed (HTTP ${response.status})`)
  }
  if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
    throw new Error('Website Settings API returned an unexpected response format')
  }

  return payload.data
}

function OverviewCard({ label, value, description, primary = false }) {
  return (
    <div className={`aws-stat${primary ? ' aws-stat-primary' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  )
}

function ReadOnlyField({ label, value, wide = false, multiline = false }) {
  return (
    <div className={`aws-field${wide ? ' aws-field-wide' : ''}`}>
      <dt>{label}</dt>
      <dd className={`${!hasValue(value) ? 'aws-field-empty' : ''}${multiline ? ' aws-field-multiline' : ''}`}>
        {displayValue(value)}
      </dd>
    </div>
  )
}

function ExternalField({ label, value }) {
  const safeUrl = assetUrl(value)
  return (
    <div className="aws-field">
      <dt>{label}</dt>
      <dd>
        {safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noreferrer noopener" className="aws-external">
            {safeUrl}
            <span aria-hidden="true"> ↗</span>
          </a>
        ) : (
          <span className="aws-field-empty">{displayValue(value)}</span>
        )}
      </dd>
    </div>
  )
}

function BrandingPreview({ label, srcValue, isFavicon = false, onUpload, onRemove }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const url = assetUrl(srcValue)
  const broken = Boolean(url && failedUrl === url)
  return (
    <div className="aws-branding-item">
      <div className={`aws-branding-visual${isFavicon ? ' aws-branding-favicon' : ''}`}>
        {url && !broken ? (
          <img
            key={url}
            src={uploadUrl(url)}
            alt={`${label} preview`}
            loading="lazy"
            onError={() => setFailedUrl(url)}
          />
        ) : (
          <span aria-hidden="true">{isFavicon ? 'S.' : 'SOVIET BUSINESS'}</span>
        )}
      </div>
      <div className="aws-branding-caption">
        <strong>{label}</strong>
        <span>{!url ? 'Not uploaded' : broken ? 'Image could not be loaded' : 'Asset configured'}</span>
        {hasValue(srcValue) && <code title={srcValue}>{srcValue}</code>}
      </div>
      <div className="aws-branding-actions">
        <button type="button" className="aws-branding-primary" onClick={onUpload}>
          {url ? 'Replace' : 'Upload'} {isFavicon ? 'favicon' : 'logo'}
        </button>
        {url && (
          <button type="button" className="aws-branding-remove" onClick={onRemove}>
            Remove {isFavicon ? 'favicon' : 'logo'}
          </button>
        )}
      </div>
    </div>
  )
}

function SettingsSection({ number, eyebrow, title, description, children, className = '', action = null }) {
  return (
    <section className={`aws-panel ${className}`}>
      <header className="aws-panel-header">
        <span className="aws-panel-index">{number}</span>
        <div>
          <span className="aws-panel-eyebrow">{eyebrow}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {action && <div className="aws-panel-action">{action}</div>}
      </header>
      {children}
    </section>
  )
}

export default function AdminWebsiteSettings({ token, onLogout }) {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [profileEditorOpen, setProfileEditorOpen] = useState(false)
  const [editSection, setEditSection] = useState(null)
  const [brandingDialog, setBrandingDialog] = useState(null)
  const [publicationDialogOpen, setPublicationDialogOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!token) return undefined
    const controller = new AbortController()

    fetchSettings(token, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setSettings(data)
        setError('')
      })
      .catch((caught) => {
        if (controller.signal.aborted) return
        if (caught.isAuthError) {
          onLogout?.()
          return
        }
        setError(caught.message || 'Unable to load Website Settings')
        setSettings(null)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, onLogout, refreshKey])

  function refreshSettings() {
    setError('')
    setSuccessMessage('')
    setLoading(true)
    setRefreshKey((key) => key + 1)
  }

  async function saveSettingsChanges(changes, section) {
    if (!token) throw new Error('Administrator session is unavailable. Please sign in again.')

    let response
    try {
      response = await apiFetch(SETTINGS_ENDPOINT, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(changes),
      })
    } catch {
      throw new Error('Network error. Please check your connection and try again.')
    }

    if (response.status === 401 || response.status === 403) {
      onLogout?.()
      throw new Error('Your administrator session has expired. Please sign in again.')
    }

    const payload = await response.json().catch(() => null)
    if (!response.ok || payload?.success !== true) {
      const missing = Array.isArray(payload?.missingFields) && payload.missingFields.length > 0
        ? ` Missing fields: ${payload.missingFields.join(', ')}.`
        : ''
      throw new Error(`${payload?.message || `Website settings update failed (HTTP ${response.status})`}${missing}`)
    }
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      throw new Error('The server confirmed the update but returned an unexpected response. Refresh Settings to check the saved values.')
    }

    // Use the authoritative SQL Server response, not optimistic values.
    setSettings(payload.data)
    const sectionLabel = section === 'profile'
      ? 'Company profile'
      : section === 'contact'
        ? 'Contact information'
        : section === 'social'
          ? 'Social media links'
          : 'Footer message'
    setSuccessMessage(payload.changed === false ? `${sectionLabel} is already up to date.` : `${sectionLabel} saved successfully.`)
    if (section === 'profile') setProfileEditorOpen(false)
    else setEditSection(null)
  }

  async function requestBrandAsset(kind, method, file = null) {
    if (!token) throw new Error('Administrator session is unavailable. Please sign in again.')
    if (kind !== 'logo' && kind !== 'favicon') throw new Error('Unsupported branding asset.')

    const formData = file ? new FormData() : null
    if (formData) formData.append('image', file, file.name)

    let response
    try {
      response = await apiFetch(`${SETTINGS_ENDPOINT}/${kind}`, {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        // The browser must set the multipart boundary for FormData.
        ...(formData ? { body: formData } : {}),
      })
    } catch {
      throw new Error('Network error. Check your connection and try again.')
    }

    if (response.status === 401 || response.status === 403) {
      onLogout?.()
      throw new Error('Your administrator session has expired. Please sign in again.')
    }

    const payload = await response.json().catch(() => null)
    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.message || `Branding request failed (HTTP ${response.status})`)
    }

    // The write succeeded. The logo/favicon controller returns
    // { success: true, data: { imageUrl, ...settings } } on PUT and
    // { success: true, data: settings } on DELETE. Either may be partial.
    // Never turn an already-successful upload into a misleading error.
    const label = kind === 'logo' ? 'Company logo' : 'Website favicon'
    const actionMessage = method === 'DELETE'
      ? (payload.changed === false ? `${label} is already removed.` : `${label} removed successfully.`)
      : `${label} uploaded successfully.`

    try {
      // Re-read the full, authoritative settings record from SQL Server.
      const refreshedSettings = await fetchSettings(token)
      setSettings(refreshedSettings)
      setSuccessMessage(actionMessage)
    } catch (refreshError) {
      // A GET failure cannot undo the already-successful PUT/DELETE.
      // Use the confirmed image URL where available and tell the user
      // that a separate refresh is needed to verify the complete record.
      const field = kind === 'logo' ? 'logoUrl' : 'faviconUrl'
      const responseData = payload?.data
      const responseUrl = responseData && typeof responseData === 'object'
        ? (responseData.imageUrl ?? responseData[field])
        : null

      if (method === 'DELETE') {
        setSettings((current) => current ? { ...current, [field]: null } : current)
      } else if (typeof responseUrl === 'string' && responseUrl.trim()) {
        setSettings((current) => current ? { ...current, [field]: responseUrl } : current)
      }

      setSuccessMessage(`${actionMessage} The latest settings could not be reloaded automatically. Use Refresh settings to verify the saved image.`)
      if (refreshError?.isAuthError) onLogout?.()
    }

    setBrandingDialog(null)
  }

  async function savePublicationStatus(isPublished) {
    if (!token) throw new Error('Administrator session is unavailable. Please sign in again.')

    let response
    try {
      response = await apiFetch(`${SETTINGS_ENDPOINT}/publication`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isPublished }),
      })
    } catch {
      throw new Error('Network error. Please check your connection and try again.')
    }

    if (response.status === 401 || response.status === 403) {
      onLogout?.()
      throw new Error('Your administrator session has expired. Please sign in again.')
    }

    const payload = await response.json().catch(() => null)
    if (!response.ok || payload?.success !== true) {
      const missing = Array.isArray(payload?.missingFields) && payload.missingFields.length
        ? ` Missing fields: ${payload.missingFields.join(', ')}.`
        : ''
      throw new Error(`${payload?.message || `Publication update failed (HTTP ${response.status})`}${missing}`)
    }

    // The backend has committed the change. Use only its confirmed result.
    const candidate = payload?.data
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate) &&
        (candidate.isPublished === true || candidate.isPublished === false ||
         candidate.isPublished === 1 || candidate.isPublished === 0)) {
      setSettings(candidate)
      setSuccessMessage(payload.changed === false
        ? 'Publication status is already up to date.'
        : isPublished ? 'Company profile published successfully.' : 'Company profile unpublished successfully.')
    } else {
      // Do not report a successful PATCH as an error merely because the
      // response omitted the full record. Re-fetch the authoritative record.
      try {
        const refreshed = await fetchSettings(token)
        setSettings(refreshed)
        setSuccessMessage(isPublished ? 'Company profile published successfully.' : 'Company profile unpublished successfully.')
      } catch (refreshError) {
        if (refreshError?.isAuthError) onLogout?.()
        setSuccessMessage('Publication change was accepted. Use Refresh settings to verify its current status.')
      }
    }

    setPublicationDialogOpen(false)
  }

  function openBrandingDialog(kind, operation) {
    setSuccessMessage('')
    setBrandingDialog({ kind, operation })
  }

  const displayLoading = Boolean(token) && loading
  const displayError = token ? error : 'Administrator session is unavailable. Please sign in again.'
  const published = settings ? isOn(settings.isPublished) : false
  const missing = settings ? getMissingPublicationFields(settings) : []
  const socialCount = settings
    ? [settings.facebookUrl, settings.instagramUrl, settings.linkedinUrl].filter(hasValue).length
    : 0
  const brandingCount = settings
    ? [settings.logoUrl, settings.faviconUrl].filter(hasValue).length
    : 0

  return (
    <section className="aws-page" aria-labelledby="aws-page-title">
      <header className="aws-heading">
        <div>
          <span className="aws-eyebrow">BRAND IDENTITY / WEBSITE CONFIGURATION</span>
          <h2 id="aws-page-title">Website settings.</h2>
          <p>Review your live company profile, contact details, branding assets, and publication readiness.</p>
        </div>
        <button type="button" className="aws-refresh" onClick={refreshSettings} disabled={!token || displayLoading}>
          {displayLoading ? 'Refreshing…' : 'Refresh settings'}
        </button>
      </header>

      <div className="aws-mode-note" role="note">
        <span className="aws-mode-dot" aria-hidden="true" />
        <span><strong>Website content and branding editing enabled</strong> — business identity, contact details, social profiles, footer text, logo and favicon are editable. Publication is now controlled through a confirmation dialog.</span>
      </div>

      {successMessage && !displayLoading && <div className="aws-success" role="status" aria-live="polite">{successMessage}</div>}

      {displayLoading ? (
        <div className="aws-state" role="status" aria-live="polite">
          <span className="aws-spinner" aria-hidden="true" />
          <strong>Loading website settings…</strong>
          <p>Retrieving your saved profile from SQL Server.</p>
        </div>
      ) : displayError ? (
        <div className="aws-state aws-state-error" role="alert">
          <strong>Website settings could not be loaded.</strong>
          <p>{displayError}</p>
          {token && <button type="button" onClick={refreshSettings}>Try again</button>}
        </div>
      ) : settings ? (
        <>
          <div className="aws-stats">
            <OverviewCard
              primary
              label="Publication status"
              value={published ? 'Published' : 'Draft / hidden'}
              description={published ? 'Public company profile is enabled' : 'Public company profile is disabled'}
            />
            <OverviewCard
              label="Profile readiness"
              value={missing.length === 0 ? 'Ready' : `${missing.length} missing`}
              description={missing.length === 0 ? 'Minimum required fields are present' : 'Required items need attention'}
            />
            <OverviewCard
              label="Social profiles"
              value={`${socialCount} / 3`}
              description="Facebook, Instagram and LinkedIn"
            />
            <OverviewCard
              label="Branding assets"
              value={`${brandingCount} / 2`}
              description="Logo and website favicon"
            />
          </div>

          <div className="aws-publication-strip">
            <div className="aws-publication-copy">
              <span className={`aws-status-pill${published ? ' aws-status-live' : ''}`}>
                {published ? 'PUBLIC PROFILE LIVE' : 'PUBLIC PROFILE NOT PUBLISHED'}
              </span>
              <h3>{published ? 'Your public company profile is enabled.' : 'Your profile is currently hidden from the public API.'}</h3>
              <p>
                {missing.length === 0
                  ? 'The required company identity and contact information is present.'
                  : `Required before publishing: ${missing.join(', ')}.`}
              </p>
            </div>
            <div className="aws-publication-meta">
              <span>LAST UPDATED</span>
              <strong>{formatDate(settings.updatedAt)}</strong>
              <small>Record ID: {settings.id ?? '—'}</small>
              <button
                type="button"
                className={`aws-publication-action${published ? ' aws-action-unpublish' : ''}`}
                onClick={() => { setSuccessMessage(''); setPublicationDialogOpen(true) }}
                aria-label={published ? 'Open unpublish confirmation' : 'Open publish confirmation'}
              >
                {published ? 'Unpublish profile' : 'Publish profile'}
              </button>
            </div>
          </div>

          <div className="aws-layout">
            <div className="aws-layout-main">
              <SettingsSection
                number="01"
                eyebrow="COMPANY PROFILE"
                title="Business identity"
                description="Core details used to introduce your company to customers."
                action={
                  <button type="button" className="aws-edit-profile" onClick={() => { setSuccessMessage(''); setProfileEditorOpen(true) }}>
                    Edit profile
                  </button>
                }
              >
                <dl className="aws-fields">
                  <ReadOnlyField label="Business name" value={settings.businessName} />
                  <ReadOnlyField label="Tagline" value={settings.tagline} />
                  <ReadOnlyField label="About summary" value={settings.aboutSummary} wide multiline />
                  <ReadOnlyField label="About description" value={settings.aboutDescription} wide multiline />
                </dl>
              </SettingsSection>

              <SettingsSection
                number="02"
                eyebrow="CUSTOMER CONTACT"
                title="Contact information"
                description="Published communication channels and business location."
                action={
                  <button type="button" className="aws-edit-profile" onClick={() => { setSuccessMessage(''); setEditSection('contact') }}>
                    Edit contact
                  </button>
                }
              >
                <dl className="aws-fields">
                  <ReadOnlyField label="Contact email" value={settings.contactEmail} />
                  <ReadOnlyField label="Contact phone" value={settings.contactPhone} />
                  <ReadOnlyField label="WhatsApp number" value={settings.whatsappPhone} />
                  <ReadOnlyField label="Business hours" value={settings.businessHours} multiline />
                  <ReadOnlyField label="Address" value={settings.addressLine} wide />
                  <ReadOnlyField label="City" value={settings.city} />
                  <ReadOnlyField label="Country" value={settings.country} />
                </dl>
              </SettingsSection>

              <SettingsSection
                number="03"
                eyebrow="SOCIAL PRESENCE"
                title="Social media profiles"
                description="The public social links currently stored in Website Settings."
                action={
                  <button type="button" className="aws-edit-profile" onClick={() => { setSuccessMessage(''); setEditSection('social') }}>
                    Edit social links
                  </button>
                }
              >
                <dl className="aws-fields">
                  <ExternalField label="Facebook" value={settings.facebookUrl} />
                  <ExternalField label="Instagram" value={settings.instagramUrl} />
                  <ExternalField label="LinkedIn" value={settings.linkedinUrl} />
                </dl>
              </SettingsSection>
            </div>

            <div className="aws-layout-side">
              <SettingsSection number="04" eyebrow="VISUAL IDENTITY" title="Brand assets" description="Upload, replace or remove the logo and favicon saved on your backend.">
                <div className="aws-branding-list">
                  <BrandingPreview
                    label="Company logo"
                    srcValue={settings.logoUrl}
                    onUpload={() => openBrandingDialog('logo', 'upload')}
                    onRemove={() => openBrandingDialog('logo', 'remove')}
                  />
                  <BrandingPreview
                    label="Website favicon"
                    srcValue={settings.faviconUrl}
                    isFavicon
                    onUpload={() => openBrandingDialog('favicon', 'upload')}
                    onRemove={() => openBrandingDialog('favicon', 'remove')}
                  />
                </div>
              </SettingsSection>

              <SettingsSection
                number="05"
                eyebrow="FOOTER CONTENT"
                title="Footer message"
                description="Copy configured for your website footer."
                action={
                  <button type="button" className="aws-edit-profile" onClick={() => { setSuccessMessage(''); setEditSection('footer') }}>
                    Edit footer
                  </button>
                }
              >
                <p className={`aws-footer-value${!hasValue(settings.footerText) ? ' aws-field-empty' : ''}`}>
                  {displayValue(settings.footerText)}
                </p>
              </SettingsSection>

              <div className="aws-readiness-card">
                <span className="aws-panel-eyebrow">PUBLICATION CHECK</span>
                <h3>{missing.length === 0 ? 'Ready for publication' : 'Profile needs attention'}</h3>
                <p>The Express backend checks these requirements before enabling a public company profile.</p>
                <ul>
                  <li className={hasValue(settings.businessName) ? 'aws-ready' : 'aws-missing'}>Business name</li>
                  <li className={hasValue(settings.aboutSummary) ? 'aws-ready' : 'aws-missing'}>About summary</li>
                  <li className={hasValue(settings.contactEmail) || hasValue(settings.contactPhone) ? 'aws-ready' : 'aws-missing'}>Contact email or contact phone</li>
                </ul>
                <small>Use Publish / Unpublish in the publication status panel above. Saved profile edits never change publication automatically.</small>
              </div>
            </div>
          </div>

          <footer className="aws-footnote">
            Data source: GET /api/admin/website-settings · Record created {formatDate(settings.createdAt)}.
            Profile, content and branding edits are saved only after API confirmation.
          </footer>
        </>
      ) : (
        <div className="aws-state"><strong>No website settings record was returned.</strong></div>
      )}

      {profileEditorOpen && settings && (
        <WebsiteProfileEditModal
          settings={settings}
          onClose={() => setProfileEditorOpen(false)}
          onSave={(changes) => saveSettingsChanges(changes, 'profile')}
        />
      )}

      {editSection && settings && (
        <WebsiteSettingsEditModal
          key={editSection}
          section={editSection}
          settings={settings}
          onClose={() => setEditSection(null)}
          onSave={(changes) => saveSettingsChanges(changes, editSection)}
        />
      )}
      {publicationDialogOpen && settings && (
        <WebsitePublicationModal
          settings={settings}
          onClose={() => setPublicationDialogOpen(false)}
          onSubmit={savePublicationStatus}
        />
      )}
      {brandingDialog && settings && (
        <WebsiteBrandingModal
          key={`${brandingDialog.kind}-${brandingDialog.operation}`}
          kind={brandingDialog.kind}
          operation={brandingDialog.operation}
          currentUrl={assetUrl(brandingDialog.kind === 'logo' ? settings.logoUrl : settings.faviconUrl)}
          onClose={() => setBrandingDialog(null)}
          onUpload={(kind, file) => requestBrandAsset(kind, 'PUT', file)}
          onRemove={(kind) => requestBrandAsset(kind, 'DELETE')}
        />
      )}
    </section>
  )
}
