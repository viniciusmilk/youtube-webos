import { useNavigate } from 'react-router-dom'
import styles from './VideoCard.module.css'

function formatViews(n) {
  if (!n) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K views`
  return `${n} views`
}

function formatDuration(seconds) {
  if (!seconds) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function VideoCard({ video, focused = false, onFocus, tabIndex = -1, refProp }) {
  const navigate = useNavigate()

  const id = video.videoId || video.id
  const title = video.title
  const author = video.author || video.channelTitle || ''
  const views = video.viewCount || video.viewCountText
  const duration = video.lengthSeconds || video.duration
  const thumb =
    video.videoThumbnails?.[0]?.url ||
    video.thumbnails?.[0]?.url ||
    `https://i.ytimg.com/vi/${id}/mqdefault.jpg`

  function handleSelect() {
    navigate(`/watch/${id}`)
  }

  return (
    <div
      ref={refProp}
      className={`${styles.card} ${focused ? 'focused' : ''}`}
      tabIndex={tabIndex}
      onClick={handleSelect}
      onFocus={onFocus}
      role="button"
      aria-label={title}
    >
      <div className={styles.thumb}>
        <img src={thumb} alt={title} loading="lazy" />
        {duration && (
          <span className={styles.duration}>{formatDuration(Number(duration))}</span>
        )}
      </div>
      <div className={styles.info}>
        <p className={styles.title}>{title}</p>
        <p className={styles.channel}>{author}</p>
        {views && <p className={styles.views}>{formatViews(Number(views))}</p>}
      </div>
    </div>
  )
}
