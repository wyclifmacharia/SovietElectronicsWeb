import { apiFetch } from "../config/api";

import { useEffect } from 'react'

const STORAGE_KEY = 'soviet_business_visitor_id'

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i


function getVisitorId() {
  try {
    const storedId = window.localStorage.getItem(STORAGE_KEY)

    // Reuse an existing valid browser identifier.
    if (storedId && UUID_V4_REGEX.test(storedId)) {
      return storedId
    }

    // Generate an identifier for a new browser.
    const newId = crypto.randomUUID()

    window.localStorage.setItem(STORAGE_KEY, newId)

    return newId
  } catch {
    // Fallback when browser storage is unavailable.
    return crypto.randomUUID()
  }
}


export default function PublicVisitorTracker() {
  useEffect(() => {
    const visitorId = getVisitorId()

    apiFetch('/api/visitors/track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        visitorId,
      }),
      keepalive: true,
    }).then((response) => {
      if (!response.ok && import.meta.env.DEV) {
        console.warn(
          'Visitor tracking failed:',
          response.status
        )
      }
    }).catch((error) => {
      if (import.meta.env.DEV) {
        console.warn('Visitor tracking unavailable:', error)
      }
    })
  }, [])

  return null
}
