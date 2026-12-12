import axios from 'axios'
import { DEFAULTS, INSTANCES } from './settings'
import { ConnectionError, checkCancelled } from './connection'
import { mediaUrl, streamsFor } from './streams'

const TIMEOUT = 3000
const ID = /^[\w-]{1,80}$/
const text = value => (typeof value === 'string' ? value.trim() : '')
const number = value => (Number.isFinite(value) && value >= 0 ? value : 0)

export function serversFor(settings) {
  const first = settings.invidiousInstance
  // Do not share queries to a private instance with public operators.
  if (!settings.allowFailover || !INSTANCES.includes(first)) return [first]
  return [first, ...INSTANCES.filter(instance => instance !== first)]
}

export function sourceKey(settings) {
  return [settings.region, ...serversFor(settings)]
}

async function fetchFrom(origin, path, params, settings, signal, parse) {
  checkCancelled(signal)
  const { data } = await axios.get(`${origin}/api/v1${path}`, {
    signal,
    params: { ...params, region: settings.region, hl: 'pt-BR' },
    timeout: TIMEOUT,
  })
  checkCancelled(signal)
  return parse(data, origin)
}

async function eachServer(settings, signal, attempt) {
  let lastError
  for (const origin of serversFor(settings)) {
    checkCancelled(signal)
    try {
      return await attempt(origin)
    } catch (error) {
      if (signal?.aborted || axios.isCancel(error) || error?.name === 'AbortError') throw error
      lastError = error
    }
  }
  throw lastError
}

function request(path, params, settings, signal, parse) {
  return eachServer(settings, signal, origin => fetchFrom(origin, path, params, settings, signal, parse))
}

function readVideo(item, origin) {
  const videoId = text(item?.videoId)
  const title = text(item?.title)
  if (!ID.test(videoId) || !title) return null
  const pictures = Array.isArray(item.videoThumbnails) ? item.videoThumbnails : []
  const thumb = pictures.find(t => t?.quality === 'medium') || pictures[0]
  const large = pictures.find(t => ['maxres', 'maxresdefault', 'high', 'sddefault'].includes(t?.quality))
  return {
    provider: 'invidious',
    videoId,
    title,
    author: text(item.author),
    authorId: ID.test(text(item.authorId)) ? text(item.authorId) : '',
    lengthSeconds: number(item.lengthSeconds),
    viewCount: number(item.viewCount),
    publishedText: text(item.publishedText),
    description: text(item.description),
    liveNow: item.liveNow === true,
    thumbnail: mediaUrl(thumb?.url, origin) || `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    cover: mediaUrl(large?.url, origin),
  }
}

function videoItems(data, origin) {
  if (!Array.isArray(data)) return []
  const videos = data.map(item => readVideo(item, origin)).filter(Boolean)
  return [...new Map(videos.map(video => [video.videoId, video])).values()]
}

function readList(data, origin) {
  if (typeof data === 'string' && data.trim().startsWith('<'))
    throw new ConnectionError('O servidor enviou uma página em vez da API. Pode haver um CAPTCHA.')
  const videos = videoItems(data, origin)
  if (!Array.isArray(data) || (data.length && !videos.length))
    throw new ConnectionError('Resposta inválida do servidor')
  return videos
}

function readFeed(data, origin) {
  const videos = readList(data, origin)
  if (!videos.length) throw new ConnectionError('Nenhum destaque disponível.')
  return videos
}

export function getTrending(settings = DEFAULTS, signal) {
  return request('/trending', {}, settings, signal, readFeed)
}

// YouTube removed its aggregated trending page, so many working servers now
// answer /trending with an empty list or an error. Before moving to the next
// server, try that server's own popular feed. A connection failure skips it.
export function home(settings, signal) {
  return eachServer(settings, signal, async origin => {
    try {
      return {
        videos: await fetchFrom(origin, '/trending', {}, settings, signal, readFeed),
        feed: 'trending',
      }
    } catch (error) {
      checkCancelled(signal, error)
      if (!(error instanceof ConnectionError) && !error?.response) throw error
      const videos = await fetchFrom(origin, '/popular', {}, settings, signal, readFeed)
      return { videos, feed: 'popular' }
    }
  })
}

export function search(query, settings = DEFAULTS, signal) {
  return request('/search', { q: query, type: 'video', sort_by: 'relevance' }, settings, signal, readList)
}

export function getVideoInfo(id, settings = DEFAULTS, signal) {
  return request(`/videos/${encodeURIComponent(id)}`, { local: true }, settings, signal, (data, origin) => {
    const video = readVideo(data, origin)
    if (!video || video.videoId !== id) throw new ConnectionError('Vídeo inválido')
    const streams = streamsFor(data, settings.defaultQuality, origin)
    if (!streams.length) throw new ConnectionError('Não há áudio e vídeo disponíveis')
    return {
      ...video,
      streams,
      related: videoItems(data.recommendedVideos, origin),
    }
  })
}

export function getChannel(id, settings = DEFAULTS, signal) {
  return request(`/channels/${encodeURIComponent(id)}`, {}, settings, signal, (data, origin) => {
    if (!text(data?.author)) throw new ConnectionError('Canal inválido')
    return {
      author: data.author,
      description: text(data.description),
      latest: videoItems(data.latestVideos, origin),
    }
  })
}

export function getChannelVideos(id, settings = DEFAULTS, signal) {
  return request(`/channels/${encodeURIComponent(id)}/videos`, {}, settings, signal, (data, origin) =>
    readList(data?.videos ?? data, origin)
  )
}

export async function channel(id, settings, signal) {
  const [info, uploads] = await Promise.allSettled([
    getChannel(id, settings, signal),
    getChannelVideos(id, settings, signal),
  ])
  checkCancelled(signal, info.reason || uploads.reason)
  const videos = uploads.value ?? info.value?.latest ?? []
  if (!videos.length && (uploads.reason || info.reason)) throw uploads.reason || info.reason
  return {
    author: info.value?.author || videos[0]?.author || 'Canal',
    description: info.value?.description,
    videos,
  }
}
