import { expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { card, movie, press, renderApp, selected } from './fixtures'
import { getSettings, saveSettings } from '../src/services/settings'

it('move na grade incompleta, entra e sai do menu e abre o vídeo marcado com OK', async () => {
  saveSettings({ playback: 'internal' })
  const videos = Array.from({ length: 7 }, (_, i) => card(i))
  axios.get.mockImplementation(async url => ({
    data: url.endsWith('/trending') ? videos : movie(5),
  }))
  renderApp()
  await screen.findByRole('heading', { name: 'Vídeo 0' })
  expect(selected()).toBe('watch')
  press(1040, 1039, 39, 40)
  expect(selected()).toBe('videos:video-6')
  press(39)
  expect(selected()).toBe('videos:video-6')
  press(37, 37)
  expect(selected()).toBe('nav/')
  press(39)
  expect(selected()).toBe('videos:video-5')
  press(65376)
  await screen.findByRole('heading', { name: 'Vídeo 5' })
  expect(axios.get.mock.calls.at(-1)[0]).toContain('/videos/video-5')
  press(461)
  await waitFor(() => expect(selected()).toBe('videos:video-5'))
})

it('permite pesquisar usando só as setas e voltar do vídeo sem perder a busca', async () => {
  axios.get.mockImplementation(async url => {
    if (url.endsWith('/search')) return { data: [card(1), card(2)] }
    if (url.endsWith('/videos/video-2')) return { data: movie(2) }
    return { data: [card(0)] }
  })
  renderApp()
  await screen.findByText('Vídeo 0')
  press('ArrowLeft', 'ArrowDown', 'Enter')
  await waitFor(() => expect(selected()).toBe('key:q'))
  press(13, 39, 13, 40, 40, 40, 39, 13)
  await waitFor(() => expect(selected()).toBe('videos:video-1'))
  expect(axios.get.mock.calls.at(-1)[1].params.q).toBe('qw')
  press(39, 13)
  await screen.findByRole('heading', { name: 'Vídeo 2' })
  press('Escape')
  await waitFor(() => expect(selected()).toBe('videos:video-2'))
  expect(screen.getByRole('searchbox').value).toBe('qw')
  press(461)
  expect(selected()).toBe('key:q')
  press(461)
  await screen.findByRole('heading', { name: 'Vídeo 0' })
})

it('não captura o retrocesso do campo de texto e mostra um estado de busca vazia', async () => {
  axios.get.mockResolvedValue({ data: [] })
  renderApp('/search')
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'exemplo' } })
  expect(fireEvent.keyDown(input, { key: 'Backspace', keyCode: 8 })).toBe(true)
  fireEvent.submit(screen.getByRole('search'))
  await screen.findByText(/Nenhum vídeo encontrado/)
  await waitFor(() => expect(selected()).toBe('edit'))
  press('Enter')
  expect(document.activeElement).toBe(input)
})

it('oferece nova tentativa sem recarregar a aplicação e não confunde clipes com resultados', async () => {
  renderApp('/search?q=brasil')
  await screen.findByText('Busca online indisponível')
  expect(screen.getByText('Clipes locais')).toBeTruthy()
  axios.get.mockResolvedValue({ data: [card(3)] })
  fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/ }))
  await waitFor(() => expect(selected()).toBe('videos:video-3'))
  expect(screen.queryByText('Clipes locais')).toBeNull()
})

it('carrega o canal uma única vez no layout e dá foco aos vídeos', async () => {
  axios.get.mockImplementation(async url => ({
    data: url.endsWith('/videos') ? { videos: [card(1), card(2)] } : { author: 'Meu canal' },
  }))
  renderApp('/channel/canal')
  await screen.findByRole('heading', { name: 'Meu canal' })
  expect(screen.getAllByRole('navigation')).toHaveLength(1)
  await waitFor(() => expect(selected()).toBe('videos:video-1'))
  press('ArrowRight')
  expect(selected()).toBe('videos:video-2')
})

it('aplica configurações à próxima consulta, restaura os padrões e permite servidor próprio', async () => {
  axios.get.mockResolvedValue({ data: [card(5)] })
  renderApp('/settings')
  expect(selected()).toBe('Fonte do catálogo')
  press(40, 40, 40, 39, 40, 37, 40, 37, 40, 39)
  const selection = getSettings()
  expect(selection).toMatchObject({
    region: 'US',
    volume: 95,
    defaultQuality: '480',
  })
  fireEvent.click(screen.getByText('Início'))
  await screen.findByText('Vídeo 5')
  expect(axios.get.mock.calls[0][0]).toBe(`${selection.invidiousInstance}/api/v1/trending`)
  expect(axios.get.mock.calls[0][1].params.region).toBe('US')
  fireEvent.click(screen.getByText('Configurações'))
  fireEvent.click(await screen.findByText('Servidor próprio'))
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: 'http://exemplo.test' } })
  fireEvent.click(screen.getByText('Aplicar'))
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.change(input, { target: { value: 'https://exemplo.test' } })
  fireEvent.click(screen.getByText('Aplicar'))
  expect(getSettings().invidiousInstance).toBe('https://exemplo.test')
  fireEvent.click(screen.getByText('Restaurar padrões'))
  expect(getSettings().region).toBe('BR')
  expect(screen.getByRole('status').textContent).toContain('restauradas')
})

it('mantém a biblioteca durante a sessão sem acesso ao armazenamento', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('sem espaço')
  })
  renderApp()
  await screen.findByText('Modo local')
  press(39, 13, 37, 37, 40, 40, 13)
  await screen.findByRole('heading', { name: 'Biblioteca' })
  expect(screen.getByRole('alert').textContent).toContain('sessão')
  expect(selected()).toBe('saved:local-dunas')
})

it('cancela a requisição ao mudar de tela e remove o listener global ao desmontar', async () => {
  const add = vi.spyOn(window, 'addEventListener')
  const remove = vi.spyOn(window, 'removeEventListener')
  axios.get.mockImplementationOnce(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('Cancelado', 'AbortError')))
      })
  )
  const { unmount } = renderApp()
  const listener = add.mock.calls.find(([name]) => name === 'keydown')[1]
  press(37, 40, 13)
  await waitFor(() => expect(selected()).toBe('key:q'))
  expect(axios.get.mock.calls[0][1].signal.aborted).toBe(true)
  expect(axios.get).toHaveBeenCalledTimes(1)
  unmount()
  expect(remove).toHaveBeenCalledWith('keydown', listener)
})

it('abre um link público sem enviar o endereço inteiro como termo de pesquisa', async () => {
  saveSettings({ playback: 'internal' })
  const videoId = 'abc12345678'
  axios.get.mockResolvedValue({ data: { ...movie(), videoId } })
  renderApp('/search')
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: `https://youtu.be/${videoId}?t=15` },
  })
  fireEvent.submit(screen.getByRole('search'))
  await waitFor(() => expect(selected()).toBe('play'))
  expect(axios.get.mock.calls[0][0]).toContain(`/videos/${videoId}`)
})
