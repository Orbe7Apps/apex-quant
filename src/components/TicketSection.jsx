import React, { useState } from 'react'
import { ShieldAlert, CircleMinus, ChevronRight, ChevronDown, Clock, Share2 } from 'lucide-react'
import { MatchupBadges } from './TeamBadge'
import { formatPct, formatStakeAmount, getMinEvOdds } from '../utils/format'
import { shareTicketAsImage } from '../utils/shareTicket'

const BLOCK_STYLES = {
  doble: {
    dot: 'bg-[#38BDF8]',
    accentText: 'text-[#7DD3FC]',
    probBg: 'bg-[#38BDF8]/12 border-[#38BDF8]/25 text-[#7DD3FC]',
    bar: 'from-[#0284C7] via-[#00C8FF] to-[#7DD3FC]',
  },
  comb1: {
    dot: 'bg-emerald-400',
    accentText: 'text-emerald-300',
    probBg: 'bg-emerald-400/12 border-emerald-400/25 text-emerald-300',
    bar: 'from-emerald-600 via-emerald-400 to-teal-300',
  },
  comb2: {
    dot: 'bg-amber-400',
    accentText: 'text-amber-300',
    probBg: 'bg-amber-400/12 border-amber-400/25 text-amber-300',
    bar: 'from-amber-600 via-amber-400 to-yellow-200',
  },
  trampa: {
    dot: 'bg-rose-400',
    accentText: 'text-rose-300',
    probBg: 'bg-rose-400/12 border-rose-400/25 text-rose-300',
    bar: 'from-rose-600 to-rose-400',
  },
}

