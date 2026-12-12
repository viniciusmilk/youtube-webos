import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { attachDash } from '../services/dash'

export function usePlayback({ url, kind, height }, volume, fail) {
  const ref = useRef(null)
  const [phase, setPhase] = useState('loading')
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  async function play() {
    const media = ref.current
    if (!media) return
    try {
      await media.play()
    } catch (error) {
      if (ref.current !== media || error.name === 'AbortError') return
      if (error.name === 'NotAllowedError') setPhase('blocked')
      else fail()
    }
  }

  function toggle() {
    if (ref.current?.paused) play()
    else ref.current?.pause()
  }

  function seek(seconds) {
    const media = ref.current
    if (!media || !Number.isFinite(media.duration) || media.duration <= 0) return
    media.currentTime = Math.max(0, Math.min(media.duration, media.currentTime + seconds))
    setTime(media.currentTime)
  }

  const start = useEffectEvent(play)
  useEffect(() => {
    const media = ref.current
    const controller = new AbortController()
    const { signal } = controller
    media.volume = volume / 100
    if (kind === 'dash') {
      attachDash(media, { url, height }, signal, () => start(), fail).catch(() => {
        if (!signal.aborted) fail()
      })
    } else {
      media.src = url
      queueMicrotask(() => {
        if (!signal.aborted) start()
      })
    }
    function pauseWhenHidden() {
      if (document.hidden) media.pause()
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      controller.abort()
      media.removeAttribute('src')
      media.load()
    }
  }, [kind, url, height, volume, fail])

  useEffect(() => {
    if (phase !== 'loading') return
    const timer = setTimeout(fail, 12000)
    return () => clearTimeout(timer)
  }, [phase, fail])

  function updateDuration(event) {
    const value = event.currentTarget.duration
    setDuration(Number.isFinite(value) && value > 0 ? value : 0)
  }

  const mediaProps = {
    ref,
    playsInline: true,
    onPlaying: () => setPhase('playing'),
    onPause: () => setPhase('paused'),
    onEnded: () => setPhase('ended'),
    onWaiting: () => setPhase('loading'),
    onError: fail,
    onLoadedMetadata: updateDuration,
    onDurationChange: updateDuration,
    onTimeUpdate: event => setTime(event.currentTarget.currentTime),
  }
  return { ref, mediaProps, phase, time, duration, play, toggle, seek }
}
