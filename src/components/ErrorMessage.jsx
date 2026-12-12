import styles from './ErrorMessage.module.css'

export default function ErrorMessage({ title = 'Algo deu errado', message, onRetry }) {
  return (
    <div className={styles.error}>
      <span className={styles.icon}>⚠️</span>
      <p className={styles.title}>{title}</p>
      {message && <p className={styles.message}>{message}</p>}
      {onRetry && (
        <button className={styles.retry} onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  )
}
