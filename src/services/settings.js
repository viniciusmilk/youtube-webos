const SETTINGS_KEY = 'yt_webos_settings'

const defaults = {
  youtubeApiKey: '',
  invidiousInstance: 'https://iv.ggtyler.dev',
  preferInvidious: true,
  region: 'BR',
  defaultQuality: '720',
  volume: 100,
}

export function getSettings() {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY)
    if (stored) return { ...defaults, ...JSON.parse(stored) }
  } catch {}
  return { ...defaults }
}

export function saveSettings(partial) {
  const current = getSettings()
  const updated = { ...current, ...partial }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated))
  } catch {}
  return updated
}

export function resetSettings() {
  localStorage.removeItem(SETTINGS_KEY)
  return { ...defaults }
}
