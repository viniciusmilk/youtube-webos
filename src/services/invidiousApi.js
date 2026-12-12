import axios from 'axios'
import { DEFAULTS, INSTANCES } from './settings'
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

async function request(path, params, settings, signal, parse) {
  let lastError
  for (const origin of serversFor(settings)) {
    if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    try {
      const { data } = await axios.get(`${origin}/api/v1${path}`, {
        signal,
        params: { ...params, region: settings.region, hl: 'pt-BR' },
        timeout: TIMEOUT,
      })
      return parse(data, origin)
    } catch (error) {
      if (signal?.aborted || axios.isCancel(error)) throw error
      lastError = error
    }
  }
  throw lastError
}

function readVideo(item, origin) {
  const videoId = text(item?.videoId)
  const title = text(item?.title)
  if (!ID.test(videoId) || !title) return null
  const pictures = Array.isArray(item.videoThumbnails) ? item.videoThumbnails : []
  const thumb = pictures.find(t => t?.quality === 'medium') || pictures[0]
  const large = pictures.find(t => ['maxres', 'maxresdefault', 'high', 'sddefault'].includes(t?.quality))
  return {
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
  const videos = videoItems(data, origin)
  if (!Array.isArray(data) || (data.length && !videos.length))
    throw new Error('Resposta inválida do servidor')
  return videos
}

export function getTrending(settings = DEFAULTS, signal) {
  return request('/trending', {}, settings, signal, (data, origin) => {
    const videos = readList(data, origin)
    if (!videos.length) throw new Error('Nenhum destaque disponível')
    return videos
  })
}

export function search(query, settings = DEFAULTS, signal) {
  return request('/search', { q: query, type: 'video', sort_by: 'relevance' }, settings, signal, readList)
}

export function getVideoInfo(id, settings = DEFAULTS, signal) {
  return request(`/videos/${encodeURIComponent(id)}`, { local: true }, settings, signal, (data, origin) => {
    const video = readVideo(data, origin)
    if (!video || video.videoId !== id) throw new Error('Vídeo inválido')
    const streams = streamsFor(data, settings.defaultQuality, origin)
    if (!streams.length) throw new Error('Não há áudio e vídeo disponíveis')
    return { ...video, streams, related: videoItems(data.recommendedVideos, origin) }
  })
}

export function getChannel(id, settings = DEFAULTS, signal) {
  return request(`/channels/${encodeURIComponent(id)}`, {}, settings, signal, (data, origin) => {
    if (!text(data?.author)) throw new Error('Canal inválido')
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
