import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useRef, useEffect, useState, useCallback } from 'react'
import { getVideoInfo, getStreamUrl } from '../services/invidiousApi'
import { useKeyboard, matchKey } from '../hooks/useKeyboard'
import styles from './WatchPage.module.css'

function formatTime(sec) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatViews(n) {
  if (!n) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M visualizações`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K visualizações`
  return `${n} visualizações`
}

export default function WatchPage() {
  const { videoId } = useParams()
  const navigate = useNavigate()
  const videoRef = useRef(null)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showControls, setShowControls] = useState(true)
  const [relFocused, setRelFocused] = useState(0)
  const [panelFocus, setPanelFocus] = useState('player') // 'player' | 'related'
  const hideTimer = useRef(null)

  const { data: video, isLoading, error } = useQuery({
    queryKey: ['video', videoId],
    queryFn: () => getVideoInfo(videoId),
  })

  const streamUrl = video ? getStreamUrl(video) : null
  const related = video?.recommendedVideos || []

  // Auto-hide controls
  function resetHideTimer() {
    setShowControls(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setShowControls(false), 3000)
  }

  useEffect(() => {
    resetHideTimer()
    return () => clearTimeout(hideTimer.current)
  }, [])

  const handler = useCallback((e) => {
    const { keyCode } = e

    if (matchKey(keyCode, 'BACK')) {
      navigate(-1)
      return true
    }

    // Switch between player and related panel
    if (panelFocus === 'player') {
      if (matchKey(keyCode, 'RIGHT') && related.length > 0) {
        setPanelFocus('related')
        return true
      }
      if (matchKey(keyCode, 'OK') || matchKey(keyCode, 'PLAY_PAUSE') || matchKey(keyCode, 'PLAY') || matchKey(keyCode, 'PAUSE')) {
        const v = videoRef.current
        if (!v) return true
        if (v.paused) { v.play(); setPaused(false) }
        else { v.pause(); setPaused(true) }
        resetHideTimer()
        return true
      }
      if (matchKey(keyCode, 'LEFT')) {
        const v = videoRef.current
        if (v) { v.currentTime = Math.max(0, v.currentTime - 10); resetHideTimer() }
        return true
      }
      if (matchKey(keyCode, 'RIGHT')) {
        const v = videoRef.current
        if (v) { v.currentTime = Math.min(v.duration, v.currentTime + 10); resetHideTimer() }
        return true
      }
      if (matchKey(keyCode, 'FF')) {
        const v = videoRef.current
        if (v) { v.currentTime = Math.min(v.duration, v.currentTime + 30); resetHideTimer() }
        return true
      }
      if (matchKey(keyCode, 'RW')) {
        const v = videoRef.current
        if (v) { v.currentTime = Math.max(0, v.currentTime - 30); resetHideTimer() }
        return true
      }
      return false
    }

    // Related panel focus
    if (panelFocus === 'related') {
      if (matchKey(keyCode, 'LEFT')) {
        setPanelFocus('player')
        return true
      }
      if (matchKey(keyCode, 'UP')) {
        setRelFocused(i => Math.max(0, i - 1))
        return true
      }
      if (matchKey(keyCode, 'DOWN')) {
        setRelFocused(i => Math.min(related.length - 1, i + 1))
        return true
      }
      if (matchKey(keyCode, 'OK')) {
        const v = related[relFocused]
        if (v) navigate(`/watch/${v.videoId}`)
        return true
      }
      return false
    }

    return false
  }, [navigate, panelFocus, related, relFocused])

  useKeyboard(handler)

  if (isLoading) return (
    <div className={styles.loading}>
      <div className={styles.spinner} />
      <p>Carregando vídeo...</p>
    </div>
  )

  if (error || !streamUrl) return (
    <div className={styles.error}>
      <p>Não foi possível carregar o vídeo.</p>
      <button onClick={() => navigate(-1)}>Voltar</button>
    </div>
  )

  return (
    <div className={styles.watchPage}>
      {/* Player column */}
      <div className={`${styles.playerCol} ${panelFocus === 'player' ? styles.panelActive : ''}`}>
        <div className={styles.playerWrap}>
          <video
            ref={videoRef}
            src={streamUrl}
            className={styles.video}
            autoPlay
            onTimeUpdate={() => {
              const v = videoRef.current
              if (v) setProgress(v.currentTime)
            }}
            onLoadedMetadata={() => {
              const v = videoRef.current
              if (v) setDuration(v.duration)
            }}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
          />

          {/* Controls overlay */}
          <div className={`${styles.controls} ${showControls ? styles.visible : ''}`}>
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: duration > 0 ? `${(progress / duration) * 100}%` : '0%' }}
              />
            </div>
            <div className={styles.controlsRow}>
              <span className={styles.timeLabel}>
                {formatTime(progress)} / {formatTime(duration)}
              </span>
              <span className={styles.playIcon}>{paused ? '▶' : '⏸'}</span>
              <span className={styles.hint}>◀▶ ±10s &nbsp; OK Play/Pause &nbsp; Voltar ⬅</span>
            </div>
          </div>
        </div>

        <div className={styles.videoInfo}>
          <h1 className={styles.title}>{video.title}</h1>
          <div className={styles.meta}>
            <span className={styles.channel}>{video.author}</span>
            <span className={styles.views}>{formatViews(video.viewCount)}</span>
          </div>
          <p className={styles.description}>{video.description?.slice(0, 300)}{video.description?.length > 300 ? '…' : ''}</p>
        </div>
      </div>

      {/* Related videos */}
      {related.length > 0 && (
        <div className={`${styles.relatedCol} ${panelFocus === 'related' ? styles.panelActive : ''}`}>
          <h2 className={styles.relatedTitle}>A seguir</h2>
          <div className={styles.relatedList}>
            {related.slice(0, 10).map((v, idx) => (
              <div
                key={v.videoId || idx}
                className={`${styles.relatedItem} ${panelFocus === 'related' && relFocused === idx ? 'focused' : ''}`}
                onClick={() => navigate(`/watch/${v.videoId}`)}
              >
                <img
                  src={v.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`}
                  alt={v.title}
                  className={styles.relatedThumb}
                />
                <div className={styles.relatedInfo}>
                  <p className={styles.relatedItemTitle}>{v.title}</p>
                  <p className={styles.relatedAuthor}>{v.author}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
