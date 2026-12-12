import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { Script } from 'node:vm'
import { clips } from '../src/services/clips.js'

const dist = resolve('dist')
const pkg = JSON.parse(readFileSync('package.json'))

function asset(path) {
  assert.ok(path && !/^([/\\]|[a-z]+:)/i.test(path), `Caminho não relativo: ${path}`)
  const file = resolve(dist, path)
  assert.ok(file.startsWith(dist + sep), `Arquivo fora do pacote: ${path}`)
  const data = readFileSync(file)
  assert.ok(data.length, `Arquivo vazio: ${path}`)
  return data
}

const manifest = JSON.parse(asset('appinfo.json'))
assert.equal(manifest.id, 'com.youtubewebos.app')
assert.equal(manifest.version, pkg.version, 'Versões diferentes em appinfo.json e package.json')
assert.equal(manifest.type, 'web')
assert.equal(manifest.disableBackHistoryAPI, true)
asset(manifest.icon)
asset(manifest.largeIcon)
const html = asset(manifest.main).toString()
assert.doesNotMatch(html, /type=["']module["']|crossorigin/i)
assert.match(html, /<script defer src=/)
for (const [, path] of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) asset(path)
const scripts = readdirSync(resolve(dist, 'assets')).filter(name => name.endsWith('.js'))
assert.ok(
  scripts.some(name => name.startsWith('dash.mediaplayer.')),
  'Player DASH ausente'
)
for (const name of scripts) new Script(asset(`assets/${name}`).toString(), { filename: name })
for (const clip of clips) {
  asset(clip.thumbnail)
  const movie = asset(clip.file)
  assert.ok(movie.includes('avc1') && movie.includes('mp4a'), `Verifique vídeo e áudio de ${clip.file}`)
}
console.log(`webOS ${pkg.version}: manifesto, caminhos locais, scripts e ${clips.length} clipes verificados.`)
