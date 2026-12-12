import { useNavigate } from 'react-router-dom'
import { ImageOff } from 'lucide-react'
import { formatTime, videoStats } from '../services/format'
import styles from './VideoCard.module.css'

export default function VideoCard({ video, group, initial }) {
  const navigate = useNavigate()
  const { videoId, title, thumbnail, liveNow, lengthSeconds } = video
  const stats = videoStats(video)
  return (
    <button
      type="button"
      data-initial={initial ? '' : undefined}
      className={styles.card}
      data-nav={`${group}:${videoId}`}
      onClick={() => navigate(`/watch/${videoId}`, { state: { video } })}
      aria-label={title}
    >
      <span className={styles.thumb}>
        <ImageOff aria-hidden="true" />
        {thumbnail && (
          <img
            key={thumbnail}
            src={thumbnail}
            alt=""
            loading="lazy"
            onError={e => {
              e.currentTarget.hidden = true
            }}
          />
        )}
        {liveNow ? (
          <span className={styles.live}>AO VIVO</span>
        ) : (
          lengthSeconds > 0 && <span className={styles.duration}>{formatTime(lengthSeconds)}</span>
        )}
      </span>
      <span className={styles.title}>{title}</span>
      {!video.place && video.author && <span className={styles.detail}>{video.author}</span>}
      {stats && <span className={styles.detail}>{stats}</span>}
    </button>
  )
}
