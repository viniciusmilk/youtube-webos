import { useLocation, useNavigate } from 'react-router-dom'
import { House, Search, Bookmark, Settings } from 'lucide-react'
import styles from './Sidebar.module.css'

const items = [
  { label: 'Início', path: '/', icon: House },
  { label: 'Buscar', path: '/search', icon: Search },
  { label: 'Biblioteca', path: '/library', icon: Bookmark },
  { label: 'Configurações', path: '/settings', icon: Settings },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <nav data-menu className={styles.sidebar} aria-label="Menu principal">
      {items.map(({ path, icon: Icon, label }) => (
        <button
          key={path}
          data-nav={`nav${path}`}
          className={styles.item}
          aria-label={label}
          aria-current={path === pathname ? 'page' : undefined}
          onClick={() => navigate(path, { replace: path === pathname })}
        >
          <Icon strokeWidth={1.9} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
