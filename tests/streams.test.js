import { describe, it, expect } from 'vitest'
import { streamsFor } from '../src/services/streams'

const origin = 'https://tv.test'
const formatStreams = [1080, 360, 720].map(height => ({ qualityLabel: `${height}p`, url: `/${height}` }))
const adaptiveFormats = [
  { type: 'video/mp4', url: '/video' },
  { type: 'audio/mp4', url: '/audio' },
]

describe('seleção de mídia', () => {
  it('prioriza a definição escolhida e respeita a ordem de alternativas', () => {
    const order = preference => streamsFor({ formatStreams }, preference, origin).map(stream => stream.height)
    expect(order('720')).toEqual([720, 360, 1080])
    expect(order('480')).toEqual([360, 720, 1080])
    expect(order('240')).toEqual([360, 720, 1080])
  })

  it('não usa faixas separadas como uma mídia combinada', () => {
    expect(streamsFor({ adaptiveFormats }, '720', origin)).toEqual([])
    expect(
      streamsFor({ adaptiveFormats: [adaptiveFormats[0]], dashUrl: '/manifest' }, '720', origin)
    ).toEqual([])
    expect(
      streamsFor(
        {
          formatStreams: [
            { url: '/mudo', hasAudio: false },
            { url: '/audio', type: 'audio/mp4' },
          ],
        },
        '720',
        origin
      )
    ).toEqual([])
  })

  it('usa o manifesto DASH com áudio e vídeo e oferece uma alternativa progressiva', () => {
    const sources = streamsFor(
      { dashUrl: '/dash', adaptiveFormats, formatStreams: [formatStreams[1]] },
      '720',
      origin
    )
    expect(sources[0]).toEqual({ url: `${origin}/dash?local=true`, height: 720, kind: 'dash' })
    expect(sources[1].url).toBe(`${origin}/360`)
  })

  it('suporta HLS e descarta URLs não seguras', () => {
    const streams = streamsFor(
      { hlsUrl: '/live.m3u8', formatStreams: [{ url: 'file:///invalido' }, { url: 'http://invalido' }] },
      '720',
      origin
    )
    expect(streams).toHaveLength(1)
    expect(streams[0]).toMatchObject({ kind: 'hls', url: `${origin}/live.m3u8` })
  })
})

it('confere codecs e não interpreta texto inválido como endereço de mídia', () => {
  const formats = [
    { url: '/sem-audio', type: 'video/mp4; codecs="avc1.64001f"' },
    { url: 'formato inválido' },
    { url: '/com-audio', type: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"' },
  ]
  const urls = streamsFor({ formatStreams: formats }, 720, origin).map(stream => stream.url)
  expect(urls).toEqual([`${origin}/com-audio`])
})
