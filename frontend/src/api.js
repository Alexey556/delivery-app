export const API_URL = 'http://localhost:8000'
const TOKEN_KEY = 'access_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export async function api(path, { method = 'GET', body, isForm = false } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  const resp = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  })

  if (resp.status === 401 && token) {
    setToken(null)
    window.location.reload()
    return
  }
  let data = null
  try { data = await resp.json() } catch { /* пустой ответ */ }
  if (!resp.ok) throw { status: resp.status, data }
  return data
}

// ID юзера зашит в JWT — декодируем без библиотек
export function getUserId() {
  const t = getToken()
  if (!t) return null
  try {
    const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.user_id
  } catch { return null }
}

export const toIsoDate = (v) => {
  const s = String(v || '').trim()
  if (!s) return ''
  const m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/) // 20.11.2026
  if (m) return `${m[3]}-${m[2]}-${m[1]}`
  return s.slice(0, 10) // '2026-11-20T00:00:00Z' и обычный ISO
}

export const ROLE_LABELS = { seller: 'Продавец', courier: 'Курьер' }
export const roleLabel = (u) => (u?.is_staff ? 'Администратор' : ROLE_LABELS[u?.role] || '')
