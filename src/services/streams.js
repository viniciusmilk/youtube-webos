export function mediaUrl(value, origin) {
  if (typeof value !== 'string' || !/^(?:https?:\/\/|\/)/i.test(value)) return null
  try {
    const url = new URL(value, origin)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

function resolution(format) {
  return Number(format.height) || parseInt(format.qualityLabel, 10) || parseInt(format.resolution, 10) || 0
}

// Prefer the highest resolution at or below the requested height, then the smallest above it.
export function byQuality(preferred) {
  function score(height) {
    if (!height) return Infinity
    return height <= preferred ? preferred - height : Number(preferred) + height
  }
  return (a, b) => score(a.height) - score(b.height)
}

function isMuxed(format) {
  if (!format || format.hasAudio === false || format.audioChannels === 0) return false
  // formatStreams is the muxed list. Discard contradictory MIME/codec metadata.
  if (!format.type) return true
  if (typeof format.type !== 'string' || !format.type.startsWith('video/')) return false
  const codecs = format.type.match(/codecs\s*=\s*"?([^";]+)/i)?.[1]
  return !codecs || /mp4a|aac|opus|vorbis|ac-3|ec-3|mp3/i.test(codecs)
}

export function streamsFor(video, preferred, origin) {
  const formats = Array.isArray(video.formatStreams) ? video.formatStreams : []
  const streams = formats
    .filter(isMuxed)
    .map(f => ({ kind: 'file', url: mediaUrl(f.url, origin), height: resolution(f) }))
    .filter(f => f.url)
    .sort(byQuality(preferred))

  // Separate tracks are only playable through an actual DASH manifest, never as raw video.
  const adaptive = Array.isArray(video.adaptiveFormats) ? video.adaptiveFormats : []
  const manifest = mediaUrl(video.dashUrl, origin)
  if (
    manifest &&
    adaptive.some(f => /^audio\//.test(f?.type)) &&
    adaptive.some(f => /^video\//.test(f?.type))
  ) {
    const url = new URL(manifest)
    if (url.origin === origin) url.searchParams.set('local', 'true')
    const dash = { kind: 'dash', url: url.href, height: Number(preferred) }
    if (streams[0]?.height === Number(preferred)) streams.push(dash)
    else streams.unshift(dash)
  }
  const hls = mediaUrl(video.hlsUrl, origin)
  if (hls) streams.unshift({ kind: 'hls', url: hls })
  return streams.filter((s, index) => streams.findIndex(other => other.url === s.url) === index)
}
