import { supabase } from './supabaseClient';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}), ...(await authHeaders()) };
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body.error || JSON.stringify(body);
    } catch {
      detail = res.statusText;
    }
    throw new Error(`${res.status}: ${detail}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => request('/api/health'),
  listDocuments: () => request('/api/documents'),
  getDocument: (id) => request(`/api/documents/${id}`),
  uploadDocument: (file, title) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('title', title);
    return request('/api/documents', { method: 'POST', body: fd });
  },
  deleteDocument: (id) => request(`/api/documents/${id}`, { method: 'DELETE' }),
  listAnnotations: (docId) => request(`/api/documents/${docId}/annotations`),
  createAnnotation: (docId, payload) =>
    request(`/api/documents/${docId}/annotations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnnotation: (id, patch) =>
    request(`/api/annotations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteAnnotation: (id) =>
    request(`/api/annotations/${id}`, { method: 'DELETE' }),
};
