// This is a personal, restricted API key, not an account password. Keep it out
// of general preferences, links, query keys, diagnostics and Invidious calls.
const STORAGE_KEY = 'yt_webos_youtube_key'

export function validKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_.-]{20,128}$/.test(value)
}

export function readKey() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (validKey(value)) return value
  } catch {
    // The app can also run without local storage.
  }
  return ''
}

export function storeKey(value) {
  try {
    if (validKey(value)) localStorage.setItem(STORAGE_KEY, value)
    else localStorage.removeItem(STORAGE_KEY)
    return true
  } catch {
    return false
  }
}
