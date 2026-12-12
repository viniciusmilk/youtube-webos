import axios from 'axios'
import { getSettings } from './settings.js'

const BASE = 'https://www.googleapis.com/youtube/v3'

function getApiKey() {
  return getSettings().youtubeApiKey || ''
}

async function request(endpoint, params = {}) {
  const key = getApiKey()
  if (!key) throw new Error('YouTube API key não configurada')
  const res = await axios.get(`${BASE}${endpoint}`, {
    params: { ...params, key },
    timeout: 10000,
  })
  return res.data
}

export async function getPopular(regionCode = 'BR', maxResults = 20) {
  return request('/videos', {
    part: 'snippet,statistics,contentDetails',
    chart: 'mostPopular',
    regionCode,
    maxResults,
  })
}

export async function search(query, maxResults = 20, pageToken = '') {
  return request('/search', {
    part: 'snippet',
    q: query,
    type: 'video',
    maxResults,
    pageToken: pageToken || undefined,
    safeSearch: 'none',
  })
}

export async function getVideoInfo(videoId) {
  return request('/videos', {
    part: 'snippet,statistics,contentDetails',
    id: videoId,
  })
}

export async function getChannel(channelId) {
  return request('/channels', {
    part: 'snippet,statistics,brandingSettings',
    id: channelId,
  })
}

export async function getChannelVideos(channelId, maxResults = 20, pageToken = '') {
  // First get uploads playlist ID
  const ch = await getChannel(channelId)
  const uploadsId = ch.items?.[0]?.contentDetails?.relatedPlaylists?.uploads
  if (!uploadsId) return { items: [] }
  return request('/playlistItems', {
    part: 'snippet,contentDetails',
    playlistId: uploadsId,
    maxResults,
    pageToken: pageToken || undefined,
  })
}
