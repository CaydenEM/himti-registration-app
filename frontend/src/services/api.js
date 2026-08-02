import axios from 'axios'

const API_ROOT = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '')

const client = axios.create({
  baseURL: API_ROOT,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

function clearStoredSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.dispatchEvent(new Event('auth:unauthorized'))
}

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const response = error.response
    const payload = response?.data
    const message = payload?.message
      || (error.code === 'ECONNABORTED'
        ? 'The server took too long to respond.'
        : 'Unable to reach the server. Make sure the backend is running.')

    const apiError = new Error(message)
    apiError.status = response?.status
    apiError.code = payload?.code || error.code
    apiError.errors = payload?.errors || []

    if (response?.status === 401 && localStorage.getItem('token')) {
      clearStoredSession()
    }

    return Promise.reject(apiError)
  },
)

const unwrap = (response) => response.data.data
let myApplicationRequest = null

export async function getHealth() {
  return (await client.get('/health')).data
}

export async function registerAccount(data) {
  return unwrap(await client.post('/auth/register', data))
}

export async function loginAccount(data) {
  return unwrap(await client.post('/auth/login', data))
}

export async function getMe() {
  return unwrap(await client.get('/auth/me'))
}

export async function updateProfile(data) {
  return unwrap(await client.patch('/users/me', data))
}

export async function getDivisions() {
  return unwrap(await client.get('/divisions'))
}

export async function submitApplication(data) {
  return unwrap(await client.post('/applications', data))
}

export function getMyApplication() {
  if (!myApplicationRequest) {
    myApplicationRequest = client
      .get('/applications/me')
      .then(unwrap)
      .finally(() => {
        setTimeout(() => { myApplicationRequest = null }, 0)
      })
  }
  return myApplicationRequest
}

export async function updateApplication(data) {
  return unwrap(await client.patch('/applications/me', data))
}

export async function getAdminStats() {
  return unwrap(await client.get('/admin/statistics'))
}

export async function getAdminApplications(params = {}) {
  return unwrap(await client.get('/admin/applications', { params }))
}

export async function getAdminApplicationDetail(id) {
  return unwrap(await client.get(`/admin/applications/${id}`))
}

export async function updateApplicationStatus(id, data) {
  return unwrap(await client.patch(`/admin/applications/${id}/status`, data))
}
