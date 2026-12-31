import { useEffect, useState } from 'react'
import { KeyRound, Loader2, ShieldAlert, ArrowRight } from 'lucide-react'
import { Logo } from './Logo'

const DEVICE_STORAGE_KEY = 'aq_device_id'
const SESSION_STORAGE_KEY = 'aq_access_session'

export function getAccessApiUrl() {
  return String(import.meta.env.VITE_ACCESS_API_URL || '').trim().replace(/\/+$/, '')
}

export function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_STORAGE_KEY)
    if (!id || id.length < 8) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
      localStorage.setItem(DEVICE_STORAGE_KEY, id)
    }
    return id
  } catch {
    return `dev-${Date.now()}`
  }
}

export function loadAccessSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.key) return null
    return parsed
  } catch {
    return null
  }
}

export function saveAccessSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // ignorar error de almacenamiento
  }
}

export async function verifyAccessKey(rawKey) {
  const apiUrl = getAccessApiUrl()
  if (!apiUrl) return { ok: true, bypassed: true }
  const key = String(rawKey || '').trim().toUpperCase().replace(/\s+/g, '')
  const deviceId = getOrCreateDeviceId()
  const res = await fetch(`${apiUrl}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, deviceId }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      code: data?.code || 'ERROR',
      error: data?.error || 'No se pudo validar la clave. Intenta de nuevo.',
    }
  }
  return {
    ok: true,
    session: {
      key: data.key || key,
      label: data.label || null,
      expiresAt: data.expiresAt || null,
      verifiedAt: new Date().toISOString(),
    },
  }
}

export function AccessGate({ children, onSessionChange }) {
  const apiUrl = getAccessApiUrl()
  const [status, setStatus] = useState(() => {
    if (!apiUrl) return 'unlocked'
    return loadAccessSession() ? 'checking' : 'locked'
  })
  const [inputKey, setInputKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!apiUrl) {
      setStatus('unlocked')
      return
    }
    const existing = loadAccessSession()
    if (!existing?.key) {
      setStatus('locked')
      return
    }
    let cancelled = false
    verifyAccessKey(existing.key)
      .then((result) => {
        if (cancelled) return
        if (result.ok) {
          if (result.session) {
            saveAccessSession(result.session)
            onSessionChange?.(result.session)
          }
          setStatus('unlocked')
        } else {
          saveAccessSession(null)
          onSessionChange?.(null)
          setError(result.error || 'Tu acceso ya no está activo.')
          setStatus('locked')
        }
      })
      .catch(() => {
        // Sin conexión puntual: permitir acceso con sesión ya validada en este dispositivo
        if (!cancelled) {
          onSessionChange?.(existing)
          setStatus('unlocked')
        }
      })
    return () => {
      cancelled = true
    }
  }, [apiUrl, onSessionChange])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleaned = inputKey.trim().toUpperCase().replace(/\s+/g, '')
    if (!cleaned) {
      setError('Ingresa tu clave de acceso.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await verifyAccessKey(cleaned)
      if (result.ok) {
        if (result.session) {
          saveAccessSession(result.session)
          onSessionChange?.(result.session)
        }
        setStatus('unlocked')
      } else {
        setError(result.error || 'Clave inválida.')
      }
    } catch {
      setError('Error de conexión. Revisa tu internet e intenta de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  if (status === 'unlocked') return children

  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center px-5 py-8">
      <div
        className="w-full max-w-sm rounded-[28px] border border-white/[0.10] bg-[#0F131A] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.62)]"
        style={{ backdropFilter: 'blur(20px)' }}
      >
        <div className="flex flex-col items-center text-center">
          <Logo size={54} />
          <h1 className="mt-3 text-[22px] font-extrabold tracking-tight text-white">
            Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
          </h1>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
            {status === 'checking'
              ? 'Verificando tu clave de acceso…'
              : 'Ingresa tu clave personal para acceder a la app. Cada clave funciona en un solo dispositivo.'}
          </p>
        </div>

        {status === 'checking' ? (
          <div className="mt-6 flex justify-center py-4">
            <Loader2 className="h-6 w-6 shrink-0 animate-spin text-[#7DD3FC]" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="aq-access-key"
                className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] text-slate-400"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
                <span>Clave de acceso</span>
              </label>
              <input
                id="aq-access-key"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck="false"
                placeholder="APEX-XXXX-XXXX"
                value={inputKey}
                onChange={(e) => {
                  setInputKey(e.target.value.toUpperCase())
                  if (error) setError('')
                }}
                className="font-mono-num w-full rounded-2xl border border-white/[0.12] bg-black/35 px-4 py-3 text-center text-[15px] font-bold tracking-[0.12em] text-white placeholder:text-slate-500 focus:border-[#38BDF8]/60 focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[11.5px] text-rose-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="gq-tap flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[13.5px] font-extrabold text-[#04131A] transition disabled:opacity-60"
              style={{ backgroundColor: 'var(--gq-accent)' }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span>Verificando…</span>
                </>
              ) : (
                <>
                  <span>Entrar</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </>
              )}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-[10.5px] text-slate-500">
          Acceso privado · Solo informativo (+18)
        </p>
      </div>
    </div>
  )
}
