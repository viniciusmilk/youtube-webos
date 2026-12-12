import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Search, X } from 'lucide-react'
import { catalogKey, findVideos } from '../services/catalog'
import { searchClips } from '../services/clips'
import { useSettings } from '../hooks/useSettings'
import { keyName } from '../hooks/useKeyboard'
import { focusTarget } from '../hooks/useFocus'
import VideoGrid from '../components/VideoGrid'
import VirtualKeyboard from '../components/VirtualKeyboard'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import styles from './SearchPage.module.css'

function videoFromLink(text) {
  try {
    const url = new URL(text)
    const host = url.hostname.replace(/^(www\.|m\.)/, '')
    const id =
      host === 'youtu.be'
        ? url.pathname.slice(1)
        : host === 'youtube.com'
          ? url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|live)\/([^/]+)/)?.[1]
          : ''
    if (/^[\w-]{11}$/.test(id)) return id
  } catch {
    /* Ordinary search text */
  }
  return null
}

export default function SearchPage() {
  const navigate = useNavigate()
  const { settings, access } = useSettings()
  const [params, setParams] = useSearchParams()
  const submitted = params.get('q')?.trim().slice(0, 160) || ''
  const [query, setQuery] = useState(submitted)
  const input = useRef(null)
  const results = useRef(null)
  const { data, error, isFetching, isError, refetch } = useQuery({
    queryKey: ['search', submitted, ...catalogKey(settings, access)],
    queryFn: ({ signal }) => findVideos(submitted, settings, access.key, signal),
    enabled: !!submitted,
  })
  const localResults = isError ? searchClips(submitted) : []

  function submit(event) {
    event.preventDefault()
    const q = query.trim()
    if (!q) {
      focusTarget(input.current)
      return
    }
    const id = videoFromLink(q)
    if (id) navigate(`/watch/${id}`)
    else {
      if (q === submitted && isError) refetch()
      setParams({ q }, { replace: true })
    }
  }

  function onKeyDown(event) {
    if (event.target === input.current) return
    if (keyName(event) === 'BACK' && results.current?.contains(event.target)) {
      event.preventDefault()
      focusTarget(document.querySelector('[data-nav="key:q"]'))
    } else if (!event.ctrlKey && !event.altKey && !event.metaKey && /^[a-z0-9À-ÿ]$/i.test(event.key)) {
      event.preventDefault()
      focusTarget(input.current)
      setQuery(value => (value + event.key).slice(0, 160))
    }
  }

  return (
    <div className="page" onKeyDown={onKeyDown}>
      <form data-top className={styles.form} onSubmit={submit} role="search">
        <div className={styles.input} data-row>
          <Search />
          <input
            data-nav="input"
            type="search"
            maxLength={160}
            aria-label="Buscar vídeos"
            ref={input}
            placeholder="Buscar vídeos ou colar link do YouTube"
            value={query}
            onChange={event => setQuery(event.target.value)}
            autoComplete="off"
          />
          <button
            type="button"
            aria-label="Limpar busca"
            data-nav="clear"
            onClick={() => {
              setQuery('')
              setParams({}, { replace: true })
            }}
          >
            <X />
          </button>
        </div>
        <VirtualKeyboard onChange={setQuery} initial={!submitted} />
      </form>
      {submitted && (
        <section className={styles.results} ref={results}>
          <h2 className="section-title">
            Resultados para “{submitted}”
            {data && (
              <span className={styles.provider}>{data.provider === 'youtube' ? 'YouTube' : 'Invidious'}</span>
            )}
          </h2>
          {data?.warning && <p className={styles.warning}>{data.warning} Resultados do Invidious.</p>}
          {isFetching && !data ? (
            <LoadingSpinner message="Buscando vídeos…" />
          ) : isError ? (
            <>
              <ErrorMessage
                title="Busca online indisponível"
                message={`${error?.message || ''} Verifique a conexão, a chave ou o servidor nas configurações.`.trim()}
                onRetry={refetch}
              >
                <a
                  data-nav="external"
                  className="btn"
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(submitted)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink /> Buscar no YouTube
                </a>
              </ErrorMessage>
              {localResults.length > 0 && (
                <>
                  <h2 className="section-title">Clipes locais</h2>
                  <VideoGrid videos={localResults} />
                </>
              )}
            </>
          ) : data?.videos.length ? (
            <VideoGrid videos={data.videos} initial />
          ) : (
            <div className={styles.empty} data-row>
              <p>Nenhum vídeo encontrado. Experimente outra busca.</p>
              <button className="btn" data-initial data-nav="edit" onClick={() => focusTarget(input.current)}>
                Editar busca
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
