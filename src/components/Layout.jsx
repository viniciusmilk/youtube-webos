import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import styles from './Layout.module.css'

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(timer)
  }, [])
  return <time>{now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
}

export default function Layout() {
  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main} data-screen>
        <header className={styles.header}>
          <div className={styles.brand} aria-label="YouTube webOS">
            <svg viewBox="0 0 40 28" aria-hidden="true">
              <path
                fill="#ff1033"
                d="M0 14C0 9 0 4.8 1.9 2.5 3.8.3 9 0 20 0s16.2.3 18.1 2.5C40 4.8 40 9 40 14s0 9.2-1.9 11.5C36.2 27.7 31 28 20 28s-16.2-.3-18.1-2.5C0 23.2 0 19 0 14Z"
              />
              <path fill="white" d="M16 7.6 27 14l-11 6.4Z" />
            </svg>
            <span>YouTube</span>
          </div>
          <Clock />
        </header>
        <Outlet />
      </main>
    </div>
  )
}
