import React, { useMemo, useState } from 'react'
import { AlertTriangle, Flame, Sparkles } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatPct, formatStakeAmount, getMinEvOdds, getTrafficLight } from '../../utils/format'

const SPORT_GROUPS = [
  {
    key: 'futbol',
    match: (d) => d.toLowerCase().includes('fút') || d.toLowerCase().includes('fut'),
    label: 'Fútbol · Europa',
    dot: 'bg-[#38BDF8]',
  },
  {
    key: 'nba',
    match: (d) => d.toLowerCase().includes('nba'),
    label: 'NBA · Estados Unidos',
    dot: 'bg-emerald-400',
  },
  {
    key: 'lvbp',
    match: (d) => {
      const s = d.toLowerCase()
      return s.includes('baseball') || s.includes('lvbp') || s.includes('mlb')
    },
    label: 'Baseball',
    dot: 'bg-amber-400',
  },
]

export function ParleySonadorTab({ sonador, sonadorCombinado, trampaIds, bankroll = 0, bankrollCurrency = 'USD', unitPct = 1, onSelectMatch }) {
  const [viewMode, setViewMode] = useState('estandar')
  const [modeExiting, setModeExiting] = useState(false)
  const [hasSwitchedMode, setHasSwitchedMode] = useState(false)
  const [comboSport, setComboSport] = useState('todos')

  const switchMode = (next) => {
    if (next === viewMode) return
    setHasSwitchedMode(true)
    setModeExiting(true)
    window.setTimeout(() => {
      setViewMode(next)
      setModeExiting(false)
    }, 110)
  }

  const units = Math.min(0.25, Number(sonador.unidades) || 0.25)

  const comboUnits = Math.min(0.15, Number(sonadorCombinado?.unidades) || 0.1)
  const stdStake = formatStakeAmount(units, bankroll, bankrollCurrency, unitPct)
  const comboStake = formatStakeAmount(comboUnits, bankroll, bankrollCurrency, unitPct)
  const comboSels = Array.isArray(sonadorCombinado?.selecciones)
    ? sonadorCombinado.selecciones
    : []

  const availableComboSports = useMemo(() => {
    const sports = new Set()
    for (const sel of comboSels) {
      const d = String(sel.deporte || '').toLowerCase()
      if (d.includes('fút') || d.includes('fut')) sports.add('futbol')
      else if (d.includes('nba')) sports.add('nba')
      else if (d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')) sports.add('lvbp')
    }
    const opts = [{ id: 'todos', label: 'Combinado' }]
    if (sports.has('futbol')) opts.push({ id: 'futbol', label: 'Fútbol' })
    if (sports.has('nba')) opts.push({ id: 'nba', label: 'NBA' })
    if (sports.has('lvbp')) opts.push({ id: 'lvbp', label: 'Baseball' })
    return opts
  }, [comboSels])

  const { filteredComboSels, comboProbConjunta, comboHasTrampa, comboByMatch, comboSportGroups } = useMemo(() => {
    const activeSport = availableComboSports.some((o) => o.id === comboSport)
      ? comboSport
      : 'todos'
    const filtered = comboSels.filter((sel) => {
      if (activeSport === 'todos') return true
      const d = String(sel.deporte || '').toLowerCase()
      if (activeSport === 'futbol') return d.includes('fút') || d.includes('fut')
      if (activeSport === 'nba') return d.includes('nba')
      if (activeSport === 'lvbp') return d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')
      return true
    })
    const product = filtered.reduce((acc, sel) => acc * (Number(sel.probabilidad) / 100), 1)
    const conflict = filtered.some((sel) => trampaIds.has(sel.partidoId))
    const byMatch = new Map()
    for (const sel of filtered) {
      if (!byMatch.has(sel.partidoId)) {
        byMatch.set(sel.partidoId, {
          partidoId: sel.partidoId,
          deporte: sel.deporte,
          liga: sel.liga,
          local: sel.local,
          visitante: sel.visitante,
          picks: [],
        })
      }
      byMatch.get(sel.partidoId).picks.push(sel)
    }
    const allMatches = Array.from(byMatch.values())
    const sportGroups = SPORT_GROUPS.map((g) => {
      const matches = allMatches.filter((m) => g.match(m.deporte || ''))
      const picks = matches.flatMap((m) => m.picks)
      const p = picks.length > 0 ? picks.reduce((acc, s) => acc * (Number(s.probabilidad) / 100), 1) * 100 : 0
      return { ...g, matches, legCount: picks.length, prob: p }
    }).filter((g) => g.matches.length > 0)
    return {
      filteredComboSels: filtered,
      comboProbConjunta: filtered.length > 0 ? product * 100 : 0,
      comboHasTrampa: conflict,
      comboByMatch: allMatches,
      comboSportGroups: sportGroups,
    }
  }, [comboSels, comboSport, availableComboSports, trampaIds])

  const { probConjunta, hasTrampaConflict, grouped } = useMemo(() => {
    const product = sonador.selecciones.reduce((acc, sel) => acc * (Number(sel.probabilidad) / 100), 1)
    const conflict = sonador.selecciones.some((sel) => trampaIds.has(sel.partidoId))

    const groups = SPORT_GROUPS.map((g) => ({
      ...g,
      items: sonador.selecciones.filter((s) => g.match(s.deporte || '')),
    })).filter((g) => g.items.length > 0)

    const knownKeys = new Set(groups.flatMap((g) => g.items.map((i) => `${i.partidoId}-${i.mercado}`)))
    const extras = sonador.selecciones.filter((s) => !knownKeys.has(`${s.partidoId}-${s.mercado}`))
    if (extras.length > 0) {
      groups.push({ key: 'otros', label: 'Otras selecciones', dot: 'bg-purple-400', items: extras })
    }

    return {
      probConjunta: sonador.selecciones.length > 0 ? product * 100 : 0,
      hasTrampaConflict: conflict,
      grouped: groups,
    }
  }, [sonador.selecciones, trampaIds])

  const isCombo = viewMode === 'sgp'

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      {/* Encabezado unificado y selector Estándar vs SGP */}
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            {isCombo ? (
              <>Combinado <span className="text-rose-400">SGP</span></>
            ) : (
              <span className="text-[#38BDF8]">Múltiple</span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {isCombo ? (
              <>
                {comboSels.length > 0 ? (
                  <>Prob. estimada: <strong className="font-mono-num text-rose-300">{formatPct(comboProbConjunta)}</strong> · correlacionado</>
                ) : (
                  'Pendiente del próximo ciclo'
                )}
              </>
            ) : (
              <>
                Prob. conjunta: <strong className="font-mono-num text-[#7DD3FC]">{formatPct(probConjunta)}</strong> · {sonador.selecciones.length} {sonador.selecciones.length === 1 ? 'pata' : 'patas'}
              </>
            )}
          </p>
        </div>

        <div className={`rounded-full border px-3.5 py-1.5 font-mono-num text-xs font-semibold whitespace-nowrap ${
          isCombo
            ? 'border-rose-400/35 bg-rose-500/12 text-rose-200'
            : 'gq-pill-glow text-white'
        }`}>
          {isCombo ? `${comboUnits.toFixed(2)} U` : `${units.toFixed(2)} U`}
        </div>
      </div>

      {/* Selector cápsula Apple Sports */}
      <div className="grid grid-cols-2 gap-2 sm:mx-auto sm:max-w-md">
        <button
          type="button"
          onClick={() => switchMode('estandar')}
          className={`gq-tap inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-extrabold transition-all ${
            !isCombo
              ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.16)]'
              : 'bg-white/[0.08] text-zinc-300 hover:bg-white/[0.14] hover:text-white'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Estándar</span>
          <span className={`font-mono-num text-[11px] font-bold ${!isCombo ? 'text-black/55' : 'text-zinc-500'}`}>
            {units.toFixed(2)} U
          </span>
        </button>
        <button
          type="button"
          onClick={() => switchMode('sgp')}
          className={`gq-tap inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-extrabold transition-all ${
            isCombo
              ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.16)]'
              : 'bg-white/[0.08] text-zinc-300 hover:bg-white/[0.14] hover:text-white'
          }`}
        >
          <Flame className="h-4 w-4" />
          <span>SGP</span>
          <span className={`font-mono-num text-[11px] font-bold ${isCombo ? 'text-black/55' : 'text-zinc-500'}`}>
            {comboUnits.toFixed(2)} U
          </span>
        </button>
      </div>

      {(isCombo ? comboStake : stdStake) && (
        <div className="flex justify-center">
          <span className="font-mono-num rounded-full border border-white/10 bg-white/[0.045] px-3 py-1 text-[10.5px] font-semibold text-slate-200 backdrop-blur-xl">
            Apuesta sugerida ({isCombo ? 'SGP' : 'Estándar'}):{' '}
            <span className="text-[#7DD3FC]">{isCombo ? comboStake : stdStake}</span>
          </span>
        </div>
      )}

      {/* Contenido con transición solo al alternar Estándar vs SGP (evita doble animación al entrar) */}
      <div className={modeExiting ? 'gq-fade-out space-y-3.5' : hasSwitchedMode ? 'gq-fade-up space-y-3.5' : 'space-y-3.5'}>
        {!isCombo ? (
          <>
            <div className="gq-dark-pill flex flex-wrap items-center justify-center gap-4 rounded-full px-4 py-2 text-[10.5px] font-medium text-slate-300">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" />Alta 70%+</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" />Media 55–69%</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-orange-400" />Valor 45–54%</span>
            </div>

            {hasTrampaConflict && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot;.
              </div>
            )}

            <div className="gq-stagger-fast space-y-3">
              {grouped.length === 0 ? (
                <div className="rounded-[22px] border border-white/[0.08] bg-white/[0.03] px-4 py-7 text-center">
                  <p className="text-[10.5px] font-extrabold uppercase leading-none tracking-[0.12em] text-slate-300">
                    Sin jugadas · Protección de banca
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-[11.5px] leading-relaxed text-zinc-400">
                    Ninguna selección cumplió hoy los filtros de valor esperado (+EV), bajas y riesgo para el Múltiple. Priorizamos proteger la banca antes que forzar jugadas.
                  </p>
                </div>
              ) : (
                grouped.map((group) => {
                  const groupProb =
                    group.items.length > 0
                      ? group.items.reduce((acc, s) => acc * (Number(s.probabilidad) / 100), 1) * 100
                      : 0
                  return (
                  <section key={group.key} className="gq-card gq-glass-purple overflow-hidden rounded-[22px]">
                    <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${group.dot || 'bg-purple-400'}`} />
                        <h3 className="text-[12.5px] font-bold tracking-tight text-white">{group.label}</h3>
                      </div>
                      <span className="gq-dark-pill font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-slate-300 whitespace-nowrap">
                        {group.items.length} {group.items.length === 1 ? 'pata' : 'patas'} · {formatPct(groupProb)}
                      </span>
                    </div>

                    <div className="gq-stagger-fast space-y-1 px-2 pb-2">
                      {group.items.map((sel, idx) => {
                        const light = getTrafficLight(sel.probabilidad)
                        const minEv = getMinEvOdds(sel.probabilidad)
                        return (
                          <button
                            key={`${sel.partidoId}-${idx}`}
                            type="button"
                            onClick={() => onSelectMatch?.(sel.partidoId)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className={`h-2 w-2 rounded-full shrink-0 ${light.dot}`} />
                              <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-semibold leading-snug text-white">{sel.mercado}</p>
                                <p className="truncate text-[11px] text-slate-400">{sel.local.nombre} vs {sel.visitante.nombre}</p>
                                {minEv && (
                                  <p className="font-mono-num text-[10px] font-semibold text-emerald-400/90">
                                    Mín. +EV <span className="font-bold">{minEv.label}</span>
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className={`shrink-0 font-mono-num text-[12.5px] font-bold ${light.text}`}>{sel.probabilidad}%</span>
                          </button>
                        )
                      })}
                    </div>
                  </section>
                  )
                })
              )}
            </div>
          </>
        ) : (
          <>
            {availableComboSports.length > 1 && (
              <div className="flex justify-center">
                <div className="inline-flex flex-nowrap rounded-full border border-white/10 bg-white/[0.04] p-0.5 backdrop-blur-xl">
                  {availableComboSports.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setComboSport(opt.id)}
                      className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        comboSport === opt.id
                          ? 'bg-rose-500/75 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {comboHasTrampa && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot;.
              </div>
            )}

            {comboSportGroups.length > 0 ? (
              <div className="gq-stagger-fast space-y-3">
                {comboSportGroups.map((sg) => (
                  <div key={sg.key} className="gq-card gq-glass-rose overflow-hidden rounded-[22px]">
                    <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-3.5 pb-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${sg.dot || 'bg-rose-400'}`} />
                        <span className="min-w-0 truncate text-[12.5px] font-bold text-white">
                          SGP · {sg.label}
                        </span>
                      </div>
                      <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-rose-200">
                        {sg.legCount} {sg.legCount === 1 ? 'pata' : 'patas'} · {formatPct(sg.prob)}
                      </span>
                    </div>

                    <div className="space-y-1 px-2 pb-2">
                      {sg.matches.map((group) => (
                        <button
                          key={group.partidoId}
                          type="button"
                          onClick={() => onSelectMatch?.(group.partidoId)}
                          className="flex w-full cursor-pointer flex-col gap-2 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-rose-500/8"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <MatchupBadges local={group.local} visitante={group.visitante} size="sm" />
                              <span className="truncate text-[13px] font-semibold text-white">
                                {group.local.nombre} vs {group.visitante.nombre}
                              </span>
                            </div>
                            <span className="shrink-0 whitespace-nowrap rounded-full border border-rose-400/25 bg-rose-500/12 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-rose-200">
                              {group.picks.length} {group.picks.length === 1 ? 'pata' : 'patas'}
                            </span>
                          </div>

                          <div className="space-y-1.5 pl-2 pr-0.5">
                            {group.picks.map((sel, i) => {
                              const light = getTrafficLight(sel.probabilidad)
                              const minEv = getMinEvOdds(sel.probabilidad)
                              return (
                                <div
                                  key={`${sel.partidoId}-${i}`}
                                  className="flex items-center justify-between gap-2 py-0.5 text-xs"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className={`h-2 w-2 shrink-0 rounded-full ${light.dot}`} />
                                    <span className="truncate font-semibold text-slate-100">{sel.mercado}</span>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5 font-mono-num">
                                    {minEv && (
                                      <span className="text-[10px] font-semibold text-emerald-400/90">
                                        ≥{minEv.decLabel}
                                      </span>
                                    )}
                                    <span className={`font-bold ${light.text}`}>{sel.probabilidad}%</span>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="gq-card rounded-[22px] px-4 py-6 text-center text-xs text-slate-300">
                Aún no hay boleto combinado SGP hoy. Se generará en el próximo ciclo automático.
              </div>
            )}

            <div className="flex items-start gap-2 rounded-2xl border border-amber-400/20 bg-amber-500/[0.07] px-3.5 py-2.5 text-[11px] text-amber-100/90 backdrop-blur-xl">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <p className="leading-snug">
                <strong className="text-amber-300">Alto riesgo:</strong> varias patas del mismo partido · Máx. <strong>{comboUnits.toFixed(2)} U</strong>.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
