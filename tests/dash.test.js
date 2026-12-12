import { expect, it, vi } from 'vitest'
import { attachDash } from '../src/services/dash'

it('carrega DASH sob demanda, exige áudio, limita a resolução e solta o player ao sair', async () => {
  const events = {}
  const player = {
    on: (event, handler) => {
      events[event] = handler
    },
    getRepresentationsByType: () => [
      { height: 1080, bitrateInKbit: 3000 },
      { height: 720, bitrateInKbit: 1500 },
    ],
    getTracksFor: vi
      .fn()
      .mockReturnValueOnce([])
      .mockReturnValue([{ type: 'audio' }]),
    initialize: vi.fn(),
    updateSettings: vi.fn(),
    destroy: vi.fn(),
  }
  function MediaPlayer() {
    return { create: () => player }
  }
  MediaPlayer.events = { ERROR: 'error', STREAM_INITIALIZED: 'ready' }
  vi.stubGlobal('MediaSource', {})
  vi.stubGlobal('dashjs', { MediaPlayer })
  const controller = new AbortController()
  const play = vi.fn()
  const fail = vi.fn()
  const element = document.createElement('video')
  const source = { url: 'https://tv.test/manifest.mpd', height: 720 }
  const loading = attachDash(element, source, controller.signal, play, fail)
  const script = document.querySelector('script[src*="dash.mediaplayer"]')
  try {
    script.dispatchEvent(new Event('load'))
    await loading
    expect(player.initialize).toHaveBeenCalledWith(element, source.url, false)
    events.ready()
    expect(fail).toHaveBeenCalledTimes(1)
    expect(play).not.toHaveBeenCalled()
    events.ready()
    expect(play).toHaveBeenCalledTimes(1)
    expect(player.updateSettings).toHaveBeenCalledWith({
      streaming: { abr: { maxBitrate: { video: 1500 } } },
    })
    controller.abort()
    expect(player.destroy).toHaveBeenCalledTimes(1)
    events.error()
    expect(fail).toHaveBeenCalledTimes(1)
  } finally {
    script?.remove()
    vi.unstubAllGlobals()
  }
})
