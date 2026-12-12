import { useState, useRef, useCallback, useEffect } from 'react'
import { matchKey } from './useKeyboard.js'

/**
 * Manages a 2D grid of focusable items navigable by D-pad.
 * Returns { focusedIndex, setFocusedIndex, handleKeyDown, refs }
 *
 * items: flat array length = rows * cols
 * cols: number of columns
 */
export function useFocusGrid({ items = [], cols = 1, onSelect, onBack, enabled = true }) {
  const [focusedIndex, setFocusedIndex] = useState(0)
  const refs = useRef([])

  const count = items.length
  const rows = Math.ceil(count / cols)

  // Keep ref array sized
  refs.current = refs.current.slice(0, count)

  useEffect(() => {
    if (!enabled) return
    const el = refs.current[focusedIndex]
    if (el) el.focus({ preventScroll: false })
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [focusedIndex, enabled])

  const handleKeyDown = useCallback(
    (e) => {
      if (!enabled) return false
      const { keyCode } = e

      if (matchKey(keyCode, 'UP')) {
        setFocusedIndex((i) => {
          const next = i - cols
          return next >= 0 ? next : i
        })
        return true
      }
      if (matchKey(keyCode, 'DOWN')) {
        setFocusedIndex((i) => {
          const next = i + cols
          return next < count ? next : i
        })
        return true
      }
      if (matchKey(keyCode, 'LEFT')) {
        setFocusedIndex((i) => {
          if (i % cols === 0) return i
          return i - 1
        })
        return true
      }
      if (matchKey(keyCode, 'RIGHT')) {
        setFocusedIndex((i) => {
          if ((i + 1) % cols === 0 || i + 1 >= count) return i
          return i + 1
        })
        return true
      }
      if (matchKey(keyCode, 'OK')) {
        onSelect?.(focusedIndex, items[focusedIndex])
        return true
      }
      if (matchKey(keyCode, 'BACK')) {
        onBack?.()
        return true
      }
      return false
    },
    [enabled, cols, count, focusedIndex, items, onSelect, onBack]
  )

  return { focusedIndex, setFocusedIndex, handleKeyDown, refs }
}
