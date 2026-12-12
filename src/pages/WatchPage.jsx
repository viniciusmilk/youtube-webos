import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  UserRound,
} from 'lucide-react'
import { catalogKey, internalVideo } from '../services/catalog'
import { canLaunchApps, launchYouTube } from '../services/webos'
import { clips } from '../services/clips'
import { formatTime } from '../services/format'
import { useSettings } from '../hooks/useSettings'
import { useLibrary } from '../hooks/useLibrary'
import { usePlayback } from '../hooks/usePlayback'
import { useBack, focusTarget } from '../hooks/useFocus'
import { keyName } from '../hooks/useKeyboard'
import SaveButton from '../components/SaveButton'
import VideoGrid from '../components/VideoGrid'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import OfficialScreen from './OfficialScreen'
import styles from './WatchPage.module.css'

export default function WatchPage() {
  const { videoId } = useParams()
  // A related video changes only the route param. Discard all old player and focus state.
  return <PlaybackChoice key={videoId} videoId={videoId} />
}

function PlaybackChoice({ videoId }) {
  const { settings } = useSettings()
  const local = clips.some(clip => clip.videoId === videoId)
  const official =
    settings.source === 'youtube' || (settings.source === 'hybrid' && settings.playback === 'official')
  const [internal, setInternal] = useState(local || !official)
  if (!internal)
    return (
      <OfficialScreen
        videoId={videoId}
        onInternal={settings.source === 'youtube' ? null : () => setInternal(true)}
      />
    )
  return <VideoScreen videoId={videoId} onOfficial={local ? null : () => setInternal(false)} />
}

function OfficialFallback({ videoId, onOfficial }) {
  const [message, setMessage] = useState('')
  if (canLaunchApps())
    return (
      <>
        <button
          className="btn"
          data-nav="official"
          onClick={() =>
            launchYouTube(videoId).then(
              () => setMessage(''),
              error => setMessage(error.message)
            )
          }
        >
          <ExternalLink /> Abrir no app YouTube
        </button>
        {message && <p role="status">{message}</p>}
      </>
    )
  return (
    <>
      <button className="btn" data-nav="official" onClick={onOfficial}>
        <Play /> Player oficial
      </button>
      <a
        className="btn"
        data-nav="external"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
      >
        <ExternalLink /> Abrir no YouTube
      </a>
    </>
  )
}

function VideoScreen({ videoId, onOfficial }) {
  const { settings, access } = useSettings()
  const { saved } = useLibrary()
  const back = useBack()
  const local = clips.find(clip => clip.videoId === videoId)
  const [index, setIndex] = useState(0)
  const query = useQuery({
    queryKey: ['video', videoId, settings.defaultQuality, ...catalogKey(settings, access)],
    queryFn: ({ signal }) => internalVideo(videoId, settings, signal),
    enabled: !local,
  })
  const savedVideo = saved.find(item => item.videoId === videoId)
  const video = local || query.data?.video
  const streams = local ? [{ kind: 'file', url: local.file, height: 720 }] : video?.streams
  const source = streams?.[index]
  const nextSource = useCallback(
    () => setIndex(current => (current === index ? current + 1 : current)),
    [index]
  )

  async function retry() {
    // Do not reopen expired URLs while the fresh video details are in flight.
    if (local || (await query.refetch()).isSuccess) setIndex(0)
  }

  if (!source)
    return (
      <main data-screen className="centered">
        {query.isFetching ? (
          <LoadingSpinner message="Carregando vídeo…" />
        ) : (
          <ErrorMessage
            title="Não foi possível reproduzir este vídeo"
            message={
              query.isError
                ? `${query.error?.message || 'O servidor não retornou uma transmissão.'} Use a reprodução oficial ou troque de servidor.`
                : 'Não foi possível abrir os formatos disponíveis neste dispositivo.'
            }
            onRetry={retry}
          >
            {onOfficial && <OfficialFallback videoId={videoId} onOfficial={onOfficial} />}
            {savedVideo && <SaveButton video={savedVideo} />}
            <button className="btn" data-nav="back" onClick={back}>
              Voltar
            </button>
          </ErrorMessage>
        )}
      </main>
    )

  const related = (local ? clips : video.related).filter(item => item.videoId !== videoId).slice(0, 10)
  return (
    <Player
      key={source.url}
      video={video}
      related={related}
      source={source}
      volume={settings.volume}
      fail={nextSource}
    />
  )
}

