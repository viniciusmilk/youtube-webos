import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useKeyboard } from './useKeyboard'

const controls = container => Array.from(container?.querySelectorAll('[data-nav]:not(:disabled)') || [])

export function focusTarget(element) {
  if (!element) return
  element.focus({ preventScroll: true })
  if (element.closest('[data-top]')) element.closest('[data-screen]').scrollTop = 0
  element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

function restore(screen, name) {
  const buttons = controls(screen)
  focusTarget(
    buttons.find(b => b.dataset.nav === name) ||
      buttons.find(b => b.hasAttribute('data-initial')) ||
      buttons[0]
  )
}

// Grid geometry comes from the same CSS variable used for layout. A row of
// keyboard keys or actions, on the other hand, has no fixed column count.
function rowsFor(screen) {
  const rows = []
  for (const row of screen.querySelectorAll('[data-row]')) {
    const items = controls(row)
    const cols = row.hasAttribute('data-grid')
      ? Number(getComputedStyle(row).getPropertyValue('--columns')) || 4
      : items.length
    for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols))
  }
  return rows
}

export function useBack() {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  return () => {
    if (pathname === '/') {
      const system = window.webOSSystem?.platformBack ? window.webOSSystem : window.PalmSystem
      if (system?.platformBack) system.platformBack()
      else focusTarget(document.querySelector('[data-menu] [aria-current]'))
    } else if (window.history.state?.idx > 0 || (window.history.state?.idx == null && key !== 'default')) {
      navigate(-1)
    } else {
      navigate('/', { replace: true })
    }
  }
}

export function useFocus() {
  const root = useRef(null)
  const positions = useRef(new Map())
  const { key } = useLocation()
  const back = useBack()

  function onFocusCapture(event) {
    const target = event.target
    if (!target.dataset.nav || target.closest('[data-menu]') || target.hasAttribute('data-pending')) return
    const saved = positions.current
    saved.set(key, target.dataset.nav)
    if (saved.size > 40) saved.delete(saved.keys().next().value)
  }

  useLayoutEffect(() => {
    const container = root.current
    const restorePage = () => restore(container.querySelector('[data-screen]'), positions.current.get(key))
    restorePage()
    // Async results, error/retry panels and removed items can discard the focused node.
    const observer = new MutationObserver(() => {
      if (!container.contains(document.activeElement)) restorePage()
    })
    observer.observe(container, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [key])

  useKeyboard(command => {
    const current = document.activeElement
    const menu = root.current.querySelector('[data-menu]')
    const screen = root.current.querySelector('[data-screen]')
    if (command === 'OK' && current?.hasAttribute('data-nav')) {
      current.click()
      return true
    }
    if (menu?.contains(current)) {
      const items = controls(menu)
      if (command === 'UP') focusTarget(items[items.indexOf(current) - 1])
      else if (command === 'DOWN') focusTarget(items[items.indexOf(current) + 1])
      else if (command === 'RIGHT' || command === 'BACK') restore(screen, positions.current.get(key))
      else return false
      return true
    }
    if (command === 'BACK') {
      back()
      return true
    }
    if (!screen || !['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(command)) return false
    const rows = rowsFor(screen)
    const y = rows.findIndex(row => row.includes(current))
    if (y < 0) {
      restore(screen, positions.current.get(key))
      return true
    }
    const x = rows[y].indexOf(current)
    if (command === 'LEFT' && x === 0 && menu) {
      focusTarget(menu.querySelector('[aria-current]') || controls(menu)[0])
    } else if (command === 'LEFT' || command === 'RIGHT') {
      focusTarget(rows[y][x + (command === 'RIGHT' ? 1 : -1)])
    } else {
      const next = rows[y + (command === 'DOWN' ? 1 : -1)]
      if (next) focusTarget(next[Math.min(x, next.length - 1)])
    }
    return true
  })

  return { ref: root, onFocusCapture }
}
