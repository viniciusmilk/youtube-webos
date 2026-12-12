import { Component } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import SearchPage from './pages/SearchPage'
import WatchPage from './pages/WatchPage'
import ChannelPage from './pages/ChannelPage'
import SettingsPage from './pages/SettingsPage'
import LibraryPage from './pages/LibraryPage'
import DiagnosticsPage from './pages/DiagnosticsPage'
import { useFocus } from './hooks/useFocus'
import { SettingsContext, useStoredSettings } from './hooks/useSettings'
import { LibraryContext, useSavedVideos } from './hooks/useLibrary'

class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main data-screen className="centered" role="alert">
        <h1>Não foi possível abrir esta tela</h1>
        <button
          data-nav="reload"
          className="btn primary"
          onClick={() => {
            window.location.hash = '#/'
            window.location.reload()
          }}
        >
          Reiniciar aplicativo
        </button>
      </main>
    )
  }
}

export default function App() {
  const focus = useFocus()
  const settings = useStoredSettings()
  const library = useSavedVideos()

  return (
    <SettingsContext.Provider value={settings}>
      <LibraryContext.Provider value={library}>
        <div className="app" {...focus}>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="search" element={<SearchPage />} />
                <Route path="library" element={<LibraryPage />} />
                <Route path="channel/:channelId" element={<ChannelPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="diagnostics" element={<DiagnosticsPage />} />
              </Route>
              <Route path="/watch/:videoId" element={<WatchPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ErrorBoundary>
        </div>
      </LibraryContext.Provider>
    </SettingsContext.Provider>
  )
}
