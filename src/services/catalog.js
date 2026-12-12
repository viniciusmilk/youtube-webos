import * as youtube from './youtubeApi'
import * as invidious from './invidiousApi'
import { checkCancelled, ConnectionError, failureMessage } from './connection'
import { record } from './diagnostics'

// A replacement key must bypass previous results even if both keys are valid.
// Only a session counter (not the key or a fragment of it) becomes cache data.
export function catalogKey(settings, access) {
  return [settings.source, access.revision, ...invidious.sourceKey(settings)]
}

export const usesOfficial = (settings, key) =>
  settings.source === 'youtube' || (settings.source === 'hybrid' && !!key)

async function attempt(provider, action, signal, load) {
  try {
    const result = await load()
    record(
      provider,
      action,
      true,
      result.feed === 'popular' ? 'Destaques vazios; usando populares do servidor.' : ''
    )
    return { provider, ...result }
  } catch (error) {
    checkCancelled(signal, error)
    const message = failureMessage(error)
    record(provider, action, false, message)
    throw new ConnectionError(`${provider === 'youtube' ? 'YouTube' : 'Invidious'}: ${message}`)
  }
}

async function fromProviders(action, settings, key, signal, official, alternative) {
  checkCancelled(signal)
  let warning = ''
  if (usesOfficial(settings, key)) {
    try {
      return await attempt('youtube', action, signal, official)
    } catch (error) {
      checkCancelled(signal, error)
      if (settings.source === 'youtube') throw error
      warning = error.message
    }
  }
  try {
    return {
      ...(await attempt('invidious', action, signal, alternative)),
      warning,
    }
  } catch (error) {
    checkCancelled(signal, error)
    throw new ConnectionError([warning, error.message].filter(Boolean).join(' '))
  }
}

export function getHome(settings, key, signal) {
  return fromProviders(
    'Início',
    settings,
    key,
    signal,
    async () => ({
      videos: await youtube.popular(settings.region, key, signal),
      feed: 'chart',
    }),
    () => invidious.home(settings, signal)
  )
}

// A valid search with no matches is a result, not a failure: the query is
// only sent to the alternative provider after the first one fails.
export function findVideos(query, settings, key, signal) {
  return fromProviders(
    'Busca',
    settings,
    key,
    signal,
    async () => ({
      videos: await youtube.search(query, settings.region, key, signal),
    }),
    async () => ({ videos: await invidious.search(query, settings, signal) })
  )
}

export function getChannel(id, settings, key, signal) {
  return fromProviders(
    'Canal',
    settings,
    key,
    signal,
    () => youtube.channel(id, key, signal),
    () => invidious.channel(id, settings, signal)
  )
}

export async function officialDetails(id, key, signal) {
  return attempt('youtube', 'Vídeo', signal, async () => ({
    video: await youtube.videoDetails(id, key, signal),
  }))
}

export async function internalVideo(id, settings, signal) {
  return attempt('invidious', 'Vídeo', signal, async () => ({
    video: await invidious.getVideoInfo(id, settings, signal),
  }))
}

async function timed(label, signal, load) {
  const started = Date.now()
  try {
    const detail = await load()
    return { label, ok: true, message: detail, ms: Date.now() - started }
  } catch (error) {
    checkCancelled(signal, error)
    return {
      label,
      ok: false,
      message: failureMessage(error),
      ms: Date.now() - started,
    }
  }
}

// Each provider and server is checked on its own so the TV can show which one
// fails and why. A private server is never compared with public instances.
export async function runChecks(settings, key, signal) {
  const checks = []
  if (settings.source !== 'invidious') {
    checks.push(
      key
        ? await timed('YouTube Data API', signal, async () => {
            const videos = await youtube.popular(settings.region, key, signal)
            return `${videos.length} vídeos populares.`
          })
        : {
            label: 'YouTube Data API',
            ok: false,
            message: 'Chave não configurada.',
            ms: 0,
          }
    )
  }
  if (settings.source !== 'youtube') {
    for (const origin of invidious.serversFor(settings)) {
      checks.push(
        await timed(origin.slice(8), signal, async () => {
          const { videos, feed } = await invidious.home(
            { ...settings, invidiousInstance: origin, allowFailover: false },
            signal
          )
          return `${videos.length} vídeos (${feed === 'popular' ? 'populares' : 'em alta'}).`
        })
      )
    }
  }
  return checks
}
