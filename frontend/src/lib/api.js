const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function performRefresh() {
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    accessToken = null;
    throw new Error('REFRESH_FAILED');
  }
  const data = await res.json();
  accessToken = data.accessToken;
  return data;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, retry = true } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const reqHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: reqHeaders,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/login') && !path.startsWith('/auth/signup') && !path.startsWith('/auth/refresh')) {
    try {
      if (!refreshPromise) {
        refreshPromise = performRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      await refreshPromise;
      return apiRequest(path, { ...options, retry: false });
    } catch {
      const err = new Error('Session expired. Please sign in again.');
      err.status = 401;
      err.code = 'UNAUTHORIZED';
      throw err;
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = data?.error?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.code = data?.error?.code || 'API_ERROR';
    err.details = data?.error?.details;
    throw err;
  }

  return data;
}

export const api = {
  get: (path, opts) => apiRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body }),
  patch: (path, body, opts) => apiRequest(path, { ...opts, method: 'PATCH', body }),
  del: (path, opts) => apiRequest(path, { ...opts, method: 'DELETE' }),
  refreshSession: performRefresh,
};
