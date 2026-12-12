import { useState, useCallback } from 'react'
import { useKeyboard, matchKey } from '../hooks/useKeyboard'
import styles from './VirtualKeyboard.module.css'

const ROWS = [
  ['1','2','3','4','5','6','7','8','9','0'],
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l'],
  ['z','x','c','v','b','n','m'],
  ['SPACE', 'BACKSPACE', 'SEARCH'],
]

export default function VirtualKeyboard({ value, onChange, onSearch, active, onMoveDown }) {
  const [row, setRow] = useState(1)
  const [col, setCol] = useState(0)

  const currentRow = ROWS[row] || []
  const clampCol = (r, c) => Math.min(c, (ROWS[r]?.length || 1) - 1)

  const handler = useCallback((e) => {
    if (!active) return false
    const { keyCode } = e

    if (matchKey(keyCode, 'UP')) {
      if (row === 0) return false // Let parent handle (exit keyboard)
      setRow(r => { const nr = r - 1; setCol(c => clampCol(nr, c)); return nr })
      return true
    }
    if (matchKey(keyCode, 'DOWN')) {
      if (row === ROWS.length - 1) {
        onMoveDown?.()
        return true
      }
      setRow(r => { const nr = r + 1; setCol(c => clampCol(nr, c)); return nr })
      return true
    }
    if (matchKey(keyCode, 'LEFT')) {
      setCol(c => Math.max(0, c - 1))
      return true
    }
    if (matchKey(keyCode, 'RIGHT')) {
      setCol(c => Math.min((ROWS[row]?.length || 1) - 1, c + 1))
      return true
    }
    if (matchKey(keyCode, 'OK')) {
      const key = ROWS[row]?.[col]
      if (!key) return true
      if (key === 'SPACE') onChange(v => v + ' ')
      else if (key === 'BACKSPACE') onChange(v => v.slice(0, -1))
      else if (key === 'SEARCH') onSearch(value)
      else onChange(v => v + key)
      return true
    }
    return false
  }, [active, row, col, value, onChange, onSearch, onMoveDown])

  useKeyboard(handler)

  return (
    <div className={`${styles.keyboard} ${active ? styles.active : ''}`}>
      <div className={styles.inputRow}>
        <span className={styles.inputValue}>{value || <span className={styles.placeholder}>Digite para buscar...</span>}</span>
        <button className={styles.searchBtn} onClick={() => onSearch(value)}>🔍 Buscar</button>
      </div>

      <div className={styles.keys}>
        {ROWS.map((rowKeys, ri) => (
          <div key={ri} className={styles.keyRow}>
            {rowKeys.map((key, ci) => (
              <button
                key={key}
                className={`${styles.key} ${active && row === ri && col === ci ? styles.focused : ''} ${
                  key === 'SPACE' ? styles.space : key === 'BACKSPACE' ? styles.backspace : key === 'SEARCH' ? styles.searchKey : ''
                }`}
                onClick={() => {
                  if (key === 'SPACE') onChange(v => v + ' ')
                  else if (key === 'BACKSPACE') onChange(v => v.slice(0, -1))
                  else if (key === 'SEARCH') onSearch(value)
                  else onChange(v => v + key)
                }}
              >
                {key === 'SPACE' ? '␣ Espaço' : key === 'BACKSPACE' ? '⌫' : key === 'SEARCH' ? '🔍 Buscar' : key.toUpperCase()}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
