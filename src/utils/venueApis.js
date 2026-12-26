// Free, zero-key public API helpers for stadium photography (Wikipedia REST)
// and match-location weather (wttr.in / Open-Meteo fallback).
// Cached in memory + localStorage so the UI stays instant and resilient.

const PHOTO_TTL_MS = 7 * 24 * 60 * 60 * 1000
const WEATHER_TTL_MS = 30 * 60 * 1000
const PHOTO_PREFIX = 'apex_venue_photo_v1:'
const WEATHER_PREFIX = 'apex_venue_weather_v1:'

const memPhoto = new Map()
const memWeather = new Map()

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

function mapWeatherCode(code) {
  const c = Number(code)
  if (c === 0) return { label: 'Despejado', kind: 'clear' }
  if (c <= 3) return { label: 'Nublado', kind: 'cloud' }
  if (c <= 48) return { label: 'Niebla', kind: 'cloud' }
  if (c <= 67 || (c >= 80 && c <= 82)) return { label: 'Lluvia', kind: 'rain' }
  if (c <= 77 || (c >= 85 && c <= 86)) return { label: 'Nieve', kind: 'snow' }
  if (c >= 95) return { label: 'Tormenta', kind: 'storm' }
  return { label: 'Variable', kind: 'cloud' }
}

function mapWttrDesc(desc = '') {
  const d = String(desc).toLowerCase()
  if (d.includes('rain') || d.includes('shower') || d.includes('drizzle')) return { label: 'Lluvia', kind: 'rain' }
  if (d.includes('thunder') || d.includes('storm')) return { label: 'Tormenta', kind: 'storm' }
  if (d.includes('snow') || d.includes('sleet') || d.includes('ice')) return { label: 'Nieve', kind: 'snow' }
  if (d.includes('cloud') || d.includes('overcast') || d.includes('mist') || d.includes('fog')) return { label: 'Nublado', kind: 'cloud' }
  if (d.includes('sun') || d.includes('clear')) return { label: 'Despejado', kind: 'clear' }
  return { label: desc.trim() || 'Variable', kind: 'cloud' }
}

export async function fetchVenueWeather(cityName) {
  const cleanCity = String(cityName || '').trim()
  if (!cleanCity) return null

  const key = cleanCity.toLowerCase()
  if (memWeather.has(key)) return memWeather.get(key)

  const lsKey = `${WEATHER_PREFIX}${key}`
  const cached = readLS(lsKey, WEATHER_TTL_MS)
  if (cached !== null) {
    memWeather.set(key, cached)
    return cached
  }

  // Primary: wttr.in JSON (zero key, CORS-friendly, no strict shared-IP quota)
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(cleanCity)}?format=j1`)
    if (res.ok) {
      const json = await res.json()
      const cc = json?.current_condition?.[0]
      if (cc?.temp_C != null) {
        const cond = mapWttrDesc(cc?.weatherDesc?.[0]?.value || '')
        const result = {
          city: cleanCity,
          tempC: Math.round(Number(cc.temp_C)),
          windKmh: Math.round(Number(cc.windspeedKmph || 0)),
          humidity: Math.round(Number(cc.humidity || 0)),
          label: cond.label,
          kind: cond.kind,
          source: 'wttr.in',
        }
        memWeather.set(key, result)
        writeLS(lsKey, result)
        return result
      }
    }
  } catch {
    // Fall through to Open-Meteo
  }

  // Fallback: Open-Meteo (fast, CORS-friendly, no key)
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&format=json`,
    )
    if (geoRes.ok) {
      const geo = await geoRes.json()
      const hit = geo?.results?.[0]
      if (hit?.latitude != null && hit?.longitude != null) {
        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,wind_speed_10m,weather_code,relative_humidity_2m&wind_speed_unit=kmh`,
        )
        if (wRes.ok) {
          const w = await wRes.json()
          const cur = w?.current
          if (cur && cur.temperature_2m != null) {
            const cond = mapWeatherCode(cur.weather_code)
            const result = {
              city: hit.name || cleanCity,
              tempC: Math.round(Number(cur.temperature_2m)),
              windKmh: Math.round(Number(cur.wind_speed_10m || 0)),
              humidity: Math.round(Number(cur.relative_humidity_2m || 0)),
              label: cond.label,
              kind: cond.kind,
              source: 'open-meteo',
            }
            memWeather.set(key, result)
            writeLS(lsKey, result)
            return result
          }
        }
      }
    }
  } catch {
    // Fail gracefully
  }

  return null
}
