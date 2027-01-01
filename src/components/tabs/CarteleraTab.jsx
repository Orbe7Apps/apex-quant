import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { ShieldAlert, Filter, CheckCircle2, RefreshCw, Search, X, Target, CalendarClock, Clock, Loader2, LayoutGrid, Dribbble } from 'lucide-react'
import { SoccerBallIcon } from '../Icons'
import { MatchupBadges, TeamBadge } from '../TeamBadge'
import { LeagueBadge } from '../LeagueBadge'
import { SportUnderlineTabs } from '../SportUnderlineTabs'
import { matchesSearchQuery } from '../../utils/teamSearch'

const GROUPS = [
  { key: 'futbol', label: 'Fútbol' },
  { key: 'nba', label: 'NBA' },
  { key: 'lvbp', label: 'Baseball' },
]

function SportIcon({ sport }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center text-slate-300"
      aria-hidden="true"
    >
      {sport === 'futbol' ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <polygon points="12,7.2 15.8,9.9 14.3,14.4 9.7,14.4 8.2,9.9" />
          <path d="M12 7.2V2.5M15.8 9.9l4.5-1.4M14.3 14.4l2.9 4.1M9.7 14.4l-2.9 4.1M8.2 9.9L3.7 8.5" />
        </svg>
      ) : sport === 'nba' ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5v19" />
          <path d="M5.6 5.2a13 13 0 0 1 0 13.6M18.4 5.2a13 13 0 0 0 0 13.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M6.4 4.6c2.8 4.4 2.8 10.4 0 14.8M17.6 4.6c-2.8 4.4-2.8 10.4 0 14.8" />
        </svg>
      )}
    </span>
  )
}

const LIVE_FEEDS = [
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

function getTodayCompactVet() {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(new Date())
        .map((p) => [p.type, p.value]),
    )
    return `${parts.year}${parts.month}${parts.day}`
  } catch {
    return new Date().toISOString().slice(0, 10).replaceAll('-', '')
  }
}

const NEXT_DAY_FEEDS = [
  { deporte: 'futbol', liga: 'Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', liga: 'LaLiga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', liga: 'Serie A', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', liga: 'Bundesliga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', liga: 'Ligue 1', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', liga: 'Champions League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'nba', liga: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function getNextDayVet(jornada) {
  const todayCompact = getTodayCompactVet()
  const jornadaCompact = /^\d{4}-\d{2}-\d{2}$/.test(String(jornada || ''))
    ? String(jornada).replace(/-/g, '')
    : ''
  const useToday = Boolean(jornadaCompact && jornadaCompact < todayCompact)
  const target = useToday ? new Date() : new Date(Date.now() + 24 * 60 * 60 * 1000)
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(target)
        .map((p) => [p.type, p.value]),
    )
    const label = target.toLocaleDateString('es-VE', {
      timeZone: 'America/Caracas',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    return {
      compact: `${parts.year}${parts.month}${parts.day}`,
      label: useToday ? `Hoy · ${label}` : label,
    }
  } catch {
    return {
      compact: target.toISOString().slice(0, 10).replaceAll('-', ''),
      label: useToday ? 'Hoy' : 'Mañana',
    }
  }
}

function parseHoraVetToMs(horaVet, nowMs) {
  const m = String(horaVet || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
  if (!m) return 0
  let hh = parseInt(m[1], 10)
  const mm = parseInt(m[2], 10)
  const mer = m[3].toUpperCase()
  if (mer === 'PM' && hh < 12) hh += 12
  if (mer === 'AM' && hh === 12) hh = 0
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(new Date(nowMs))
        .map((p) => [p.type, p.value]),
    )
    const iso = `${parts.year}-${parts.month}-${parts.day}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00-04:00`
    const ts = new Date(iso).getTime()
    return Number.isFinite(ts) ? ts : 0
  } catch {
    return 0
  }
}

