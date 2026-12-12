import { render, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'

export function card(id) {
  return {
    videoId: `video-${id}`,
    title: `Vídeo ${id}`,
    authorId: 'canal',
    author: 'Canal de teste',
    lengthSeconds: 120,
  }
}

export function movie(id = 0) {
  return {
    ...card(id),
    formatStreams: [
      { qualityLabel: '360p', url: '/baixo.mp4' },
      { qualityLabel: '720p', url: '/alto.mp4' },
    ],
    recommendedVideos: Array.from({ length: 13 }, (_, i) => card(i + 1)),
  }
}

export function renderApp(path = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

export function press(...keys) {
  for (const key of keys) {
    fireEvent.keyDown(document.activeElement, typeof key === 'string' ? { key } : { keyCode: key })
  }
}

export const selected = () => document.activeElement?.dataset.nav
