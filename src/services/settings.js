const SETTINGS_KEY = 'yt_webos_settings'

export const INSTANCES = [
  'https://invidious.nerdvpn.de',
  'https://invidious.tiekoetter.com',
  'https://inv.nadeko.net',
]
export const SOURCES = {
  hybrid: 'Híbrido',
  youtube: 'Só YouTube',
  invidious: 'Só Invidious',
}
export const PLAYBACK = {
  official: 'YouTube oficial',
  internal: 'Player interno (Invidious)',
}
export const REGIONS = {
  BR: 'Brasil',
  US: 'Estados Unidos',
  GB: 'Reino Unido',
  JP: 'Japão',
  DE: 'Alemanha',
}
export const QUALITIES = ['240', '360', '480', '720', '1080']
export const DEFAULTS = {
  source: 'hybrid',
  playback: 'official',
  region: 'BR',
  defaultQuality: '720',
  invidiousInstance: INSTANCES[0],
  allowFailover: true,
  volume: 100,
}

export function serverOrigin(value) {
  try {
    const url = new URL(value)
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    )
      return null
    return url.origin
  } catch {
    return null
  }
}

export function normalizeSettings(settings) {
  const instance = serverOrigin(settings?.invidiousInstance)
  return {
    source: Object.keys(SOURCES).includes(settings?.source) ? settings.source : DEFAULTS.source,
    playback: Object.keys(PLAYBACK).includes(settings?.playback) ? settings.playback : DEFAULTS.playback,
    region: Object.keys(REGIONS).includes(settings?.region) ? settings.region : DEFAULTS.region,
    defaultQuality: QUALITIES.includes(settings?.defaultQuality)
      ? settings.defaultQuality
      : DEFAULTS.defaultQuality,
    invidiousInstance: instance || DEFAULTS.invidiousInstance,
    allowFailover:
      typeof settings?.allowFailover === 'boolean' ? settings.allowFailover : DEFAULTS.allowFailover,
    volume: Number.isFinite(settings?.volume)
      ? Math.max(0, Math.min(100, Math.round(settings.volume)))
      : DEFAULTS.volume,
  }
}

export function getSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY))
    // Migrate the two obsolete v1.0 presets without overriding a new explicit choice.
    const obsolete = ['https://iv.ggtyler.dev', 'https://invidious.privacydev.net']
    if (stored?.allowFailover == null && obsolete.includes(stored?.invidiousInstance)) {
      delete stored.invidiousInstance
    }
    return normalizeSettings(stored)
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings) {
  try {
    if (settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)))
    else localStorage.removeItem(SETTINGS_KEY)
    return true
  } catch {
    return false
  }
}
