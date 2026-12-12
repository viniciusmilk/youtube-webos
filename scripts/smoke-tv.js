import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

// No dev server and no external network: exercise the actual file:// entry point.
const root = resolve(process.argv[2] || 'dist')
const url = pathToFileURL(resolve(root, 'index.html')).href
const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }
)
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route(/^https?:/, route => route.abort())
  await page.goto(url)
  await page.getByText('Modo local').waitFor()
  const focused = name => page.waitForFunction(id => document.activeElement?.dataset.nav === id, name)
  await focused('watch')
  for (const [width, height] of [
    [1920, 1080],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    const card = await page.locator('[data-grid] button').last().boundingBox()
    assert.ok(card && card.x + card.width <= width && card.y + card.height <= height, 'Grade fora da tela')
  }
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await focused('videos:local-toquio')
  await page.keyboard.press('Enter')
  await focused('play')
  await page.waitForFunction(() => {
    const video = document.querySelector('video')
    return (
      video?.currentTime > 0.2 &&
      video.webkitAudioDecodedByteCount > 0 &&
      video.webkitVideoDecodedByteCount > 0
    )
  })
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => document.querySelector('video').currentTime >= 10)
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('video').evaluate(video => video.paused), true)
  await page.keyboard.press('Escape')
  await focused('videos:local-toquio')
  assert.deepEqual(errors, [])
  console.log('Entrada local, enquadramento, áudio, vídeo e controle remoto verificados.')
} finally {
  await browser.close()
}
