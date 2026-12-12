import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getTrending } from '../services/invidiousApi'
import VideoGrid from '../components/VideoGrid'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import { useKeyboard, matchKey } from '../hooks/useKeyboard'
import styles from './HomePage.module.css'

export default function HomePage() {
  const [focusedIndex, setFocusedIndex] = useState(0)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trending'],
    queryFn: () => getTrending('BR'),
  })

  const handler = useCallback((e) => {
    if (matchKey(e.keyCode, 'OK') && data?.[focusedIndex]) {
      // navigate handled inside VideoCard
    }
    return false
  }, [data, focusedIndex])

  useKeyboard(handler)

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorMessage message="Erro ao carregar vídeos em destaque." onRetry={refetch} />

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Em Alta</h1>
      <VideoGrid
        videos={data || []}
        focusedIndex={focusedIndex}
        setFocusedIndex={setFocusedIndex}
        enabled
      />
    </div>
  )
}
