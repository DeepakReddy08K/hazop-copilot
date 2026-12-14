const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getConfig: () => request('/config'),

  // Studies
  getStudies: () => request('/studies'),
  getStudy: (id) => request(`/studies/${id}`),
  createStudy: (payload) =>
    request('/studies', { method: 'POST', body: JSON.stringify(payload) }),
  deleteStudy: (id) => request(`/studies/${id}`, { method: 'DELETE' }),

  // Nodes
  getNode: (id) => request(`/nodes/${id}`),
  createNode: (studyId, payload) =>
    request(`/studies/${studyId}/nodes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNode: (id, payload) =>
    request(`/nodes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteNode: (id) => request(`/nodes/${id}`, { method: 'DELETE' }),

  // Deviations
  generateDeviations: (nodeId, selections) =>
    request(`/nodes/${nodeId}/deviations/generate`, {
      method: 'POST',
      body: JSON.stringify({ selections }),
    }),
  createCustomDeviation: (nodeId, payload) =>
    request(`/nodes/${nodeId}/deviations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getDeviation: (id) => request(`/deviations/${id}`),
  updateDeviation: (id, payload) =>
    request(`/deviations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteDeviation: (id) => request(`/deviations/${id}`, { method: 'DELETE' }),

  // AI Suggestions
  suggestHazard: (nodeId, deviationId) =>
    request('/ai/suggest', {
      method: 'POST',
      body: JSON.stringify({ nodeId, deviationId }),
    }),
};