import { useState, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useKeyboard, matchKey } from '../hooks/useKeyboard.js'
import styles from './Sidebar.module.css'

const NAV_ITEMS = [
  { id: 'home', label: 'Início', path: '/', icon: '🏠' },
  { id: 'search', label: 'Buscar', path: '/search', icon: '🔍' },
  { id: 'settings', label: 'Configurações', path: '/settings', icon: '⚙️' },
]

export default function Sidebar({ expanded = false, onExpandChange }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [focusedIdx, setFocusedIdx] = useState(-1)
  const [isActive, setIsActive] = useState(false)

  const handler = useCallback(
    (e) => {
      if (!isActive) return false
      const { keyCode } = e

      if (matchKey(keyCode, 'UP')) {
        setFocusedIdx((i) => Math.max(0, i - 1))
        return true
      }
      if (matchKey(keyCode, 'DOWN')) {
        setFocusedIdx((i) => Math.min(NAV_ITEMS.length - 1, i + 1))
        return true
      }
      if (matchKey(keyCode, 'OK')) {
        const item = NAV_ITEMS[focusedIdx]
        if (item) {
          navigate(item.path)
          setIsActive(false)
          onExpandChange?.(false)
        }
        return true
      }
      if (matchKey(keyCode, 'RIGHT') || matchKey(keyCode, 'BACK')) {
        setIsActive(false)
        onExpandChange?.(false)
        return true
      }
      return false
    },
    [isActive, focusedIdx, navigate, onExpandChange]
  )

  useKeyboard(handler)

  const activeItem = NAV_ITEMS.find(
    (n) => n.path === location.pathname || (n.path !== '/' && location.pathname.startsWith(n.path))
  )

  return (
    <nav className={`${styles.sidebar} ${expanded ? styles.expanded : ''}`}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>▶</span>
        {expanded && <span className={styles.logoText}>YouTube</span>}
      </div>

      <ul className={styles.navList}>
        {NAV_ITEMS.map((item, idx) => (
          <li key={item.id}>
            <button
              className={`${styles.navItem} ${
                activeItem?.id === item.id ? styles.active : ''
              } ${isActive && focusedIdx === idx ? 'focused' : ''}`}
              onClick={() => navigate(item.path)}
              onFocus={() => { setIsActive(true); setFocusedIdx(idx) }}
            >
              <span className={styles.icon}>{item.icon}</span>
              {expanded && <span className={styles.label}>{item.label}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
