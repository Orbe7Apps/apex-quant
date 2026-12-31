/**
 * Apex Quant · Access Key Worker (Cloudflare Workers + KV)
 *
 * Control de claves únicas con bloqueo a 1 solo dispositivo por clave (sin base de datos).
 *
 * Bindings requeridos en Cloudflare:
 * - KV Namespace: ACCESS_KEYS
 * - Secret:       ADMIN_TOKEN  (token largo aleatorio solo para ti)
 * - Var opcional: ALLOWED_ORIGIN (default: https://orbe7apps.github.io)
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateKey() {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
  return `APEX-${chars.slice(0, 4)}-${chars.slice(4, 8)}`
}

function normalizeKey(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
}

function isAllowedOrigin(origin, env) {
  if (!origin) return true
  const configured = (env.ALLOWED_ORIGIN || 'https://orbe7apps.github.io')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (configured.includes('*') || configured.includes(origin)) return true
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true
  return false
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || ''
  const allow = isAllowedOrigin(origin, env) && origin ? origin : (env.ALLOWED_ORIGIN || 'https://orbe7apps.github.io').split(',')[0].trim()
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request, env),
    },
  })
}

function isAdminAuthorized(request, env) {
  const expected = String(env.ADMIN_TOKEN || '').trim()
  if (!expected) return false
  const auth = request.headers.get('Authorization') || ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  if (!m) return false
  return m[1].trim() === expected
}

async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) })
    }

    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const kv = env.ACCESS_KEYS

    if (!kv) {
      return json({ ok: false, error: 'Falta binding KV ACCESS_KEYS en el Worker.' }, 500, request, env)
    }

    // Salud del servicio
    if (request.method === 'GET' && path === '/health') {
      return json({ ok: true, service: 'apex-quant-access' }, 200, request, env)
    }

    // Verificación pública de clave + binding por dispositivo
    if (request.method === 'POST' && path === '/verify') {
      const body = await readJson(request)
      const key = normalizeKey(body?.key)
      const deviceId = String(body?.deviceId || '').trim()

      if (!key || key.length < 6) {
        return json({ ok: false, code: 'INVALID_KEY', error: 'Ingresa una clave de acceso válida.' }, 400, request, env)
      }
      if (!deviceId || deviceId.length < 8) {
        return json({ ok: false, code: 'INVALID_DEVICE', error: 'Identificador de dispositivo inválido.' }, 400, request, env)
      }

      const rawRecord = await kv.get(`key:${key}`)
      if (!rawRecord) {
        return json({ ok: false, code: 'INVALID_KEY', error: 'Clave inválida o no encontrada.' }, 404, request, env)
      }

      const record = JSON.parse(rawRecord)
      if (record.revoked) {
        return json({ ok: false, code: 'REVOKED', error: 'Esta clave fue desactivada.' }, 403, request, env)
      }

      const now = Date.now()
      if (record.expiresAt && now > Date.parse(record.expiresAt)) {
        return json({ ok: false, code: 'EXPIRED', error: 'Esta clave ya venció. Solicita renovación.' }, 403, request, env)
      }

      if (record.boundDeviceId && record.boundDeviceId !== deviceId) {
        return json(
          {
            ok: false,
            code: 'KEY_IN_USE',
            error: 'Esta clave ya está activa en otro dispositivo.',
          },
          403,
          request,
          env,
        )
      }

      const nowIso = new Date(now).toISOString()
      if (!record.boundDeviceId) {
        record.boundDeviceId = deviceId
        record.boundAt = nowIso
      }
      record.lastSeenAt = nowIso
      await kv.put(`key:${key}`, JSON.stringify(record))

      return json(
        {
          ok: true,
          key,
          label: record.label || null,
          expiresAt: record.expiresAt || null,
          boundAt: record.boundAt,
        },
        200,
        request,
        env,
      )
    }

    // Rutas de administración (protegidas con ADMIN_TOKEN)
    if (path.startsWith('/admin/')) {
      if (!isAdminAuthorized(request, env)) {
        return json({ ok: false, error: 'No autorizado.' }, 401, request, env)
      }

      if (request.method === 'POST' && path === '/admin/create') {
        const body = (await readJson(request)) || {}
        const count = Math.max(1, Math.min(50, Number(body.count) || 1))
        const days = body.days === null ? null : Math.max(1, Math.min(3650, Number(body.days) || 30))
        const label = body.label ? String(body.label).trim().slice(0, 80) : ''
        const createdAt = new Date().toISOString()
        const expiresAt = days ? new Date(Date.now() + days * 86400_000).toISOString() : null

        const created = []
        for (let i = 0; i < count; i++) {
          let key = generateKey()
          while (await kv.get(`key:${key}`)) key = generateKey()
          const record = {
            key,
            label: count > 1 && label ? `${label} #${i + 1}` : label,
            createdAt,
            expiresAt,
            revoked: false,
            boundDeviceId: null,
            boundAt: null,
            lastSeenAt: null,
          }
          await kv.put(`key:${key}`, JSON.stringify(record))
          created.push(record)
        }
        return json({ ok: true, count: created.length, keys: created }, 201, request, env)
      }

      if (request.method === 'POST' && path === '/admin/revoke') {
        const body = await readJson(request)
        const key = normalizeKey(body?.key)
        const raw = await kv.get(`key:${key}`)
        if (!raw) return json({ ok: false, error: 'Clave no encontrada.' }, 404, request, env)
        const record = JSON.parse(raw)
        record.revoked = true
        record.revokedAt = new Date().toISOString()
        await kv.put(`key:${key}`, JSON.stringify(record))
        return json({ ok: true, key, revoked: true }, 200, request, env)
      }

      if (request.method === 'POST' && path === '/admin/reset-device') {
        const body = await readJson(request)
        const key = normalizeKey(body?.key)
        const raw = await kv.get(`key:${key}`)
        if (!raw) return json({ ok: false, error: 'Clave no encontrada.' }, 404, request, env)
        const record = JSON.parse(raw)
        record.boundDeviceId = null
        record.boundAt = null
        await kv.put(`key:${key}`, JSON.stringify(record))
        return json({ ok: true, key, deviceReset: true }, 200, request, env)
      }

      if (request.method === 'GET' && path === '/admin/list') {
        const listed = await kv.list({ prefix: 'key:' })
        const items = []
        for (const entry of listed.keys) {
          const raw = await kv.get(entry.name)
          if (!raw) continue
          const r = JSON.parse(raw)
          items.push({
            key: r.key,
            label: r.label || '',
            expiresAt: r.expiresAt || null,
            revoked: Boolean(r.revoked),
            bound: Boolean(r.boundDeviceId),
            boundAt: r.boundAt || null,
            lastSeenAt: r.lastSeenAt || null,
          })
        }
        return json({ ok: true, count: items.length, keys: items }, 200, request, env)
      }
    }

    return json({ ok: false, error: 'Ruta no encontrada.' }, 404, request, env)
  },
}
