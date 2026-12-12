import { Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import SearchPage from './pages/SearchPage'
import WatchPage from './pages/WatchPage'
import ChannelPage from './pages/ChannelPage'
import SettingsPage from './pages/SettingsPage'
import { useKeyboard } from './hooks/useKeyboard'

function App() {
  useKeyboard()

  useEffect(() => {
    // webOS: previne o screensaver durante reprodução
    if (window.webOS) {
      window.webOS.service.request('luna://com.webos.service.tvpower', {
        method: 'powerStatus',
        parameters: {},
        onSuccess: () => {},
        onFailure: () => {},
      })
    }
  }, [])

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="channel/:channelId" element={<ChannelPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="/watch/:videoId" element={<WatchPage />} />
    </Routes>
  )
}

export default App
