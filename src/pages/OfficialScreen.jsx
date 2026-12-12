import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink, MonitorPlay, Play, UserRound } from 'lucide-react'
import { catalogKey, officialDetails, usesOfficial } from '../services/catalog'
import { canLaunchApps, launchYouTube } from '../services/webos'
import { formatTime } from '../services/format'
import { useSettings } from '../hooks/useSettings'
import { useLibrary } from '../hooks/useLibrary'
import { useBack } from '../hooks/useFocus'
import SaveButton from '../components/SaveButton'
import styles from './OfficialScreen.module.css'

// Official playback for catalog entries. The packaged TV app runs from file://,
// an origin the embedded web player may refuse, so the TV opens LG's YouTube app
// on the same video. A regular browser can use YouTube's own embedded player.
export default function OfficialScreen({ videoId, onInternal }) {
  const back = useBack()
  const navigate = useNavigate()
  const { state } = useLocation()
  const { settings, access } = useSettings()
  const { saved } = useLibrary()
  const tv = canLaunchApps()
  const [embedded, setEmbedded] = useState(false)
  const [launch, setLaunch] = useState({ phase: 'idle', message: '' })
  const known = [state?.video, saved.find(item => item.videoId === videoId)].find(
    item => item?.videoId === videoId
  )
  const details = useQuery({
    queryKey: ['officialVideo', videoId, ...catalogKey(settings, access)],
    queryFn: ({ signal }) => officialDetails(videoId, access.key, signal),
    enabled: usesOfficial(settings, access.key) && !!access.key,
  })
  const video = {
    videoId,
    title: 'Vídeo do YouTube',
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ...known,
    ...details.data?.video,
  }
  const cover = video.cover || video.thumbnail
  const blocked = details.data && !details.data.video
  const external = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`

  async function open() {
    setLaunch({ phase: 'opening', message: 'Abrindo o app YouTube…' })
    try {
      await launchYouTube(videoId)
      setLaunch({
        phase: 'opened',
        message: 'O vídeo foi enviado ao app YouTube da TV.',
      })
    } catch (error) {
      setLaunch({ phase: 'failed', message: error.message })
    }
  }

  if (embedded)
    return (
      <main data-screen className={styles.embed}>
        <iframe
          title={video.title}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <div data-row className={styles.embedBar}>
          <button className="btn" data-nav="close-embed" data-initial onClick={() => setEmbedded(false)}>
            <ArrowLeft /> Fechar player
          </button>
          <a className="btn" data-nav="external" href={external} target="_blank" rel="noopener noreferrer">
            <ExternalLink /> Abrir no YouTube
          </a>
        </div>
      </main>
    )

  return (
    <main data-screen className={styles.screen}>
      <img
        className={styles.cover}
        src={cover}
        alt=""
        onError={event => {
          event.currentTarget.hidden = true
        }}
      />
      <div className={styles.shade} />
      <div data-row className={styles.top}>
        <button className="btn round" aria-label="Voltar" data-nav="back" onClick={back}>
          <ArrowLeft />
        </button>
      </div>
      <section className={styles.info}>
        <div className={styles.kicker}>
          <MonitorPlay /> Reprodução oficial do YouTube
        </div>
        <h1>{video.title}</h1>
        <p className={styles.meta}>
          {[
            video.author,
            video.lengthSeconds > 0 && formatTime(video.lengthSeconds),
            video.liveNow && 'Ao vivo',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {blocked && (
          <p className={styles.note}>A API do YouTube não encontrou este vídeo ou ele não é público.</p>
        )}
        <div data-row className="actions">
          {tv ? (
            <button
              className="btn primary"
              data-nav="official"
              data-initial
              disabled={launch.phase === 'opening'}
              onClick={open}
            >
              <Play fill="currentColor" /> Assistir no app YouTube
            </button>
          ) : (
            <>
              {video.embeddable !== false && (
                <button
                  className="btn primary"
                  data-nav="official"
                  data-initial
                  onClick={() => setEmbedded(true)}
                >
                  <Play fill="currentColor" /> Assistir aqui
                </button>
              )}
              <a
                className="btn"
                data-nav="external"
                href={external}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink /> Abrir no YouTube
              </a>
            </>
          )}
          {onInternal && (
            <button className="btn" data-nav="internal" onClick={onInternal}>
              Player interno (Invidious)
            </button>
          )}
          {video.authorId && (
            <button className="btn" data-nav="channel" onClick={() => navigate(`/channel/${video.authorId}`)}>
              <UserRound /> Ver canal
            </button>
          )}
          {video.title !== 'Vídeo do YouTube' && <SaveButton video={video} />}
        </div>
        {launch.message && (
          <p className={launch.phase === 'failed' ? styles.error : styles.note} role="status">
            {launch.message}
            {launch.phase === 'failed' && onInternal && ' Experimente o player interno.'}
          </p>
        )}
        {!tv && video.embeddable === false && (
          <p className={styles.note}>O dono do vídeo não permite reprodução incorporada. Abra no YouTube.</p>
        )}
      </section>
    </main>
  )
}
