const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

async function request(path, options = {}) {
  const token = localStorage.getItem('civic_token')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || 'Something went wrong. Please try again.')
  return data
}

export const api = {
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  problems: (category = '') => request(`/problems${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  createProblem: (payload) => request('/problems', { method: 'POST', body: JSON.stringify(payload) }),
  updateProblem: (id, payload) => request(`/problems/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  expressInterest: (id, payload = {}) => request(`/problems/${id}/interest`, { method: 'POST', body: JSON.stringify(payload) }),
  addSolution: (id, payload) => request(`/problems/${id}/solutions`, { method: 'POST', body: JSON.stringify(payload) }),
  users: () => request('/users'),
  dashboard: () => request('/dashboard')
}
