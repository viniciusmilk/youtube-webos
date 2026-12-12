import { Delete, Search, Space } from 'lucide-react'
import styles from './VirtualKeyboard.module.css'

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']

export default function VirtualKeyboard({ onChange, initial }) {
  return (
    <div className={styles.keyboard} role="group" aria-label="Teclado virtual">
      {ROWS.map(row => (
        <div key={row} className={styles.row} data-row>
          {Array.from(row).map(key => (
            <button
              type="button"
              key={key}
              data-nav={`key:${key}`}
              data-initial={initial && key === 'q' ? '' : undefined}
              onClick={() => onChange(value => (value + key).slice(0, 160))}
            >
              {key.toUpperCase()}
            </button>
          ))}
        </div>
      ))}
      <div className={styles.row} data-row>
        <button
          type="button"
          className={styles.space}
          data-nav="space"
          onClick={() => onChange(v => (v + ' ').slice(0, 160))}
        >
          <Space /> Espaço
        </button>
        <button
          type="button"
          data-nav="delete"
          aria-label="Apagar"
          onClick={() => onChange(v => v.slice(0, -1))}
        >
          <Delete />
        </button>
        <button type="submit" className={styles.submit} data-nav="submit">
          <Search /> Buscar
        </button>
      </div>
    </div>
  )
}
