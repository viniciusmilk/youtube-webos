import { createContext, useContext, useState } from 'react'
import { clips } from '../services/clips'
import { mediaUrl } from '../services/streams'

const KEY = 'yt_webos_saved'
export const LibraryContext = createContext(null)

// Only keep card metadata, never expiring playback URLs or the entire response.
function card(video) {
  const { videoId, title, thumbnail, author, lengthSeconds } = video
  return { videoId, title, thumbnail, author, lengthSeconds }
}

function readSaved() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY))
    if (!Array.isArray(stored)) return []
    return stored
      .filter(
        item =>
          typeof item?.videoId === 'string' &&
          /^[\w-]{1,80}$/.test(item.videoId) &&
          typeof item.title === 'string'
      )
      .map(
        item =>
          clips.find(clip => clip.videoId === item.videoId) || {
            ...card(item),
            author: typeof item.author === 'string' ? item.author : '',
            lengthSeconds: Number.isFinite(item.lengthSeconds) ? item.lengthSeconds : 0,
            thumbnail: mediaUrl(item.thumbnail),
          }
      )
  } catch {
    return []
  }
}

export function useSavedVideos() {
  const [saved, setSaved] = useState(readSaved)
  const [persisted, setPersisted] = useState(true)
  function toggle(video) {
    const others = saved.filter(item => item.videoId !== video.videoId)
    const metadata = clips.find(clip => clip.videoId === video.videoId) || card(video)
    const next = others.length < saved.length ? others : [metadata, ...others]
    setSaved(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next.map(card)))
      setPersisted(true)
    } catch {
      setPersisted(false)
    }
  }
  return { saved, persisted, toggle }
}

export function useLibrary() {
  return useContext(LibraryContext)
}
