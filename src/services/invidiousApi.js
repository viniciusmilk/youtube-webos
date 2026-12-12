import axios from 'axios'

export const INSTANCES = [
  'https://iv.ggtyler.dev',
  'https://invidious.nerdvpn.de',
  'https://invidious.privacydev.net',
]

let currentInstance = INSTANCES[0]

function getBase() {
  return `${currentInstance}/api/v1`
}

async function request(path, params = {}) {
  for (let i = 0; i < INSTANCES.length; i++) {
    try {
      const res = await axios.get(`${INSTANCES[i]}/api/v1${path}`, {
        params,
        timeout: 10000,
      })
      currentInstance = INSTANCES[i]
      return res.data
    } catch (err) {
      if (i === INSTANCES.length - 1) throw err
    }
  }
}

export function getInstanceUrl() {
  return currentInstance
}

export function setInstance(url) {
  currentInstance = url
}

export async function getPopular() {
  return request('/popular')
}

export async function getTrending(region = 'BR') {
  return request('/trending', { region, type: 'music' }).catch(() =>
    request('/trending', { region })
  )
}

export async function search(query, page = 1) {
  return request('/search', {
    q: query,
    type: 'video',
    page,
    sort_by: 'relevance',
  })
}

export async function getVideoInfo(videoId) {
  return request(`/videos/${videoId}`)
}

export function getStreamUrl(videoInfo) {
  const qualities = ['1080', '720', '480', '360', '240']

  // Try adaptiveFormats (video-only streams, may need audio merge — skip for simplicity)
  // Prefer formatStreams which are muxed (video+audio)
  const muxed = videoInfo.formatStreams || []
  for (const q of qualities) {
    const match = muxed.find(
      (s) => s.qualityLabel && s.qualityLabel.startsWith(q)
    )
    if (match && match.url) return match.url
  }

  // Fallback: any muxed stream
  if (muxed.length > 0 && muxed[muxed.length - 1].url) {
    return muxed[muxed.length - 1].url
  }

  // Last resort: adaptiveFormats with audio
  const adaptive = (videoInfo.adaptiveFormats || []).filter(
    (s) => s.type && s.type.startsWith('video/mp4') && s.url
  )
  for (const q of qualities) {
    const match = adaptive.find(
      (s) => s.qualityLabel && s.qualityLabel.startsWith(q)
    )
    if (match) return match.url
  }

  return null
}

export async function getChannel(channelId) {
  return request(`/channels/${channelId}`)
}

export async function getChannelVideos(channelId, page = 1) {
  return request(`/channels/${channelId}/videos`, { page })
}

export async function getSuggestions(query) {
  return request('/search/suggestions', { q: query })
}
