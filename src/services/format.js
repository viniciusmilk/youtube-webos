export function formatTime(seconds) {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const h = Math.floor(total / 3600)
  const m = Math.floor(total / 60) % 60
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function videoStats(video) {
  if (video.place) return video.place
  const n = video.viewCount
  let count = ''
  if (n >= 1000000)
    count = `${(n / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi de visualizações`
  else if (n >= 1000) count = `${Math.floor(n / 1000)} mil visualizações`
  else if (n) count = n === 1 ? '1 visualização' : `${n} visualizações`
  return [count, video.publishedText].filter(Boolean).join(' • ')
}