function getCountdownInfo(match, nowMs) {
  const startTs = Number(match?.startTs) || parseHoraVetToMs(match?.horaVet, nowMs)
  if (!startTs) return null
  const diffMin = Math.round((startTs - nowMs) / 60000)
  if (diffMin <= 0 || diffMin > 24 * 60) return null
  if (diffMin < 60) {
    return { label: `En ${diffMin} min`, soon: true }
  }
  const h = Math.floor(diffMin / 60)
  const m = diffMin % 60
  if (h < 3 && m > 0) {
    return { label: `En ${h}h ${m}m`, soon: false }
  }
  return { label: `En ${h}h`, soon: false }
}

export function CarteleraTab({
  cartelera,
  jornada,
  pickMatchIds,
  trampaMatchIds,
  descartadoMatchIds,
  esperaMatchIds,
  onSelectMatch,
  onLiveCountChange,
  onOpenLive,
  soloPrepartido: controlledPre,
  onSoloPrepartidoChange,
  onRefreshingChange,
  refreshTriggerRef,
  searchQuery: controlledSearch,
  onSearchQueryChange,
}) {
  const [deporteFiltro, setDeporteFiltro] = useState('todos')
  const [internalPre, setInternalPre] = useState(false)
  const soloPrepartido = typeof controlledPre === 'boolean' ? controlledPre : internalPre
  const setSoloPrepartido = onSoloPrepartidoChange || setInternalPre
  const [internalSearch, setInternalSearch] = useState('')
  const searchQuery = typeof controlledSearch === 'string' ? controlledSearch : internalSearch
  const setSearchQuery = onSearchQueryChange || setInternalSearch
  const [liveMap, setLiveMap] = useState(new Map())
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [refreshing, setRefreshing] = useState(false)
  const [flashIds, setFlashIds] = useState(() => new Set())
  const prevScoresRef = useRef(new Map())
  const flashTimerRef = useRef(null)
  const nextDayCacheRef = useRef(new Map())
  const [nextDay, setNextDay] = useState({ status: 'idle', label: '', items: [] })

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), [])

  const refreshLiveStatus = useCallback(async () => {
    setRefreshing(true)
    const jornadaCompact = /^\d{4}-\d{2}-\d{2}$/.test(String(jornada || ''))
      ? String(jornada).replace(/-/g, '')
      : ''
    const compact = jornadaCompact || getTodayCompactVet()
    const map = new Map()
    await Promise.all(
      LIVE_FEEDS.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return
          const j = await res.json()
          for (const ev of j.events || []) {
            const c = ev.competitions?.[0]
            if (!c?.competitors || c.competitors.length < 2) continue
            const h = c.competitors.find((x) => x.homeAway === 'home') || c.competitors[0]
            const a = c.competitors.find((x) => x.homeAway === 'away') || c.competitors[1]
            const st = ev.status?.type?.state || 'pre'
            map.set(`${f.deporte}-${ev.id}`, {
              estado: st === 'in' ? 'en-curso' : st === 'post' ? 'finalizado' : 'pre-partido',
              scoreLocal: h.score ?? null,
              scoreVisitante: a.score ?? null,
              detail: ev.status?.type?.shortDetail || '',
              startTs: ev.date ? new Date(ev.date).getTime() || 0 : 0,
            })
          }
        } catch {
          // ignorar fallo individual
        }
      }),
    )
    if (map.size > 0) {
      const changed = new Set()
      for (const [id, info] of map.entries()) {
        const key = `${info.scoreLocal}-${info.scoreVisitante}`
        const prev = prevScoresRef.current.get(id)
        if (prev !== undefined && prev !== key && info.estado === 'en-curso') {
          changed.add(id)
        }
        prevScoresRef.current.set(id, key)
      }
      setLiveMap(map)
      if (changed.size > 0) {
        setFlashIds(changed)
        window.clearTimeout(flashTimerRef.current)
        flashTimerRef.current = window.setTimeout(() => setFlashIds(new Set()), 950)
      }
    }
    setNowMs(Date.now())
    setRefreshing(false)
  }, [jornada])

  useEffect(() => {
    refreshLiveStatus()
    const id = setInterval(refreshLiveStatus, 60000)
    return () => clearInterval(id)
  }, [refreshLiveStatus])

  useEffect(() => {
    if (refreshTriggerRef) refreshTriggerRef.current = refreshLiveStatus
    return () => {
      if (refreshTriggerRef) refreshTriggerRef.current = null
    }
  }, [refreshTriggerRef, refreshLiveStatus])

  useEffect(() => {
    onRefreshingChange?.(refreshing)
  }, [refreshing, onRefreshingChange])

  const enrichedCartelera = useMemo(() => {
    return cartelera.map((m) => {
      const live = liveMap.get(m.id)
      if (!live) return m
      return {
        ...m,
        estado: live.estado,
        scoreLocal: live.scoreLocal,
        scoreVisitante: live.scoreVisitante,
        liveDetail: live.detail,
        startTs: live.startTs || m.startTs || 0,
      }
    })
  }, [cartelera, liveMap])

  const allFinished = useMemo(
    () =>
      enrichedCartelera.length > 0 &&
      enrichedCartelera.every((p) => p.estado === 'finalizado'),
    [enrichedCartelera],
  )

  const filtered = useMemo(() => {
    if (allFinished && !searchQuery.trim()) return []
    return enrichedCartelera.filter((p) => {
      if (deporteFiltro !== 'todos' && p.deporte !== deporteFiltro) return false
      if (soloPrepartido && p.estado !== 'pre-partido') return false
      if (searchQuery.trim() && !matchesSearchQuery(p, searchQuery)) return false
      return true
    })
  }, [enrichedCartelera, allFinished, deporteFiltro, soloPrepartido, searchQuery])

  const liveCount = useMemo(
    () => enrichedCartelera.filter((p) => p.estado === 'en-curso').length,
    [enrichedCartelera],
  )

  useEffect(() => {
    onLiveCountChange?.(liveCount)
  }, [liveCount, onLiveCountChange])

  const filterCounts = useMemo(() => {
    if (allFinished && !searchQuery.trim()) {
      return { todos: 0, futbol: 0, nba: 0, lvbp: 0 }
    }
    const base = soloPrepartido
      ? enrichedCartelera.filter((p) => p.estado === 'pre-partido')
      : enrichedCartelera
    return {
      todos: base.length,
      futbol: base.filter((p) => p.deporte === 'futbol').length,
      nba: base.filter((p) => p.deporte === 'nba').length,
      lvbp: base.filter((p) => p.deporte === 'lvbp').length,
    }
  }, [enrichedCartelera, allFinished, soloPrepartido, searchQuery])

  useEffect(() => {
    if (filtered.length > 0 || searchQuery.trim()) {
      setNextDay((prev) => (prev.status === 'idle' ? prev : { status: 'idle', label: '', items: [] }))
      return
    }
    if (deporteFiltro === 'lvbp') {
      setNextDay({ status: 'idle', label: '', items: [] })
      return
    }
    const cacheKey = deporteFiltro
    const cached = nextDayCacheRef.current.get(cacheKey)
    if (cached) {
      setNextDay(cached)
      return
    }

    let cancelled = false
    const { compact, label } = getNextDayVet()
    const feeds = NEXT_DAY_FEEDS.filter(
      (f) => deporteFiltro === 'todos' || f.deporte === deporteFiltro,
    )
    setNextDay({ status: 'loading', label, items: [] })

    Promise.all(
      feeds.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return []
          const j = await res.json()
          return (j.events || []).map((ev) => {
            const c = ev.competitions?.[0]
            const h = c?.competitors?.find((x) => x.homeAway === 'home') || c?.competitors?.[0]
            const a = c?.competitors?.find((x) => x.homeAway === 'away') || c?.competitors?.[1]
            if (!h?.team || !a?.team) return null
            const horaVet = (() => {
              try {
                return new Date(ev.date).toLocaleTimeString('es-VE', {
                  timeZone: 'America/Caracas',
                  hour: 'numeric',
                  minute: '2-digit',
                })
              } catch {
                return ''
              }
            })()
            return {
              id: `${f.deporte}-${ev.id}`,
              deporte: f.deporte,
              liga: f.liga,
              ts: new Date(ev.date).getTime() || 0,
              horaVet,
              local: {
                nombre: h.team.shortDisplayName || h.team.displayName || h.team.name,
                siglas: h.team.abbreviation || '',
                logo: h.team.logo || h.team.logos?.[0]?.href || '',
                color: h.team.color ? `#${h.team.color}` : '#1e293b',
              },
              visitante: {
                nombre: a.team.shortDisplayName || a.team.displayName || a.team.name,
                siglas: a.team.abbreviation || '',
                logo: a.team.logo || a.team.logos?.[0]?.href || '',
                color: a.team.color ? `#${a.team.color}` : '#1e293b',
              },
            }
          }).filter(Boolean)
        } catch {
          return []
        }
      }),
    ).then((groups) => {
      if (cancelled) return
      const merged = groups.flat().sort((x, y) => x.ts - y.ts).slice(0, 8)
      const result = { status: 'loaded', label, items: merged }
      nextDayCacheRef.current.set(cacheKey, result)
      setNextDay(result)
    })

    return () => {
      cancelled = true
    }
  }, [filtered.length, searchQuery, deporteFiltro, jornada])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="space-y-3">
        <SportUnderlineTabs
          tabs={[
            { id: 'todos', label: 'Todos', icon: LayoutGrid, muted: (filterCounts.todos ?? 0) === 0 },
            { id: 'futbol', label: 'Fútbol', icon: SoccerBallIcon, muted: (filterCounts.futbol ?? 0) === 0 },
            { id: 'nba', label: 'Basket', icon: Dribbble, muted: (filterCounts.nba ?? 0) === 0 },
            {
              id: 'lvbp',
              label: 'Baseball',
              muted: (filterCounts.lvbp ?? 0) === 0,
              icon: (props) => (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...props}>
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M5.6 5.6c2.4 2.4 2.4 10.4 0 12.8" />
                  <path d="M18.4 5.6c-2.4 2.4-2.4 10.4 0 12.8" />
                </svg>
              ),
            },
          ]}
          activeId={deporteFiltro}
          onChange={setDeporteFiltro}
        />
      </div>

      {/* Barra de progreso en espacio fijo (sin saltar el layout al actualizar) */}
      <div className="relative !mt-1 h-[2px] w-full overflow-hidden rounded-full bg-transparent">
        <div
          className={`gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent transition-opacity duration-200 ${
            refreshing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {filtered.length === 0 && (
        allFinished && !searchQuery.trim() ? (
          <div className="gq-card rounded-[22px] border border-[#38BDF8]/20 px-5 py-8 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-[#38BDF8]/25 bg-[#00C8FF]/12 text-[#7DD3FC]">
              <CalendarClock className="h-5 w-5 shrink-0" />
            </div>
            <p className="text-[15px] font-bold tracking-tight text-white">
              Jornada finalizada
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
              Todos los partidos de hoy ya terminaron. Puedes revisar los marcadores finales y resultados en la pestaña <strong className="text-slate-200">Resultados</strong>.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#00C8FF]/12 px-3.5 py-1.5 text-[11px] font-semibold leading-none text-[#7DD3FC]">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Próxima cartelera · 7:30 AM VET</span>
            </div>
          </div>
        ) : (
          <div className="gq-card rounded-[22px] border border-white/10 px-5 py-10 text-center">
            <Filter className="mx-auto mb-2.5 h-5 w-5 text-slate-400" />
            <p className="text-sm font-semibold text-white">
              {searchQuery.trim()
                ? `Sin resultados para "${searchQuery.trim()}"`
                : 'No hay partidos para este filtro hoy'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {searchQuery.trim()
                ? 'Prueba con otro equipo, liga o limpia la búsqueda.'
                : 'Cambia a todos los deportes o desactiva el filtro pre-partido.'}
            </p>
            {(deporteFiltro !== 'todos' || soloPrepartido || searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => { setDeporteFiltro('todos'); setSoloPrepartido(false); setSearchQuery('') }}
                className="mt-3.5 inline-flex items-center rounded-full border border-[#38BDF8]/35 bg-[#00C8FF]/15 px-4 py-1.5 text-xs font-semibold text-[#7DD3FC] transition active:scale-95"
              >
                Ver todos los partidos
              </button>
            )}
          </div>
        )
      )}

      {filtered.length === 0 && !searchQuery.trim() && nextDay.status !== 'idle' && (
        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <CalendarClock className="h-4 w-4 shrink-0 text-[#7DD3FC]" />
              <h3 className="truncate text-[13px] font-bold tracking-tight text-white sm:text-[14px]">
                Próxima jornada · {nextDay.label}
              </h3>
            </div>
            {nextDay.status === 'loaded' && (
              <span className="gq-dark-pill font-mono-num shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {nextDay.items.length}
              </span>
            )}
          </div>

          {nextDay.status === 'loading' ? (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00C8FF]" />
              Buscando próximos partidos…
            </div>
          ) : nextDay.items.length === 0 ? (
            <p className="px-4 pb-5 pt-1 text-center text-xs text-slate-400">
              No hay partidos programados para mañana en estas ligas.
            </p>
          ) : (
            <div className="space-y-1 px-2 pb-2 sm:px-3">
              {nextDay.items.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-2.5 py-2.5 sm:px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MatchupBadges local={m.local} visitante={m.visitante} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-white">
                        {m.local.nombre} vs {m.visitante.nombre}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-400">
                        <LeagueBadge liga={m.liga} size="xs" />
                        <span className="truncate">{m.liga}</span>
                      </div>
                    </div>
                  </div>
                  <span className="gq-dark-pill font-mono-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-slate-300">
                    {m.horaVet || 'TBD'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div key={deporteFiltro} className="space-y-4 !mt-2.5">
      {GROUPS.map((group) => {
        if (deporteFiltro !== 'todos' && deporteFiltro !== group.key) return null
        const statusRank = (estado) =>
          estado === 'en-curso' ? 0 : estado === 'pre-partido' ? 1 : 2
        const items = filtered
          .filter((p) => p.deporte === group.key)
          .slice()
          .sort((a, b) => {
            const ra = statusRank(a.estado)
            const rb = statusRank(b.estado)
            if (ra !== rb) return ra - rb
            if (a.startTs && b.startTs && a.startTs !== b.startTs) return a.startTs - b.startTs
            return 0
          })
        if (items.length === 0) return null
        const groupLiveCount = items.filter((p) => p.estado === 'en-curso').length

        return (
          <section key={group.key} className="space-y-2.5">
            <div className="gq-ios-reveal flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <SportIcon sport={group.key} />
                <h3 className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                  {group.label}
                </h3>
                {groupLiveCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenLive}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7DD3FC] transition hover:bg-[#00C8FF]/25 active:scale-95"
                    title="Abrir Apuestas Live"
                  >
                    <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                    {groupLiveCount} en vivo →
                  </button>
                )}
              </div>
              <span className="font-mono-num text-[11px] font-bold text-slate-500">
                {items.length}
              </span>
            </div>

            <div className="gq-stagger-fast space-y-2.5">
              {items.map((match) => {
                const isTrampa = match.filtro === 'trampa' || Boolean(trampaMatchIds?.has(match.id))
                const isPick = Boolean(pickMatchIds?.has(match.id))
                const isDescartado = !isTrampa && !isPick && Boolean(descartadoMatchIds?.has(match.id))
                const isEspera = !isTrampa && !isPick && !isDescartado && Boolean(esperaMatchIds?.has(match.id))
                const b2bTeams = [
                  match.b2bLocal ? match.local?.nombre : null,
                  match.b2bVisita ? match.visitante?.nombre : null,
                ].filter(Boolean)
                const isLive = match.estado === 'en-curso'
                const isFinal = match.estado === 'finalizado'
                const isEnAnalisis =
                  !isLive &&
                  !isFinal &&
                  !isTrampa &&
                  !isPick &&
                  !isDescartado &&
                  !isEspera &&
                  /revisar|pendiente|an[aá]lisis/i.test(String(match.estadoTexto || ''))
                const hasScore =
                  (isLive || isFinal) &&
                  match.scoreLocal !== null &&
                  match.scoreLocal !== undefined &&
                  match.scoreVisitante !== null &&
                  match.scoreVisitante !== undefined

                const homeCol = /^#[0-9a-fA-F]{6}$/.test(String(match.local?.color || '')) ? match.local.color : '#38BDF8'
                const awayCol = /^#[0-9a-fA-F]{6}$/.test(String(match.visitante?.color || '')) ? match.visitante.color : '#F59E0B'
                const statusLabel = isLive
                  ? 'EN VIVO'
                  : isFinal
                    ? 'FINAL'
                    : isTrampa
                      ? 'TRAMPA'
                      : isPick
                        ? 'PICK ACTIVO'
                        : isDescartado
                          ? 'DESCARTADO'
                          : isEspera
                            ? 'PARTE MÉDICO'
                            : b2bTeams.length > 0
                              ? 'B2B'
                              : isEnAnalisis
                                ? 'EN ANÁLISIS'
                                : ''
                const statusCls = isLive
                  ? 'text-[#7DD3FC]'
                  : isFinal
                    ? 'text-emerald-300'
                    : isTrampa
                      ? 'text-rose-300'
                      : isPick
                        ? 'text-[#7DD3FC]'
                        : isDescartado
                          ? 'text-slate-400'
                          : isEspera
                            ? 'text-amber-300'
                            : b2bTeams.length > 0
                              ? 'text-amber-300'
                              : 'text-slate-400'

                const isLightTheme =
                  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'

                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => onSelectMatch?.(match.id)}
                    className={`gq-card gq-tap relative flex w-full flex-col overflow-hidden rounded-2xl px-3.5 py-3.5 text-left sm:px-4 ${
                      isTrampa
                        ? 'border-rose-500/20 hover:bg-rose-500/[0.06]'
                        : isLive
                          ? 'border-[#38BDF8]/25 hover:bg-[#00C8FF]/[0.06]'
                          : isFinal
                            ? 'opacity-78 hover:opacity-100'
                            : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: isLightTheme
                          ? `linear-gradient(90deg, ${homeCol}1B 0%, ${homeCol}07 14%, transparent 32%), linear-gradient(270deg, ${awayCol}19 0%, ${awayCol}06 14%, transparent 32%)`
                          : `linear-gradient(90deg, ${homeCol}2E 0%, ${homeCol}0D 14%, transparent 32%), linear-gradient(270deg, ${awayCol}2B 0%, ${awayCol}0B 14%, transparent 32%)`,
                      }}
                    />
                    {/* Liga y micro-estado sutil arriba */}
                    <div className="relative z-10 mb-2 flex items-center justify-between gap-2 text-[10px]">
                      <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold uppercase tracking-[0.1em] text-slate-400">
                        <LeagueBadge liga={match.liga} size="xs" />
                        <span className="truncate">{match.liga}</span>
                      </span>
                      {statusLabel && (
                        <span className={`inline-flex shrink-0 items-center gap-1 font-bold uppercase tracking-[0.12em] ${statusCls}`}>
                          {isLive && <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />}
                          {isPick && !isLive && !isTrampa && <Target className="h-2.5 w-2.5" />}
                          {isTrampa && <ShieldAlert className="h-2.5 w-2.5" />}
                          {isFinal && <CheckCircle2 className="h-2.5 w-2.5" />}
                          {statusLabel}
                        </span>
                      )}
                    </div>

                    {/* Hora / Marcador centrado vertical y horizontalmente en toda la cápsula */}
                    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-center">
                      {hasScore ? (
                        <div className="relative flex items-center justify-center">
                          <span
                            className={`inline-flex items-center justify-center gap-1.5 font-mono-num text-[24px] font-black leading-none tracking-tight ${
                              flashIds.has(match.id) ? 'gq-score-flash ' : ''
                            }${isLive ? 'text-[#7DD3FC]' : 'text-white'}`}
                          >
                            <span>{match.scoreLocal}</span>
                            <span className="inline-flex shrink-0 flex-col items-center justify-center gap-[4px]" aria-label=":">
                              <span className="h-[3.5px] w-[3.5px] rounded-full bg-slate-500" />
                              <span className="h-[3.5px] w-[3.5px] rounded-full bg-slate-500" />
                            </span>
                            <span>{match.scoreVisitante}</span>
                          </span>
                          {b2bTeams.length > 0 && (
                            <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold uppercase leading-none tracking-wider text-amber-300">
                              B2B
                            </span>
                          )}
                        </div>
                      ) : (() => {
                        const cd = !isLive && !isFinal ? getCountdownInfo(match, nowMs) : null
                        const rawHora = String(match.horaVet || '').replace(/\s*VET/i, '').trim()
                        const hmMatch = rawHora.match(/^(\d{1,2}:\d{2})\s*(AM|PM)?$/i)
                        const timeMain = hmMatch ? hmMatch[1] : rawHora
                        const timePeriod = hmMatch?.[2] ? hmMatch[2].toUpperCase() : ''
                        return (
                          <div className="relative flex items-center justify-center">
                            <span className="inline-flex items-baseline justify-center gap-0.5 whitespace-nowrap font-mono-num leading-none text-white">
                              <span className="text-[24px] font-black tracking-tight">{timeMain}</span>
                              {timePeriod && (
                                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                  {timePeriod}
                                </span>
                              )}
                            </span>
                            {(cd || (b2bTeams.length > 0 && isPick)) && (
                              <div className="absolute top-full left-1/2 mt-1 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap">
                                {cd && (
                                  <span
                                    className={`font-mono-num text-[9.5px] font-bold leading-none ${
                                      cd.soon
                                        ? isLightTheme
                                          ? 'text-amber-600'
                                          : 'text-amber-300'
                                        : isLightTheme
                                          ? 'text-slate-500'
                                          : 'text-slate-400'
                                    }`}
                                  >
                                    {cd.label}
                                  </span>
                                )}
                                {!cd && b2bTeams.length > 0 && isPick && (
                                  <span className="text-[9px] font-bold uppercase leading-none tracking-wider text-amber-300">
                                    B2B
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })()}
                    </div>

                    {/* Layout Apple Sports simétrico 3 columnas */}
                    <div className="relative z-10 grid w-full grid-cols-[minmax(0,1fr)_76px_minmax(0,1fr)] items-center gap-2">
                      <div className="flex min-w-0 flex-col items-center gap-1 text-center">
                        <TeamBadge team={match.local} size="md" />
                        <p className="max-w-full truncate text-[12px] font-bold leading-tight text-white">
                          {match.local.nombre}
                        </p>
                        {match.local?.record && (
                          <span className="font-mono-num text-[9.5px] text-slate-400">
                            {match.local.record}
                          </span>
                        )}
                      </div>

                      <div aria-hidden="true" />

                      <div className="flex min-w-0 flex-col items-center gap-1 text-center">
                        <TeamBadge team={match.visitante} size="md" />
                        <p className="max-w-full truncate text-[12px] font-bold leading-tight text-white">
                          {match.visitante.nombre}
                        </p>
                        {match.visitante?.record && (
                          <span className="font-mono-num text-[9.5px] text-slate-400">
                            {match.visitante.record}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      </div>
    </div>
  )
}
