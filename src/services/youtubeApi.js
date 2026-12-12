import axios from 'axios'
import { checkCancelled, ConnectionError, failureMessage } from './connection'
import { mediaUrl } from './streams'
import { validKey } from './youtubeKey'

const API = 'https://youtube.googleapis.com/youtube/v3'
const PARTS = 'snippet,contentDetails,statistics,status'
const MAX_RESULTS = 21
const text = value => (typeof value === 'string' ? value.trim() : '')
export const isYouTubeId = id => typeof id === 'string' && /^[\w-]{11}$/.test(id)

function apiFailure(error) {
  const problem = error?.response?.data?.error
  const reason = `${problem?.errors?.[0]?.reason} ${problem?.details?.[0]?.reason} ${problem?.status}`
  if (/quotaExceeded|dailyLimitExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED/i.test(reason))
    return 'Cota do YouTube esgotada. Confira os limites no Google Cloud.'
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(reason))
    return 'Ative a YouTube Data API v3 no projeto da chave.'
  if (/keyInvalid|API_KEY_INVALID|API_KEY_EXPIRED/i.test(reason))
    return 'Chave do YouTube inválida ou expirada.'
  if (/API_KEY_.*BLOCKED|ipRefererBlocked/i.test(reason) || error?.response?.status === 403)
    return 'Acesso negado. Confira as restrições da chave e a API habilitada no Google Cloud.'
  return failureMessage(error)
}

async function request(resource, params, key, signal) {
  checkCancelled(signal)
  if (!validKey(key)) throw new ConnectionError('Configure a chave do YouTube em Configurações.')
  try {
    // Fixed Google origin, with the documented key parameter. A custom header
    // would need a CORS preflight, which is less likely to work from file://.
    // The page's no-referrer policy also applies here; never surface the URL.
    const { data } = await axios.get(`${API}/${resource}`, {
      withCredentials: false,
      params: { ...params, key },
      timeout: 5000,
      signal,
    })
    checkCancelled(signal)
    if (!Array.isArray(data?.items)) throw new ConnectionError('Resposta inválida da API do YouTube.')
    return data.items
  } catch (error) {
    checkCancelled(signal, error)
    throw new ConnectionError(apiFailure(error))
  }
}

// Data API durations include whole days (P1DT2H) and P0D for live content.
function seconds(value) {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text(value))
  if (!match) return 0
  const [, days = 0, hours = 0, minutes = 0, secs = 0] = match
  const total = days * 86400 + hours * 3600 + minutes * 60 + Number(secs)
  return Number.isSafeInteger(total) ? total : 0
}

// search.list returns entity-encoded titles. Decode as text, never as markup.
const entities = {
  amp: '&',
  quot: '"',
  apos: "'",
  '#39': "'",
  lt: '<',
  gt: '>',
}
function decode(value) {
  return text(value).replace(/&(amp|quot|apos|#39|lt|gt);/g, (_, code) => entities[code])
}

function video(item, resource) {
  const snippet = item?.snippet
  // playlistItems.id is the playlist entry, not the ID of its video.
  const videoId =
    resource === 'playlistItems'
      ? item?.contentDetails?.videoId || snippet?.resourceId?.videoId
      : resource === 'search'
        ? item?.id?.videoId
        : item?.id
  const title = resource === 'search' ? decode(snippet?.title) : text(snippet?.title)
  if (!isYouTubeId(videoId) || !title || item?.status?.privacyStatus === 'private') return null
  const images = snippet.thumbnails || {}
  const channel = text(snippet.videoOwnerChannelId || snippet.channelId)
  const views = Number(item.statistics?.viewCount)
  return {
    provider: 'youtube',
    videoId,
    title,
    author: text(snippet.videoOwnerChannelTitle || snippet.channelTitle),
    authorId: /^[\w-]{1,80}$/.test(channel) ? channel : '',
    thumbnail:
      mediaUrl(images.medium?.url) ||
      mediaUrl(images.default?.url) ||
      `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    cover: mediaUrl(images.maxres?.url) || mediaUrl(images.standard?.url) || mediaUrl(images.high?.url),
    lengthSeconds: seconds(item.contentDetails?.duration),
    viewCount: Number.isFinite(views) && views > 0 ? views : 0,
    liveNow: snippet.liveBroadcastContent === 'live',
    embeddable: item.status?.embeddable !== false,
  }
}

function videos(items, resource) {
  const cards = items.map(item => video(item, resource)).filter(Boolean)
  if (items.length && !cards.length) throw new ConnectionError('A API não retornou vídeos válidos.')
  return Array.from(new Map(cards.map(item => [item.videoId, item])).values())
}

export async function popular(region, key, signal) {
  const items = await request(
    'videos',
    {
      part: PARTS,
      chart: 'mostPopular',
      regionCode: region,
      hl: 'pt-BR',
      maxResults: MAX_RESULTS,
    },
    key,
    signal
  )
  const cards = videos(items, 'videos')
  if (!cards.length) throw new ConnectionError('Não há destaques disponíveis nesta região.')
  return cards
}

export async function search(query, region, key, signal) {
  const items = await request(
    'search',
    {
      part: 'snippet',
      q: query,
      type: 'video',
      regionCode: region,
      relevanceLanguage: 'pt',
      maxResults: 20,
    },
    key,
    signal
  )
  return videos(items, 'search')
}

export async function videoDetails(id, key, signal) {
  if (!isYouTubeId(id)) throw new ConnectionError('Identificador de vídeo inválido.')
  const items = await request('videos', { part: PARTS, id, hl: 'pt-BR' }, key, signal)
  return videos(items, 'videos').find(item => item.videoId === id) || null
}

export async function channel(id, key, signal) {
  const channels = await request('channels', { part: 'snippet,contentDetails', id, hl: 'pt-BR' }, key, signal)
  const entry = channels.find(item => item?.id === id)
  const playlistId = text(entry?.contentDetails?.relatedPlaylists?.uploads)
  const author = text(entry?.snippet?.title)
  if (!author || !playlistId) throw new ConnectionError('Canal ou lista de envios indisponível.')
  const items = await request(
    'playlistItems',
    {
      part: 'snippet,contentDetails,status',
      playlistId,
      maxResults: 20,
    },
    key,
    signal
  )
  return {
    author,
    description: text(entry.snippet.description),
    videos: videos(items, 'playlistItems'),
  }
}
