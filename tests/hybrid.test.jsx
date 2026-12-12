import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { DEFAULTS, INSTANCES, saveSettings } from '../src/services/settings'
import { catalogKey, findVideos, getHome, runChecks } from '../src/services/catalog'
import { home } from '../src/services/invidiousApi'
import { popular, search, channel } from '../src/services/youtubeApi'
import { readKey } from '../src/services/youtubeKey'
import { card, movie, renderApp, selected } from './fixtures'

const KEY = 'AIzaTesteChave_1234567890-abc'
const GOOGLE = 'https://youtube.googleapis.com/youtube/v3'

function official(id, extra = {}) {
  return {
    id,
    snippet: {
      title: `Oficial ${id}`,
      channelTitle: 'Canal oficial',
      channelId: 'UCcanal',
      liveBroadcastContent: 'none',
      thumbnails: {
        medium: { url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` },
      },
    },
    contentDetails: { duration: 'P1DT1H2M3S' },
    statistics: { viewCount: '1200' },
    status: { embeddable: true, privacyStatus: 'public' },
    ...extra,
  }
}

const isGoogle = url => url.startsWith(GOOGLE)

describe('API oficial do YouTube', () => {
  it('envia a chave somente ao Google e normaliza duração, título e visualizações', async () => {
    axios.get.mockResolvedValueOnce({
      data: { items: [official('abcdefghijk'), { id: 'inválido' }] },
    })
    const [video] = await popular('BR', KEY)
    const [url, config] = axios.get.mock.calls[0]
    expect(url).toBe(`${GOOGLE}/videos`)
    expect(config.params).toMatchObject({
      chart: 'mostPopular',
      regionCode: 'BR',
      key: KEY,
    })
    expect(config.timeout).toBe(5000)
    expect(video).toMatchObject({
      provider: 'youtube',
      videoId: 'abcdefghijk',
      lengthSeconds: 90123,
      viewCount: 1200,
      authorId: 'UCcanal',
    })
  })

  it('usa o ID do vídeo na busca e nas listas de canal, e decodifica o título sem HTML', async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        items: [
          {
            id: { videoId: 'abcdefghijk' },
            snippet: { title: 'Tom &amp; Jerry &#39;<b>' },
          },
        ],
      },
    })
    expect((await search('gato', 'BR', KEY))[0].title).toBe("Tom & Jerry '<b>")
    axios.get
      .mockResolvedValueOnce({
        data: {
          items: [
            {
              id: 'UCx',
              snippet: { title: 'Canal' },
              contentDetails: { relatedPlaylists: { uploads: 'UUx' } },
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          items: [
            {
              id: 'entrada-da-lista',
              snippet: { title: 'Envio' },
              contentDetails: { videoId: 'zyxwvutsrqp' },
            },
          ],
        },
      })
    const result = await channel('UCx', KEY)
    expect(result.videos[0].videoId).toBe('zyxwvutsrqp')
    expect(axios.get.mock.calls.at(-1)[1].params.playlistId).toBe('UUx')
  })

  it('traduz cota e chave inválida sem expor URL ou chave', async () => {
    const failure = reason => ({
      response: { status: 403, data: { error: { errors: [{ reason }] } } },
    })
    axios.get.mockRejectedValueOnce(failure('quotaExceeded')).mockRejectedValueOnce(failure('keyInvalid'))
    await expect(popular('BR', KEY)).rejects.toThrow('Cota do YouTube esgotada')
    const error = await popular('BR', KEY).catch(e => e)
    expect(error.message).toContain('inválida')
    expect(error.message).not.toContain(KEY)
    expect(error.message).not.toContain('googleapis')
  })
})

describe('catálogo híbrido', () => {
  const hybrid = { ...DEFAULTS }

  it('usa o YouTube quando há chave e não consulta o Invidious', async () => {
    axios.get.mockResolvedValue({ data: { items: [official('abcdefghijk')] } })
    const result = await getHome(hybrid, KEY)
    expect(result).toMatchObject({ provider: 'youtube', feed: 'chart' })
    expect(axios.get.mock.calls.every(([url]) => isGoogle(url))).toBe(true)
  })

  it('recorre ao Invidious com aviso se o YouTube falha, sem enviar a chave a outros servidores', async () => {
    axios.get.mockImplementation(async url => {
      if (isGoogle(url))
        throw {
          response: {
            status: 403,
            data: { error: { errors: [{ reason: 'quotaExceeded' }] } },
          },
        }
      return { data: [card(1)] }
    })
    const result = await getHome(hybrid, KEY)
    expect(result).toMatchObject({ provider: 'invidious', feed: 'trending' })
    expect(result.warning).toContain('Cota')
    for (const [url, config] of axios.get.mock.calls.filter(([u]) => !isGoogle(u))) {
      expect(JSON.stringify({ url, params: config.params })).not.toContain(KEY)
    }
  })

  it('sem chave usa somente o Invidious; o modo Invidious ignora a chave; o modo YouTube nunca usa o Invidious', async () => {
    axios.get.mockResolvedValue({ data: [card(1)] })
    await getHome(hybrid, '')
    await getHome({ ...hybrid, source: 'invidious' }, KEY)
    expect(axios.get.mock.calls.some(([url]) => isGoogle(url))).toBe(false)
    axios.get.mockReset()
    axios.get.mockRejectedValue(new Error('offline'))
    await expect(getHome({ ...hybrid, source: 'youtube' }, KEY)).rejects.toThrow('YouTube:')
    expect(axios.get.mock.calls.every(([url]) => isGoogle(url))).toBe(true)
    await expect(getHome({ ...hybrid, source: 'youtube' }, '')).rejects.toThrow('Configure a chave')
  })

  it('não repassa a busca ao Invidious quando o YouTube responde sem resultados', async () => {
    axios.get.mockResolvedValue({ data: { items: [] } })
    expect(await findVideos('nada', hybrid, KEY)).toMatchObject({
      provider: 'youtube',
      videos: [],
    })
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it('o cache muda com uma nova chave sem conter a chave', () => {
    const key = catalogKey(hybrid, { revision: 2, key: KEY })
    expect(key).not.toEqual(catalogKey(hybrid, { revision: 3, key: KEY }))
    expect(JSON.stringify(key)).not.toContain(KEY)
  })
})

describe('início pelo Invidious', () => {
  it('tenta os populares do mesmo servidor quando os destaques vêm vazios', async () => {
    axios.get.mockImplementation(async url => ({
      data: url.endsWith('/trending') ? [] : [card(2)],
    }))
    const result = await home(DEFAULTS)
    expect(result).toMatchObject({ feed: 'popular' })
    expect(axios.get.mock.calls.map(([url]) => url)).toEqual([
      `${INSTANCES[0]}/api/v1/trending`,
      `${INSTANCES[0]}/api/v1/popular`,
    ])
  })

  it('pula para o próximo servidor sem pedir populares a um servidor sem conexão', async () => {
    axios.get.mockRejectedValueOnce(new Error('sem rede')).mockResolvedValueOnce({ data: [card(1)] })
    expect(await home(DEFAULTS)).toMatchObject({ feed: 'trending' })
    expect(axios.get.mock.calls[1][0]).toBe(`${INSTANCES[1]}/api/v1/trending`)
  })

  it('o diagnóstico testa cada servidor individualmente e explica a falha', async () => {
    axios.get.mockImplementation(async url => {
      if (url.startsWith(INSTANCES[1])) return { data: '<html>captcha</html>' }
      if (url.startsWith(INSTANCES[2])) return { data: [card(1)] }
      throw { response: { status: 502 } }
    })
    const checks = await runChecks({ ...DEFAULTS }, '')
    expect(checks.map(c => [c.label, c.ok])).toEqual([
      ['YouTube Data API', false],
      [INSTANCES[0].slice(8), false],
      [INSTANCES[1].slice(8), false],
      [INSTANCES[2].slice(8), true],
    ])
    expect(checks[1].message).toContain('502')
    expect(checks[2].message).toContain('CAPTCHA')
  })
})

describe('interface híbrida', () => {
  it('mostra a fonte e o motivo do modo local na tela inicial', async () => {
    renderApp()
    await screen.findByText('Modo local')
    expect(screen.getByRole('status').textContent).toContain('Invidious:')
  })

  it('salva a chave fora das preferências e usa a API oficial na próxima consulta', async () => {
    axios.get.mockImplementation(async url =>
      isGoogle(url)
        ? {
            data: { items: [official('abcdefghijk'), official('bcdefghijkl')] },
          }
        : Promise.reject(new Error('offline'))
    )
    renderApp('/settings')
    fireEvent.click(screen.getByText('Chave da API do YouTube'))
    const input = screen.getByLabelText('Chave da API do YouTube')
    fireEvent.change(input, { target: { value: 'curta' } })
    fireEvent.click(screen.getByText('Salvar chave'))
    expect(screen.getByRole('alert').textContent).toContain('20 a 128')
    fireEvent.change(input, { target: { value: KEY } })
    fireEvent.click(screen.getByText('Salvar chave'))
    expect(readKey()).toBe(KEY)
    expect(localStorage.getItem('yt_webos_settings') || '').not.toContain(KEY)
    expect(screen.getByText('Configurada')).toBeTruthy()
    fireEvent.click(screen.getByText('Início'))
    await screen.findByText('YouTube · Brasil')
    expect(screen.getByText('Populares no YouTube · Brasil')).toBeTruthy()
  })

  it('abre o app oficial do YouTube na TV com o vídeo escolhido', async () => {
    const calls = []
    class PalmServiceBridge {
      call(uri, payload) {
        calls.push([uri, JSON.parse(payload)])
        setTimeout(() => this.onservicecallback(JSON.stringify({ returnValue: true })), 0)
      }
    }
    vi.stubGlobal('PalmServiceBridge', PalmServiceBridge)
    try {
      renderApp('/watch/abcdefghijk')
      await waitFor(() => expect(selected()).toBe('official'))
      fireEvent.click(screen.getByText('Assistir no app YouTube'))
      await screen.findByText(/enviado ao app YouTube/)
      expect(calls).toEqual([
        [
          'luna://com.webos.applicationManager/launch',
          {
            id: 'youtube.leanback.v4',
            params: {
              contentTarget: 'https://www.youtube.com/tv?v=abcdefghijk',
            },
          },
        ],
      ])
      expect(axios.get).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('informa a recusa da TV e permite trocar para o player interno', async () => {
    class PalmServiceBridge {
      call() {
        setTimeout(
          () => this.onservicecallback(JSON.stringify({ returnValue: false, errorText: 'Denied' })),
          0
        )
      }
    }
    vi.stubGlobal('PalmServiceBridge', PalmServiceBridge)
    axios.get.mockResolvedValue({
      data: { ...movie(), videoId: 'abcdefghijk' },
    })
    try {
      renderApp('/watch/abcdefghijk')
      fireEvent.click(await screen.findByText('Assistir no app YouTube'))
      await screen.findByText(/recusou abrir o app YouTube \(Denied\)/)
      fireEvent.click(screen.getByText('Player interno (Invidious)'))
      await waitFor(() => expect(document.querySelector('video')?.src).toMatch(/alto.mp4$/))
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('no navegador usa o player incorporado oficial e o modo YouTube não oferece o Invidious', async () => {
    saveSettings({ source: 'youtube' })
    renderApp('/watch/abcdefghijk')
    expect(screen.queryByText('Player interno (Invidious)')).toBeNull()
    fireEvent.click(screen.getByText('Assistir aqui'))
    const frame = document.querySelector('iframe')
    expect(frame.src).toBe(
      'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1'
    )
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin')
  })
})
