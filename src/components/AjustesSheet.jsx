import React, { useEffect, useState } from 'react'
import { X, Palette, Type, Sparkles, Sliders, RotateCcw, RefreshCw, Check, Sun, Moon, Globe, ChevronDown, Wallet } from 'lucide-react'
import { LEAGUE_GROUPS, DEFAULT_ENABLED_LEAGUES } from '../utils/leagues'
import { formatStakeAmount } from '../utils/format'
import { LeagueBadge } from './LeagueBadge'
import { useBodyScrollLock } from '../utils/useBodyScrollLock'

const ACCENT_OPTIONS = [
  { id: 'cyan', label: 'Cian', swatch: '#00C8FF' },
  { id: 'emerald', label: 'Verde', swatch: '#10B981' },
  { id: 'violet', label: 'Violeta', swatch: '#8B5CF6' },
  { id: 'amber', label: 'Ámbar', swatch: '#F59E0B' },
  { id: 'red', label: 'Rojo', swatch: '#EF4444' },
]

const NUMFONT_OPTIONS = [
  { id: 'outfit', label: 'Outfit', family: "'Outfit', sans-serif", desc: 'Moderna' },
  { id: 'jakarta', label: 'Jakarta', family: "'Plus Jakarta Sans', sans-serif", desc: 'Suave' },
  { id: 'inter', label: 'Inter', family: "'Inter', sans-serif", desc: 'Neutra' },
  { id: 'mono', label: 'Mono', family: "'JetBrains Mono', monospace", desc: 'Técnica' },
]

const MOTION_OPTIONS = [
  { id: 'suave', label: 'Suaves' },
  { id: 'rapida', label: 'Rápidas' },
  { id: 'reducida', label: 'Reducidas' },
]

const DENSITY_OPTIONS = [
  { id: 'comoda', label: 'Cómoda' },
  { id: 'compacta', label: 'Compacta' },
]