function Player({ video, related, source, volume, fail }) {
  const back = useBack()
  const navigate = useNavigate()
  const { ref, mediaProps, phase, time, duration, play, toggle, seek } = usePlayback(source, volume, fail)
  const [showRelated, setShowRelated] = useState(false)
  const [visible, setVisible] = useState(true)
  const hideTimer = useRef(null)
  const playButton = useRef(null)
  const playing = phase === 'playing'

  function reveal() {
    setVisible(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      if (document.activeElement === playButton.current) setVisible(false)
    }, 3500)
  }

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  function transport(action) {
    reveal()
    focusTarget(playButton.current)
    action()
  }

  function onKeyDown(event) {
    const key = keyName(event)
    const transportFocused = event.target.closest('[data-transport]')
    if (key === 'BACK' && showRelated) setShowRelated(false)
    else if (key === 'PLAY') play()
    else if (key === 'PAUSE') ref.current.pause()
    else if (key === 'STOP') {
      ref.current.pause()
      seek(-time)
    } else if (key === 'PLAY_PAUSE' || event.key === ' ') toggle()
    else if (key === 'FF' || key === 'RW') seek(key === 'FF' ? 30 : -30)
    else if (transportFocused && (key === 'LEFT' || key === 'RIGHT')) seek(key === 'RIGHT' ? 10 : -10)
    else if (transportFocused && key === 'DOWN' && related.length) setShowRelated(true)
    else if (!showRelated && !transportFocused && key === 'DOWN') focusTarget(playButton.current)
    else {
      reveal()
      return
    }
    event.preventDefault()
    reveal()
  }

  return (
    <main data-screen className={styles.watch} onKeyDown={onKeyDown} onMouseMove={reveal} onFocus={reveal}>
      <video
        {...mediaProps}
        className={styles.video}
        poster={video.cover || video.thumbnail}
        onPlaying={() => {
          mediaProps.onPlaying()
          reveal()
        }}
        onClick={() => (showRelated ? setShowRelated(false) : transport(toggle))}
      />
      {phase === 'loading' && (
        <div className={styles.message} role="status">
          <LoaderCircle className={styles.spin} /> Carregando…
        </div>
      )}
      {phase === 'blocked' && (
        <div className={styles.message} role="status">
          Pressione OK para iniciar
        </div>
      )}
      {showRelated ? (
        <div className={styles.related}>
          <div className="section-title" data-row>
            <h2>A seguir</h2>
            <button className="btn" data-nav="close" onClick={() => setShowRelated(false)}>
              <ChevronUp /> Voltar ao vídeo
            </button>
          </div>
          <VideoGrid videos={related} group="related" initial />
        </div>
      ) : (
        <div className={`${styles.overlay} ${visible || !playing ? styles.visible : ''}`}>
          <div className={styles.header} data-row>
            <button className="btn round" aria-label="Voltar" data-nav="back" onClick={back}>
              <ArrowLeft />
            </button>
            <div className={styles.title}>
              <h1>{video.title}</h1>
              <p>{video.place || video.author}</p>
            </div>
            {video.authorId && (
              <button
                className="btn"
                data-nav="channel"
                onClick={() => navigate(`/channel/${video.authorId}`)}
              >
                <UserRound /> Ver canal
              </button>
            )}
            <SaveButton video={video} />
          </div>
          <div className={styles.bottom} data-transport>
            <input
              className={styles.progress}
              aria-label="Posição do vídeo"
              type="range"
              tabIndex={-1}
              min="0"
              max={duration || 1}
              value={Math.min(time, duration)}
              step="0.1"
              disabled={!duration}
              style={{
                '--played': `${duration ? (time / duration) * 100 : 0}%`,
              }}
              onChange={event => seek(Number(event.target.value) - time)}
              onPointerUp={() => focusTarget(playButton.current)}
            />
            <div className={styles.controls} data-row>
              <button
                className="btn round"
                aria-label="Voltar 10 segundos"
                onClick={() => transport(() => seek(-10))}
              >
                <RotateCcw />
              </button>
              <button
                className="btn primary round"
                aria-label={playing ? 'Pausar' : 'Reproduzir'}
                data-nav="play"
                data-initial
                ref={playButton}
                onClick={() => transport(toggle)}
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </button>
              <button
                className="btn round"
                aria-label="Avançar 10 segundos"
                onClick={() => transport(() => seek(10))}
              >
                <RotateCw />
              </button>
              <span className={styles.time}>
                {formatTime(time)} {duration ? `/ ${formatTime(duration)}` : video.liveNow ? '· Ao vivo' : ''}
              </span>
              <span className={styles.hint}>← → 10 s</span>
              {related.length > 0 && (
                <button className="btn" onClick={() => setShowRelated(true)}>
                  <ChevronDown /> A seguir
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
