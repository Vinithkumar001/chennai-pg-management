const BASE = '/api'

let _token: string | null = localStorage.getItem('pgm_token')
let _user: any = JSON.parse(localStorage.getItem('pgm_user') || 'null')

export function getToken() { return _token }
export function getUser() { return _user }
export function setAuth(token: string, user: any) {
  _token = token
  _user = user
  localStorage.setItem('pgm_token', token)
  localStorage.setItem('pgm_user', JSON.stringify(user))
}
export function clearAuth() {
  _token = null
  _user = null
  localStorage.removeItem('pgm_token')
  localStorage.removeItem('pgm_user')
}

export async function api<T = any>(path: string, opts?: RequestInit): Promise<{ ok: boolean; data?: T; error?: string }> {
  const headers: any = { 'Content-Type': 'application/json', ...opts?.headers }
  if (_token) headers['Authorization'] = `Bearer ${_token}`
  try {
    const res = await fetch(`${BASE}${path}`, { ...opts, headers })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: body.error || `HTTP ${res.status}` }
    if (body.ok && !body.data && body.items !== undefined) {
      body.data = { items: body.items, total: body.total, page: body.page, limit: body.limit, pages: body.pages }
    }
    return body
  } catch (e: any) {
    return { ok: false, error: e.message || 'Network error' }
  }
}

export const get = <T = any>(path: string) => api<T>(path)
export const post = <T = any>(path: string, data: any) => api<T>(path, { method: 'POST', body: JSON.stringify(data) })
export const patch = <T = any>(path: string, data: any) => api<T>(path, { method: 'PATCH', body: JSON.stringify(data) })
export const del = <T = any>(path: string) => api<T>(path, { method: 'DELETE' })
