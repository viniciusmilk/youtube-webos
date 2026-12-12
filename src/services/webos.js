export const YOUTUBE_APP = 'youtube.leanback.v4'

export function canLaunchApps() {
  return typeof window !== 'undefined' && typeof window.PalmServiceBridge === 'function'
}

// The YouTube TV app reads v (and t) from this deep link.
export function youtubeTarget(videoId, start = 0) {
  const params = new URLSearchParams({ v: videoId })
  if (start > 0) params.set('t', String(Math.floor(start)))
  return `https://www.youtube.com/tv?${params}`
}

// Calls the TV's application manager directly through the bridge LG injects into
// packaged web apps. It requires the application.launcher ACG in appinfo.json.
export function launchYouTube(videoId, start = 0) {
  return new Promise((resolve, reject) => {
    if (!canLaunchApps()) {
      reject(new Error('Este aparelho não permite abrir outros aplicativos.'))
      return
    }
    const bridge = new window.PalmServiceBridge()
    let finished = false
    const finish = (error, result) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(result)
    }
    const timer = setTimeout(
      () => finish(new Error('A TV não respondeu ao pedido para abrir o YouTube.')),
      8000
    )
    bridge.onservicecallback = message => {
      let result = null
      try {
        result = JSON.parse(message)
      } catch {
        // Treated as a failure below.
      }
      if (result?.returnValue === false || !result) {
        const reason = [result?.errorCode, result?.errorText].filter(v => v != null && v !== '').join(' · ')
        finish(new Error(`A TV recusou abrir o app YouTube${reason ? ` (${reason})` : ''}.`))
      } else finish(null, result)
    }
    try {
      bridge.call(
        'luna://com.webos.applicationManager/launch',
        JSON.stringify({
          id: YOUTUBE_APP,
          params: { contentTarget: youtubeTarget(videoId, start) },
        })
      )
    } catch {
      finish(new Error('Não foi possível chamar o serviço de aplicativos da TV.'))
    }
  })
}