export function AjustesSheet({
  open,
  onClose,
  prefs,
  onPrefsChange,
  onResetPrefs,
  onReplayTour,
}) {
  const [closing, setClosing] = useState(false)
  const [openGroup, setOpenGroup] = useState(null)
  useBodyScrollLock(open)

  const enabledLeagues = Array.isArray(prefs.enabledLeagues) ? prefs.enabledLeagues : DEFAULT_ENABLED_LEAGUES

  const toggleLeague = (name) => {
    const exists = enabledLeagues.includes(name)
    const next = exists
      ? enabledLeagues.filter((l) => l !== name)
      : [...enabledLeagues, name]
    onPrefsChange({ enabledLeagues: next })
  }

  const toggleGroupAll = (group) => {
    const names = group.leagues.map((l) => l.name)
    const allOn = names.every((n) => enabledLeagues.includes(n))
    const next = allOn
      ? enabledLeagues.filter((l) => !names.includes(l))
      : Array.from(new Set([...enabledLeagues, ...names]))
    onPrefsChange({ enabledLeagues: next })
  }

  const closeMs = prefs.motion === 'reducida' ? 20 : prefs.motion === 'rapida' ? 220 : 410

  const handleClose = () => {
    if (closing) return
    setClosing(true)
    window.setTimeout(() => {
      setClosing(false)
      onClose()
    }, closeMs)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  const hardReload = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('v', String(Date.now()))
    window.location.href = url.toString()
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center overscroll-none bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4 ${
        closing ? 'gq-backdrop-out' : 'gq-backdrop-in'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes y apariencia"
    >
      <div
        className={`gq-scrollbar relative max-h-[86vh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-[30px] bg-[#09090B] shadow-[0_-20px_60px_rgba(0,0,0,0.85)] sm:rounded-[28px] ${
          closing ? 'gq-modal-out' : 'gq-modal-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Obsidian limpia */}
        <div className="sticky top-0 z-10 bg-[#09090B]/92 px-5 pt-3 pb-3 backdrop-blur-xl">
          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/18 sm:hidden" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-white">
                <Sliders className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[16px] font-bold tracking-tight text-white">Ajustes</h2>
                <p className="text-[11px] text-zinc-500">Apariencia, banca y ligas</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="gq-tap flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-zinc-300 transition hover:bg-white/[0.14] hover:text-white"
              aria-label="Cerrar ajustes"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-6 px-5 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          {/* Apariencia Oscuro / Claro */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              {prefs.theme === 'light' ? (
                <Sun className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              ) : (
                <Moon className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              )}
              <span>Apariencia</span>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1">
              {[
                { id: 'dark', label: 'Oscuro', icon: Moon },
                { id: 'light', label: 'Claro', icon: Sun },
              ].map((opt) => {
                const Icon = opt.icon
                const active = (prefs.theme || 'dark') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ theme: opt.id })}
                    className={`gq-tap inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] font-bold transition-all ${
                      active
                        ? 'bg-white text-black shadow-[0_4px_14px_rgba(255,255,255,0.14)]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Mi Banca (1 U = 1%) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                <Wallet className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Mi Banca</span>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-zinc-400">
                {formatStakeAmount(1, prefs.bankroll, prefs.bankrollCurrency)
                  ? `1 U = ${formatStakeAmount(1, prefs.bankroll, prefs.bankrollCurrency)}`
                  : '1 U = 1% (opcional)'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={Number(prefs.bankroll) > 0 ? prefs.bankroll : ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0)
                  onPrefsChange({ bankroll: val })
                }}
                placeholder="Ej: 100"
                aria-label="Monto total de tu banca"
                className="font-mono-num min-w-0 flex-1 rounded-full bg-white/[0.06] px-4 py-2.5 text-[13px] font-semibold text-white placeholder-zinc-500 outline-none transition focus:bg-white/[0.10]"
              />
              <div className="inline-flex shrink-0 rounded-full bg-white/[0.06] p-1">
                {[
                  { id: 'USD', label: 'USD' },
                  { id: 'Bs', label: 'Bs' },
                ].map((cur) => {
                  const active = (prefs.bankrollCurrency || 'USD') === cur.id
                  return (
                    <button
                      key={cur.id}
                      type="button"
                      onClick={() => onPrefsChange({ bankrollCurrency: cur.id })}
                      className={`gq-tap rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
                        active ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cur.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Ligas y competiciones */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                <Globe className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Ligas y competiciones</span>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-zinc-500">
                {enabledLeagues.length} activas
              </span>
            </div>
            <p className="text-[11px] leading-snug text-zinc-500">
              Filtra qué competiciones aparecen en Cartelera, Live y Boletos.
            </p>
            <div className="space-y-1.5">
              {LEAGUE_GROUPS.map((group) => {
                const names = group.leagues.map((l) => l.name)
                const activeCount = names.filter((n) => enabledLeagues.includes(n)).length
                const allOn = activeCount === names.length
                const isOpen = openGroup === group.id
                return (
                  <div key={group.id} className="overflow-hidden rounded-2xl bg-white/[0.04]">
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setOpenGroup(isOpen ? null : group.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="truncate text-[12.5px] font-bold text-white">{group.label}</span>
                        <span className="font-mono-num shrink-0 text-[10.5px] text-zinc-500">
                          {activeCount}/{names.length}
                        </span>
                        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleGroupAll(group)}
                        className={`gq-tap shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                          allOn ? '' : 'bg-white/[0.06] text-zinc-400'
                        }`}
                        style={
                          allOn
                            ? {
                                backgroundColor: 'rgba(var(--gq-accent-rgb), 0.16)',
                                color: 'var(--gq-accent-light)',
                              }
                            : undefined
                        }
                      >
                        {allOn ? 'Todas' : activeCount > 0 ? 'Algunas' : 'Ninguna'}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="flex flex-wrap gap-1.5 px-3.5 pb-3 pt-0.5">
                        {group.leagues.map((lg) => {
                          const on = enabledLeagues.includes(lg.name)
                          return (
                            <button
                              key={lg.slug}
                              type="button"
                              onClick={() => toggleLeague(lg.name)}
                              className={`gq-tap inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                                on ? 'text-white' : 'bg-white/[0.04] text-zinc-500 hover:text-zinc-300'
                              }`}
                              style={
                                on
                                  ? {
                                      backgroundColor: 'rgba(var(--gq-accent-rgb), 0.18)',
                                      color: 'var(--gq-accent-light)',
                                    }
                                  : undefined
                              }
                            >
                              <LeagueBadge liga={lg.name} size="sm" />
                              <span>{lg.name}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* Color principal */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <Palette className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              <span>Color principal</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = prefs.accent === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ accent: opt.id })}
                    className={`gq-tap flex flex-col items-center gap-1.5 rounded-2xl py-2.5 text-[10.5px] font-semibold transition ${
                      active
                        ? 'bg-white/[0.08] text-white'
                        : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full transition-transform"
                      style={{
                        backgroundColor: opt.swatch,
                        transform: active ? 'scale(1.06)' : 'scale(1)',
                      }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-black" strokeWidth={3} />}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Tipografía de números */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <Type className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              <span>Tipografía de números</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NUMFONT_OPTIONS.map((opt) => {
                const active = prefs.numFont === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ numFont: opt.id })}
                    className={`gq-tap flex flex-col items-start rounded-2xl px-3.5 py-3 text-left transition ${
                      active
                        ? 'bg-white/[0.10] text-white'
                        : 'bg-white/[0.04] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-[11.5px] font-bold">{opt.label}</span>
                      <span className="text-[9.5px] text-zinc-500">{opt.desc}</span>
                    </div>
                    <span
                      className="mt-1.5 text-[15px] font-bold tracking-tight"
                      style={{
                        fontFamily: opt.family,
                        fontVariantNumeric: 'tabular-nums',
                        color: active ? 'var(--gq-accent-light)' : 'inherit',
                      }}
                    >
                      14.500 · 82%
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Experiencia */}
          <section className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Animaciones</span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.06] p-1">
                {MOTION_OPTIONS.map((opt) => {
                  const active = prefs.motion === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onPrefsChange({ motion: opt.id })}
                      className={`gq-tap rounded-full py-1.5 text-[11.5px] font-bold transition-all ${
                        active ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Densidad de vista
              </p>
              <div className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = prefs.density === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onPrefsChange({ density: opt.id })}
                      className={`gq-tap rounded-full py-1.5 text-[11.5px] font-bold transition-all ${
                        active ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-[13px] font-bold text-white">Nota corta en móvil</p>
                <p className="text-[11px] text-zinc-500">Muestra 1 línea del análisis en cada jugada</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showNoteMobile}
                onClick={() => onPrefsChange({ showNoteMobile: !prefs.showNoteMobile })}
                className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: prefs.showNoteMobile
                    ? 'rgba(var(--gq-accent-rgb), 0.85)'
                    : 'rgba(255, 255, 255, 0.14)',
                }}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    prefs.showNoteMobile ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Mantenimiento */}
          <div className="space-y-2 pt-1">
            {onReplayTour && (
              <button
                type="button"
                onClick={() => {
                  handleClose()
                  window.setTimeout(() => onReplayTour(), closeMs + 40)
                }}
                className="gq-tap inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white/[0.08] py-3 text-[12.5px] font-bold text-white transition hover:bg-white/[0.14]"
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                Ver guía paso a paso
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onResetPrefs}
                className="gq-tap inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.05] py-2.5 text-[12px] font-semibold text-zinc-400 transition hover:bg-white/[0.09] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restablecer
              </button>
              <button
                type="button"
                onClick={hardReload}
                className="gq-tap inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.05] py-2.5 text-[12px] font-semibold text-zinc-400 transition hover:bg-white/[0.09] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Limpiar caché
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
