import { useRef, useCallback } from 'react'
import VideoCard from './VideoCard.jsx'
import { useKeyboard, matchKey } from '../hooks/useKeyboard.js'
import styles from './VideoGrid.module.css'

export default function VideoGrid({ videos = [], cols = 4, focusedIndex, setFocusedIndex, enabled = true }) {
  const refs = useRef([])
  refs.current = refs.current.slice(0, videos.length)

  const handler = useCallback(
    (e) => {
      if (!enabled) return false
      const { keyCode } = e
      const count = videos.length

      if (matchKey(keyCode, 'UP')) {
        setFocusedIndex((i) => {
          const next = i - cols
          return next >= 0 ? next : i
        })
        return true
      }
      if (matchKey(keyCode, 'DOWN')) {
        setFocusedIndex((i) => {
          const next = i + cols
          return next < count ? next : i
        })
        return true
      }
      if (matchKey(keyCode, 'LEFT')) {
        setFocusedIndex((i) => {
          if (i % cols === 0) return i
          return i - 1
        })
        return true
      }
      if (matchKey(keyCode, 'RIGHT')) {
        setFocusedIndex((i) => {
          if ((i + 1) % cols === 0 || i + 1 >= count) return i
          return i + 1
        })
        return true
      }
      return false
    },
    [enabled, cols, videos.length, setFocusedIndex]
  )

  useKeyboard(handler)

  return (
    <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {videos.map((video, idx) => (
        <VideoCard
          key={video.videoId || video.id || idx}
          video={video}
          focused={enabled && focusedIndex === idx}
          onFocus={() => setFocusedIndex(idx)}
          tabIndex={focusedIndex === idx ? 0 : -1}
          refProp={(el) => { refs.current[idx] = el }}
        />
      ))}
    </div>
  )
}
