import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, ChevronRight, CloudOff, MapPin, Play, RefreshCw } from 'lucide-react'
import { useSettings } from '../hooks/useSettings'
import { catalogKey, getHome } from '../services/catalog'
import { REGIONS } from '../services/settings'
import { formatTime } from '../services/format'
import { clips } from '../services/clips'
import VideoGrid from '../components/VideoGrid'
import SaveButton from '../components/SaveButton'
import styles from './HomePage.module.css'

export default function HomePage() {
  const navigate = useNavigate()
  const { settings, access } = useSettings()
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['home', ...catalogKey(settings, access)],
    queryFn: ({ signal }) => getHome(settings, access.key, signal),
  })
  const [featured, ...others] = data?.videos || clips
  const local = !data
  const region = REGIONS[settings.region]
  const provider = data?.provider === 'youtube' ? 'YouTube' : 'Invidious'
  const heading = local
    ? 'Clipes locais'
    : data.feed === 'chart'
      ? `Populares no YouTube · ${region}`
      : data.feed === 'popular'
        ? 'Populares no servidor Invidious'
        : `Em alta · ${region}`
  const cover = featured.cover || featured.thumbnail

  return (
    <>
      <section data-top className={styles.hero}>
        <img
          key={cover}
          className={styles.cover}
          src={cover}
          alt=""
          onError={event => {
            if (event.currentTarget.getAttribute('src') !== featured.thumbnail)
              event.currentTarget.src = featured.thumbnail
            else event.currentTarget.hidden = true
          }}
        />
        <div className={styles.shade} />
        <div data-row className={styles.status}>
          <button
            data-nav="reconnect"
            onClick={() => {
              if (!isFetching) refetch()
            }}
            title={
              local ? 'Catálogo online indisponível. Selecione para tentar novamente.' : 'Atualizar destaques'
            }
            aria-label={local ? 'Tentar conectar ao servidor' : 'Atualizar destaques'}
          >
            {local && !isFetching && <CloudOff />}
            <span aria-live="polite">
              {isFetching ? 'Conectando…' : local ? 'Modo local' : `${provider} · ${region}`}
            </span>
            <RefreshCw className={isFetching ? styles.spin : styles.refresh} />
          </button>
          <button
            data-nav="diagnostics"
            aria-label="Diagnóstico de conexão"
            onClick={() => navigate('/diagnostics')}
          >
            <Activity />
          </button>
          {!isFetching && (local || data.warning) && (
            <p className={styles.help} role="status">
              {local
                ? `${error?.message || 'Catálogo online indisponível.'} Pressione OK para reconectar ou abra o diagnóstico.`
                : `${data.warning} Exibindo o Invidious.`}
            </p>
          )}
        </div>
        <div className={styles.info}>
          <div className={styles.kicker}>Em destaque</div>
          <h1 className={local ? styles.localTitle : undefined}>{featured.title}</h1>
          <div className={styles.meta} data-row>
            {local ? (
              <span>
                <MapPin /> {featured.place}
              </span>
            ) : featured.authorId ? (
              <button data-nav="channel" onClick={() => navigate(`/channel/${featured.authorId}`)}>
                {featured.author || 'Ver canal'} <ChevronRight />
              </button>
            ) : (
              <span>{featured.author}</span>
            )}
            {featured.lengthSeconds > 0 && <span>{formatTime(featured.lengthSeconds)}</span>}
            {featured.liveNow && <strong>Ao vivo</strong>}
            {local && <strong>HD</strong>}
          </div>
          <div data-row className="actions">
            <button
              className="btn primary"
              aria-label={`Assistir: ${featured.title}`}
              data-initial
              data-nav="watch"
              onClick={() =>
                navigate(`/watch/${featured.videoId}`, {
                  state: { video: featured },
                })
              }
            >
              <Play fill="currentColor" /> Assistir
            </button>
            <SaveButton video={featured} />
          </div>
        </div>
      </section>
      {others.length > 0 && (
        <section className={styles.feed}>
          <h2 className="section-title">{heading}</h2>
          <VideoGrid videos={others} />
        </section>
      )}
    </>
  )
}
