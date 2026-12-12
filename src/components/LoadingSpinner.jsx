import styles from './LoadingSpinner.module.css'

export default function LoadingSpinner({ message = 'Carregando…' }) {
  return (
    <div className={styles.spinner} role="status" data-row>
      <span className={styles.ring} />
      <span data-nav="loading" data-pending data-initial tabIndex={-1}>
        {message}
      </span>
    </div>
  )
}
