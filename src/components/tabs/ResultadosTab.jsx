import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
  Check,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  CalendarDays,
  Loader2,
  Info,
  ChevronDown,
  Share2,
} from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatStakeAmount, computeActiveStreaks } from '../../utils/format'
import { normalizeSearchText, buildMatchSearchIndex } from '../../utils/teamSearch'
import { shareDailyResultsAsImage } from '../../utils/shareTicket'

const SCOREBOARD_FEEDS = [
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ned.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.sudamericana/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa.conf/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.fa/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.league_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.charity/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.coppa_italia/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.dfb_pokal/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.coupe_de_france/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.taca.portugal/scoreboard' },
  { deporte: 'nba', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function evaluateSelection(sel, scoreInfo) {
  if (!scoreInfo) return { status: 'pending', label: 'Sin marcador' }
  if (scoreInfo.state === 'pre') return { status: 'pending', label: 'Por jugar' }
  if (scoreInfo.state === 'in') return { status: 'live', label: 'En curso' }

  const h = Number(scoreInfo.scoreLocal)
  const a = Number(scoreInfo.scoreVisitante)
  if (!Number.isFinite(h) || !Number.isFinite(a)) {
    return { status: 'pending', label: 'Por confirmar' }
  }

  const normText = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const m = normText(sel.mercado)
  const localName = normText(sel.local?.nombre)
  const visitName = normText(sel.visitante?.nombre)
  const localShort = normText(sel.local?.corto)
  const visitShort = normText(sel.visitante?.corto)
  const total = h + a

  const isFirstHalf = m.includes('1h') || m.includes('1ra mitad') || m.includes('primera mitad')
  const h1 = scoreInfo.firstHalfLocal
  const a1 = scoreInfo.firstHalfVisitante
  const has1H = Number.isFinite(h1) && Number.isFinite(a1)

  const ALIAS_GROUPS = [
    ['man utd', 'manchester united', 'manchester utd'],
    ['man city', 'manchester city'],
    ['nottm forest', 'nottingham forest', 'nottm', 'nottingham'],
    ['wolves', 'wolverhampton'],
    ['spurs', 'tottenham', 'tottenham hotspur'],
    ['c palace', 'crystal palace'],
    ['west ham', 'west ham united'],
    ['brighton', 'brighton & hove albion', 'brighton and hove'],
    ['newcastle', 'newcastle united'],
    ['atletico', 'atletico madrid', 'atl madrid'],
    ['psg', 'paris saint-germain', 'paris saint germain', 'paris sg'],
    ['barca', 'barcelona', 'fc barcelona'],
    ['inter', 'inter milan', 'internazionale'],
    ['ac milan', 'milan'],
  ]

  const expandAliases = (name) => {
    const out = name ? [name] : []
    for (const grp of ALIAS_GROUPS) {
      if (name && grp.some((a) => name.includes(a) || a.includes(name))) {
        for (const a of grp) if (!out.includes(a)) out.push(a)
      }
    }
    return out
  }

  const matchesIn = (haystack, full, short) => {
    if (!haystack) return false
    const aliases = expandAliases(full)
    if (aliases.some((a) => a.length >= 3 && haystack.includes(a))) return true
    if (full) {
      const tokens = full.split(/\s+/).filter((t) => t.length >= 4)
      if (tokens.some((t) => haystack.includes(t))) return true
    }
    if (short) {
      const esc = short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (new RegExp(`\\b${esc}\\b`, 'i').test(haystack)) return true
      if (short.length === 3 && (short.endsWith('s') || short.endsWith('w') || short.endsWith('k') || short.endsWith('p'))) {
        const two = short.slice(0, 2)
        if (new RegExp(`\\b${two}\\b`, 'i').test(haystack)) return true
      }
    }
    return false
  }
  let hasLocal = matchesIn(m, localName, localShort)
  let hasVisit = matchesIn(m, visitName, visitShort)

  // BTTS / Ambos anotan
  if (m.includes('btts') || m.includes('ambos anotan')) {
    return h > 0 && a > 0
      ? { status: 'win', label: 'Se dio' }
      : { status: 'loss', label: 'No se dio' }
  }

  // Más de / Over X.5
  const overMatch = m.match(/(?:mas de|over|\+)\s*(\d+(?:\.\d+)?)/)
  const underMatch = m.match(/(?:menos de|under)\s*(\d+(?:\.\d+)?)/)

  const isMl = m.includes('ml') || m.includes('moneyline') || m.includes('gana') || m.includes('a ganar') || m.includes('victoria')
  const hasProseDc = /o\s+empate|empate\s+o|gana\s+o\s+empata|empata\s+o\s+gana/.test(m)
  const isPureTotal =
    (overMatch || underMatch) &&
    !isMl &&
    !hasProseDc &&
    !m.includes('1x') &&
    !m.includes('x2') &&
    !m.includes('dnb') &&
    !m.includes('empate no acci') &&
    !m.includes('corner') &&
    !m.includes('tarjeta')

  // Totales puros Over / Under (evaluar ANTES del respaldo de nota/edge para no contaminar hasLocal/hasVisit)
  if (isPureTotal && !hasLocal && !hasVisit) {
    if (overMatch) {
      const line = Number(overMatch[1])
      if (line >= 150 && scoreInfo.deporte === 'nba') {
        return total > line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
      }
      if (line < 10 && scoreInfo.deporte === 'futbol') {
        return total > line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
      }
    }
    if (underMatch) {
      const line = Number(underMatch[1])
      if (line >= 150 && scoreInfo.deporte === 'nba') {
        return total < line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
      }
      if (line < 10 && scoreInfo.deporte === 'futbol') {
        return total < line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
      }
    }
  }

  // Respaldo nota/edge solo cuando mercado necesita lado de equipo (ej. "1H Spread -5.5")
  if (!hasLocal && !hasVisit && !isPureTotal) {
    const extra = normText(`${sel.nota || ''} ${sel.edge || ''}`)
    const firstPos = (haystack, full, short) => {
      let best = Infinity
      for (const alias of expandAliases(full)) {
        if (alias.length >= 3) {
          const i = haystack.indexOf(alias)
          if (i !== -1 && i < best) best = i
        }
      }
      if (full) {
        for (const t of full.split(/\s+/).filter((x) => x.length >= 4)) {
          const i = haystack.indexOf(t)
          if (i !== -1 && i < best) best = i
        }
      }
      if (short) {
        const esc = short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const mShort = haystack.match(new RegExp(`\\b${esc}\\b`, 'i'))
        if (mShort && mShort.index < best) best = mShort.index
      }
      return best
    }
    const pL = firstPos(extra, localName, localShort)
    const pV = firstPos(extra, visitName, visitShort)
    if (pL < Infinity && pL < pV) hasLocal = true
    else if (pV < Infinity && pV < pL) hasVisit = true
  }

  // Combinada "Gana + Más de 1.5 goles"
  if (isMl && (m.includes('mas de') || m.includes('over')) && overMatch) {
    const line = Number(overMatch[1])
    const sideWin = hasVisit && !hasLocal ? a > h : h > a
    return sideWin && total > line
      ? { status: 'win', label: 'Se dio' }
      : { status: 'loss', label: 'No se dio' }
  }

  // Doble oportunidad 1X / X2 (incluye "o empate", "gana o empata", "empata o gana")
  if (m.includes('1x') || (hasProseDc && hasLocal && !hasVisit)) {
    const ok = h >= a
    if ((m.includes('mas de') || m.includes('over')) && overMatch) {
      return ok && total > Number(overMatch[1])
        ? { status: 'win', label: 'Se dio' }
        : { status: 'loss', label: 'No se dio' }
    }
    return ok ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }
  if (m.includes('x2') || (hasProseDc && hasVisit && !hasLocal)) {
    const ok = a >= h
    if ((m.includes('mas de') || m.includes('over')) && overMatch) {
      return ok && total > Number(overMatch[1])
        ? { status: 'win', label: 'Se dio' }
        : { status: 'loss', label: 'No se dio' }
    }
    return ok ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }

  // DNB (Empate No Acción)
  if (m.includes('dnb') || m.includes('empate no acci')) {
    if (h === a) return { status: 'push', label: 'Reembolso' }
    const sideWin = hasVisit && !hasLocal ? a > h : h > a
    return sideWin ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }

  // Spread / Hándicap (ej. "San Antonio Spurs -1.5 (1H)", "1H Spread -5.5", "OKC -12.5")
  const mNoOdds = m.replace(/\([+-]\d{3,4}\)/g, '')
  const spreadMatch = mNoOdds.match(/([+-]\d+(?:\.\d+)?)/)
  if (spreadMatch && (hasLocal || hasVisit) && !m.includes('más de') && !m.includes('mas de') && !m.includes('menos de')) {
    const line = Number(spreadMatch[1])
    if (Number.isFinite(line) && Math.abs(line) < 60) {
      if (isFirstHalf) {
        if (!has1H) return { status: 'manual', label: `Final ${h}-${a} (sin 1H)` }
        const pickIsAway = hasVisit && !hasLocal
        const margin = (pickIsAway ? a1 - h1 : h1 - a1) + line
        if (margin > 0) return { status: 'win', label: 'Se dio' }
        if (margin < 0) return { status: 'loss', label: 'No se dio' }
        return { status: 'push', label: 'Reembolso' }
      }
      const pickIsAway = hasVisit && !hasLocal
      const margin = (pickIsAway ? a - h : h - a) + line
      if (margin > 0) return { status: 'win', label: 'Se dio' }
      if (margin < 0) return { status: 'loss', label: 'No se dio' }
      return { status: 'push', label: 'Reembolso' }
    }
  }

  // ML / Moneyline / Gana directo (1H o partido completo)
  if (isFirstHalf && isMl) {
    if (!has1H) return { status: 'manual', label: `Final ${h}-${a} (sin 1H)` }
    const pickIsAway = hasVisit && !hasLocal
    const diff = pickIsAway ? a1 - h1 : h1 - a1
    if (diff > 0) return { status: 'win', label: 'Se dio' }
    if (diff < 0) return { status: 'loss', label: 'No se dio' }
    return { status: 'push', label: 'Reembolso' }
  }

  if (isFirstHalf) {
    return has1H
      ? { status: 'manual', label: `1H ${h1}-${a1} · Final ${h}-${a}` }
      : { status: 'manual', label: `Final ${h}-${a} (revisar 1H)` }
  }

  if (isMl) {
    const sideWin = hasVisit && !hasLocal ? a > h : hasLocal ? h > a : null
    if (sideWin !== null) {
      return sideWin ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
  }

  return { status: 'manual', label: `Final ${h}-${a}` }
}

function getTicketStatus(evaluations) {
  if (!evaluations.length) return { key: 'pending', label: 'SIN JUGADAS' }
  if (evaluations.some((e) => e.status === 'loss')) return { key: 'loss', label: 'NO SE DIO' }
  if (evaluations.some((e) => e.status === 'live')) return { key: 'live', label: 'EN CURSO' }
  if (evaluations.some((e) => e.status === 'pending')) return { key: 'pending', label: 'PENDIENTE' }
  if (evaluations.some((e) => e.status === 'manual')) return { key: 'manual', label: 'POR CONFIRMAR' }
  return { key: 'win', label: 'SE DIO' }
}

function LegBadge({ evaluation }) {
  const { status, label } = evaluation
  if (status === 'win') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'loss') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-300">
        <XCircle className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'push') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-300">
        <RotateCcw className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#00C8FF]/45 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#38BDF8]">
        <Clock className="h-3.5 w-3.5 animate-pulse" /> {label}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-600/70 bg-slate-800 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-300">
      <Clock className="h-3.5 w-3.5" /> {label}
    </span>
  )
}

