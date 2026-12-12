import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { search } from '../services/invidiousApi'
import VideoGrid from '../components/VideoGrid'
import VirtualKeyboard from '../components/VirtualKeyboard'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import { useKeyboard, matchKey } from '../hooks/useKeyboard'
import styles from './SearchPage.module.css'

export default function SearchPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [focusedIndex, setFocusedIndex] = useState(0)
  const [panel, setPanel] = useState('keyboard') // 'keyboard' | 'results'

  const { data, isLoading, error } = useQuery({
    queryKey: ['search', submitted],
    queryFn: () => search(submitted),
    enabled: submitted.length > 0,
  })

  const handleSearch = useCallback((q) => {
    if (!q.trim()) return
    setSubmitted(q.trim())
    setFocusedIndex(0)
    setPanel('results')
  }, [])

  const handler = useCallback((e) => {
    if (matchKey(e.keyCode, 'BACK')) {
      if (panel === 'results') { setPanel('keyboard'); return true }
      navigate(-1)
      return true
    }
    if (panel === 'results' && matchKey(e.keyCode, 'UP') && focusedIndex < 4) {
      setPanel('keyboard')
      return true
    }
    return false
  }, [navigate, panel, focusedIndex])

  useKeyboard(handler)

  return (
    <div className={styles.page}>
      <VirtualKeyboard
        value={query}
        onChange={setQuery}
        onSearch={handleSearch}
        active={panel === 'keyboard'}
        onMoveDown={() => { if (data?.length) setPanel('results') }}
      />

      {submitted && (
        <div className={styles.results}>
          <p className={styles.queryLabel}>Resultados para: <strong>{submitted}</strong></p>
          {isLoading && <LoadingSpinner />}
          {error && <ErrorMessage message="Erro ao buscar vídeos." />}
          {data && (
            <VideoGrid
              videos={data}
              focusedIndex={focusedIndex}
              setFocusedIndex={setFocusedIndex}
              enabled={panel === 'results'}
            />
          )}
        </div>
      )}
    </div>
  )
}
