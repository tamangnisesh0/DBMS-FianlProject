function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!raw) {
    return '/api';
  }
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();
const IS_PRODUCTION_UNCONFIGURED = import.meta.env.PROD && !(import.meta.env.VITE_API_BASE_URL || '').trim();

const responseCache = new Map();
const inFlightRequests = new Map();
const CACHE_TTL_MS = 180_000; // 3 minutes in-memory + sessionStorage warm cache
const SESSION_PREFIX = 'ow_cache_v2:';
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;

function readSessionCache(url) {
  try {
    const raw = sessionStorage.getItem(`${SESSION_PREFIX}${url}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp < CACHE_TTL_MS) {
      responseCache.set(url, parsed);
      return parsed.payload;
    }
    sessionStorage.removeItem(`${SESSION_PREFIX}${url}`);
  } catch {
    // Ignore storage quota / private mode issues
  }
  return null;
}

function writeSessionCache(url, entry) {
  try {
    sessionStorage.setItem(`${SESSION_PREFIX}${url}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeoutAndRetry(url, externalSignal) {
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    if (externalSignal?.aborted) {
      const abortErr = new Error('Request aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);

    const onExternalAbort = () => timeoutController.abort();
    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await fetch(url, {
        signal: timeoutController.signal,
        headers: { Accept: 'application/json' },
      });

      clearTimeout(timer);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);

      // Retry transient gateway / server unavailable codes
      if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < MAX_RETRIES) {
        await delay(300 * (attempt + 1));
        continue;
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        if (IS_PRODUCTION_UNCONFIGURED) {
          throw new Error(
            'The online Ocean Watch API is not configured yet. Set VITE_API_BASE_URL to your Railway backend URL in GitHub Actions and redeploy.'
          );
        }
        throw new Error(`Unexpected response from server (HTTP ${response.status}).`);
      }

      if (!response.ok || payload.success === false) {
        throw new Error(payload.error || `Request failed with status ${response.status}`);
      }

      return payload;
    } catch (err) {
      clearTimeout(timer);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);

      if (externalSignal?.aborted) {
        const abortErr = new Error('Request aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      lastError =
        err?.name === 'AbortError'
          ? new Error('Request timed out while contacting the Ocean Watch API server.')
          : err;

      if (attempt < MAX_RETRIES) {
        await delay(300 * (attempt + 1));
        continue;
      }
    }
  }

  const fallbackMessage = IS_PRODUCTION_UNCONFIGURED
    ? 'The online Ocean Watch API is not configured yet. Set VITE_API_BASE_URL to your Railway backend URL in GitHub Actions and redeploy.'
    : import.meta.env.PROD
    ? 'Unable to reach the Ocean Watch online API server. The cloud backend or MySQL database may be waking up or temporarily unavailable—please retry shortly.'
    : 'Unable to reach the Ocean Watch API server. Ensure the Node.js backend is running on http://localhost:5000 and MySQL 8.0 is online.';

  throw new Error(
    lastError?.message && lastError.message !== 'Failed to fetch'
      ? lastError.message
      : fallbackMessage
  );
}

async function request(endpoint, params = {}, options = {}) {
  const { signal, bypassCache = false } = options;

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      query.append(key, String(value));
    }
  });

  const queryString = query.toString();
  const url = `${API_BASE_URL}${endpoint}${queryString ? `?${queryString}` : ''}`;

  // 1. Instant hit from memory or sessionStorage cache
  if (!bypassCache) {
    const cached = responseCache.get(url);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.payload;
    }
    if (cached) responseCache.delete(url);

    const sessionPayload = readSessionCache(url);
    if (sessionPayload) return sessionPayload;
  }

  // 2. Deduplicate simultaneous in-flight requests (prevents StrictMode & hover double-fetch)
  if (inFlightRequests.has(url)) {
    return inFlightRequests.get(url);
  }

  const sharedPromise = fetchWithTimeoutAndRetry(url, bypassCache ? signal : undefined)
    .then((payload) => {
      if (!bypassCache) {
        const entry = { timestamp: Date.now(), payload };
        responseCache.set(url, entry);
        writeSessionCache(url, entry);
      }
      return payload;
    })
    .finally(() => {
      inFlightRequests.delete(url);
    });

  inFlightRequests.set(url, sharedPromise);
  return sharedPromise;
}

export function clearApiCache() {
  responseCache.clear();
  try {
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith(SESSION_PREFIX)) sessionStorage.removeItem(key);
    });
  } catch {
    // Ignore
  }
}

export const api = {
  getHealth: (options) => request('/health', {}, { bypassCache: true, ...options }),
  getDashboard: (options) => request('/dashboard', {}, options),
  getProduction: (params, options) => request('/production', params, options),
  getProductionYearly: (options) => request('/production/yearly', {}, options),
  getRegions: (params, options) => request('/regions', params, options),
  getEstimates: (params, options) => request('/estimates', params, options),
  searchEstimates: (params, options) => request('/estimates/search', params, options),
  getCreatures: (params, options) => request('/creatures', params, options),
  getReferences: (params, options) => request('/references', params, options),
};

/**
 * Silently pre-warms API responses when the user hovers/focuses a nav tab.
 */
export function prefetchRouteData(pathname) {
  const safe = (p) => p.catch(() => {});
  if (pathname === '/') {
    safe(api.getDashboard());
  } else if (pathname === '/ocean-issues') {
    safe(api.searchEstimates({ exact: 'true', page: 1, limit: 15 }));
  } else if (pathname === '/production') {
    safe(api.getProductionYearly());
    safe(api.getRegions());
  } else if (pathname === '/marine-life') {
    safe(api.getCreatures());
  } else if (pathname === '/research') {
    safe(api.getReferences());
  } else if (pathname === '/about') {
    safe(api.getDashboard());
  }
}

export default api;
