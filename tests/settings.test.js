import { describe, expect, it, vi } from 'vitest'
import { DEFAULTS, getSettings, saveSettings, serverOrigin } from '../src/services/settings'

describe('preferências da TV', () => {
  it('restaura preferências e permite voltar aos padrões', () => {
    expect(getSettings()).toEqual(DEFAULTS)
    const changed = { ...DEFAULTS, region: 'JP', defaultQuality: '480', volume: 0, allowFailover: false }
    expect(saveSettings(changed)).toBe(true)
    expect(getSettings()).toEqual(changed)
    expect(saveSettings(null)).toBe(true)
    expect(getSettings()).toEqual(DEFAULTS)
  })

  it('recupera dados corrompidos e descarta campos desconhecidos e servidores obsoletos', () => {
    localStorage.setItem('yt_webos_settings', '{incompleto')
    expect(getSettings()).toEqual(DEFAULTS)
    localStorage.setItem(
      'yt_webos_settings',
      JSON.stringify({
        region: 'XX',
        defaultQuality: {},
        volume: 500,
        youtubeApiKey: 'unused',
        invidiousInstance: 'https://iv.ggtyler.dev',
      })
    )
    expect(getSettings()).toEqual(DEFAULTS)
  })

  it('não quebra nem confirma persistência se a TV bloqueia o armazenamento', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)
    expect(getSettings()).toEqual(DEFAULTS)
    expect(saveSettings(DEFAULTS)).toBe(false)
    expect(saveSettings(null)).toBe(false)
  })

  it('aceita somente origens HTTPS sem credenciais ou caminho', () => {
    expect(serverOrigin('https://exemplo.test:4000/')).toBe('https://exemplo.test:4000')
    for (const bad of [
      'http://exemplo.test',
      'https://user@exemplo.test',
      'https://exemplo.test/api',
      'file:///app',
      12,
    ]) {
      expect(serverOrigin(bad)).toBeNull()
    }
  })
})
