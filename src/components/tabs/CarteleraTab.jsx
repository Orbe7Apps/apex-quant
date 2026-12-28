import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { ShieldAlert, Filter, CheckCircle2, RefreshCw, Search, X, Target, CalendarClock, Loader2, LayoutGrid, Dribbble } from 'lucide-react'
import { SoccerBallIcon } from '../Icons'
import { MatchupBadges, TeamBadge } from '../TeamBadge'
import { LeagueBadge } from '../LeagueBadge'
import { matchesSearchQuery } from '../../utils/teamSearch'

const GROUPS = [
  { key: 'futbol', label: 'Fútbol' },
  { key: 'nba', label: 'NBA' },
  { key: 'lvbp', label: 'Baseball' },
]

function SportIcon({ sport }) {
  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-slate-200"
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

function getNextDayVet() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(tomorrow)
        .map((p) => [p.type, p.value]),
    )
    const label = tomorrow.toLocaleDateString('es-VE', {
      timeZone: 'America/Caracas',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    return { compact: `${parts.year}${parts.month}${parts.day}`, label }
  } catch {
    return { compact: tomorrow.toISOString().slice(0, 10).replaceAll('-', ''), label: 'Mañana' }
  }
}

export function CarteleraTab({ cartelera, pickMatchIds, onSelectMatch, onLiveCountChange, onOpenLive }) {
  const [deporteFiltro, setDeporteFiltro] = useState('todos')
  const [soloPrepartido, setSoloPrepartido] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [liveMap, setLiveMap] = useState(new Map())
  const [refreshing, setRefreshing] = useState(false)
  const [flashIds, setFlashIds] = useState(() => new Set())
  const prevScoresRef = useRef(new Map())
  const flashTimerRef = useRef(null)
  const nextDayCacheRef = useRef(new Map())
  const [nextDay, setNextDay] = useState({ status: 'idle', label: '', items: [] })

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), [])

  const refreshLiveStatus = useCallback(async () => {
    setRefreshing(true)
    const compact = getTodayCompactVet()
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
        flashTimerRef.current = window.setTimeout(() => setFlashIds(new Set()), 720)
      }
    }
    setRefreshing(false)
  }, [])

  useEffect(() => {
    refreshLiveStatus()
    const id = setInterval(refreshLiveStatus, 60000)
    return () => clearInterval(id)
  }, [refreshLiveStatus])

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
      }
    })
  }, [cartelera, liveMap])

  const filtered = useMemo(() => {
    return enrichedCartelera.filter((p) => {
      if (deporteFiltro !== 'todos' && p.deporte !== deporteFiltro) return false
      if (soloPrepartido && p.estado !== 'pre-partido') return false
      if (searchQuery.trim() && !matchesSearchQuery(p, searchQuery)) return false
      return true
    })
  }, [enrichedCartelera, deporteFiltro, soloPrepartido, searchQuery])

  const liveCount = useMemo(
    () => enrichedCartelera.filter((p) => p.estado === 'en-curso').length,
    [enrichedCartelera],
  )

  useEffect(() => {
    onLiveCountChange?.(liveCount)
  }, [liveCount, onLiveCountChange])

  const filterCounts = useMemo(() => {
    const base = soloPrepartido
      ? enrichedCartelera.filter((p) => p.estado === 'pre-partido')
      : enrichedCartelera
    return {
      todos: base.length,
      futbol: base.filter((p) => p.deporte === 'futbol').length,
      nba: base.filter((p) => p.deporte === 'nba').length,
      lvbp: base.filter((p) => p.deporte === 'lvbp').length,
    }
  }, [enrichedCartelera, soloPrepartido])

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
  }, [filtered.length, searchQuery, deporteFiltro])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="space-y-3">
        <div className="flex min-h-[32px] items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Cartelera
            </h2>
            {liveCount > 0 && (
              <button
                type="button"
                onClick={onOpenLive}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7DD3FC] transition hover:bg-[#00C8FF]/25 active:scale-95"
                title="Abrir Apuestas Live"
              >
                <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                {liveCount} en vivo →
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSoloPrepartido((v) => !v)}
              className={`gq-tap inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold ${
                soloPrepartido
                  ? 'bg-[#38BDF8]/18 text-[#7DD3FC]'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              }`}
              title="Solo pre-partido"
            >
              <Filter className="h-3.5 w-3.5 shrink-0" />
              <span>Pre</span>
            </button>

            <button
              type="button"
              onClick={refreshLiveStatus}
              disabled={refreshing}
              className="gq-tap inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-[#7DD3FC] disabled:opacity-45"
              title="Actualizar estado en vivo"
              aria-label="Actualizar estado en vivo"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-[#38BDF8]' : ''}`} />
            </button>
          </div>
        </div>

        {(() => {
          const SPORT_TABS = [
            { id: 'todos', label: 'Todos', icon: LayoutGrid },
            { id: 'futbol', label: 'Fútbol', icon: SoccerBallIcon },
            { id: 'nba', label: 'Basket', icon: Dribbble },
            {
              id: 'lvbp',
              label: 'Baseball',
              icon: (props) => (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...props}>
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M5.6 5.6c2.4 2.4 2.4 10.4 0 12.8" />
                  <path d="M18.4 5.6c-2.4 2.4-2.4 10.4 0 12.8" />
                </svg>
              ),
            },
          ]
          const activeIdx = Math.max(0, SPORT_TABS.findIndex((t) => t.id === deporteFiltro))
          return (
            <div className="relative grid grid-cols-4 sm:mx-auto sm:max-w-lg">
              {SPORT_TABS.map((item) => {
                const TabIcon = item.icon
                const count = filterCounts[item.id] ?? 0
                const active = deporteFiltro === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDeporteFiltro(item.id)}
                    className={`gq-tap relative z-10 inline-flex items-center justify-center gap-1 whitespace-nowrap pb-2.5 pt-1.5 text-[12px] font-bold transition-colors sm:gap-1.5 sm:text-[13.5px] ${
                      active
                        ? 'text-white'
                        : count === 0
                          ? 'text-slate-600 hover:text-slate-400'
                          : 'text-slate-500 hover:text-slate-200'
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
              <span
                aria-hidden="true"
                className="gq-tab-indicator pointer-events-none absolute bottom-0 left-0 flex w-1/4 justify-center px-2 sm:px-3"
                style={{ transform: `translateX(${activeIdx * 100}%)` }}
              >
                <span className="h-[2.5px] w-full rounded-full bg-[#38BDF8]" />
              </span>
            </div>
          )
        })()}
      </div>

      {/* Barra de progreso en espacio fijo (sin saltar el layout al actualizar) */}
      <div className="relative !mt-1 h-[2px] w-full overflow-hidden rounded-full bg-transparent">
        <div
          className={`gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent transition-opacity duration-200 ${
            refreshing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Buscador limpio minimalista */}
      <div className="relative !mt-1.5">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar equipo, ciudad o liga..."
          aria-label="Buscar equipo, ciudad o liga"
          className="w-full rounded-2xl border border-white/[0.07] bg-white/[0.04] py-2.5 pl-10 pr-10 text-[13px] text-white placeholder-slate-500 transition focus:border-[#38BDF8]/40 focus:outline-none"
        />
        <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500" />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpiar búsqueda"
            className="gq-tap absolute right-2.5 top-1/2 z-10 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="gq-card rounded-[22px] border border-white/10 px-5 py-10 text-center">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-slate-400">
            <Filter className="h-4.5 w-4.5" />
          </div>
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
      )}

      {filtered.length === 0 && !searchQuery.trim() && nextDay.status !== 'idle' && (
        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#38BDF8]/25 bg-[#00C8FF]/12 text-[#7DD3FC]">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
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
        const items = filtered.filter((p) => p.deporte === group.key)
        if (items.length === 0) return null

        return (
          <section key={group.key} className="space-y-2.5">
            <div className="gq-ios-reveal flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <SportIcon sport={group.key} />
                <h3 className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                  {group.label}
                </h3>
              </div>
              <span className="font-mono-num text-[11px] font-bold text-slate-500">
                {items.length}
              </span>
            </div>

            <div className="gq-stagger-fast space-y-2.5">
              {items.map((match) => {
                const isTrampa = match.filtro === 'trampa'
                const isPick = Boolean(pickMatchIds?.has(match.id))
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
                          ? `radial-gradient(ellipse 68% 72% at 6% 32%, ${homeCol}22 0%, transparent 70%), radial-gradient(ellipse 68% 72% at 94% 32%, ${awayCol}1F 0%, transparent 70%)`
                          : `radial-gradient(ellipse 72% 76% at 0% 34%, ${homeCol}52 0%, ${homeCol}1A 42%, transparent 74%), radial-gradient(ellipse 72% 76% at 100% 34%, ${awayCol}4A 0%, ${awayCol}17 42%, transparent 74%)`,
                        mixBlendMode: 'soft-light',
                        opacity: isLightTheme ? 0.40 : 0.46,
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

                    {/* Layout Apple Sports simétrico 3 columnas */}
                    <div className="relative z-10 grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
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

                      <div className="flex min-w-[76px] flex-col items-center justify-center text-center">
                        {hasScore ? (
                          <span
                            className={`font-mono-num text-[24px] font-black leading-none tracking-tight ${
                              flashIds.has(match.id) ? 'gq-score-flash ' : ''
                            }${isLive ? 'text-[#7DD3FC]' : 'text-white'}`}
                          >
                            {match.scoreLocal} <span className="text-[14px] font-normal text-slate-500">:</span> {match.scoreVisitante}
                          </span>
                        ) : (
                          <span className="font-mono-num text-[14px] font-extrabold text-white">
                            {match.horaVet.replace(' VET', '')}
                          </span>
                        )}
                        {b2bTeams.length > 0 && (isLive || isFinal || isPick) && (
                          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                            B2B
                          </span>
                        )}
                      </div>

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
