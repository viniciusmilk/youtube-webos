import { RefreshCw, ServerOff } from 'lucide-react'
import styles from './ErrorMessage.module.css'

export default function ErrorMessage({ title = 'Servidor indisponível', message, onRetry, children }) {
  return (
    <section className={styles.error} role="alert">
      <ServerOff aria-hidden="true" />
      <h2>{title}</h2>
      <p>{message}</p>
      <div data-row className="actions">
        {onRetry && (
          <button className="btn primary" data-nav="retry" data-initial onClick={() => onRetry()}>
            <RefreshCw /> Tentar novamente
          </button>
        )}
        {children}
      </div>
    </section>
  )
}