function TicketResultCard({ title, barClass, borderClass, titleTextClass = 'text-white', ticket, scoresMap, bankroll = 0, bankrollCurrency = 'USD' }) {
  if (!ticket?.selecciones?.length) return null
  const units = Number(ticket.unidades) || 0
  const stakeLabel = formatStakeAmount(units, bankroll, bankrollCurrency)

  const evals = ticket.selecciones.map((sel) => evaluateSelection(sel, scoresMap.get(sel.partidoId)))
  const ticketState = getTicketStatus(evals)
  const winCount = evals.filter((e) => e.status === 'win').length
  const totalLegs = ticket.selecciones.length
  const hasResolvedLeg = evals.some((e) => e.status === 'win' || e.status === 'loss' || e.status === 'push')

  const statePillClass =
    ticketState.key === 'win'
      ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/30'
      : ticketState.key === 'loss'
        ? 'bg-rose-500/18 text-rose-300 border border-rose-400/30'
        : ticketState.key === 'live'
          ? 'bg-[#062635] text-[#7DD3FC] border border-[#38BDF8]/30'
          : 'gq-dark-pill text-white'

  const auraBgClass =
    ticketState.key === 'win'
      ? 'gq-glass-emerald'
      : ticketState.key === 'loss'
        ? 'gq-glass-rose'
        : ticketState.key === 'live'
          ? 'gq-glass-sky'
          : ''

  return (
    <section
      className={`gq-card overflow-hidden rounded-[26px] ${auraBgClass}`}
    >
      <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-bold tracking-tight text-white sm:text-sm">
            {title}
          </h3>
          <p className="whitespace-nowrap text-[10.5px] font-mono-num text-slate-400">
            {units.toFixed(2)} U
            {stakeLabel && (
              <span className="text-[#7DD3FC]"> · {stakeLabel}</span>
            )}
            {hasResolvedLeg && (
              <span className="ml-1.5 text-slate-300/90">
                · {winCount}/{totalLegs} {totalLegs === 1 ? 'pata' : 'patas'}
              </span>
            )}
          </p>
        </div>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold tracking-wide sm:px-3 sm:text-[11px] ${statePillClass}`}>
          {ticketState.label}
        </span>
      </div>

      <div className="space-y-1 px-2 pb-2 sm:px-3">
        {ticket.selecciones.map((sel, idx) => {
          const score = scoresMap.get(sel.partidoId)
          const ev = evals[idx]
          const hasScore = score && score.state !== 'pre' && score.scoreLocal !== null
          return (
            <div
              key={`${sel.partidoId}-${idx}`}
              className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="shrink-0">
                  <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold leading-snug text-white sm:text-sm">
                    {sel.mercado}{' '}
                    <span className="font-normal text-slate-300/85">
                      ({sel.local?.nombre} vs {sel.visitante?.nombre})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {sel.liga}{' '}
                    {hasScore ? (
                      <span className="font-mono-num font-bold text-slate-200">
                        {String(sel.mercado || '').toLowerCase().includes('1h') &&
                        Number.isFinite(score.firstHalfLocal) &&
                        Number.isFinite(score.firstHalfVisitante)
                          ? `· 1H: ${score.firstHalfLocal} - ${score.firstHalfVisitante} · Final: ${score.scoreLocal} - ${score.scoreVisitante}`
                          : `· Marcador: ${score.scoreLocal} - ${score.scoreVisitante}`}
                      </span>
                    ) : (
                      <span>· Pendiente de marcador oficial</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex justify-center sm:hidden">
                <LegBadge evaluation={ev} />
              </div>
              <div className="hidden shrink-0 sm:block">
                <LegBadge evaluation={ev} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function ResultadosTab({
  bankroll = 0,
  bankrollCurrency = 'USD',
  theme = 'dark',
  onToast,
  auditorias = [],
  searchQuery: controlledSearch,
  onSearchQueryChange,
  onRefreshingChange,
  refreshTriggerRef,
}) {
  const [historial, setHistorial] = useState([])
  const [selectedFecha, setSelectedFecha] = useState('')
  const [dateMenuOpen, setDateMenuOpen] = useState(false)
  const dateMenuRef = useRef(null)
  const [shareMenuOpen, setShareMenuOpen] = useState(false)
  const [sharingDaily, setSharingDaily] = useState(false)
  const shareMenuRef = useRef(null)
  const [scoresMap, setScoresMap] = useState(new Map())
  const [loading, setLoading] = useState(true)
  const [loadingScores, setLoadingScores] = useState(false)
  const [statusFiltro, setStatusFiltro] = useState('todos')
  const [internalSearch, setInternalSearch] = useState('')
  const searchQuery = typeof controlledSearch === 'string' ? controlledSearch : internalSearch
  const setSearchQuery = onSearchQueryChange || setInternalSearch

  const loadHistorial = async () => {
    setLoading(true)
    try {
      const res = await fetch(`./data/historial_boletos.json?t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Sin historial')
      const json = await res.json()
      const arr = Array.isArray(json) ? json : []
      setHistorial(arr)
      if (arr.length > 0 && !selectedFecha) {
        setSelectedFecha(arr[0].fecha)
      }
    } catch {
      setHistorial([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHistorial()
  }, [])

  useEffect(() => {
    if (!dateMenuOpen && !shareMenuOpen) return undefined
    const onDocClick = (e) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target)) {
        setDateMenuOpen(false)
      }
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target)) {
        setShareMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [dateMenuOpen, shareMenuOpen])

  const fetchScores = useCallback(async (fechaIso) => {
    if (!fechaIso) return
    setLoadingScores(true)
    const compact = fechaIso.replaceAll('-', '')
    const map = new Map()
    await Promise.all(
      SCOREBOARD_FEEDS.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return
          const j = await res.json()
          for (const ev of j.events || []) {
            const c = ev.competitions?.[0]
            if (!c?.competitors) continue
            const h = c.competitors.find((x) => x.homeAway === 'home') || c.competitors[0]
            const a = c.competitors.find((x) => x.homeAway === 'away') || c.competitors[1]
            const h1 =
              f.deporte === 'nba' && Array.isArray(h.linescores) && h.linescores.length >= 2
                ? h.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
                : null
            const a1 =
              f.deporte === 'nba' && Array.isArray(a.linescores) && a.linescores.length >= 2
                ? a.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
                : null
            map.set(`${f.deporte}-${ev.id}`, {
              deporte: f.deporte,
              state: ev.status?.type?.state || 'pre',
              scoreLocal: h.score ?? null,
              scoreVisitante: a.score ?? null,
              firstHalfLocal: h1,
              firstHalfVisitante: a1,
            })
          }
        } catch {
          // ignorar feed fallido
        }
      }),
    )
    setScoresMap(map)
    setLoadingScores(false)
  }, [])

  useEffect(() => {
    if (selectedFecha) fetchScores(selectedFecha)
  }, [selectedFecha, fetchScores])

  useEffect(() => {
    if (refreshTriggerRef) {
      refreshTriggerRef.current = () => fetchScores(selectedFecha)
    }
    return () => {
      if (refreshTriggerRef) refreshTriggerRef.current = null
    }
  }, [refreshTriggerRef, fetchScores, selectedFecha])

  useEffect(() => {
    onRefreshingChange?.(loadingScores)
  }, [loadingScores, onRefreshingChange])

  const snapshot = useMemo(
    () => historial.find((h) => h.fecha === selectedFecha) || null,
    [historial, selectedFecha],
  )

  const ticketEntries = useMemo(() => {
    if (!snapshot) return []
    const defs = [
      {
        key: 'fut-ds',
        title: 'Fútbol · Doble Segura',
        barClass: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
        borderClass: 'border-[#00C8FF]/55',
        ticket: snapshot.futbol?.dobleSegura,
      },
      {
        key: 'fut-c1',
        title: 'Fútbol · Combinada 1',
        barClass: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
        borderClass: 'border-[#22C55E]/55',
        ticket: snapshot.futbol?.combinada1,
      },
      {
        key: 'fut-c2',
        title: 'Fútbol · Combinada 2',
        barClass: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
        borderClass: 'border-[#F59E0B]/60',
        titleTextClass: 'text-[#07131F]',
        ticket: snapshot.futbol?.combinada2,
      },
      {
        key: 'nba-ds',
        title: 'NBA · Doble Segura',
        barClass: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
        borderClass: 'border-[#00C8FF]/55',
        ticket: snapshot.nba?.dobleSegura,
      },
      {
        key: 'nba-c1',
        title: 'NBA · Combinada 1',
        barClass: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
        borderClass: 'border-[#22C55E]/55',
        ticket: snapshot.nba?.combinada1,
      },
      {
        key: 'nba-c2',
        title: 'NBA · Combinada 2',
        barClass: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
        borderClass: 'border-[#F59E0B]/60',
        titleTextClass: 'text-[#07131F]',
        ticket: snapshot.nba?.combinada2,
      },
      ...(() => {
        const SPORT_ORDER = [
          { id: 'futbol', label: 'Fútbol' },
          { id: 'nba', label: 'NBA' },
          { id: 'baseball', label: 'Baseball' },
        ]
        const detectSport = (s) => {
          const pid = String(s?.partidoId || '').toLowerCase()
          const raw = String(s?.deporte || s?.liga || '').toLowerCase()
          if (pid.startsWith('nba-') || raw.includes('nba') || raw.includes('basket')) return 'nba'
          if (pid.startsWith('lvbp-') || raw.includes('baseball') || raw.includes('lvbp') || raw.includes('mlb')) return 'baseball'
          return 'futbol'
        }
        const splitDefs = (baseTicket, keyPrefix, titlePrefix, barClass, borderClass) => {
          const sels = Array.isArray(baseTicket?.selecciones) ? baseTicket.selecciones : []
          if (sels.length === 0) return []
          return SPORT_ORDER.map((sp) => {
            const items = sels.filter((s) => detectSport(s) === sp.id)
            if (items.length === 0) return null
            return {
              key: `${keyPrefix}-${sp.id}`,
              title: `${titlePrefix} · ${sp.label}`,
              barClass,
              borderClass,
              ticket: { ...baseTicket, selecciones: items },
            }
          }).filter(Boolean)
        }
        return [
          ...splitDefs(
            snapshot.parleySonador,
            'sonador',
            'Múltiple',
            'bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA]',
            'border-[#9333EA]/60',
          ),
          ...splitDefs(
            snapshot.parleySonadorCombinado,
            'sonador-sgp',
            'SGP (Alto Riesgo)',
            'bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#BE123C]',
            'border-[#F43F5E]/60',
          ),
        ]
      })(),
    ]
    return defs
      .filter((d) => d.ticket?.selecciones?.length > 0)
      .map((d) => {
        const evals = d.ticket.selecciones.map((sel) =>
          evaluateSelection(sel, scoresMap.get(sel.partidoId)),
        )
        const status = getTicketStatus(evals).key
        const winCount = evals.filter((e) => e.status === 'win').length
        const totalLegs = d.ticket.selecciones.length
        const hasResolvedLeg = evals.some((e) => e.status === 'win' || e.status === 'loss' || e.status === 'push')
        const searchBlob = normalizeSearchText(
          [
            d.title,
            ...d.ticket.selecciones.flatMap((s) => {
              const pid = String(s.partidoId || '').toLowerCase()
              const rawDep = String(s.deporte || s.liga || '').toLowerCase()
              const normDeporte =
                pid.startsWith('nba-') || rawDep.includes('nba') || rawDep.includes('basket')
                  ? 'nba'
                  : pid.startsWith('lvbp-') || rawDep.includes('baseball') || rawDep.includes('lvbp') || rawDep.includes('mlb')
                    ? 'lvbp'
                    : 'futbol'
              return [s.mercado, buildMatchSearchIndex({ ...s, deporte: normDeporte })]
            }),
          ]
            .filter(Boolean)
            .join(' '),
        )
        return { ...d, status, winCount, totalLegs, hasResolvedLeg, searchBlob }
      })
  }, [snapshot, scoresMap])

  const statusCounts = useMemo(() => {
    return {
      todos: ticketEntries.length,
      win: ticketEntries.filter((t) => t.status === 'win').length,
      loss: ticketEntries.filter((t) => t.status === 'loss').length,
      live: ticketEntries.filter((t) => t.status === 'live' || t.status === 'pending').length,
    }
  }, [ticketEntries])

  const filteredTickets = useMemo(() => {
    const tokens = normalizeSearchText(searchQuery).split(' ').filter(Boolean)
    return ticketEntries.filter((t) => {
      if (statusFiltro === 'win' && t.status !== 'win') return false
      if (statusFiltro === 'loss' && t.status !== 'loss') return false
      if (statusFiltro === 'live' && t.status !== 'live' && t.status !== 'pending') return false
      if (tokens.length > 0 && !tokens.every((token) => t.searchBlob.includes(token))) return false
      return true
    })
  }, [ticketEntries, statusFiltro, searchQuery])

  const activeStreaks = useMemo(() => computeActiveStreaks(auditorias), [auditorias])
  const topStreakLabel = activeStreaks.length > 0
    ? `${activeStreaks[0].label} · ${activeStreaks[0].count} seguidas`
    : null

  const handleShareDaily = async (format) => {
    if (sharingDaily || !ticketEntries.length) return
    const selectedEntry = historial.find((h) => h.fecha === selectedFecha)
    setSharingDaily(true)
    setShareMenuOpen(false)
    try {
      const res = await shareDailyResultsAsImage({
        fecha: selectedFecha,
        auditado: Boolean(selectedEntry?.auditado),
        tickets: ticketEntries,
        theme,
        format,
        streakLabel: topStreakLabel,
      })
      if (res?.ok) {
        onToast?.(res.mode === 'share' ? 'Resumen listo para compartir' : 'Resumen descargado')
      } else if (res?.reason && res.reason !== 'cancelled') {
        onToast?.('No se pudo generar la imagen')
      }
    } catch {
      onToast?.('No se pudo generar la imagen')
    } finally {
      setSharingDaily(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {historial.length > 0 && (() => {
        const selectedEntry = historial.find((h) => h.fecha === selectedFecha)
        return (
          <div className="mx-auto flex w-full items-center justify-center gap-2 sm:max-w-sm">
            <div ref={dateMenuRef} className="relative min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setDateMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={dateMenuOpen}
                aria-label="Fecha de auditoría"
                className="gq-dark-pill gq-tap flex w-full items-center justify-between gap-2.5 rounded-2xl px-4 py-2.5 text-[12.5px] font-bold text-white transition"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span className="font-mono-num truncate">{selectedFecha || 'Seleccionar fecha'}</span>
                  {selectedEntry && (
                    <span
                      className={`shrink-0 text-[11px] font-semibold ${
                        selectedEntry.auditado ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      · {selectedEntry.auditado ? 'Auditado' : 'En curso'}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    dateMenuOpen ? 'rotate-180 text-[#38BDF8]' : ''
                  }`}
                />
              </button>

              {dateMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Auditorías disponibles"
                  className="gq-fade-up absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#09090B] p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {historial.map((h) => {
                    const active = h.fecha === selectedFecha
                    return (
                      <button
                        key={h.fecha}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedFecha(h.fecha)
                          setDateMenuOpen(false)
                        }}
                        className={`gq-tap flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[12.5px] transition ${
                          active
                            ? 'bg-white/[0.1] font-bold text-white'
                            : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="font-mono-num">{h.fecha}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              h.auditado ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            · {h.auditado ? 'Auditado' : 'En curso'}
                          </span>
                        </span>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#38BDF8]" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {!loading && !loadingScores && ticketEntries.length > 0 && (
              <div ref={shareMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShareMenuOpen((v) => !v)}
                  disabled={sharingDaily}
                  aria-label="Compartir resumen diario como imagen"
                  aria-expanded={shareMenuOpen}
                  title="Compartir balance del día"
                  className={`gq-dark-pill gq-tap inline-flex h-[41px] w-[41px] items-center justify-center rounded-2xl transition disabled:opacity-50 ${
                    shareMenuOpen
                      ? 'text-[#7DD3FC]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {sharingDaily ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                </button>
                {shareMenuOpen && (
                  <div
                    className={`gq-fade-up absolute right-0 top-full z-30 mt-2 flex items-center gap-1 rounded-full border p-1 ${
                      theme === 'light'
                        ? 'border-slate-900/12 bg-white shadow-[0_14px_32px_rgba(15,23,42,0.16)]'
                        : 'border-white/[0.14] bg-[#09090B] shadow-[0_16px_38px_rgba(0,0,0,0.78)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleShareDaily('card')}
                      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                        theme === 'light'
                          ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                          : 'text-slate-200 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      Tarjeta
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareDaily('story')}
                      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold ring-1 transition ${
                        theme === 'light'
                          ? 'bg-sky-500/12 text-sky-700 ring-sky-500/30 hover:bg-sky-500/20'
                          : 'bg-[#00C8FF]/18 text-[#7DD3FC] ring-[#38BDF8]/35 hover:bg-[#00C8FF]/28'
                      }`}
                    >
                      Story 9:16
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })()}

      {!loading && snapshot && ticketEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { id: 'todos', label: 'Todos', count: statusCounts.todos },
              { id: 'win', label: 'Ganadas', count: statusCounts.win },
              { id: 'loss', label: 'Falladas', count: statusCounts.loss },
              { id: 'live', label: 'Curso', count: statusCounts.live },
            ].map((item) => {
              const active = statusFiltro === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFiltro(item.id)}
                  className={`gq-tap inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-extrabold transition-all sm:text-[13px] ${
                    active
                      ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.16)]'
                      : 'bg-white/[0.08] text-zinc-300 hover:bg-white/[0.14] hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count > 0 && (
                    <span className={`font-mono-num text-[10.5px] font-bold ${active ? 'text-black/55' : 'text-zinc-500'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {activeStreaks.length > 0 && (
            <div className="flex flex-nowrap items-center justify-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {activeStreaks.slice(0, 2).map((s) => (
                <span
                  key={s.key}
                  className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide sm:px-3 sm:text-[10.5px] ${
                    theme === 'light'
                      ? 'border-emerald-600/25 bg-emerald-500/10 text-emerald-700'
                      : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {s.label} · {s.count} seguidas
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {loading || loadingScores ? (
        <div className="gq-fade-up flex h-56 flex-col items-center justify-center gap-3.5 rounded-[26px] bg-white/[0.025] px-6 text-center">
          <div className="relative flex h-10 w-10 items-center justify-center">
            <span className="gq-splash-halo pointer-events-none absolute inset-0 rounded-full" />
            <Loader2 className="h-5 w-5 animate-spin text-[#38BDF8]" />
          </div>
          <div className="space-y-1">
            <p className="text-[12.5px] font-bold text-white">
              {loading ? 'Cargando historial…' : 'Verificando marcadores en vivo…'}
            </p>
            <p className="text-[11px] text-zinc-500">
              Todo aparecerá junto al terminar de cargar.
            </p>
          </div>
          <div className="h-[2px] w-24 overflow-hidden rounded-full bg-white/[0.08]">
            <div className="gq-splash-progress h-full w-full rounded-full" />
          </div>
        </div>
      ) : !snapshot ? (
        <div className="gq-card-enter rounded-[22px] bg-white/[0.03] p-6 text-center text-xs text-zinc-400">
          Sin boletos en el historial.
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="gq-card-enter rounded-[22px] bg-white/[0.03] p-6 text-center text-xs text-zinc-400">
          No hay boletos que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="gq-stagger-fast space-y-4">
          {filteredTickets.map((entry) => (
            <TicketResultCard
              key={entry.key}
              title={entry.title}
              barClass={entry.barClass}
              borderClass={entry.borderClass}
              titleTextClass={entry.titleTextClass}
              ticket={entry.ticket}
              scoresMap={scoresMap}
              bankroll={bankroll}
              bankrollCurrency={bankrollCurrency}
            />
          ))}
        </div>
      )}
    </div>
  )
}
