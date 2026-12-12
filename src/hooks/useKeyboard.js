import { useEffect, useEffectEvent } from 'react'

const KEYS = {
  UP: [38, 1038, 'ArrowUp'],
  DOWN: [40, 1040, 'ArrowDown'],
  LEFT: [37, 1037, 'ArrowLeft'],
  RIGHT: [39, 1039, 'ArrowRight'],
  OK: [13, 65376, 'Enter'],
  BACK: [461, 8, 27, 'GoBack', 'Backspace', 'Escape'],
  PLAY: [415, 'MediaPlay'],
  PAUSE: [19, 1769472, 'MediaPause'],
  PLAY_PAUSE: [179, 'MediaPlayPause'],
  STOP: [413, 'MediaStop'],
  FF: [417, 'MediaFastForward'],
  RW: [412, 'MediaRewind'],
}

export function keyName(event) {
  return Object.keys(KEYS).find(key => KEYS[key].includes(event.key) || KEYS[key].includes(event.keyCode))
}

// One bubble-phase fallback. A screen can handle a key first with React onKeyDown
// and preventDefault(), independent of component mount or effect ordering.
export function useKeyboard(handler) {
  const onKey = useEffectEvent(event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const key = keyName(event)
    if (!key) return
    if (event.repeat && ['OK', 'BACK', 'PLAY_PAUSE'].includes(key) && event.target.tagName !== 'INPUT') {
      event.preventDefault()
      return
    }
    if (
      event.target.tagName === 'INPUT' &&
      (['LEFT', 'RIGHT', 'OK'].includes(key) || event.key === 'Backspace' || event.keyCode === 8)
    )
      return
    if (handler(key)) event.preventDefault()
  })
  useEffect(() => {
    function listener(event) {
      onKey(event)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}
