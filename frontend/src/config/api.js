const configuredBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || ""
).trim().replace(/\/+$/, "");

if (configuredBaseUrl) {
  const parsedUrl = new URL(configuredBaseUrl);

  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    parsedUrl.pathname !== "/" ||
    parsedUrl.search ||
    parsedUrl.hash ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error(
      "VITE_API_BASE_URL must be a valid backend origin."
    );
  }

  if (
    import.meta.env.PROD &&
    parsedUrl.protocol !== "https:"
  ) {
    throw new Error(
      "Production API connections must use HTTPS."
    );
  }
}

export const API_BASE_URL = configuredBaseUrl;

/**
 * Resolve a backend API endpoint.
 *
 * Development:
 * /api/services
 *
 * Production:
 * https://backend.example.com/api/services
 */
export function apiUrl(endpoint) {
  if (typeof endpoint !== "string") {
    throw new TypeError(
      "API endpoint must be a string."
    );
  }

  const path = endpoint.trim();

  if (!/^\/api(?:\/|\?|$)/.test(path)) {
    throw new Error(
      "Invalid API endpoint: " + path
    );
  }

  if (import.meta.env.PROD && !API_BASE_URL) {
    throw new Error(
      "Production API base URL is not configured."
    );
  }

  return API_BASE_URL + path;
}

/**
 * Send an API request while preserving
 * existing fetch options.
 */
export function apiFetch(endpoint, options) {
  return fetch(apiUrl(endpoint), options);
}

/**
 * Resolve uploaded media URLs.
 */
export function uploadUrl(value) {
  if (typeof value !== "string") {
    return "";
  }

  let path = value.trim();

  if (!path) {
    return "";
  }

  // Preserve browser-generated image previews.
  if (/^(blob:|data:)/i.test(path)) {
    return path;
  }

  // Normalize legacy local backend image URLs.
  if (/^https?:\/\//i.test(path)) {
    try {
      const parsed = new URL(path);

      const isLocalBackend =
        ["localhost", "127.0.0.1", "[::1]"]
          .includes(parsed.hostname) &&
        parsed.port === "5000";

      if (
        isLocalBackend &&
        /^\/uploads\//i.test(parsed.pathname)
      ) {
        path = parsed.pathname + parsed.search + parsed.hash;
      } else {
        return path;
      }
    } catch {
      return "";
    }
  }

  // Resolve backend-hosted uploaded media.
  if (/^\/?uploads\//i.test(path)) {
    if (import.meta.env.PROD && !API_BASE_URL) {
      throw new Error(
        "Production upload base URL is not configured."
      );
    }

    const normalizedPath = path.startsWith("/")
      ? path
      : "/" + path;

    return API_BASE_URL + normalizedPath;
  }

  // Preserve other frontend assets.
  return path;
}