function TicketCard({ ticket, variant, shortTitle, fecha, theme = 'dark', showNoteMobile = true, bankroll = 0, bankrollCurrency = 'USD', unitPct = 1, onSelectMatch, onToast }) {
  const [sharing, setSharing] = useState(false)
  const [shareMenuOpen, setShareMenuOpen] = useState(false)
  const [expandedNotes, setExpandedNotes] = useState(() => new Set())
  const style = BLOCK_STYLES[variant]
  const units = Number(ticket.unidades) || 0
  const stakeLabel = formatStakeAmount(units, bankroll, bankrollCurrency, unitPct)

  const toggleNote = (noteKey, e) => {
    e.stopPropagation()
    setExpandedNotes((prev) => {
      const next = new Set(prev)
      if (next.has(noteKey)) next.delete(noteKey)
      else next.add(noteKey)
      return next
    })
  }

  const handleShare = async (format = 'card') => {
    setShareMenuOpen(false)
    if (sharing || ticket.selecciones.length === 0) return
    setSharing(true)
    try {
      const res = await shareTicketAsImage({
        ticket,
        title: shortTitle || ticket.titulo,
        fecha,
        variant,
        theme,
        format,
        stakeLabel,
      })
      if (res?.ok && res.mode === 'download') {
        onToast?.(format === 'story' ? 'Story 9:16 descargada' : 'Tarjeta descargada')
      } else if (res?.ok && res.mode === 'share') {
        onToast?.(format === 'story' ? 'Story lista para compartir' : 'Lista para compartir')
      }
    } catch {
      onToast?.('No se pudo generar la tarjeta')
    } finally {
      setSharing(false)
    }
  }

  const glassTintClass = {
    doble: 'gq-glass-sky',
    comb1: 'gq-glass-emerald',
    comb2: 'gq-glass-amber',
    trampa: 'gq-glass-rose',
  }[variant] || ''

  return (
    <div className={`gq-card ${glassTintClass} relative overflow-hidden rounded-[26px]`}>
      <div className="relative z-10 flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />
          <h3 className="min-w-0 truncate text-[13.5px] font-extrabold tracking-tight text-white sm:text-base">
            {shortTitle || ticket.titulo}
          </h3>
        </div>
        <div className="relative flex shrink-0 items-center gap-1.5">
          {ticket.selecciones.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShareMenuOpen((v) => !v)}
                disabled={sharing}
                aria-label="Compartir boleto como imagen"
                aria-expanded={shareMenuOpen}
                title="Compartir como imagen"
                className={`gq-tap inline-flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-50 ${
                  shareMenuOpen
                    ? 'text-[#7DD3FC]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Share2 className="h-4 w-4" />
              </button>
              {shareMenuOpen && (
                <div className="absolute right-0 top-9 z-20 flex items-center gap-1 rounded-full border border-white/15 bg-[#0B1526]/95 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-xl">
                  <button
                    type="button"
                    onClick={() => handleShare('card')}
                    className="whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
                  >
                    Tarjeta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare('story')}
                    className="whitespace-nowrap rounded-full bg-[#00C8FF]/18 px-2.5 py-1 text-[10.5px] font-bold text-[#7DD3FC] ring-1 ring-[#38BDF8]/35 transition hover:bg-[#00C8FF]/28"
                  >
                    Story 9:16
                  </button>
                </div>
              )}
            </>
          )}
          <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-slate-200 sm:text-xs">
            {ticket.selecciones.length === 0 ? '0.00 U' : (
              <>
                {units.toFixed(2)} U
                {stakeLabel && <span className="text-[#7DD3FC]"> · {stakeLabel}</span>}
              </>
            )}
          </span>
        </div>
      </div>

      <div className="gq-stagger-fast space-y-1 px-2 pb-2 sm:px-3">
        {ticket.selecciones.length === 0 ? (
          <div className="mx-1 mb-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-5 text-center">
            <p className="inline-flex items-center justify-center gap-1.5 text-[10.5px] font-extrabold uppercase leading-none tracking-[0.12em] text-slate-300">
              <CircleMinus className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>Sin jugadas · Protección de banca</span>
            </p>
            <p className="mx-auto mt-2 max-w-md text-[11.5px] leading-relaxed text-slate-400">
              Ningún partido cumplió hoy los filtros de valor esperado (+EV), bajas y riesgo para este boleto. Priorizamos proteger la banca antes que forzar jugadas.
            </p>
          </div>
        ) : (
          ticket.selecciones.map((sel, idx) => {
            const noteKey = `${sel.partidoId}-${idx}`
            const noteOpen = expandedNotes.has(noteKey)
            const minEv = getMinEvOdds(sel.probabilidad)
            return (
              <div
                key={noteKey}
                role="button"
                tabIndex={0}
                onClick={() => onSelectMatch?.(sel.partidoId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectMatch?.(sel.partidoId)
                  }
                }}
                className="gq-ticket-row flex w-full cursor-pointer flex-col gap-2 rounded-2xl px-2.5 py-3 text-left transition hover:bg-white/6 active:scale-[0.99] sm:px-3 sm:py-3.5"
              >
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <MatchupBadges local={sel.local} visitante={sel.visitante} size="md" />
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-bold leading-snug tracking-tight text-white sm:text-[16.5px]">
                        {sel.mercado}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                        {sel.local.nombre} vs {sel.visitante.nombre}
                      </p>
                      {minEv && (
                        <p className="mt-0.5 font-mono-num text-[10.5px] font-semibold text-emerald-400/90">
                          Cuota mín. +EV <span className="font-bold">{minEv.label}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`font-mono-num rounded-2xl border px-3.5 py-2 text-[15px] font-black leading-none sm:text-[16px] ${style.probBg}`}
                    >
                      {sel.probabilidad}%
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </div>
                </div>

                {sel.nota && showNoteMobile && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={(e) => toggleNote(noteKey, e)}
                      aria-expanded={noteOpen}
                      className="gq-tap inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/14 hover:text-white"
                    >
                      <span>{noteOpen ? 'Ocultar' : 'Nota'}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 ${noteOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                )}

                {sel.nota && (
                  <div className="gq-collapse" data-open={noteOpen ? 'true' : 'false'}>
                    <div className="gq-collapse-inner">
                      <p className="gq-row rounded-xl px-3 py-2 text-[11.5px] leading-relaxed text-slate-200/90">
                        {sel.nota}
                      </p>
                    </div>
                  </div>
                )}

                <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={`gq-bar-grow h-full rounded-full bg-gradient-to-r ${style.bar}`}
                    style={{ width: `${Math.max(0, Math.min(100, Number(sel.probabilidad) || 0))}%` }}
                  />
                </div>
              </div>
            )
          })
        )}
      </div>

      {ticket.selecciones.length > 0 && (
        <div className="relative flex items-center justify-between gap-2 border-t border-dashed border-white/[0.14] bg-black/25 px-4 py-3 text-[11px] text-slate-400 sm:px-5">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -left-2 -top-2 h-4 w-4 rounded-full ring-1 ${
              theme === 'light' ? 'bg-[#EDF2F7] ring-slate-900/[0.08]' : 'bg-[#0C1017] ring-white/[0.10]'
            }`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -right-2 -top-2 h-4 w-4 rounded-full ring-1 ${
              theme === 'light' ? 'bg-[#EDF2F7] ring-slate-900/[0.08]' : 'bg-[#0C1017] ring-white/[0.10]'
            }`}
          />
          <span className="truncate font-medium tracking-wide text-slate-300/80">Toca un partido para análisis</span>
          {(() => {
            const jointEv = ticket.selecciones.length >= 2 ? getMinEvOdds(ticket.probConjunta) : null
            return (
              <span className={`shrink-0 whitespace-nowrap rounded-full bg-white/[0.06] px-2.5 py-1 font-mono-num text-[11px] font-extrabold ${style.accentText}`}>
                Conjunta {formatPct(ticket.probConjunta)}
                {jointEv && <span className="ml-1.5 text-emerald-400/90">· {jointEv.decLabel}+</span>}
              </span>
            )
          })()}
        </div>
      )}
    </div>
  )
}

export function SportTicketsView({ title, shortSport, subtitle, icon, data, fecha, theme = 'dark', showNoteMobile = true, bankroll = 0, bankrollCurrency = 'USD', unitPct = 1, onSelectMatch, onToast }) {
  const totalU =
    (Number(data.dobleSegura.unidades) || 0) +
    (Number(data.combinada1.unidades) || 0) +
    (Number(data.combinada2.unidades) || 0)
  const totalStakeLabel = formatStakeAmount(totalU, bankroll, bankrollCurrency, unitPct)

  const totalPicks =
    data.dobleSegura.selecciones.length +
    data.combinada1.selecciones.length +
    data.combinada2.selecciones.length
  const [showDescartados, setShowDescartados] = useState(false)
  const totalTrampas = data.trampa.length
  const descartados = Array.isArray(data.descartados) ? data.descartados : []

  const isPending = data?.estadoAnalisis === 'pendiente-6pm' || data?.estadoAnalisis === 'pendiente-930pm'
  const isPartialEarly = data?.estadoAnalisis === 'parcial-temprano' || data?.estadoAnalisis === 'parcial-tardio'

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            <span className="text-lg sm:text-xl">{icon}</span>
            <span className="truncate">{title}</span>
          </h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="gq-pill-glow shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap sm:px-3.5 sm:text-[11.5px]">
          <span className="font-mono-num text-[#7DD3FC]">
            {totalU.toFixed(2)} U
            {totalStakeLabel && <span className="text-white/90"> · {totalStakeLabel}</span>}
          </span>
        </div>
      </div>

      {isPending && (
        <section className="gq-card rounded-[22px] border border-amber-400/30 bg-amber-500/[0.06] px-5 py-10 text-center">
          <Clock className="mx-auto mb-3 h-7 w-7 text-amber-400" />
          <h3 className="text-base font-bold text-white">
            Jornada NBA pendiente
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-amber-100/85">
            {data.mensajePendiente || 'Cada partido NBA se analiza 30–45 min antes de su hora de inicio.'}
          </p>
        </section>
      )}

      {isPartialEarly && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-[11.5px] text-amber-100/90 backdrop-blur-xl">
          <Clock className="h-4 w-4 shrink-0 text-amber-300" />
          <p className="min-w-0 leading-snug">
            {data.mensajePendiente || 'Los demás partidos NBA se analizarán 30–45 min antes de empezar.'}
          </p>
        </div>
      )}

      {!isPending && (
        <>
      {/* Línea editorial limpia centrada sin caja */}
      <div className="flex items-center justify-center gap-4 px-0.5 text-[12px] font-medium text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
          <strong className="font-mono-num text-white">{totalPicks}</strong> {totalPicks === 1 ? 'jugada' : 'jugadas'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
          <strong className="font-mono-num text-rose-300">{totalTrampas}</strong> {totalTrampas === 1 ? 'trampa' : 'trampas'}
        </span>
      </div>

      <div className="gq-stagger-fast space-y-4">
        {(() => {
          const allDefs = [
            {
              key: 'doble',
              ticket: data.dobleSegura,
              shortTitle: `Principal · ${shortSport || title}`,
              variant: 'doble',
            },
            {
              key: 'comb1',
              ticket: data.combinada1,
              shortTitle: 'Conservadora · Alta Prob.',
              variant: 'comb1',
            },
            {
              key: 'comb2',
              ticket: data.combinada2,
              shortTitle: 'Agresiva · Mejor Pago',
              variant: 'comb2',
            },
          ]

          const tandaOrder = (label) => {
            const s = String(label || '').toLowerCase()
            if (s.includes('6:30') || s.includes('7:00') || s.includes('7:30') || s.includes('principal') || s.includes('tempran')) return 1
            if (s.includes('9:30') || s.includes('costa oeste') || s.includes('tard')) return 2
            if (s.includes('10:30') || s.includes('vigilante')) return 3
            return 4
          }

          const uniqueTandas = Array.from(
            new Set(
              allDefs.flatMap((d) =>
                (d.ticket?.selecciones || []).map((s) => s?.tanda).filter(Boolean),
              ),
            ),
          ).sort((a, b) => tandaOrder(a) - tandaOrder(b) || a.localeCompare(b))

          // Si solo hay una tanda (o no hay etiquetas), renderizado clásico sin cambios
          if (uniqueTandas.length < 2) {
            return allDefs.map((d) => (
              <TicketCard
                key={d.key}
                ticket={d.ticket}
                shortTitle={d.shortTitle}
                fecha={fecha}
                theme={theme}
                variant={d.variant}
                showNoteMobile={showNoteMobile}
                bankroll={bankroll}
                bankrollCurrency={bankrollCurrency}
                unitPct={unitPct}
                onSelectMatch={onSelectMatch}
                onToast={onToast}
              />
            ))
          }

          // Múltiples corridas: bloques independientes por tanda con divisor editorial limpio
          return uniqueTandas.map((tandaLabel, tIdx) => {
            const groupDefs = allDefs
              .map((d) => {
                const filtered = (d.ticket?.selecciones || []).filter(
                  (s) => (s?.tanda || uniqueTandas[0]) === tandaLabel,
                )
                return { ...d, ticket: { ...d.ticket, selecciones: filtered } }
              })
              .filter((d) => d.ticket.selecciones.length > 0)

            const groupPicks = groupDefs.reduce((acc, d) => acc + d.ticket.selecciones.length, 0)
            if (groupPicks === 0) return null

            return (
              <div key={tandaLabel} className={tIdx > 0 ? 'space-y-3.5 pt-2' : 'space-y-3.5'}>
                <div className="flex items-center justify-between gap-2.5 px-0.5">
                  <span className="inline-flex h-[26px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.06] px-2.5 text-[10px] font-bold uppercase leading-none tracking-[0.06em] text-slate-200 backdrop-blur-md">
                    <Clock className="h-3 w-3 shrink-0 text-[#7DD3FC]" />
                    <span className="inline-block translate-y-[0.5px]">
                      Análisis {String(tandaLabel).replace(/\s*VET/gi, '').trim()}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center font-mono-num text-[10.5px] font-semibold leading-none text-slate-400">
                    {groupPicks} {groupPicks === 1 ? 'jugada' : 'jugadas'}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {groupDefs.map((d) => (
                    <TicketCard
                      key={`${tandaLabel}-${d.key}`}
                      ticket={d.ticket}
                      shortTitle={d.shortTitle}
                      fecha={fecha}
                      theme={theme}
                      variant={d.variant}
                      showNoteMobile={showNoteMobile}
                      bankroll={bankroll}
                      bankrollCurrency={bankrollCurrency}
                      unitPct={unitPct}
                      onSelectMatch={onSelectMatch}
                      onToast={onToast}
                    />
                  ))}
                </div>
              </div>
            )
          })
        })()}

        <div className="gq-card gq-glass-rose overflow-hidden rounded-[22px]">
          <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${BLOCK_STYLES.trampa.dot}`} />
              <h3 className="flex min-w-0 items-center gap-1.5 truncate text-[13px] font-bold leading-none tracking-tight text-rose-100 sm:text-base">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span className="truncate">No Tocar · Trampa</span>
              </h3>
            </div>
            <span className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-rose-400/25 bg-rose-500/12 px-2.5 py-1 font-mono-num text-[10.5px] font-semibold leading-none text-rose-200">
              0.00 U
            </span>
          </div>

          <div className="space-y-1 px-2 pb-2 sm:px-3">
            {data.trampa.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-slate-400">
                No hay partidos marcados como trampa hoy.
              </p>
            ) : (
              data.trampa.map((item, idx) => (
                <button
                  key={`${item.partidoId}-${idx}`}
                  type="button"
                  onClick={() => onSelectMatch?.(item.partidoId)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-3 text-left transition hover:bg-rose-500/10 sm:px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MatchupBadges local={item.local} visitante={item.visitante} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-white">
                        {item.local.nombre} vs {item.visitante.nombre}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-rose-200/75">
                        {item.motivo}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-rose-300/60" />
                </button>
              ))
            )}
          </div>
        </div>

        {descartados.length > 0 && (
          <div className="gq-card overflow-hidden rounded-[22px]">
            <button
              type="button"
              onClick={() => setShowDescartados((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left transition hover:bg-white/[0.03] sm:px-5"
              aria-expanded={showDescartados}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-400" />
                <h3 className="flex min-w-0 items-center gap-1.5 truncate text-[13px] font-bold tracking-tight text-slate-200 sm:text-base">
                  <CircleMinus className="h-4 w-4 shrink-0 text-slate-400" />
                  Partidos Descartados
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold text-slate-300">
                  {descartados.length}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${showDescartados ? 'rotate-180' : ''}`}
                />
              </div>
            </button>

            {showDescartados && (
              <div className="space-y-1 border-t border-white/[0.06] px-2 py-2 sm:px-3">
                {descartados.map((item, idx) => (
                  <button
                    key={`${item.partidoId}-${idx}`}
                    type="button"
                    onClick={() => onSelectMatch?.(item.partidoId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-3 text-left transition hover:bg-white/[0.05] sm:px-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <MatchupBadges local={item.local} visitante={item.visitante} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {item.local.nombre} vs {item.visitante.nombre}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
                          {item.motivo}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  )
}
