import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../hooks/useSettings'
import { setInstance, INSTANCES } from '../services/invidiousApi'
import { useKeyboard, matchKey } from '../hooks/useKeyboard'
import styles from './SettingsPage.module.css'

const REGIONS = [
  { value: 'BR', label: 'Brasil' },
  { value: 'US', label: 'Estados Unidos' },
  { value: 'GB', label: 'Reino Unido' },
  { value: 'JP', label: 'Japão' },
  { value: 'DE', label: 'Alemanha' },
]

const QUALITIES = ['1080', '720', '480', '360', '240']

const SETTINGS_ITEMS = [
  { id: 'region', label: 'Região' },
  { id: 'defaultQuality', label: 'Qualidade padrão' },
  { id: 'invidiousInstance', label: 'Servidor Invidious' },
  { id: 'reset', label: 'Redefinir configurações' },
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const { settings, update, reset } = useSettings()
  const [focused, setFocused] = useState(0)

  const handler = useCallback((e) => {
    const { keyCode } = e
    if (matchKey(keyCode, 'BACK')) { navigate(-1); return true }
    if (matchKey(keyCode, 'UP')) { setFocused(i => Math.max(0, i - 1)); return true }
    if (matchKey(keyCode, 'DOWN')) { setFocused(i => Math.min(SETTINGS_ITEMS.length - 1, i + 1)); return true }
    if (matchKey(keyCode, 'LEFT') || matchKey(keyCode, 'RIGHT')) {
      const item = SETTINGS_ITEMS[focused]
      const dir = matchKey(keyCode, 'RIGHT') ? 1 : -1
      if (item.id === 'region') {
        const idx = REGIONS.findIndex(r => r.value === settings.region)
        const next = REGIONS[(idx + dir + REGIONS.length) % REGIONS.length]
        update({ region: next.value })
        return true
      }
      if (item.id === 'defaultQuality') {
        const idx = QUALITIES.indexOf(settings.defaultQuality)
        const next = QUALITIES[(idx + dir + QUALITIES.length) % QUALITIES.length]
        update({ defaultQuality: next })
        return true
      }
      if (item.id === 'invidiousInstance') {
        const list = INSTANCES
        const idx = list.indexOf(settings.invidiousInstance)
        const next = list[(idx + dir + list.length) % list.length]
        update({ invidiousInstance: next })
        setInstance(next)
        return true
      }
      return false
    }
    if (matchKey(keyCode, 'OK')) {
      const item = SETTINGS_ITEMS[focused]
      if (item.id === 'reset') { reset(); return true }
      return false
    }
    return false
  }, [focused, settings, update, reset, navigate])

  useKeyboard(handler)

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Configurações</h1>

      <div className={styles.list}>
        {SETTINGS_ITEMS.map((item, idx) => (
          <div key={item.id} className={`${styles.row} ${focused === idx ? 'focused' : ''}`}>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.value}>
              {item.id === 'region' && (REGIONS.find(r => r.value === settings.region)?.label || settings.region)}
              {item.id === 'defaultQuality' && `${settings.defaultQuality}p`}
              {item.id === 'invidiousInstance' && settings.invidiousInstance?.replace('https://', '')}
              {item.id === 'reset' && <span className={styles.resetBtn}>Redefinir</span>}
            </span>
            {item.id !== 'reset' && (
              <span className={styles.hint}>◀ ▶</span>
            )}
          </div>
        ))}
      </div>

      <p className={styles.info}>
        Navegue com ◀▶ para alterar valores. Use ⬅ Voltar para sair.
      </p>
    </div>
  )
}
