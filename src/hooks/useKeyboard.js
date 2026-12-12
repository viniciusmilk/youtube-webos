import { useEffect, useCallback } from 'react'

// webOS key codes
const KEYS = {
  UP: [38, 1038],
  DOWN: [40, 1040],
  LEFT: [37, 1037],
  RIGHT: [39, 1039],
  OK: [13, 65376],       // Enter / OK
  BACK: [461, 8, 27],    // webOS Back / Backspace / Escape
  PLAY: [415],
  PAUSE: [19, 1769472],
  PLAY_PAUSE: [179],
  STOP: [413],
  FF: [417],
  RW: [412],
  RED: [403],
  GREEN: [404],
  YELLOW: [405],
  BLUE: [406],
}

function matchKey(keyCode, group) {
  return KEYS[group]?.includes(keyCode) ?? false
}

let listeners = []

function globalKeyHandler(e) {
  for (const cb of listeners) {
    const handled = cb(e)
    if (handled) {
      e.preventDefault()
      e.stopPropagation()
      break
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', globalKeyHandler, { capture: true })
}

/**
 * Register a keyboard handler at the top of the stack.
 * Returns a cleanup function. Handlers are called top-to-bottom;
 * return true to consume the event.
 */
export function useKeyboard(handler) {
  useEffect(() => {
    if (!handler) return
    listeners.unshift(handler)
    return () => {
      listeners = listeners.filter((l) => l !== handler)
    }
  }, [handler])
}

export { KEYS, matchKey }
