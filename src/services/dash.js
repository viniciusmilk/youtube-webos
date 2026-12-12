import scriptUrl from 'tv-dash/dash.mediaplayer.min.js?url'
import { byQuality } from './streams'

// Load the local classic-script build only if this video actually needs MSE.
let loading
function loadPlayer() {
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = scriptUrl
      script.onload = () => {
        if (window.dashjs?.MediaPlayer) resolve(window.dashjs)
        else reject(new Error('Player DASH incompatível'))
      }
      script.onerror = () => {
        loading = null
        reject(new Error('Falha ao abrir o player DASH'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

export async function attachDash(element, source, signal, play, fail) {
  if (!window.MediaSource) throw new Error('DASH indisponível')
  const { MediaPlayer } = await loadPlayer()
  if (signal.aborted) return
  const player = MediaPlayer().create()
  signal.addEventListener('abort', () => player.destroy(), { once: true })
  player.on(MediaPlayer.events.ERROR, () => {
    if (!signal.aborted) fail()
  })
  player.on(MediaPlayer.events.STREAM_INITIALIZED, () => {
    if (signal.aborted) return
    const [target] = player.getRepresentationsByType('video').sort(byQuality(source.height))
    if (!target || !player.getTracksFor('audio').length) {
      fail()
      return
    }
    if (target.bitrateInKbit) {
      player.updateSettings({ streaming: { abr: { maxBitrate: { video: target.bitrateInKbit } } } })
    }
    play()
  })
  player.initialize(element, source.url, false)
}
