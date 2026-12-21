import { uploadUrl } from "../config/api";
import { useEffect, useState } from 'react'
import './PublicBranding.css'

function safeImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const url = value.trim()
  if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) return url
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
  } catch {
    return null
  }
}

function safeSocialUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

function faviconType(url) {
  try {
    const pathname = new URL(url, document.baseURI).pathname.toLowerCase()
    if (pathname.endsWith('.png')) return 'image/png'
    if (pathname.endsWith('.webp')) return 'image/webp'
    if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) return 'image/jpeg'
    return null
  } catch {
    return null
  }
}

export function PublicBrandMark({ profile }) {
  const logoUrl = uploadUrl(safeImageUrl(profile?.logoUrl))
  const faviconUrl = uploadUrl(safeImageUrl(profile?.faviconUrl))
  const [failedLogoUrl, setFailedLogoUrl] = useState(null)

  useEffect(() => {
    // The favicon belongs in the browser tab, not inside the page.
    if (!faviconUrl) return undefined

    const originalLink = document.querySelector('link[rel="icon"]')
    const iconLink = originalLink || document.createElement('link')
    const oldHref = iconLink.getAttribute('href')
    const oldType = iconLink.getAttribute('type')

    if (!originalLink) {
      iconLink.setAttribute('rel', 'icon')
      document.head.appendChild(iconLink)
    }

    iconLink.setAttribute('href', faviconUrl)
    const type = faviconType(faviconUrl)
    if (type) iconLink.setAttribute('type', type)
    else iconLink.removeAttribute('type')

    return () => {
      if (!originalLink) {
        iconLink.remove()
        return
      }
      if (oldHref === null) iconLink.removeAttribute('href')
      else iconLink.setAttribute('href', oldHref)
      if (oldType === null) iconLink.removeAttribute('type')
      else iconLink.setAttribute('type', oldType)
    }
  }, [faviconUrl])

  if (logoUrl && failedLogoUrl !== logoUrl) {
    return (
      <span className="sb-public-brand-logo">
        <img
          src={logoUrl}
          alt={profile?.businessName || 'Soviet Business'}
          className="sb-public-brand-image"
          onError={() => setFailedLogoUrl(logoUrl)}
        />
      </span>
    )
  }

  // Keep the original brand artwork when the logo is absent or unavailable.
  return (
    <>
      <span className="brand-symbol" aria-hidden="true">S<span>.</span></span>
      <span className="brand-name"><strong>SOVIET</strong><span>BUSINESS</span></span>
    </>
  )
}

export function PublicSocialLinks({ profile }) {
  const socialLinks = [
    ['Facebook', safeSocialUrl(profile?.facebookUrl)],
    ['Instagram', safeSocialUrl(profile?.instagramUrl)],
    ['LinkedIn', safeSocialUrl(profile?.linkedinUrl)],
  ].filter(([, url]) => Boolean(url))

  if (!socialLinks.length && !profile?.footerText) return null

  return (
    <div className="sb-public-footer-extra">
      {socialLinks.length > 0 && (
        <nav className="sb-public-social-links" aria-label="Soviet Business social media">
          {socialLinks.map(([label, url]) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer">
              {label}<span aria-hidden="true"> ↗</span>
            </a>
          ))}
        </nav>
      )}
      {profile?.footerText && <span className="sb-public-footer-message">{profile.footerText}</span>}
    </div>
  )
}
