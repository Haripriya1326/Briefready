const BASE = import.meta.env.VITE_API_URL || '/api'
const KEY = 'briefready.token'
export const getToken = () => localStorage.getItem(KEY)
export const setToken = t => localStorage.setItem(KEY, t)
export const signOut = () => { localStorage.removeItem(KEY); window.location.assign('/') }

async function request(path, { method = 'GET', body } = {}) {
  const token = getToken()
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  }).catch(() => { throw new Error('Cannot reach the server. Try again in a minute.') })
  if (res.ok) return res
  const json = await res.json().catch(() => ({}))
  // An expired session sends you back to sign in (a wrong password on the login form does not).
  if (res.status === 401 && token && !path.startsWith('/auth/login')) signOut()
  throw Object.assign(new Error(json.errors?.[0]?.message || json.message || 'Something went wrong'), { status: res.status })
}
export const api = async (path, opts) => (await (await request(path, opts)).json()).data
export const blob = async path => (await request(path)).blob()
