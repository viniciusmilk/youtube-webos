import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { catalogKey, getChannel } from '../services/catalog'
import { clips, CLIP_AUTHOR, CLIP_CHANNEL } from '../services/clips'
import { useSettings } from '../hooks/useSettings'
import { useBack } from '../hooks/useFocus'
import ErrorMessage from '../components/ErrorMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import VideoGrid from '../components/VideoGrid'
import styles from './ChannelPage.module.css'

export default function ChannelPage() {
  const { channelId } = useParams()
  const back = useBack()
  const { settings, access } = useSettings()
  const local = channelId === CLIP_CHANNEL
  const channel = useQuery({
    queryKey: ['channel', channelId, ...catalogKey(settings, access)],
    queryFn: ({ signal }) => getChannel(channelId, settings, access.key, signal),
    enabled: !local,
  })
  const videos = local ? clips : (channel.data?.videos ?? [])
  const author = local ? CLIP_AUTHOR : channel.data?.author || 'Canal'
  const description = local
    ? 'Clipes de demonstração com áudio, disponíveis nesta TV mesmo sem conexão.'
    : channel.data?.description

  return (
    <section className="page">
      <div className={styles.heading} data-row>
        <button aria-label="Voltar" data-nav="back" className="btn round" onClick={back}>
          <ArrowLeft />
        </button>
        <h1>{author}</h1>
      </div>
      {description && <p className={styles.description}>{description}</p>}
      {videos.length > 0 ? (
        <>
          <h2 className="section-title">Vídeos</h2>
          <VideoGrid videos={videos} initial />
        </>
      ) : channel.isFetching ? (
        <LoadingSpinner />
      ) : channel.isError ? (
        <ErrorMessage
          message={`Não foi possível carregar os vídeos do canal. ${channel.error?.message || ''}`.trim()}
          onRetry={() => channel.refetch()}
        />
      ) : (
        <p className="muted">Este canal ainda não publicou vídeos.</p>
      )}
    </section>
  )
}
