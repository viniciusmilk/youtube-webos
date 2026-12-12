import { describe, it, expect } from 'vitest'
import axios from 'axios'
import { DEFAULTS, INSTANCES } from '../src/services/settings'
import { search, getTrending, getVideoInfo, getChannelVideos, sourceKey } from '../src/services/invidiousApi'

const valid = { videoId: 'ab1', title: 'Título' }

describe('Invidious', () => {
  it('faz a primeira consulta no servidor correto, com a região e o sinal escolhidos', async () => {
    const settings = { ...DEFAULTS, region: 'JP', invidiousInstance: INSTANCES[1] }
    const controller = new AbortController()
    axios.get.mockResolvedValue({ data: [valid] })
    await getTrending(settings, controller.signal)
    expect(axios.get).toHaveBeenCalledWith(
      `${INSTANCES[1]}/api/v1/trending`,
      expect.objectContaining({
        timeout: 3000,
        signal: controller.signal,
        params: { region: 'JP', hl: 'pt-BR' },
      })
    )
    expect(sourceKey(settings)).not.toEqual(sourceKey(DEFAULTS))
    expect(sourceKey({ ...settings, region: 'US' })).not.toEqual(sourceKey(settings))
  })

  it('não repete a busca em outros servidores quando o usuário desativou o recurso', async () => {
    await expect(search('música', { ...DEFAULTS, allowFailover: false })).rejects.toThrow()
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it('nunca envia a consulta de um servidor próprio a instâncias públicas', async () => {
    await expect(search('música', { ...DEFAULTS, invidiousInstance: 'https://tv.test' })).rejects.toThrow()
    expect(axios.get).toHaveBeenCalledTimes(1)
    expect(axios.get.mock.calls[0][0]).toBe('https://tv.test/api/v1/search')
  })

  it('limita o tempo a três servidores, sem repetir o ciclo', async () => {
    await expect(getTrending()).rejects.toThrow()
    expect(axios.get.mock.calls.map(([url]) => new URL(url).origin)).toEqual(INSTANCES)
    expect(axios.get.mock.calls.reduce((total, [, config]) => total + config.timeout, 0)).toBeLessThanOrEqual(
      9000
    )
  })

  it('interrompe imediatamente o failover de uma busca cancelada', async () => {
    const controller = new AbortController()
    axios.get.mockImplementationOnce(() => {
      controller.abort()
      throw new Error('cancelada')
    })
    await expect(search('gato', DEFAULTS, controller.signal)).rejects.toThrow('cancelada')
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it('ignora respostas HTML e listas inválidas, normaliza campos e remove duplicados', async () => {
    axios.get
      .mockResolvedValueOnce({ data: '<html>200</html>' })
      .mockResolvedValueOnce({ data: { error: 'captcha' } })
      .mockResolvedValueOnce({
        data: [
          null,
          valid,
          { ...valid, author: {}, videoThumbnails: [{ url: '/thumb.jpg' }] },
          { title: {} },
        ],
      })
    const results = await search('a')
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ ...valid, author: '', thumbnail: `${INSTANCES[2]}/thumb.jpg` })
  })

  it('aceita a busca vazia e as duas formas da lista de um canal', async () => {
    axios.get
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ data: [valid] })
      .mockResolvedValueOnce({ data: { videos: [valid] } })
    expect(await search('nada')).toEqual([])
    expect(await getChannelVideos('canal')).toEqual(await getChannelVideos('canal'))
    expect(axios.get).toHaveBeenCalledTimes(3)
  })

  it('rejeita um vídeo errado ou sem áudio e resolve URLs no servidor que respondeu', async () => {
    const formatStreams = [{ qualityLabel: '720p', url: '/playback?id=1' }]
    axios.get
      .mockResolvedValueOnce({ data: { ...valid, videoId: 'outro', formatStreams } })
      .mockResolvedValueOnce({ data: { ...valid, adaptiveFormats: [{ type: 'video/mp4', url: '/video' }] } })
      .mockResolvedValueOnce({ data: { ...valid, formatStreams, recommendedVideos: 'inválido' } })
    const video = await getVideoInfo('ab1')
    expect(video.streams[0].url).toBe(`${INSTANCES[2]}/playback?id=1`)
    expect(video.related).toEqual([])
  })
})
