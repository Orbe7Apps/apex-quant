// Free, zero-key public API helper for stadium photography (Wikipedia REST).
// Cached in memory + localStorage so the UI stays instant and resilient.

const PHOTO_TTL_MS = 7 * 24 * 60 * 60 * 1000
const PHOTO_PREFIX = 'apex_venue_photo_v1:'

const memPhoto = new Map()

function readLS(key, ttl) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || Date.now() - (parsed.ts || 0) > ttl) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeLS(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    // Ignore storage quota errors
  }
}

function upgradeWikiThumb(url) {
  if (!url || typeof url !== 'string') return null
  return url.replace(/\/\d+px-/, '/960px-')
}

export async function fetchVenuePhoto(venueName, fallbackTeamName = '') {
  const cleanVenue = String(venueName || '').trim()
  if (!cleanVenue) return null

  const key = cleanVenue.toLowerCase()
  if (memPhoto.has(key)) return memPhoto.get(key)

  const lsKey = `${PHOTO_PREFIX}${key}`
  const cached = readLS(lsKey, PHOTO_TTL_MS)
  if (cached !== null) {
    memPhoto.set(key, cached)
    return cached
  }

  const candidates = [cleanVenue]
  if (fallbackTeamName && String(fallbackTeamName).trim()) {
    candidates.push(`${String(fallbackTeamName).trim()} stadium`)
  }

  for (const query of candidates) {
    try {
      const slug = encodeURIComponent(query.replace(/\s+/g, '_'))
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
        headers: { Accept: 'application/json' },
      })
      if (!res.ok) continue
      const json = await res.json()
      const src = json?.originalimage?.source || json?.thumbnail?.source || null
      if (src) {
        const result = {
          url: json?.thumbnail?.source ? upgradeWikiThumb(json.thumbnail.source) : src,
          title: json?.title || cleanVenue,
          description: json?.description || '',
          source: 'wikipedia',
        }
        memPhoto.set(key, result)
        writeLS(lsKey, result)
        return result
      }
    } catch {
      // Fail silently and try next candidate
    }
  }

  memPhoto.set(key, null)
  writeLS(lsKey, null)
  return null
}
