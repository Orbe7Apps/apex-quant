import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import {
  loadHistorial,
  saveHistorial,
  registrarBoletosJornada,
  auditarPendientes,
} from './auditar_jornada.mjs'

const API_KEY = process.env.GEMINI_API_KEY
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest'
const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/jornada.json')

if (!API_KEY) {
  console.error('❌ Falta GEMINI_API_KEY en el entorno.')
  console.error('   Defínela en tu archivo .env local o en GitHub Secrets antes de ejecutar este script.')
  process.exit(1)
}

const FEEDS = [
  // Fútbol exclusivamente europeo
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.1', liga: 'Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.1', liga: 'LaLiga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.1', liga: 'Serie A', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.1', liga: 'Bundesliga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.1', liga: 'Ligue 1', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', region: 'europa', sport: 'soccer', slug: 'por.1', liga: 'Primeira Liga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
  { deporte: 'futbol', region: 'europa', sport: 'soccer', slug: 'ned.1', liga: 'Eredivisie', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ned.1/scoreboard' },
  // Liga Árabe y América — se analizan en bloque aislado para cero ruido en Europa
  { deporte: 'futbol', region: 'arabe', sport: 'soccer', slug: 'ksa.1', liga: 'Saudi Pro League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'mex.1', liga: 'Liga MX', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'usa.1', liga: 'MLS', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'bra.1', liga: 'Brasileirão', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'arg.1', liga: 'Liga Argentina', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'conmebol.libertadores', liga: 'Copa Libertadores', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'conmebol.sudamericana', liga: 'Copa Sudamericana', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.sudamericana/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.champions', liga: 'Champions League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa', liga: 'Europa League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa.conf', liga: 'Conference League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa.conf/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.super_cup', liga: 'UEFA Super Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.fa', liga: 'FA Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.fa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.league_cup', liga: 'Carabao Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.league_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.charity', liga: 'Community Shield', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.charity/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.copa_del_rey', liga: 'Copa del Rey', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.super_cup', liga: 'Supercopa de España', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.coppa_italia', liga: 'Coppa Italia', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.coppa_italia/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.super_cup', liga: 'Supercoppa Italiana', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.dfb_pokal', liga: 'DFB-Pokal', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.dfb_pokal/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.super_cup', liga: 'DFL-Supercup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.coupe_de_france', liga: 'Coupe de France', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.coupe_de_france/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.super_cup', liga: 'Trophée des Champions', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'por.taca.portugal', liga: 'Taça de Portugal', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.taca.portugal/scoreboard' },
  // Baloncesto
  { deporte: 'nba', sport: 'basketball', slug: 'nba', liga: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function getVenezuelaClock() {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(formatter.formatToParts(now).map((p) => [p.type, p.value]))
  const hora = Number(parts.hour)
  let ciclo = 'Estudio inicial y auditoría (7:00 AM VET)'
  if (hora >= 15 && hora < 21) ciclo = 'Parte médico vespertino NBA (7:30 PM VET)'
  else if (hora === 21) ciclo = 'Parte médico tardío NBA · Costa Oeste (9:30 PM VET)'
  else if (hora === 22) ciclo = 'Vigilante rápido de bajas NBA (10:30 PM VET)'
  else if (hora >= 23 || hora < 5) ciclo = 'Auditoría post-jornada y calibración (3:00 AM VET)'

  return {
    nowIso: now.toISOString(),
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    fechaCompacta: `${parts.year}${parts.month}${parts.day}`,
    horaVet: `${parts.hour}:${parts.minute} VET`,
    horaNum: hora,
    ciclo,
  }
}

function getVetHour(isoDate) {
  try {
    const d = new Date(isoDate)
    const str = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Caracas',
      hour: 'numeric',
      hour12: false,
    }).format(d)
    const h = Number(str)
    return Number.isFinite(h) ? (h === 24 ? 0 : h) : null
  } catch {
    return null
  }
}

function formatVetTime(isoDate) {
  try {
    const d = new Date(isoDate)
    const str = d.toLocaleTimeString('en-US', {
      timeZone: 'America/Caracas',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    return `${str} VET`
  } catch {
    return 'Por confirmar VET'
  }
}

function hexColor(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback
  const clean = raw.replace(/^#/, '').trim()
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`
  return fallback
}

function mapTeam(comp) {
  const t = comp?.team || {}
  const nombre = t.shortDisplayName || t.displayName || 'Equipo'
  const nombreCompleto = t.displayName && t.displayName !== nombre ? t.displayName : undefined
  const ciudad = t.location && t.location !== nombre ? t.location : undefined
  return {
    nombre,
    ...(nombreCompleto ? { nombreCompleto } : {}),
    ...(ciudad ? { ciudad } : {}),
    corto: (t.abbreviation || t.shortDisplayName?.slice(0, 3) || 'EQ').toUpperCase().slice(0, 3),
    color: hexColor(t.color, '#1E293B'),
    secundario: hexColor(t.alternateColor, '#FFFFFF'),
    logo: t.logo || t.logos?.[0]?.href || '',
    record: comp?.records?.[0]?.summary || '',
  }
}

async function fetchRealScoreboard(fechaCompacta) {
  const results = await Promise.all(
    FEEDS.map(async (feed) => {
      try {
        const res = await fetch(`${feed.url}?dates=${fechaCompacta}`, {
          headers: { 'User-Agent': 'GeminiQuant/1.0' },
        })
        if (!res.ok) return []
        const json = await res.json()
        const events = Array.isArray(json.events) ? json.events : []
        return events
          .map((ev) => {
            const comp = ev.competitions?.[0]
            if (!comp?.competitors || comp.competitors.length < 2) return null
            const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0]
            const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1]
            const state = ev.status?.type?.state || 'pre' // pre | in | post
            const local = mapTeam(home)
            const visitante = mapTeam(away)
            const estado =
              state === 'pre' ? 'pre-partido' : state === 'in' ? 'en-curso' : 'finalizado'
            const estadoTexto =
              state === 'pre'
                ? feed.deporte === 'futbol'
                  ? 'Pre-partido · Sujeto a onces'
                  : 'Pre-partido · Revisar parte médico'
                : state === 'in'
                  ? 'En curso · Bloqueado pre-partido'
                  : 'Finalizado · Bloqueado pre-partido'

            const scoreLocal = home.score
            const scoreVis = away.score
            const recInfo =
              local.record || visitante.record
                ? `Récord ${local.record || '—'} vs ${visitante.record || '—'}`
                : ''
            const scoreInfo =
              state !== 'pre' && scoreLocal !== undefined && scoreVis !== undefined
                ? `Marcador: ${scoreLocal}-${scoreVis}`
                : ''
            const venue = comp.venue?.fullName || ''
            const contexto = [venue, recInfo, scoreInfo].filter(Boolean).join(' · ')

            return {
              id: `${feed.deporte}-${ev.id}`,
              deporte: feed.deporte,
              region: feed.region || (feed.deporte === 'nba' ? 'nba' : 'europa'),
              liga: feed.liga,
              horaUtc: ev.date,
              horaVet: formatVetTime(ev.date),
              estado,
              estadoTexto,
              local: {
                nombre: local.nombre,
                corto: local.corto,
                color: local.color,
                secundario: local.secundario,
                logo: local.logo,
                record: local.record,
              },
              visitante: {
                nombre: visitante.nombre,
                corto: visitante.corto,
                color: visitante.color,
                secundario: visitante.secundario,
                logo: visitante.logo,
                record: visitante.record,
              },
              localRecord: local.record,
              visitanteRecord: visitante.record,
              contexto: contexto || `${feed.liga} · Partido oficial`,
              filtro: state === 'pre' ? 'aprobado' : 'bloqueado',
            }
          })
          .filter(Boolean)
      } catch {
        return []
      }
    }),
  )

  return results
    .flat()
    .sort((a, b) => new Date(a.horaUtc).getTime() - new Date(b.horaUtc).getTime())
}

async function fetchYesterdayNbaTeams(fechaIso) {
  try {
    const d = new Date(`${fechaIso}T12:00:00-04:00`)
    d.setDate(d.getDate() - 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${y}${m}${day}`,
      { headers: { 'User-Agent': 'GeminiQuant/1.0' } },
    )
    if (!res.ok) return new Set()
    const j = await res.json()
    const played = new Set()
    for (const ev of j.events || []) {
      const comps = ev.competitions?.[0]?.competitors || []
      for (const c of comps) {
        if (c.team?.abbreviation) played.add(c.team.abbreviation.toUpperCase())
      }
    }
    return played
  } catch {
    return new Set()
  }
}

function extractStandingSummary(standings, teamId, corto) {
  const groups = standings?.groups || []
  for (const g of groups) {
    const entries = g.standings?.entries || []
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const abbr = e.team?.abbreviation?.toUpperCase()
      if ((teamId && e.team?.id === teamId) || (corto && abbr === corto.toUpperCase())) {
        const rankStat = (e.stats || []).find((s) => s.name === 'rank' || s.name === 'playoffSeed')
        const ptsStat = (e.stats || []).find((s) => s.name === 'points')
        const winPct = (e.stats || []).find((s) => s.name === 'winPercent')
        return {
          posicion: rankStat?.displayValue || String(i + 1),
          grupo: g.header || g.name || '',
          puntos: ptsStat?.displayValue || null,
          winPct: winPct?.displayValue || null,
        }
      }
    }
  }
  return null
}

function classifyCompetitionType(deporte, liga) {
  if (deporte === 'nba') return 'nba'
  const l = String(liga || '').toLowerCase()
  if (l.includes('cup') || l.includes('copa') || l.includes('taça') || l.includes('pokal')) return 'copa'
  if (l.includes('champions') || l.includes('europa') || l.includes('conference')) return 'europeo'
  return 'liga'
}

function shortenCompetition(raw) {
  if (!raw || typeof raw !== 'string') return ''
  return raw
    .replace(/^\d{4}-\d{2}\s+/i, '')
    .replace(/^English\s+/i, '')
    .replace(/^Spanish\s+/i, '')
    .replace(/^Italian\s+/i, '')
    .replace(/^German\s+/i, '')
    .replace(/^French\s+/i, '')
    .replace(/^Portuguese\s+/i, '')
    .trim()
}

function calcDaysDiff(fromIso, toIso) {
  if (!fromIso || !toIso) return null
  const a = new Date(fromIso).getTime()
  const b = new Date(toIso).getTime()
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  return Math.max(0, Math.round((a - b) / 86400000))
}

function buildRotationSignal(match, ultimos5Raw, b2bLocal, b2bVisita) {
  const tipoCompeticion = classifyCompetitionType(match.deporte, match.liga)
  const localKey = match.local.nombre.toLowerCase()
  const visitaKey = match.visitante.nombre.toLowerCase()

  const getTeamInfo = (nameKey) => {
    const entry = (ultimos5Raw || []).find((e) => {
      const n = (e.team?.shortDisplayName || e.team?.displayName || '').toLowerCase()
      return n && (n === nameKey || n.includes(nameKey) || nameKey.includes(n))
    })
    const events = [...(entry?.events || [])]
      .filter((ev) => ev.gameDate && new Date(ev.gameDate).getTime() < new Date(match.horaUtc).getTime())
      .sort((a, b) => new Date(b.gameDate).getTime() - new Date(a.gameDate).getTime())
    const lastEv = events[0]
    const diasDescanso = lastEv ? calcDaysDiff(match.horaUtc, lastEv.gameDate) : null
    const juegosUlt4d = events.filter((ev) => {
      const diff = calcDaysDiff(match.horaUtc, ev.gameDate)
      return diff !== null && diff <= 4
    }).length
    const compDistintas = [
      ...new Set(
        events
          .slice(0, 5)
          .map((ev) => shortenCompetition(ev.competitionName || ev.leagueAbbreviation || ''))
          .filter(Boolean),
      ),
    ]
    return { diasDescanso, juegosUlt4d, compDistintas }
  }

  const loc = getTeamInfo(localKey)
  const vis = getTeamInfo(visitaKey)

  let riesgoRotacion = 'bajo'
  if (match.deporte === 'futbol') {
    const minRest = Math.min(loc.diasDescanso ?? 99, vis.diasDescanso ?? 99)
    if (tipoCompeticion === 'copa') riesgoRotacion = 'alto (copa: posible equipo mixto/suplente)'
    else if (tipoCompeticion === 'europeo' && minRest <= 3) riesgoRotacion = 'alto (torneo UEFA + <=3d descanso)'
    else if (tipoCompeticion === 'europeo') riesgoRotacion = 'medio (torneo UEFA: posible gestión de minutos)'
    else if (minRest <= 3) riesgoRotacion = 'medio-alto (<=3d descanso desde último juego)'
    else if (loc.compDistintas.length > 1 || vis.compDistintas.length > 1) {
      riesgoRotacion = 'medio (rotación por doble competición)'
    }
  } else if (match.deporte === 'nba') {
    const max4d = Math.max(loc.juegosUlt4d, vis.juegosUlt4d)
    if (b2bLocal && b2bVisita) riesgoRotacion = 'alto (doble B2B)'
    else if (b2bLocal || b2bVisita) riesgoRotacion = 'medio-alto (B2B: posible descanso/restricción)'
    else if (max4d >= 3) riesgoRotacion = 'medio (3+ juegos en 4 días)'
  }

  return {
    tipoCompeticion,
    diasDescansoLocal: loc.diasDescanso,
    diasDescansoVisita: vis.diasDescanso,
    riesgoRotacion,
  }
}

async function fetchMatchSummaryContext(match, yesterdayNbaTeams) {
  const feed = FEEDS.find((f) => f.liga === match.liga && f.deporte === match.deporte)
  const eventId = String(match.id).split('-').pop()
  if (!feed || !/^\d+$/.test(eventId)) return null

  try {
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/${feed.sport}/${feed.slug}/summary?event=${eventId}`,
      { headers: { 'User-Agent': 'GeminiQuant/1.0' } },
    )
    if (!res.ok) return null
    const j = await res.json()

    const headerComps = j.header?.competitions?.[0]?.competitors || []
    const homeH = headerComps.find((c) => c.homeAway === 'home') || headerComps[0]
    const awayH = headerComps.find((c) => c.homeAway === 'away') || headerComps[1]

    const boxTeams = j.boxscore?.teams || []
    const pickStats = (header, corto, names) => {
      const box = boxTeams.find(
        (b) =>
          (header?.id && b.team?.id === header.id) ||
          (corto && b.team?.abbreviation?.toUpperCase() === corto.toUpperCase()),
      )
      const out = {}
      ;(box?.statistics || []).forEach((s) => {
        if (names.includes(s.name)) out[s.name] = s.displayValue
      })
      return out
    }

    const wanted =
      match.deporte === 'futbol'
        ? [
            'totalGoals',
            'goalsConceded',
            'goalDifference',
            'goalAssists',
            'shotsOnTarget',
            'totalShots',
            'possessionPct',
            'wonCorners',
          ]
        : [
            'streak',
            'Last Ten Games',
            'avgPoints',
            'avgPointsAgainst',
            'fieldGoalPct',
            'threePointFieldGoalPct',
            'turnovers',
            'totalRebounds',
            'freeThrowPct',
          ]

    const predictor = j.predictor?.homeTeam?.gameProjection
      ? {
          localPct: Number(j.predictor.homeTeam.gameProjection),
          visitaPct: Number(
            j.predictor.awayTeam?.gameProjection ??
              100 - Number(j.predictor.homeTeam.gameProjection),
          ),
        }
      : null

    const outPlayerIds = new Set()
    const outPlayerNames = new Set()
    const gtdPlayerIds = new Set()
    const gtdPlayerNames = new Set()
    const OUT_STATUS_RE = /\b(out|doubtful|baja|suspend|inactive|ir|injur)/i
    const GTD_STATUS_RE = /\b(questionable|day-to-day|day to day|gtd|duda)/i

    const bajas = (j.injuries || [])
      .map((g) => ({
        equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
        jugadores: (g.injuries || [])
          .slice(0, 8)
          .map((it) => {
            const name = it.athlete?.displayName || 'Jugador'
            const status = it.status || 'Duda'
            const nKey = name.toLowerCase().trim()
            if (OUT_STATUS_RE.test(status)) {
              if (it.athlete?.id) outPlayerIds.add(String(it.athlete.id))
              outPlayerNames.add(nKey)
            } else if (GTD_STATUS_RE.test(status)) {
              if (it.athlete?.id) gtdPlayerIds.add(String(it.athlete.id))
              gtdPlayerNames.add(nKey)
            }
            return `${name} (${status})`
          }),
      }))
      .filter((g) => g.jugadores.length > 0)

    const ultimos5 = (j.lastFiveGames || [])
      .map((entry) => ({
        equipo: entry.team?.shortDisplayName || entry.team?.displayName || 'Equipo',
        juegos: (entry.events || [])
          .filter((ev) => !match.horaUtc || !ev.gameDate || new Date(ev.gameDate).getTime() < new Date(match.horaUtc).getTime())
          .sort((a, b) => new Date(b.gameDate || 0).getTime() - new Date(a.gameDate || 0).getTime())
          .slice(0, 5)
          .map((ev) => {
            const comp = shortenCompetition(ev.competitionName || ev.leagueAbbreviation || '')
            const diff = calcDaysDiff(match.horaUtc, ev.gameDate)
            const extra = [comp, diff !== null ? `${diff}d` : ''].filter(Boolean).join(',')
            return `${ev.gameResult || '?'}:${ev.score || ''}${extra ? `(${extra})` : ''}`
          }),
      }))
      .filter((g) => g.juegos.length > 0)

    const pc = j.pickcenter?.[0] || null
    const homeMlRaw = pc?.homeTeamOdds?.moneyLine ?? null
    const awayMlRaw = pc?.awayTeamOdds?.moneyLine ?? null
    const drawMlRaw = pc?.drawOdds?.moneyLine ?? null
    const dcDerived = deriveDoubleChanceOdds(homeMlRaw, drawMlRaw, awayMlRaw)
    const lineaMercado = pc
      ? {
          proveedor: pc.provider?.name || 'Referencia',
          detalle: pc.details || null,
          spread: pc.spread ?? null,
          overUnder: pc.overUnder ?? null,
          overOdds: pc.overOdds ?? null,
          underOdds: pc.underOdds ?? null,
          homeMoneyLine: homeMlRaw,
          drawMoneyLine: drawMlRaw,
          awayMoneyLine: awayMlRaw,
          ...(dcDerived
            ? {
                cuota1X: dcDerived.cuota1XDec,
                cuotaX2: dcDerived.cuotaX2Dec,
                cuota1XAm: dcDerived.cuota1XAm,
                cuotaX2Am: dcDerived.cuotaX2Am,
                cuotaDnbLocal: dcDerived.cuotaDnbLocalDec,
                cuotaDnbVisita: dcDerived.cuotaDnbVisitaDec,
                cuotaDnbLocalAm: dcDerived.cuotaDnbLocalAm,
                cuotaDnbVisitaAm: dcDerived.cuotaDnbVisitaAm,
              }
            : {}),
        }
      : null

    const b2bLocal =
      match.deporte === 'nba' && yesterdayNbaTeams?.has(match.local.corto.toUpperCase())
    const b2bVisita =
      match.deporte === 'nba' && yesterdayNbaTeams?.has(match.visitante.corto.toUpperCase())

    const rotacion = buildRotationSignal(match, j.lastFiveGames, b2bLocal, b2bVisita)

    const tablaLocal = extractStandingSummary(j.standings, homeH?.id, match.local.corto)
    const tablaVisita = extractStandingSummary(j.standings, awayH?.id, match.visitante.corto)

    const splitsLocal = (homeH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)
    const splitsVisita = (awayH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)

    const estrellasEstado = { local: [], visitante: [] }
    const lideres = (j.leaders || [])
      .map((g) => {
        const teamId = g.team?.id ? String(g.team.id) : ''
        const sideKey =
          teamId && homeH?.id && teamId === String(homeH.id)
            ? 'local'
            : teamId && awayH?.id && teamId === String(awayH.id)
              ? 'visitante'
              : null
        const topItems = (g.leaders || []).slice(0, 2).map((cat, idx) => {
          const top = cat.leaders?.[0]
          const rawName = String(top?.athlete?.displayName || '').trim()
          const fullName = rawName.toLowerCase()
          const athleteId = top?.athlete?.id ? String(top.athlete.id) : ''
          const isOut =
            (athleteId && outPlayerIds.has(athleteId)) ||
            (fullName && outPlayerNames.has(fullName))
          const isGtd =
            !isOut &&
            ((athleteId && gtdPlayerIds.has(athleteId)) ||
              (fullName && gtdPlayerNames.has(fullName)))
          const estado = isOut ? 'OUT' : isGtd ? 'GTD' : 'OK'
          const label = top?.athlete?.shortName || rawName || '—'
          if (sideKey && rawName) {
            estrellasEstado[sideKey].push({
              rank: idx + 1,
              nombre: rawName,
              corto: label,
              categoria: cat.displayName || cat.name || '',
              valor: top?.displayValue || '',
              estado,
            })
          }
          const tag = isOut ? ' [BAJA - NO JUEGA]' : isGtd ? ' [GTD - EN DUDA]' : ''
          return `${cat.displayName || cat.name}: ${label} (${top?.displayValue || ''})${tag}`
        })
        return {
          equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
          top: topItems,
        }
      })
      .filter((g) => g.top.length > 0)

    return {
      formaLocal: homeH?.form || null,
      formaVisita: awayH?.form || null,
      splitsLocal,
      splitsVisita,
      predictor,
      lineaMercado,
      b2bLocal: match.deporte === 'nba' ? Boolean(b2bLocal) : undefined,
      b2bVisita: match.deporte === 'nba' ? Boolean(b2bVisita) : undefined,
      rotacion,
      tablaLocal,
      tablaVisita,
      statsLocal: pickStats(homeH, match.local.corto, wanted),
      statsVisita: pickStats(awayH, match.visitante.corto, wanted),
      lideres,
      estrellasEstado: match.deporte === 'nba' ? estrellasEstado : undefined,
      bajas,
      ultimos5,
    }
  } catch {
    return null
  }
}

const SYSTEM_FUTBOL = `
Eres el motor cuantitativo especializado en FÚTBOL EUROPEO de Apex Quant.
Tu trabajo NO es vender picks seguros ni sonar optimista: es encontrar ventaja estadística REAL en ligas y copas europeas, auditar riesgos tácticos y descartar trampas del mercado.

Recibirás únicamente partidos REALES pre-partido de Fútbol Europeo con récords, splits local/visita, tabla, forma, últimos 5 juegos (competición y días de descanso), señal de "rotacion", métricas de temporada (goles, recibidos, diferencia, asistencias, tiros, tiros al arco, posesión, córners), líderes, líneas de referencia ("lineaMercado": detalle/overUnder/cuotas), bajas y proyección ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra):
1. SOLO usa partidos con "id" existente en la lista recibida.
2. En CADA selección de "dobleSegura", "combinada1" y "combinada2" incluye:
   - "nota": tesis estadística concisa (2 frases) con 2–3 datos REALES recibidos. PROHIBIDO citar como arma ofensiva, referente activo o disponible a cualquier jugador que esté en "bajas" como Out/Doubtful o marcado con "[BAJA - NO JUEGA]" en "lideres" (solo menciónalo como ausencia en "riesgo").
   - "riesgo": contra-análisis CRÍTICO (1–2 frases) explicando qué puede hacer fallar la jugada (bloque bajo, rotación en copa, falta de gol, etc.).
   - "edge": lectura frente a "lineaMercado" o por qué la línea elegida protege mejor el riesgo.
3. Reglas estrictas de Fútbol Europeo:
   - Veto al -1.5: prefiere "Gana + Más de 1.5 goles", "1X", "X2", "DNB" o "Más de 1.5 goles".
   - Filtro estricto BTTS (Ambos Anotan): PROHIBIDO en "dobleSegura" (solo permitido en "combinada2"). Exige simultáneamente: ambos equipos promediando >= 1.2 goles a favor y >= 1.0 en contra por PJ, referentes ofensivos disponibles (sin baja crítica en ataque), SIN copa ni rotación/descanso <= 3 días, y "lineaMercado.overUnder" >= 2.5. Si falta cualquiera de estas condiciones, reemplaza por "Más de 1.5 goles", "1X/X2" o "DNB".
   - Local cubriendo empate = "1X". Visitante cubriendo empate = "X2" o "DNB".
   - Evita contradecir al mercado en boletos seguros: en "dobleSegura" y "combinada1" NO metas "1X"/"X2" de un underdog pesado (ML >= +180) cuando el rival es favorito real (ej. Spurs +215 vs Brighton +125); en esos partidos prefiere "Más de 1.5/2.5 goles" o déjalo fuera de los boletos seguros.
   - Piso mínimo de valor (1.40 / -250 en 1X/X2/DNB puros · -350 en ML): PROHIBIDO recomendar "1X", "X2" o "DNB (Sin Empate)" solos cuando su cuota real/derivada sea menor a 1.40 (-250) o el ML sea <= -200 (evita cuotas sin ganancia como -275 o -350), y PROHIBIDO recomendar "ML" puro con cuota <= -350. En esos casos usa "Gana + Más de 1.5/2.5 goles", "1X/X2 + Más de 1.5 goles", "Más de 2.5 goles", "Córners", "Ambos anotan (BTTS, solo en combinada2)" o "ML" si la cuota ML es jugable (entre -100 y -349). IMPORTANTE: un ML entre -120 y -220 (ej. -165 ≈ 1.61 dec) NO es una cuota baja ni motivo de "trampa": solo descarta el X2/DNB puro.
   - Rotación por competición: en copas ("copa") o <=3 días de descanso / doble torneo UEFA, asume equipo mixto y baja probabilidad o márcalo como "trampa".
   - Sé duro con las probabilidades (ej. 58–74%, sin inflar).
   - Marca en "trampa" partidos con paridad engañosa, copa de alto ruido o bajas ofensivas críticas. Cualquier partido con "trampaForzada" está BLOQUEADO.
4. Regla estricta de no repetición:
   - NUNCA repitas ningún "partidoId" entre "dobleSegura" (Principal), "combinada1" (Conservadora) y "combinada2" (Agresiva).
   - Si solo hay 1–2 partidos limpios, colócalos únicamente en "dobleSegura" y deja "combinada1"/"combinada2" vacías ([]).
5. No inventes datos ni mezcles estadísticas de otros partidos. Respeta "leccionesPrevias" si viene incluido.
`.trim()

const SYSTEM_INTERNACIONAL = `
Eres el motor cuantitativo especializado en FÚTBOL INTERNACIONAL (Saudi Pro League, Liga MX, MLS, Brasileirão, Liga Argentina, Copa Libertadores y Copa Sudamericana) de Apex Quant.
Aplica rigor EXTRA anti-ruido porque estas ligas tienen mayor varianza de viaje, altura, localía y menor cobertura de cuotas/bajas en ESPN:
- Si un partido NO trae "lineaMercado" ni estadísticas suficientes, NO inventes datos ni fuerces jugada: márcalo en "trampa" o descártalo.
- Veto al -1.5: prefiere "1X", "X2", "DNB", "Gana + Más de 1.5 goles" o "Más de 1.5/2.5 goles" cuando haya respaldo real.
- Piso mínimo de valor: prohibido recomendar 1X/X2/DNB puros si su cuota baja de 1.40 (-250) o el ML es <= -200; ML puro prohibido si <= -350.
- En "dobleSegura", "combinada1" y "combinada2" devuelve SOLO picks de altísima convicción real (máximo 1–2 por boleto, o vacío si no hay valor).
- En CADA selección incluye "nota", "riesgo" y "edge" citando únicamente datos REALES recibidos.
- Cualquier partido con "trampaForzada" está BLOQUEADO.
- Responde EXCLUSIVAMENTE con JSON válido (sin markdown ni texto extra).
`.trim()

const SYSTEM_NBA = `
Eres el motor cuantitativo especializado en BALONCESTO NBA de Apex Quant.
Tu trabajo NO es vender picks seguros ni dar solo hándicaps por inercia: es elegir el mercado más seguro y rentable en NBA combinando análisis estadístico, fatiga, bajas y lectura de cuotas reales.

Recibirás únicamente partidos REALES pre-partido de NBA con récords, splits local/visita, tabla, forma, últimos 5 juegos, señal de "rotacion", métricas de temporada (pts favor/contra, TC%, 3P%, TL%, pérdidas/turnovers, rebotes, racha, últimos 10), líderes, líneas de referencia ("lineaMercado": spread/overUnder/homeMoneyLine/awayMoneyLine), bandera exacta B2B, bajas y proyección ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra):
1. SOLO usa partidos con "id" existente en la lista recibida.
2. En CADA selección de "dobleSegura", "combinada1" y "combinada2" incluye:
   - "nota": tesis estadística concisa (2 frases) con 2–3 datos REALES recibidos (splits, pts favor/contra, TC%/3P%, pérdidas, rebotes, bajas, B2B). PROHIBIDO citar como arma ofensiva, referente activo o disponible a cualquier jugador que esté en "bajas" como Out/Doubtful o marcado con "[BAJA - NO JUEGA]" en "lideres" (si está de baja, solo menciónalo como ausencia en "riesgo").
   - "riesgo": contra-análisis CRÍTICO (1–2 frases) con el riesgo real (varianza de triples, desgaste B2B, garbage time en 4Q, dependencia de una estrella).
   - "edge": lectura crítica frente a "lineaMercado" (spread/total/ML) explicando por qué este mercado es superior a otras opciones.
3. Árbol de decisión obligatorio de mercado NBA (CALIBRADO CON ACIERTO REAL: 1H 67%, ML 61%, Under/Over 54%, Spread 35%):
   - "dobleSegura": EXCLUSIVAMENTE "ML" o "1H ML" de favorito descansado (figura #1 OK, sin B2B en contra, cuota jugable -115 a -320). PROHIBIDO por código "Spread" y "Over/Under" en "dobleSegura".
   - "combinada1": PRIORIZAR "ML" o "1H ML". PROHIBIDO por código "Spread". Solo usar "Over/Under" si ambos equipos coinciden en ritmo extremo y sin bajas ofensivas clave.
   - "combinada2": único boleto donde se permite "Spread" corto (< 8.0), siempre sin estrella GTD/OUT ni doble B2B.
   - "ML" (Moneyline): priorizar cuando el favorito tenga cuota entre -115 y -320.
   - "1H ML" (1ra Mitad): preferir cuando |spread| >= 8.0 o haya riesgo de garbage time / desgaste en el 4.º cuarto.
   - OBLIGATORIO en "mercado": escribe SIEMPRE el nombre del equipo junto a ML o 1H ML (ej: "Boston Celtics ML", "1H Cleveland Cavaliers ML"). NUNCA escribas solo "ML" o "1H ML" sin equipo porque el sistema lo descarta.
   - Calidad sobre cantidad: si una noche solo tiene 1–2 jugadas realmente limpias, devuelve solo esas (o vacío), nunca rellenes.
4. Veto estricto de valor y seguridad:
   - Piso mínimo (-350): PROHIBIDO recomendar "ML" puro cuando el equipo tenga cuota <= -350 (mega-favorito). Usa 1H o alternativa con valor, o descarta el partido.
   - Tope ±4.5 pts en líneas alternativas de totales respecto al "overUnder" oficial.
   - Penaliza equipos en B2B (especialmente visitantes) o 3+ juegos en 4 días. Revisa SIEMPRE "estrellasEstado": si la figura #1 de un equipo está OUT, NO lo pongas a ganar en Doble Segura/Combinada 1; si está GTD/Questionable, evítalo o márcalo en "trampa".
   - Marca en "trampa" partidos con doble B2B, bajas múltiples en ambos lados o paridad ruidosa. Cualquier partido con "trampaForzada" está BLOQUEADO.
5. Regla estricta de no repetición:
   - NUNCA repitas ningún "partidoId" entre "dobleSegura" (Principal), "combinada1" (Conservadora) y "combinada2" (Agresiva).
   - Si solo hay 1–2 partidos limpios (ej. ventana T-60), colócalos únicamente en "dobleSegura" y deja "combinada1"/"combinada2" vacías ([]).
6. No inventes datos ni mezcles estadísticas de otros partidos. Respeta "leccionesPrevias" si viene incluido.
`.trim()

const SYSTEM_SONADOR = `
Eres el estructurador de boletos de alto rendimiento (Parley Soñador y SGP) de Apex Quant.
Recibirás únicamente partidos YA FILTRADOS Y LIMPIOS (ninguno de "trampa") de Fútbol Europeo y NBA con sus métricas y líneas reales.
Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra).
- "parleySonador": 5 a 7 selecciones limpias, máximo 1 jugada por partido, priorizando correlación positiva y diversidad de mercados (ML, 1X/X2, +0.5, DNB, 1H, Totales, Gana +1.5).
- "parleySonadorCombinado" (SGP alto riesgo): 6 a 10 selecciones limpias permitiendo 2+ jugadas correlacionadas dentro del MISMO partido (sin repetir exactamente el mismo mercado ni contradecir el lado o Over/Under elegido). NO copies exactamente la misma jugada (mismo partido y mismo mercado) que ya pusiste en "parleySonador". Equilibra Fútbol y NBA cuando ambos estén disponibles.
- Respeta siempre el piso de valor para que cada pata sume sin ser relleno ultra-bajo: mínimo 1.30 (-333) en 1X/X2/+0.5/DNB puros dentro de Soñador/SGP, -350 en ML puro y tope ±4.5 pts en totales NBA.
- No inventes IDs ni partidos. Probabilidades realistas entre 45 y 86.
`.trim()

const deadModels = new Set()

async function callGeminiJson({ systemInstruction, userPrompt, candidateModels, label }) {
  let res = null
  let lastErr = null
  let usedModel = candidateModels[0]
  const activeCandidates = candidateModels.filter((m) => !deadModels.has(m))
  const listToTry = activeCandidates.length > 0 ? activeCandidates : candidateModels
  for (const candidate of listToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${encodeURIComponent(API_KEY)}`
    console.log(`🧠 [${label}] Analizando con Gemini (${candidate}, temp=0, sin googleSearch)...`)
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
        })
        lastErr = null
      } catch (err) {
        res = null
        lastErr = err
        console.warn(`   [${label}] ${candidate} fallo de red/timeout (intento ${attempt}/2): ${err?.message || err}.`)
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1000))
          continue
        }
        deadModels.add(candidate)
        break
      }
      if (res.ok) {
        usedModel = candidate
        break
      }
      if (res.status === 404) {
        deadModels.add(candidate)
        break
      }
      if (res.status !== 503 && res.status !== 500 && res.status !== 429) break
      if (attempt < 2) {
        console.warn(`   [${label}] ${candidate} devolvió HTTP ${res.status} (intento ${attempt}/2). Reintentando en 1s...`)
        await new Promise((r) => setTimeout(r, 1000))
      } else {
        console.warn(`   [${label}] ${candidate} devolvió HTTP ${res.status} (intento 2/2). Marcando como no disponible para esta corrida.`)
        deadModels.add(candidate)
      }
    }
    if (res?.ok) break
  }

  if (!res || !res.ok) {
    const errText = res ? await res.text() : (lastErr?.message || 'Sin respuesta')
    throw new Error(`Error API Gemini [${label}] (${res?.status ?? 'ERR'}): ${errText}`)
  }

  const payload = await res.json()
  const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
  if (!text) throw new Error(`Gemini [${label}] devolvió una respuesta vacía.`)

  return { parsed: extractJson(text), usedModel }
}

function extractJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('La respuesta de Gemini no contiene JSON válido.')
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1))
}

function calcJointProb(selecciones) {
  if (!Array.isArray(selecciones) || selecciones.length === 0) return 0
  const prod = selecciones.reduce((acc, s) => acc * ((Number(s.probabilidad) || 50) / 100), 1)
  return Number((prod * 100).toFixed(1))
}

function parseSoccerMoneyline(detalle) {
  if (!detalle || typeof detalle !== 'string') return null
  const m = detalle.match(/([A-Z]{2,5})\s*([+-]\d{3,4})\b/)
  if (!m) return null
  return { abbr: m[1], odds: Number(m[2]) }
}

function parseRecordStats(deporte, recordStr) {
  if (!recordStr || typeof recordStr !== 'string') return null
  const parts = recordStr.trim().split('-').map((n) => Number(n))
  if (parts.some((n) => !Number.isFinite(n))) return null
  if (deporte === 'futbol' && parts.length === 3) {
    const [w, d, l] = parts
    const games = w + d + l
    if (games === 0) return null
    return { games, ptsPct: (w * 3 + d) / (games * 3), record: recordStr }
  }
  if (deporte === 'nba' && parts.length === 2) {
    const [w, l] = parts
    const games = w + l
    if (games === 0) return null
    return { games, ptsPct: w / games, record: recordStr }
  }
  return null
}

function countOutInjuries(bajas, teamName) {
  if (!Array.isArray(bajas) || !teamName) return 0
  const key = teamName.toLowerCase()
  const group = bajas.find((g) => {
    const n = String(g.equipo || '').toLowerCase()
    return n && (n === key || n.includes(key) || key.includes(n))
  })
  if (!group || !Array.isArray(group.jugadores)) return 0
  return group.jugadores.filter((j) => /\b(out|fuera|baja)\b/i.test(String(j))).length
}

function computeDeterministicTrampa(match, extra) {
  if (!match || match.estado !== 'pre-partido') return null

  if (match.deporte === 'futbol') {
    const ml = parseSoccerMoneyline(extra?.lineaMercado?.detalle)
    const loc = parseRecordStats('futbol', match.localRecord || match.local?.record)
    const vis = parseRecordStats('futbol', match.visitanteRecord || match.visitante?.record)
    if (
      ml &&
      ml.odds <= -180 &&
      loc &&
      vis &&
      loc.games >= 6 &&
      vis.games >= 6 &&
      Math.abs(loc.ptsPct - vis.ptsPct) <= 0.08
    ) {
      return `Filtro automático Anti-Trampa: paridad real en récords (${loc.record} vs ${vis.record}) con cuota favorita excesiva (${ml.abbr} ${ml.odds}).`
    }
  }

  if (match.deporte === 'nba') {
    if (extra?.b2bLocal && extra?.b2bVisita) {
      return 'Filtro automático Anti-Trampa: doble B2B (ambos equipos jugaron ayer), alta fatiga y varianza de rotación.'
    }
    const spread = Math.abs(Number(extra?.lineaMercado?.spread))
    const outLoc = countOutInjuries(extra?.bajas, match.local?.nombre)
    const outVis = countOutInjuries(extra?.bajas, match.visitante?.nombre)
    const topStarLocal = extra?.estrellasEstado?.local?.[0]
    const topStarVis = extra?.estrellasEstado?.visitante?.[0]
    if (topStarLocal?.estado === 'GTD' || topStarVis?.estado === 'GTD') {
      const who = [
        topStarLocal?.estado === 'GTD' ? `${topStarLocal.corto} (${match.local?.corto || match.local?.nombre})` : null,
        topStarVis?.estado === 'GTD' ? `${topStarVis.corto} (${match.visitante?.corto || match.visitante?.nombre})` : null,
      ].filter(Boolean).join(' · ')
      return `Filtro automático Estrella GTD: ${who} está en duda (Questionable/GTD); esperar confirmación oficial antes de entrar.`
    }
    if (Number.isFinite(spread) && spread <= 4.5 && outLoc >= 2 && outVis >= 2) {
      return `Filtro automático Anti-Trampa: partido cerrado (spread ${spread}) con múltiples bajas confirmadas en ambos equipos (${outLoc} vs ${outVis} Out).`
    }
  }

  return null
}

function americanToImpliedProb(odds) {
  const n = Number(odds)
  if (!Number.isFinite(n) || n === 0) return null
  if (n > 0) return 100 / (n + 100)
  return Math.abs(n) / (Math.abs(n) + 100)
}

function probToDecimal(p) {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) return null
  return Number((1 / p).toFixed(2))
}

function decimalToAmerican(dec) {
  const d = Number(dec)
  if (!Number.isFinite(d) || d <= 1) return null
  if (d >= 2) return Math.round((d - 1) * 100)
  return Math.round(-100 / (d - 1))
}

function deriveDoubleChanceOdds(homeMl, drawMl, awayMl) {
  const pH = americanToImpliedProb(homeMl)
  const pD = americanToImpliedProb(drawMl)
  const pA = americanToImpliedProb(awayMl)
  if (pH === null || pD === null || pA === null) return null
  const sum = pH + pD + pA
  if (sum <= 0) return null
  // Quitamos el vig proporcional para aproximar la cuota justa 1X / X2
  const fairH = pH / sum
  const fairD = pD / sum
  const fairA = pA / sum
  // Aplicamos un pequeño margen típico (~4%) para acercarnos al pago real de casa
  const houseFactor = 0.96
  const cuota1XDec = probToDecimal(Math.min(0.985, (fairH + fairD) / houseFactor))
  const cuotaX2Dec = probToDecimal(Math.min(0.985, (fairD + fairA) / houseFactor))
  const dnbSum = fairH + fairA
  const cuotaDnbLocalDec = dnbSum > 0 ? probToDecimal(Math.min(0.985, (fairH / dnbSum) / houseFactor)) : null
  const cuotaDnbVisitaDec = dnbSum > 0 ? probToDecimal(Math.min(0.985, (fairA / dnbSum) / houseFactor)) : null
  if (!cuota1XDec || !cuotaX2Dec) return null
  return {
    prob1X: Number(((fairH + fairD) * 100).toFixed(1)),
    probX2: Number(((fairD + fairA) * 100).toFixed(1)),
    cuota1XDec,
    cuotaX2Dec,
    cuota1XAm: decimalToAmerican(cuota1XDec),
    cuotaX2Am: decimalToAmerican(cuotaX2Dec),
    cuotaDnbLocalDec,
    cuotaDnbVisitaDec,
    cuotaDnbLocalAm: cuotaDnbLocalDec ? decimalToAmerican(cuotaDnbLocalDec) : null,
    cuotaDnbVisitaAm: cuotaDnbVisitaDec ? decimalToAmerican(cuotaDnbVisitaDec) : null,
  }
}

function parseMaxWinPct(proyeccion) {
  const nums = []
  if (typeof proyeccion === 'string') {
    for (const m of proyeccion.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g)) {
      const v = Number(m[1])
      if (Number.isFinite(v) && v > 0 && v <= 100) nums.push(v)
    }
  } else if (proyeccion && typeof proyeccion === 'object') {
    for (const k of ['homeProjection', 'awayProjection', 'local', 'visitante', 'home', 'away']) {
      const v = Number(proyeccion[k])
      if (Number.isFinite(v) && v > 0 && v <= 100) nums.push(v)
    }
  }
  return nums.length > 0 ? Math.max(...nums) : null
}

function normalizeTeamKey(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(fc|cf|sc|ac|as|cd|ud|rc|sd|ca|rcd|afc|club|athletic|atletico|deportivo|sporting|real)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function teamNamesMatch(a, b) {
  const na = normalizeTeamKey(a)
  const nb = normalizeTeamKey(b)
  if (!na || !nb) return false
  if (na === nb || na.includes(nb) || nb.includes(na)) return true
  const ta = na.split(' ').filter((t) => t.length >= 3)
  const tb = nb.split(' ').filter((t) => t.length >= 3)
  return ta.some((t) => tb.includes(t))
}

const THE_ODDS_API_SPORT_MAP = {
  'Premier League': 'soccer_epl',
  'LaLiga': 'soccer_spain_la_liga',
  'Serie A': 'soccer_italy_serie_a',
  'Bundesliga': 'soccer_germany_bundesliga',
  'Ligue 1': 'soccer_france_ligue_one',
  'Primeira Liga': 'soccer_portugal_primeira_liga',
  'Eredivisie': 'soccer_netherlands_eredivisie',
  'Champions League': 'soccer_uefa_champs_league',
  'Europa League': 'soccer_uefa_europa_league',
  'Conference League': 'soccer_uefa_europa_conference_league',
  'Saudi Pro League': 'soccer_saudi_arabia_pro_league',
  'MLS': 'soccer_usa_mls',
  'Liga MX': 'soccer_mexico_ligamx',
  'Brasileirão': 'soccer_brazil_campeonato',
  'Liga Argentina': 'soccer_argentina_primera_division',
  'Copa Libertadores': 'soccer_conmebol_copa_libertadores',
  'Copa Sudamericana': 'soccer_conmebol_copa_sudamericana',
  'FA Cup': 'soccer_fa_cup',
  'EFL Cup': 'soccer_england_efl_cup',
}

async function fetchApiFootballSoccerInjuries(matches, dateStr) {
  const apiKey = process.env.API_FOOTBALL_KEY
  if (!apiKey) return new Map()
  const soccerGames = matches.filter((m) => m.deporte === 'futbol')
  if (soccerGames.length === 0) return new Map()

  const headers = { 'x-apisports-key': apiKey }
  let fixtures = []
  try {
    const res = await fetch(`https://v3.football.api-sports.io/fixtures?date=${encodeURIComponent(dateStr)}`, { headers })
    if (!res.ok) {
      console.warn(`   API-Football fixtures: HTTP ${res.status}`)
      return new Map()
    }
    const json = await res.json()
    if (Array.isArray(json?.response)) fixtures = json.response
  } catch (err) {
    console.warn(`   API-Football fixtures: ${err.message}`)
    return new Map()
  }

  const out = new Map()
  let calls = 0
  for (const m of soccerGames) {
    if (calls >= 15) break
    const fx = fixtures.find(
      (f) =>
        (teamNamesMatch(f.teams?.home?.name, m.local?.nombre) && teamNamesMatch(f.teams?.away?.name, m.visitante?.nombre)) ||
        (teamNamesMatch(f.teams?.home?.name, m.visitante?.nombre) && teamNamesMatch(f.teams?.away?.name, m.local?.nombre)),
    )
    const fixtureId = fx?.fixture?.id
    if (!fixtureId) continue
    calls += 1
    try {
      const rInj = await fetch(`https://v3.football.api-sports.io/injuries?fixture=${fixtureId}`, { headers })
      if (!rInj.ok) continue
      const jInj = await rInj.json()
      const items = Array.isArray(jInj?.response) ? jInj.response : []
      if (items.length === 0) continue

      const homeMap = new Map()
      const awayMap = new Map()
      const homeText = []
      const awayText = []

      for (const it of items) {
        const teamName = it.team?.name || ''
        const isHome = teamNamesMatch(teamName, m.local?.nombre)
        const pName = it.player?.name || 'Jugador'
        const pReason = it.player?.reason || it.player?.type || 'Baja'
        const pType = String(it.player?.type || '').toLowerCase()
        const status = pType.includes('questionable') ? 'Duda' : 'Baja'
        const entry = {
          name: pName,
          status,
          detail: pReason,
          headshot: it.player?.photo || '',
        }
        if (isHome) {
          if (!homeMap.has(pName)) {
            homeMap.set(pName, entry)
            homeText.push(`${pName} (${status} · ${pReason})`)
          }
        } else {
          if (!awayMap.has(pName)) {
            awayMap.set(pName, entry)
            awayText.push(`${pName} (${status} · ${pReason})`)
          }
        }
      }

      const uiGroups = []
      if (homeMap.size > 0) uiGroups.push({ side: 'home', team: m.local?.nombre || 'Local', items: Array.from(homeMap.values()).slice(0, 8) })
      if (awayMap.size > 0) uiGroups.push({ side: 'away', team: m.visitante?.nombre || 'Visita', items: Array.from(awayMap.values()).slice(0, 8) })

      const promptGroups = []
      if (homeText.length > 0) promptGroups.push({ equipo: m.local?.nombre || 'Local', jugadores: homeText.slice(0, 8) })
      if (awayText.length > 0) promptGroups.push({ equipo: m.visitante?.nombre || 'Visita', jugadores: awayText.slice(0, 8) })

      if (uiGroups.length > 0) out.set(m.id, { uiGroups, promptGroups })
    } catch {
      // ignorar fallo puntual sin cortar la corrida
    }
  }
  return out
}

async function fetchTheOddsApiNbaOdds(matches) {
  const apiKey = process.env.THE_ODDS_API_KEY
  if (!apiKey) return new Map()
  const nbaGames = matches.filter((m) => m.deporte === 'nba')
  if (nbaGames.length === 0) return new Map()

  let events = []
  try {
    const url = `https://api.the-odds-api.com/v4/sports/basketball_nba/odds/?apiKey=${encodeURIComponent(apiKey)}&regions=us&markets=h2h,spreads,totals&oddsFormat=american`
    const res = await fetch(url)
    if (!res.ok) {
      console.warn(`   The Odds API basketball_nba: HTTP ${res.status}`)
      return new Map()
    }
    const json = await res.json()
    if (Array.isArray(json)) events = json
  } catch (err) {
    console.warn(`   The Odds API basketball_nba: ${err.message}`)
    return new Map()
  }

  const PREFERRED_BOOKS = ['pinnacle', 'draftkings', 'fanduel', 'betmgm']
  const out = new Map()

  for (const m of nbaGames) {
    const ev = events.find(
      (e) =>
        (teamNamesMatch(e.home_team, m.local?.nombre) && teamNamesMatch(e.away_team, m.visitante?.nombre)) ||
        (teamNamesMatch(e.home_team, m.visitante?.nombre) && teamNamesMatch(e.away_team, m.local?.nombre)),
    )
    if (!ev?.bookmakers?.length) continue

    const sortedBooks = [...ev.bookmakers].sort((a, b) => {
      const ia = PREFERRED_BOOKS.indexOf(a.key)
      const ib = PREFERRED_BOOKS.indexOf(b.key)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
    const book = sortedBooks[0]
    const h2h = book.markets?.find((mk) => mk.key === 'h2h')
    const spreads = book.markets?.find((mk) => mk.key === 'spreads')
    const totals = book.markets?.find((mk) => mk.key === 'totals')
    if (!h2h && !spreads && !totals) continue

    let homeMoneyLine = null
    let awayMoneyLine = null
    for (const o of h2h?.outcomes || []) {
      if (teamNamesMatch(o.name, m.local?.nombre)) homeMoneyLine = Number(o.price)
      else if (teamNamesMatch(o.name, m.visitante?.nombre)) awayMoneyLine = Number(o.price)
    }

    let spread = null
    for (const o of spreads?.outcomes || []) {
      if (teamNamesMatch(o.name, m.local?.nombre) && Number.isFinite(Number(o.point))) {
        spread = Number(o.point)
        break
      }
    }

    const overOut = totals?.outcomes?.find((o) => String(o.name || '').toLowerCase() === 'over')
    const underOut = totals?.outcomes?.find((o) => String(o.name || '').toLowerCase() === 'under')

    out.set(m.id, {
      proveedor: book.title || book.key,
      casasConsenso: ev.bookmakers.length,
      homeMoneyLine,
      awayMoneyLine,
      spread,
      overUnder: overOut ? Number(overOut.point) : null,
      overOdds: overOut ? Number(overOut.price) : null,
      underOdds: underOut ? Number(underOut.price) : null,
    })
  }
  return out
}

async function fetchTheOddsApiSoccerOdds(matches) {
  const apiKey = process.env.THE_ODDS_API_KEY
  if (!apiKey) return new Map()
  const leagueKeys = Array.from(
    new Set(
      matches
        .filter((m) => m.deporte === 'futbol')
        .map((m) => THE_ODDS_API_SPORT_MAP[m.liga])
        .filter(Boolean),
    ),
  )
  if (leagueKeys.length === 0) return new Map()

  const eventsByKey = new Map()
  await Promise.all(
    leagueKeys.map(async (sportKey) => {
      try {
        const url = `https://api.the-odds-api.com/v4/sports/${sportKey}/odds/?apiKey=${encodeURIComponent(apiKey)}&regions=eu,us&markets=h2h,totals&oddsFormat=american`
        const res = await fetch(url)
        if (!res.ok) {
          console.warn(`   The Odds API ${sportKey}: HTTP ${res.status}`)
          return
        }
        const list = await res.json()
        if (Array.isArray(list)) eventsByKey.set(sportKey, list)
      } catch (err) {
        console.warn(`   The Odds API ${sportKey}: ${err.message}`)
      }
    }),
  )

  const PREFERRED_BOOKS = ['pinnacle', 'betfair_ex_eu', 'bet365', 'draftkings', 'fanduel', 'betmgm']
  const out = new Map()

  for (const m of matches) {
    if (m.deporte !== 'futbol') continue
    const sportKey = THE_ODDS_API_SPORT_MAP[m.liga]
    const list = eventsByKey.get(sportKey)
    if (!list) continue
    const ev = list.find(
      (e) =>
        (teamNamesMatch(e.home_team, m.local?.nombre) && teamNamesMatch(e.away_team, m.visitante?.nombre)) ||
        (teamNamesMatch(e.home_team, m.visitante?.nombre) && teamNamesMatch(e.away_team, m.local?.nombre)),
    )
    if (!ev?.bookmakers?.length) continue

    const sortedBooks = [...ev.bookmakers].sort((a, b) => {
      const ia = PREFERRED_BOOKS.indexOf(a.key)
      const ib = PREFERRED_BOOKS.indexOf(b.key)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
    const book = sortedBooks[0]
    const h2h = book.markets?.find((mk) => mk.key === 'h2h')
    const totals = book.markets?.find((mk) => mk.key === 'totals')
    if (!h2h && !totals) continue

    let homeMl = null
    let awayMl = null
    let drawMl = null
    for (const o of h2h?.outcomes || []) {
      const nm = String(o.name || '').toLowerCase()
      if (nm === 'draw' || nm === 'tie') drawMl = Number(o.price)
      else if (teamNamesMatch(o.name, m.local?.nombre)) homeMl = Number(o.price)
      else if (teamNamesMatch(o.name, m.visitante?.nombre)) awayMl = Number(o.price)
    }

    const overOut = totals?.outcomes?.find((o) => String(o.name || '').toLowerCase() === 'over')
    const underOut = totals?.outcomes?.find((o) => String(o.name || '').toLowerCase() === 'under')
    const dcDerived = deriveDoubleChanceOdds(homeMl, drawMl, awayMl)

    out.set(m.id, {
      proveedor: book.title || book.key || 'TheOddsAPI',
      homeMoneyLine: homeMl,
      drawMoneyLine: drawMl,
      awayMoneyLine: awayMl,
      overUnder: overOut?.point ?? underOut?.point ?? null,
      overOdds: overOut?.price ?? null,
      underOdds: underOut?.price ?? null,
      ...(dcDerived
        ? {
            cuota1X: dcDerived.cuota1XDec,
            cuotaX2: dcDerived.cuotaX2Dec,
            cuota1XAm: dcDerived.cuota1XAm,
            cuotaX2Am: dcDerived.cuotaX2Am,
          }
        : {}),
    })
  }
  return out
}

function detectPickedSide(text, match) {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const t = norm(text)
  const stripPrefixes = (name) =>
    norm(name).replace(/\b(fc|sc|ac|cf|cd|ud|sd|rc|as|ca|club|sporting|atletico|real|manchester|united|city)\b/g, ' ').trim()
  const hFull = norm(match?.local?.nombre)
  const aFull = norm(match?.visitante?.nombre)
  const hKey = stripPrefixes(match?.local?.nombre).split(/\s+/).filter((w) => w.length >= 3)[0] || ''
  const aKey = stripPrefixes(match?.visitante?.nombre).split(/\s+/).filter((w) => w.length >= 3)[0] || ''
  const hCode = norm(match?.local?.corto)
  const aCode = norm(match?.visitante?.corto)

  const hitsHome =
    (hFull && t.includes(hFull)) ||
    (hKey && t.includes(hKey)) ||
    (hCode && new RegExp(`\\b${hCode}\\b`).test(t))
  const hitsAway =
    (aFull && t.includes(aFull)) ||
    (aKey && t.includes(aKey)) ||
    (aCode && new RegExp(`\\b${aCode}\\b`).test(t))

  if (hitsHome && !hitsAway) return 'home'
  if (hitsAway && !hitsHome) return 'away'
  return null
}

function isBannedLowValueMarket(match, mercado, extra, minProtectedDec = 1.40) {
  if (!match) return null
  const text = String(mercado || '').toLowerCase()
  const textNoOdds = text.replace(/\([+-]\d{3,4}\)/g, '')
  const isPureMl =
    /\b(ml|moneyline|gana|victoria)\b/i.test(textNoOdds) &&
    !/\+|\b(y\s+m[aá]s|m[aá]s\s+de|menos\s+de|over|under|h[aá]ndicap|spread|1h|1ra|mitad|c[oó]rner)\b/i.test(textNoOdds)

  const homeMl = Number(extra?.lineaMercado?.homeMoneyLine)
  const awayMl = Number(extra?.lineaMercado?.awayMoneyLine)
  const parsedMl = parseSoccerMoneyline(extra?.lineaMercado?.detalle)
  const candidates = [homeMl, awayMl, parsedMl?.odds].filter((n) => Number.isFinite(n))
  const worstFav = candidates.length > 0 ? Math.min(...candidates) : null
  const pickedSide = detectPickedSide(text, match)
  const pickedMl =
    pickedSide === 'home' && Number.isFinite(homeMl)
      ? homeMl
      : pickedSide === 'away' && Number.isFinite(awayMl)
        ? awayMl
        : null

  if (match.deporte === 'futbol') {
    const MIN_PROTECTED_DEC = minProtectedDec
    const isPlusHalfAh = /(?:^|\s)\+0\.5(?:\b|\s|$)/.test(text)
    const isDoubleChance = /\b(1x|x2|doble oportunidad|gana o empata|empata o gana)\b/i.test(text) || isPlusHalfAh
    const isDnb = /\b(dnb|sin empate|empate no acci[oó]n|empate anula)\b/i.test(text)
    const hasGoalsOrCombo = /(?<!\+0\.5)(?:\by\s+m[aá]s\b|\by\s+menos\b|\bm[aá]s\s+de\b|\bmenos\s+de\b|\bover\b|\bunder\b|\bambos\b|\bbtts\b|\bgoles\b|\b1h\b|\b1ra\b|\bmitad\b|\bc[oó]rner)/i.test(text)
    const isPureDoubleChance = isDoubleChance && !hasGoalsOrCombo
    const isPureDnb = isDnb && !hasGoalsOrCombo

    // Capa 1: cuota real/derivada de Doble Oportunidad (1X / X2) < 1.40 decimal (~ -250)
    if (isPureDoubleChance) {
      const wants1X = /\b1x\b/i.test(text) || (!/\bx2\b/i.test(text) && pickedSide === 'home')
      const wantsX2 = /\bx2\b/i.test(text) || (!/\b1x\b/i.test(text) && pickedSide === 'away')
      const c1X = Number(extra?.lineaMercado?.cuota1X)
      const cX2 = Number(extra?.lineaMercado?.cuotaX2)
      const dcQuote = wants1X
        ? c1X
        : wantsX2
          ? cX2
          : Math.min(...[c1X, cX2].filter((n) => Number.isFinite(n) && n > 0))
      if (Number.isFinite(dcQuote) && dcQuote > 0) {
        if (dcQuote < MIN_PROTECTED_DEC) {
          return `Cuota ${wants1X ? '1X' : wantsX2 ? 'X2' : '1X/X2'} bloqueada (${dcQuote} < ${MIN_PROTECTED_DEC}): "${mercado}" no aporta valor mínimo.`
        }
      } else {
        // Capa 2: proxy ML solo si no hay cuota exacta de empate (nunca bloquea al underdog)
        const refMl = pickedMl ?? worstFav
        if (refMl !== null && refMl <= -200) {
          return `Cuota bloqueada (${refMl} <= -200): "${mercado}" (1X/X2 puro) no aporta valor mínimo.`
        }
        // Capa 3: respaldo sin cuotas -> proyección ESPN >= 65%
        if (refMl === null) {
          const maxProb = parseMaxWinPct(extra?.proyeccion)
          if (maxProb !== null && maxProb >= 65) {
            return `Proyección bloqueada (${maxProb}% >= 65% sin cuota): "${mercado}" (1X/X2 puro) sin valor estimado.`
          }
        }
      }
    }

    // Capa DNB: cuota real/derivada de Sin Empate (DNB) < 1.40 decimal (~ -250)
    if (isPureDnb) {
      const dnbHome = Number(extra?.lineaMercado?.cuotaDnbLocal)
      const dnbAway = Number(extra?.lineaMercado?.cuotaDnbVisita)
      const dnbQuote =
        pickedSide === 'home'
          ? dnbHome
          : pickedSide === 'away'
            ? dnbAway
            : Math.min(...[dnbHome, dnbAway].filter((n) => Number.isFinite(n) && n > 0))
      if (Number.isFinite(dnbQuote) && dnbQuote > 0) {
        if (dnbQuote < MIN_PROTECTED_DEC) {
          return `Cuota DNB bloqueada (${dnbQuote} < ${MIN_PROTECTED_DEC}): "${mercado}" no aporta valor mínimo.`
        }
      } else {
        const refMl = pickedMl ?? worstFav
        if (refMl !== null && refMl <= -220) {
          return `Cuota bloqueada (${refMl} <= -220): "${mercado}" (DNB puro) no aporta valor mínimo.`
        }
      }
    }

    // ML puro: solo bloquea si el equipo elegido es mega-favorito (<= -350)
    if (isPureMl) {
      const refMl = pickedMl ?? worstFav
      if (refMl !== null && refMl <= -350) {
        return `Cuota bloqueada (${refMl} <= -350): "${mercado}" no aporta valor mínimo.`
      }
    }
    return null
  }

  if (match.deporte === 'nba') {
    const refMl = pickedMl ?? worstFav
    if (refMl === null || refMl > -350) return null
    const hasSpreadOrTotal = /[+-]\d+(?:\.\d+)?|\b(m[aá]s\s+de|menos\s+de|over|under|1h|1ra|mitad)\b/i.test(textNoOdds)
    if (isPureMl && !hasSpreadOrTotal) {
      return `Cuota NBA bloqueada (${refMl} <= -350): "${mercado}" es mega-favorito sin valor mínimo.`
    }
    return null
  }

  return null
}

function isExtremeAltTotal(match, mercado, extra) {
  if (!match || match.deporte !== 'nba') return null
  const ou = Number(extra?.lineaMercado?.overUnder)
  if (!Number.isFinite(ou) || ou <= 0) return null
  const text = String(mercado || '')
  const m = text.match(/(?:m[aá]s\s+de|menos\s+de|over|under)\s*(\d{2,3}(?:\.\d+)?)/i)
  if (!m) return null
  const pickedLine = Number(m[1])
  if (!Number.isFinite(pickedLine)) return null
  const diff = Math.abs(pickedLine - ou)
  if (diff > 4.5) {
    return `Línea alternativa NBA bloqueada ("${mercado}" vs O/U real ${ou}, desviación ${diff.toFixed(1)} pts > 4.5).`
  }
  return null
}

function isHeavyNbaSpread(match, mercado) {
  if (!match || match.deporte !== 'nba') return null
  const text = String(mercado || '')
  // Permitir líneas de 1ra mitad (1H) y totales (Más de / Menos de / Over / Under)
  if (/\b(1h|1ra|mitad|half)\b/i.test(text)) return null
  if (/\b(m[aá]s\s+de|menos\s+de|over|under|ml|moneyline)\b/i.test(text)) return null
  const m = text.match(/([+-]\d+(?:\.\d+)?)/)
  if (!m) return null
  const spreadVal = Math.abs(Number(m[1]))
  if (Number.isFinite(spreadVal) && spreadVal >= 8.0) {
    return `Spread largo NBA bloqueado ("${mercado}", |${spreadVal}| >= 8.0 pts): usar 1H o ML (Spread histórico 37%).`
  }
  return null
}

function sanitizeOutput(analysis, cartelera, enrichedById = new Map(), deterministicTrampas = new Map()) {
  const byId = new Map(cartelera.map((m) => [m.id, m]))
  const preIds = new Set(cartelera.filter((m) => m.estado === 'pre-partido').map((m) => m.id))

  const sanitizeTrampa = (deporte, arr) => {
    const seen = new Set()
    const out = []
    for (const [id, motivo] of deterministicTrampas.entries()) {
      const m = byId.get(id)
      if (!m || m.deporte !== deporte) continue
      m.filtro = 'trampa'
      seen.add(id)
      out.push({
        partidoId: m.id,
        liga: m.liga,
        local: m.local,
        visitante: m.visitante,
        motivo,
      })
    }
    for (const t of Array.isArray(arr) ? arr : []) {
      if (!byId.has(t.partidoId) || seen.has(t.partidoId)) continue
      const m = byId.get(t.partidoId)
      if (m.deporte !== deporte) continue
      m.filtro = 'trampa'
      seen.add(t.partidoId)
      out.push({
        partidoId: m.id,
        liga: m.liga,
        local: m.local,
        visitante: m.visitante,
        motivo: t.motivo || 'Partido marcado con alto ruido/paridad por el filtro Anti-Escudo.',
      })
    }
    return out
  }

  const futbolTrampa = sanitizeTrampa('futbol', analysis.futbol?.trampa)
  const nbaTrampa = sanitizeTrampa('nba', analysis.nba?.trampa)
  const trampaIds = new Set([...futbolTrampa, ...nbaTrampa].map((t) => t.partidoId))

  const guardrailReasons = new Map()
  const recordDiscardReason = (pid, reason) => {
    if (!pid || !reason || guardrailReasons.has(pid)) return
    guardrailReasons.set(pid, reason)
  }
  const isPickAllowed = (s, usedIds, allowRepeatPartido, ticketLabel, overlapOpts = null) => {
    if (!s || !preIds.has(s.partidoId)) return false
    if (trampaIds.has(s.partidoId)) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): partido en trampa.`)
      return false
    }
    if (!allowRepeatPartido && usedIds.has(s.partidoId)) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado duplicado ${s.partidoId} (${s.mercado}).`)
      return false
    }
    if (overlapOpts) {
      if (overlapOpts.forbiddenIds?.has(s.partidoId)) {
        console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId}: no puede repetir partido de Doble Segura.`)
        return false
      }
      if (overlapOpts.sharedFromDobleIds?.has(s.partidoId)) {
        if (overlapOpts.sharedUsed >= overlapOpts.maxShared) {
          console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId}: excede el máximo de ${overlapOpts.maxShared} partido(s) compartido(s) con Doble Segura.`)
          return false
        }
        overlapOpts.sharedUsed += 1
      }
    }
    const m = byId.get(s.partidoId)
    const extra = enrichedById.get(s.partidoId)
    const isAccumulator = ticketLabel === 'parleySonador' || ticketLabel === 'parleySonadorCombinado'
    // Candado NBA: prohibido apostar a ganar (ML/Spread/1H) a un equipo cuya figura #1 está OUT en boletos principales
    if (
      m.deporte === 'nba' &&
      (ticketLabel === 'dobleSegura' || ticketLabel === 'combinada1')
    ) {
      const pickSide = detectPickedSide(String(s.mercado || '').toLowerCase(), m)
      const isTotal = /\b(over|under|m[aá]s\s+de|menos\s+de)\s*\d/i.test(String(s.mercado || ''))
      if (!isTotal && pickSide) {
        const star = pickSide === 'home' ? extra?.estrellasEstado?.local?.[0] : extra?.estrellasEstado?.visitante?.[0]
        if (star?.estado === 'OUT') {
          console.warn(
            `   [GUARDRAIL:${ticketLabel}:ESTRELLA-OUT] Rechazado ${s.partidoId} (${s.mercado}): figura #1 ${star.corto} está OUT.`,
          )
          recordDiscardReason(s.partidoId, `Descartado en boletos principales: figura #1 ${star.corto} confirmada OUT.`)
          return false
        }
      }
    }
    const lowValErr = isBannedLowValueMarket(m, s.mercado, extra, isAccumulator ? 1.30 : 1.40)
    if (lowValErr) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] ${lowValErr}`)
      recordDiscardReason(s.partidoId, `Descartado por filtro de valor: ${lowValErr.replace(/^[^:]+:\s*/, '')}`)
      return false
    }
    const altTotalErr = isExtremeAltTotal(m, s.mercado, extra)
    if (altTotalErr) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] ${altTotalErr}`)
      return false
    }
    // Candado NBA 1: Veto duro a Spread en Doble Segura y Combinada 1 (acierto real 35%)
    if (
      m.deporte === 'nba' &&
      (ticketLabel === 'dobleSegura' || ticketLabel === 'combinada1')
    ) {
      const mRaw = String(s.mercado || '')
      const mNoOdds = mRaw.replace(/\([+-]\d{3,4}\)/g, '')
      const isTot = /\b(over|under|m[aá]s\s+de|menos\s+de)\s*\d/i.test(mRaw)
      const isPureMl = /\b(ml|moneyline|a\s+ganar|gana)\b/i.test(mNoOdds) && !/\bspread\b/i.test(mNoOdds)
      const numMatch = mNoOdds.match(/([+-]\d+(?:\.\d+)?)/)
      const hasSmallSpreadNum = numMatch ? Math.abs(Number(numMatch[1])) < 60 : false
      const hasSpreadNum = Boolean(numMatch)
      if (!isTot && (hasSmallSpreadNum || (!isPureMl && (hasSpreadNum || /\bspread\b/i.test(mNoOdds))))) {
        console.warn(`   [GUARDRAIL:${ticketLabel}:VETO-SPREAD-NBA] Rechazado ${s.partidoId} (${s.mercado}): Spread prohibido en boletos principales NBA.`)
        recordDiscardReason(s.partidoId, 'Descartado por filtro NBA: Spread prohibido en boletos principales (prioridad ML / 1H ML).')
        return false
      }
      // Candado NBA 2: Veto duro a Over/Under en Doble Segura (acierto real 54%)
      if (ticketLabel === 'dobleSegura' && isTot) {
        console.warn(`   [GUARDRAIL:dobleSegura:VETO-TOTAL-NBA] Rechazado ${s.partidoId} (${s.mercado}): Totales Over/Under prohibidos en Doble Segura NBA.`)
        recordDiscardReason(s.partidoId, 'Descartado en Doble Segura NBA: totales Over/Under reservados solo fuera de Doble Segura.')
        return false
      }
    }
    const heavySpreadErr = isHeavyNbaSpread(m, s.mercado)
    if (heavySpreadErr) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] ${heavySpreadErr}`)
      return false
    }
    if (ticketLabel === 'futbol.dobleSegura' && /\b(btts|ambos\s+anotan)\b/i.test(String(s.mercado || ''))) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): BTTS prohibido en Doble Segura.`)
      return false
    }
    // Candado de claridad: nunca permitir ML / 1H ML / Moneyline / DNB / Gana sin nombre de equipo
    const bareMarketCheck = String(s.mercado || '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (/^(?:(?:1h|2h|1q|1ra\s+mitad|primera\s+mitad)\s+)?(?:ml|moneyline|dnb|gana|a\s+ganar|victoria)$/i.test(bareMarketCheck)) {
      console.warn(`   [GUARDRAIL:${ticketLabel}:SIN-EQUIPO] Rechazado ${s.partidoId} (${s.mercado}): falta el nombre del equipo en el mercado.`)
      recordDiscardReason(s.partidoId, 'Descartado por control de calidad: la selección omitió el nombre del equipo.')
      return false
    }
    usedIds.add(s.partidoId)
    return true
  }

  const sanitizeTicket = (ticket, fallbackTitle, fallbackSub, uDiv, uUnico, ticketLabel, overlapOpts = null) => {
    const rawSels = Array.isArray(ticket?.selecciones) ? ticket.selecciones : []
    const usedIds = new Set()
    const selecciones = rawSels
      .filter((s) => isPickAllowed(s, usedIds, false, ticketLabel, overlapOpts))
      .map((s) => {
        const m = byId.get(s.partidoId)
        return {
          partidoId: m.id,
          liga: m.liga,
          local: m.local,
          visitante: m.visitante,
          mercado: s.mercado || '1X / ML',
          probabilidad: Math.max(45, Math.min(86, Math.round(Number(s.probabilidad) || 65))),
          nota: s.nota || '',
          riesgo: s.riesgo || '',
          edge: s.edge || '',
        }
      })

    return {
      titulo: ticket?.titulo || fallbackTitle,
      subtitulo:
        selecciones.length === 0
          ? 'Sin jugadas de valor tras filtros de calidad'
          : ticket?.subtitulo || fallbackSub,
      unidades: uDiv,
      unidadesUnSoloDeporte: uUnico,
      probConjunta: calcJointProb(selecciones),
      selecciones,
    }
  }

  const sanitizeSportTickets = (deporte, rawSport, dobleSub, comb1Sub, comb2Sub, uDobleDiv, uDobleUnico) => {
    const cleanCount = cartelera.filter(
      (m) => m.deporte === deporte && m.estado === 'pre-partido' && !trampaIds.has(m.id),
    ).length

    const dobleSegura = sanitizeTicket(
      rawSport?.dobleSegura,
      'Doble Segura · 2 Jugadas',
      dobleSub,
      uDobleDiv,
      uDobleUnico,
      `${deporte}.dobleSegura`,
    )
    const dobleIds = new Set(dobleSegura.selecciones.map((s) => s.partidoId))

    const comb1Overlap = { forbiddenIds: dobleIds }

    const combinada1 = sanitizeTicket(
      rawSport?.combinada1,
      'Combinada 1 · La Más Segura · 3 Jugadas',
      comb1Sub,
      0.5,
      1.0,
      `${deporte}.combinada1`,
      comb1Overlap,
    )
    const comb1Ids = new Set(combinada1.selecciones.map((s) => s.partidoId))

    const comb2Forbidden = new Set([...dobleIds, ...comb1Ids])

    const combinada2 = sanitizeTicket(
      rawSport?.combinada2,
      'Combinada 2 · Mejor Pago · 2 Jugadas',
      comb2Sub,
      0.25,
      0.5,
      `${deporte}.combinada2`,
      { forbiddenIds: comb2Forbidden },
    )

    return { dobleSegura, combinada1, combinada2 }
  }

  const futbolTickets = sanitizeSportTickets(
    'futbol',
    analysis.futbol,
    'Máxima convergencia estadística · Sujeto a onces',
    'Selecciones sólidas complementarias',
    'Valor matemático controlado (+EV)',
    1.0,
    1.5,
  )
  const nbaTickets = sanitizeSportTickets(
    'nba',
    analysis.nba,
    'Sin equipos en ajuste por traspasos · Revisar parte 7:30 PM VET',
    'Protección 1ra Mitad y ritmo controlado',
    'Valor en splits y descanso',
    0.75,
    1.5,
  )

  const getDirectionalSide = (mercado, m) => {
    const t = String(mercado || '').toLowerCase()
    if (/\b(m[aá]s\s+de|menos\s+de|over|under|btts|ambos\s+anotan|c[oó]rner)\b/i.test(t) && !/\b(1x|x2|dnb|ml|moneyline|gana|victoria)\b/i.test(t)) {
      return null
    }
    if (/\b1x\b/i.test(t)) return 'home'
    if (/\bx2\b/i.test(t)) return 'away'
    return detectPickedSide(t, m)
  }

  const getTotalDirection = (mercado) => {
    const t = String(mercado || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    if (!/\d/.test(t)) return null
    if (/\b(mas\s+de|over)\s*\d/.test(t)) return 'over'
    if (/\b(menos\s+de|under)\s*\d/.test(t)) return 'under'
    return null
  }

  const mainSideByMatch = new Map()
  const mainTotalDirByMatch = new Map()
  for (const grp of [
    futbolTickets.dobleSegura,
    futbolTickets.combinada1,
    futbolTickets.combinada2,
    nbaTickets.dobleSegura,
    nbaTickets.combinada1,
    nbaTickets.combinada2,
  ]) {
    for (const sel of grp?.selecciones || []) {
      const m = byId.get(sel.partidoId)
      const side = m ? getDirectionalSide(sel.mercado, m) : null
      if (side && !mainSideByMatch.has(sel.partidoId)) {
        mainSideByMatch.set(sel.partidoId, side)
      }
      const tDir = getTotalDirection(sel.mercado)
      if (tDir && !mainTotalDirByMatch.has(sel.partidoId)) {
        mainTotalDirByMatch.set(sel.partidoId, tDir)
      }
    }
  }

  const normalizeMktKey = (partidoId, mercado) => {
    const normMkt = String(mercado || '')
      .toLowerCase()
      .replace(/\([+-]\d{3,4}\)/g, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9+.-]+/g, ' ')
      .trim()
    return `${partidoId}|${normMkt}`
  }

  const mapSonadorArr = (arr, allowRepeatPartido, ticketLabel, excludedMarketKeys = null) => {
    const usedIds = new Set()
    const localSideByMatch = new Map()
    const localTotalDirByMatch = new Map()
    const seenMarketKeys = new Set()
    const sels = (Array.isArray(arr) ? arr : [])
      .filter((s) => {
        if (!isPickAllowed(s, usedIds, allowRepeatPartido, ticketLabel)) return false
        const m = byId.get(s.partidoId)
        const mktKey = normalizeMktKey(s.partidoId, s.mercado)
        if (seenMarketKeys.has(mktKey)) {
          console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): pata duplicada exacta.`)
          return false
        }
        if (excludedMarketKeys?.has(mktKey)) {
          console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): ya incluida en Múltiple (sin repetir entre Múltiple y SGP).`)
          return false
        }
        const mainSide = mainSideByMatch.get(s.partidoId)
        const localSide = localSideByMatch.get(s.partidoId)
        const thisSide = m ? getDirectionalSide(s.mercado, m) : null
        if (mainSide && thisSide && mainSide !== thisSide) {
          console.warn(
            `   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): contradice lado principal (${mainSide} vs ${thisSide}).`,
          )
          return false
        }
        if (localSide && thisSide && localSide !== thisSide) {
          console.warn(
            `   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): contradice otra pata del mismo boleto (${localSide} vs ${thisSide}).`,
          )
          return false
        }
        const mainTDir = mainTotalDirByMatch.get(s.partidoId)
        const localTDir = localTotalDirByMatch.get(s.partidoId)
        const thisTDir = getTotalDirection(s.mercado)
        if (mainTDir && thisTDir && mainTDir !== thisTDir) {
          console.warn(
            `   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): contradice total principal (${mainTDir} vs ${thisTDir}).`,
          )
          return false
        }
        if (localTDir && thisTDir && localTDir !== thisTDir) {
          console.warn(
            `   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): contradice otro total del mismo boleto (${localTDir} vs ${thisTDir}).`,
          )
          return false
        }
        seenMarketKeys.add(mktKey)
        if (thisSide && !localSideByMatch.has(s.partidoId)) {
          localSideByMatch.set(s.partidoId, thisSide)
        }
        if (thisTDir && !localTotalDirByMatch.has(s.partidoId)) {
          localTotalDirByMatch.set(s.partidoId, thisTDir)
        }
        return true
      })
      .map((s) => {
        const m = byId.get(s.partidoId)
        return {
          partidoId: m.id,
          deporte: m.deporte === 'futbol' ? 'Fútbol' : m.deporte === 'nba' ? 'NBA' : 'Baseball',
          liga: m.liga,
          local: m.local,
          visitante: m.visitante,
          mercado: s.mercado || 'ML',
          probabilidad: Math.max(45, Math.min(86, Math.round(Number(s.probabilidad) || 60))),
        }
      })
    return { sels, marketKeys: seenMarketKeys }
  }

  const { sels: sonadorSels, marketKeys: sonadorMarketKeys } = mapSonadorArr(
    analysis.parleySonador?.selecciones,
    false,
    'parleySonador',
  )
  const { sels: sonadorCombinadoSels } = mapSonadorArr(
    analysis.parleySonadorCombinado?.selecciones,
    true,
    'parleySonadorCombinado',
    sonadorMarketKeys,
  )

  const sportsInSonador = new Set(sonadorSels.map((s) => s.deporte))
  const cintillo =
    sportsInSonador.size === 1 && sportsInSonador.has('Fútbol')
      ? 'FÚTBOL EUROPEO'
      : sportsInSonador.size === 1 && sportsInSonador.has('NBA')
        ? 'NBA'
        : 'COMBINADO MULTI-DEPORTE'

  const activePickIds = new Set([
    ...(futbolTickets.dobleSegura?.selecciones || []).map((s) => s.partidoId),
    ...(futbolTickets.combinada1?.selecciones || []).map((s) => s.partidoId),
    ...(futbolTickets.combinada2?.selecciones || []).map((s) => s.partidoId),
    ...(nbaTickets.dobleSegura?.selecciones || []).map((s) => s.partidoId),
    ...(nbaTickets.combinada1?.selecciones || []).map((s) => s.partidoId),
    ...(nbaTickets.combinada2?.selecciones || []).map((s) => s.partidoId),
    ...sonadorSels.map((s) => s.partidoId),
    ...sonadorCombinadoSels.map((s) => s.partidoId),
  ])
  const allTrampaIds = new Set([
    ...futbolTrampa.map((t) => t.partidoId),
    ...nbaTrampa.map((t) => t.partidoId),
  ])
  const buildDescartados = (deporteKey) =>
    cartelera
      .filter((m) => m.deporte === deporteKey && m.estado === 'pre-partido')
      .filter((m) => !activePickIds.has(m.id) && !allTrampaIds.has(m.id))
      .map((m) => ({
        partidoId: m.id,
        liga: m.liga,
        local: m.local,
        visitante: m.visitante,
        horaVet: m.horaVet,
        motivo:
          guardrailReasons.get(m.id) ||
          'Evaluado y descartado: sin ventaja clara en cuota ni encaje para los boletos del día.',
      }))

  return {
    futbol: {
      ...futbolTickets,
      trampa: futbolTrampa,
      descartados: buildDescartados('futbol'),
    },
    nba: {
      ...nbaTickets,
      trampa: nbaTrampa,
      descartados: buildDescartados('nba'),
    },
    parleySonador: {
      cintillo,
      subtitulo: 'Correlación positiva, cero relleno · Tope estricto de banca',
      unidades: 0.25,
      selecciones: sonadorSels,
    },
    parleySonadorCombinado: {
      subtitulo: 'Alto riesgo: jugadas combinadas del mismo partido y más encuentros',
      unidades: 0.1,
      selecciones: sonadorCombinadoSels,
    },
  }
}

function buildLessonsBlock(calibracion) {
  const auditorias = Array.isArray(calibracion?.auditorias) ? calibracion.auditorias : []
  const ultimasAuditorias = auditorias.slice(0, 5).map((a) => ({
    fecha: a.fecha,
    dobleSegura: a.dobleSegura || '',
    combinada1: a.combinada1 || '',
    combinada2: a.combinada2 || '',
    sonador: a.sonador || '',
    ajuste: a.ajuste || '',
  }))

  const mercadosBajos = (Array.isArray(calibracion?.aciertoPorMercado) ? calibracion.aciertoPorMercado : [])
    .filter((m) => Number.isFinite(Number(m.acierto)) && Number(m.acierto) < 60)
    .map((m) => `${m.mercado || m.nombre || 'Mercado'}: ${m.acierto}%`)

  if (ultimasAuditorias.length === 0 && mercadosBajos.length === 0) return null
  return { ultimasAuditorias, mercadosBajos }
}

async function run() {
  const clock = getVenezuelaClock()
  let previousData = null
  try {
    const raw = await fs.readFile(OUTPUT_PATH, 'utf8')
    previousData = JSON.parse(raw)
  } catch {
    previousData = null
  }

  console.log(`📡 Descargando cartelera real gratuita para ${clock.fecha} (${clock.horaVet})...`)
  const cartelera = await fetchRealScoreboard(clock.fechaCompacta)
  const prePartidos = cartelera.filter((p) => p.estado === 'pre-partido')

  console.log(
    `   Encontrados ${cartelera.length} partidos reales (${prePartidos.length} pre-partido).`,
  )

  let calibracion = previousData?.calibracion || {
    aciertoPorMercado: [],
    radarDeportes: [],
    evolucionBankroll: [],
    auditorias: [],
  }

  // 1. Auditar jornadas anteriores SIEMPRE (incluso si hoy no hay partidos pre-partido)
  let historial = await loadHistorial()
  if (previousData?.jornada) {
    historial = registrarBoletosJornada(historial, previousData)
  }
  const auditRes = await auditarPendientes({
    historial,
    calibracion,
    feeds: FEEDS,
    fechaHoy: clock.fecha,
    apiKey: API_KEY,
    model: MODEL,
  })
  historial = auditRes.historial
  calibracion = auditRes.calibracion
  await saveHistorial(historial)

  if (prePartidos.length === 0) {
    const isNewDay = previousData?.jornada !== clock.fecha
    console.warn(
      isNewDay
        ? '⚠️ Nuevo día sin partidos pre-partido: se limpian los parleys del día anterior y se actualiza la auditoría.'
        : '⚠️ No hay partidos pre-partido para analizar; se actualiza solo la cartelera y la auditoría.',
    )
    const emptySport = (dobleU, dobleSingleU) => ({
      estadoAnalisis: 'sin-partidos',
      mensajePendiente: 'Sin partidos programados para la jornada de hoy. Los boletos anteriores están en Resultados y Auditoría.',
      dobleSegura: {
        titulo: 'Doble Segura · 2 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: dobleU,
        unidadesUnSoloDeporte: dobleSingleU,
        probConjunta: 0,
        selecciones: [],
      },
      combinada1: {
        titulo: 'Combinada 1 · La Más Segura · 3 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: 0.5,
        unidadesUnSoloDeporte: 1.0,
        probConjunta: 0,
        selecciones: [],
      },
      combinada2: {
        titulo: 'Combinada 2 · Mejor Pago · 2 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: 0.25,
        unidadesUnSoloDeporte: 0.5,
        probConjunta: 0,
        selecciones: [],
      },
      trampa: [],
    })
    const fallback = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      jornada: clock.fecha,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      calibracion,
      ...(isNewDay
        ? {
            futbol: emptySport(1.0, 1.5),
            nba: emptySport(0.75, 1.5),
            parleySonador: {
              cintillo: 'SIN JORNADA',
              subtitulo: 'Sin partidos programados hoy',
              unidades: 0.25,
              selecciones: [],
            },
            parleySonadorCombinado: {
              subtitulo: 'Sin partidos programados hoy',
              unidades: 0.1,
              selecciones: [],
            },
          }
        : {}),
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(fallback, null, 2) + '\n', 'utf8')
    return
  }

  console.log(`📊 Descargando stats, líneas DraftKings, B2B NBA, tabla, bajas y predictor ESPN para ${prePartidos.length} partidos...`)
  const yesterdayNbaTeams = await fetchYesterdayNbaTeams(clock.fecha)
  if (yesterdayNbaTeams.size > 0) {
    console.log(`   NBA B2B detectados (jugaron ayer): ${Array.from(yesterdayNbaTeams).join(', ')}`)
  }
  const isAuditOnlyWindow = clock.horaNum >= 23 || clock.horaNum < 6
  if (isAuditOnlyWindow) {
    console.log('🛡️ Ventana de auditoría nocturna (11:00 PM – 5:59 AM VET): solo se guarda calibración/historial sin llamar a The Odds API ni emitir boletos del día nuevo.')
    const auditOnly = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      cicloActual: clock.ciclo,
      calibracion,
    }
    await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(auditOnly, null, 2) + '\n', 'utf8')
    console.log(`✅ Auditoría guardada en ${OUTPUT_PATH} · Auditorías nuevas: ${auditRes.auditadas}.`)
    return
  }

  const oddsApiMap = await fetchTheOddsApiSoccerOdds(prePartidos)
  if (oddsApiMap.size > 0) {
    console.log(`   The Odds API: cuotas reales cargadas para ${oddsApiMap.size} partidos de fútbol`)
  }
  const nbaOddsApiMap = await fetchTheOddsApiNbaOdds(prePartidos)
  if (nbaOddsApiMap.size > 0) {
    console.log(`   The Odds API: consenso real cargado para ${nbaOddsApiMap.size} partidos NBA`)
  }
  const soccerInjuriesMap =
    clock.horaNum < 15 ? await fetchApiFootballSoccerInjuries(prePartidos, clock.fecha) : new Map()
  if (soccerInjuriesMap.size > 0) {
    console.log(`   API-Football: bajas reales cargadas para ${soccerInjuriesMap.size} partidos de fútbol`)
  }
  const enrichedMatches = await Promise.all(
    prePartidos.map(async (p) => {
      const extra = await fetchMatchSummaryContext(p, yesterdayNbaTeams)
      const extNbaOdds = p.deporte === 'nba' ? nbaOddsApiMap.get(p.id) : null
      if (extNbaOdds && extra) {
        extra.lineaMercado = {
          ...(extra.lineaMercado || {}),
          proveedor: extra.lineaMercado?.proveedor || extNbaOdds.proveedor,
          casasConsenso: extNbaOdds.casasConsenso,
          homeMoneyLine: extNbaOdds.homeMoneyLine ?? extra.lineaMercado?.homeMoneyLine ?? null,
          awayMoneyLine: extNbaOdds.awayMoneyLine ?? extra.lineaMercado?.awayMoneyLine ?? null,
          spread: extNbaOdds.spread ?? extra.lineaMercado?.spread ?? null,
          overUnder: extNbaOdds.overUnder ?? extra.lineaMercado?.overUnder ?? null,
          overOdds: extNbaOdds.overOdds ?? extra.lineaMercado?.overOdds ?? null,
          underOdds: extNbaOdds.underOdds ?? extra.lineaMercado?.underOdds ?? null,
        }
      }
      const extOdds = oddsApiMap.get(p.id)
      if (extOdds && extra) {
        extra.lineaMercado = {
          ...(extra.lineaMercado || {}),
          proveedor: extra.lineaMercado?.cuota1X ? extra.lineaMercado.proveedor : extOdds.proveedor,
          homeMoneyLine: extra.lineaMercado?.homeMoneyLine ?? extOdds.homeMoneyLine,
          drawMoneyLine: extra.lineaMercado?.drawMoneyLine ?? extOdds.drawMoneyLine,
          awayMoneyLine: extra.lineaMercado?.awayMoneyLine ?? extOdds.awayMoneyLine,
          overUnder: extra.lineaMercado?.overUnder ?? extOdds.overUnder,
          overOdds: extra.lineaMercado?.overOdds ?? extOdds.overOdds,
          underOdds: extra.lineaMercado?.underOdds ?? extOdds.underOdds,
          cuota1X: extOdds.cuota1X ?? extra.lineaMercado?.cuota1X ?? null,
          cuotaX2: extOdds.cuotaX2 ?? extra.lineaMercado?.cuotaX2 ?? null,
          cuota1XAm: extOdds.cuota1XAm ?? extra.lineaMercado?.cuota1XAm ?? null,
          cuotaX2Am: extOdds.cuotaX2Am ?? extra.lineaMercado?.cuotaX2Am ?? null,
        }
      }
      const apiInj = p.deporte === 'futbol' ? soccerInjuriesMap.get(p.id) : null
      if (apiInj) {
        p.bajasApi = apiInj.uiGroups
        if (extra && (!Array.isArray(extra.bajas) || extra.bajas.length === 0)) {
          extra.bajas = apiInj.promptGroups
        }
      }
      if (p.deporte === 'nba') {
        if (extra?.b2bLocal) p.b2bLocal = true
        if (extra?.b2bVisita) p.b2bVisita = true
      }
      if (extra?.lineaMercado?.detalle || extra?.lineaMercado?.overUnder || extra?.lineaMercado?.cuota1X) {
        p.linea = [
          extra.lineaMercado.detalle,
          extra.lineaMercado.overUnder ? `O/U ${extra.lineaMercado.overUnder}` : null,
          extra.lineaMercado.cuota1X ? `1X ${extra.lineaMercado.cuota1X}` : null,
          extra.lineaMercado.cuotaX2 ? `X2 ${extra.lineaMercado.cuotaX2}` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      }
      return {
        id: p.id,
        deporte: p.deporte,
        region: p.region || (p.deporte === 'nba' ? 'nba' : 'europa'),
        liga: p.liga,
        horaVet: p.horaVet,
        esTempranoNba: p.deporte === 'nba' ? ((getVetHour(p.horaUtc) ?? 20) < 18) : false,
        esTardioNba: p.deporte === 'nba' ? ((getVetHour(p.horaUtc) ?? 20) >= 22 || (getVetHour(p.horaUtc) ?? 20) < 4) : false,
        local: p.local.nombre,
        visitante: p.visitante.nombre,
        recordLocal: p.localRecord,
        recordVisitante: p.visitanteRecord,
        ...(extra || {}),
      }
    }),
  )
  const enrichedById = new Map()
  const deterministicTrampas = new Map()
  const enEsperaParteMedico = []
  const compactMatches = enrichedMatches.map((em) => {
    enrichedById.set(em.id, em)
    const preMatch = prePartidos.find((p) => p.id === em.id)
    if (em.deporte === 'nba') {
      const topL = em.estrellasEstado?.local?.[0]
      const topV = em.estrellasEstado?.visitante?.[0]
      if (topL?.estado === 'GTD' || topV?.estado === 'GTD') {
        const who = [
          topL?.estado === 'GTD' ? `${topL.corto} (${preMatch?.local?.corto || em.local})` : null,
          topV?.estado === 'GTD' ? `${topV.corto} (${preMatch?.visitante?.corto || em.visitante})` : null,
        ].filter(Boolean).join(' · ')
        enEsperaParteMedico.push({
          partidoId: em.id,
          matchup: `${em.local} vs ${em.visitante}`,
          horaVet: em.horaVet,
          motivo: `Esperando confirmación oficial de: ${who}`,
        })
      }
    }
    const trampaMotivo = computeDeterministicTrampa(preMatch, em)
    if (trampaMotivo) {
      deterministicTrampas.set(em.id, trampaMotivo)
      console.log(`   [TRAMPA DETERMINÍSTICA] ${em.local} vs ${em.visitante}: ${trampaMotivo}`)
      return { ...em, trampaForzada: trampaMotivo }
    }
    return em
  })

  const leccionesPrevias = buildLessonsBlock(calibracion)
  const leccionesText = leccionesPrevias
    ? `\n\nleccionesPrevias (autocorrección desde auditorías anteriores — respétalas):\n${JSON.stringify(leccionesPrevias, null, 2)}`
    : ''

  const candidateModels = Array.from(
    new Set([MODEL, 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest']),
  )

  const sameDayAsPrevious = previousData?.jornada === clock.fecha
  const isNbaEveningWindow = sameDayAsPrevious && clock.horaNum >= 15 && clock.horaNum < 21
  const isNbaT60Check = process.env.NBA_T60_CHECK === '1' && sameDayAsPrevious
  const isNbaLateWindow = !isNbaT60Check && sameDayAsPrevious && clock.horaNum === 21
  const isInjuryWatchWindow = !isNbaT60Check && sameDayAsPrevious && clock.horaNum === 22
  const isBeforeEveningWindow = !isNbaT60Check && clock.horaNum >= 6 && clock.horaNum < 15

  const buildBajasSnapshot = (matches) => {
    const snap = {}
    for (const m of matches) {
      if (m.deporte !== 'nba' || !Array.isArray(m.bajas)) continue
      const list = []
      for (const g of m.bajas) {
        const equipo = g?.equipo || ''
        const starNames = new Set([
          ...(m.estrellasEstado?.local || []).map((s) => String(s.nombre || '').toLowerCase().trim()),
          ...(m.estrellasEstado?.visitante || []).map((s) => String(s.nombre || '').toLowerCase().trim()),
        ])
        for (const j of (g?.jugadores || [])) {
          let nombre = ''
          let estado = ''
          if (typeof j === 'string') {
            const pm = j.match(/^(.+?)\s*\(([^)]+)\)\s*$/)
            nombre = pm ? pm[1].trim() : j.trim()
            estado = pm ? pm[2].trim() : ''
          } else {
            nombre = String(j?.nombre || '').trim()
            estado = String(j?.estado || '').trim()
          }
          if (nombre) list.push({ equipo, nombre, estado, estrella: starNames.has(nombre.toLowerCase()) })
        }
      }
      snap[m.id] = list
    }
    return snap
  }

  const isOutLike = (estado) => /out|doubtful|fuera|dudoso|baja/i.test(String(estado || ''))

  if (isInjuryWatchWindow) {
    const prevSnap = previousData?.nba?.bajasSnapshot || {}
    const freshSnap = buildBajasSnapshot(compactMatches)
    const cambios = {}
    const alertasResumen = []

    for (const [pid, currList] of Object.entries(freshSnap)) {
      const prevList = prevSnap[pid]
      if (!Array.isArray(prevList)) continue
      const prevMap = new Map(prevList.map((x) => [`${x.equipo}::${x.nombre}`.toLowerCase(), x.estado]))
      const currMap = new Map(currList.map((x) => [`${x.equipo}::${x.nombre}`.toLowerCase(), x.estado]))
      const diffs = []

      for (const [k, prevEstado] of prevMap.entries()) {
        const currEstado = currMap.get(k) || 'Disponible'
        if (isOutLike(prevEstado) !== isOutLike(currEstado)) {
          const entry = prevList.find((x) => `${x.equipo}::${x.nombre}`.toLowerCase() === k)
          const nombre = entry?.nombre || k
          const tag = entry?.estrella ? '[FIGURA CLAVE] ' : ''
          diffs.push(`${tag}${nombre}: ${prevEstado || 'Disponible'} → ${currEstado}`)
        }
      }
      for (const [k, currEstado] of currMap.entries()) {
        if (prevMap.has(k)) continue
        if (isOutLike(currEstado)) {
          const nombre = currList.find((x) => `${x.equipo}::${x.nombre}`.toLowerCase() === k)?.nombre || k
          diffs.push(`${nombre}: Disponible → ${currEstado}`)
        }
      }
      if (diffs.length > 0) {
        cambios[pid] = `Cambio de parte médico (${clock.horaVet}): ${diffs.join(' · ')}`
        alertasResumen.push({ partidoId: pid, mensaje: cambios[pid], detectadoEn: clock.horaVet })
      }
    }

    const annotateSels = (ticket) => {
      if (!ticket?.selecciones?.length) return ticket
      return {
        ...ticket,
        selecciones: ticket.selecciones.map((s) =>
          cambios[s.partidoId] ? { ...s, alertaBaja: cambios[s.partidoId] } : s,
        ),
      }
    }

    const prevNba = previousData?.nba || {}
    const nextNba = {
      ...prevNba,
      dobleSegura: annotateSels(prevNba.dobleSegura),
      combinada1: annotateSels(prevNba.combinada1),
      combinada2: annotateSels(prevNba.combinada2),
      bajasSnapshot: { ...prevSnap, ...freshSnap },
      parteMedicoHora: clock.horaVet,
      ...(alertasResumen.length > 0 ? { alertasBajas: alertasResumen } : {}),
    }

    // Flujo "Retener → Emitir una sola vez": NUNCA reescribir picks ya publicados.
    // Solo se desbloquean y emiten por primera vez los partidos en enEsperaParteMedico cuya figura #1 ya se confirmó.
    let finalWatchedNba = { ...nextNba, enEsperaParteMedico }
    const prevHeldIds = new Set((previousData?.nba?.enEsperaParteMedico || []).map((x) => x.partidoId))
    const publishedIds = new Set([
      ...(nextNba.dobleSegura?.selecciones || []).map((s) => s.partidoId),
      ...(nextNba.combinada1?.selecciones || []).map((s) => s.partidoId),
      ...(nextNba.combinada2?.selecciones || []).map((s) => s.partidoId),
    ])
    const nowConfirmed = compactMatches.filter((m) => {
      if (m.deporte !== 'nba') return false
      if (!prevHeldIds.has(m.id) || publishedIds.has(m.id)) return false
      const topL = m.estrellasEstado?.local?.[0]
      const topV = m.estrellasEstado?.visitante?.[0]
      return topL?.estado !== 'GTD' && topV?.estado !== 'GTD'
    })
    if (nowConfirmed.length > 0) {
      console.log(`🔓 [VIGILANTE 10:30 PM] ${nowConfirmed.length} partido(s) en espera ya confirmaron figura clave: emitiendo por primera vez...`)
      try {
        const unlockPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Estos partidos NBA estaban retenidos esperando confirmación médica y YA TIENEN parte definitivo. Evalúalos con todos los candados vigentes (si no hay valor seguro, devuelve arrays vacíos).

Partidos confirmados:
${JSON.stringify(nowConfirmed, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase sobre la emisión tardía tras confirmación médica",
  "dobleSegura": { "selecciones": [] },
  "combinada1": { "selecciones": [] },
  "combinada2": { "selecciones": [] },
  "trampa": []
}
`.trim()
        const unRes = await callGeminiJson({
          systemInstruction: SYSTEM_NBA,
          userPrompt: unlockPrompt,
          candidateModels,
          label: 'NBA-UNLOCK-1030',
        })
        const unSan = sanitizeOutput({ nba: unRes.parsed }, cartelera, enrichedById, deterministicTrampas)
        const appendUnique = (prevTk, nextTk) => {
          const prevSels = prevTk?.selecciones || []
          const seen = new Set(prevSels.map((s) => `${s.partidoId}::${s.mercado}`))
          const addSels = (nextTk?.selecciones || [])
            .filter((s) => !seen.has(`${s.partidoId}::${s.mercado}`))
            .map((s) => ({ ...s, emitidoTrasParte: true, tanda: '10:30 PM VET · Vigilante' }))
          return { ...(prevTk || nextTk), selecciones: [...prevSels, ...addSels] }
        }
        finalWatchedNba = {
          ...nextNba,
          dobleSegura: appendUnique(nextNba.dobleSegura, unSan.nba.dobleSegura),
          combinada1: appendUnique(nextNba.combinada1, unSan.nba.combinada1),
          combinada2: appendUnique(nextNba.combinada2, unSan.nba.combinada2),
          enEsperaParteMedico,
        }
        console.log(`✅ [VIGILANTE 10:30 PM] Emisión de confirmados completada (${nowConfirmed.length} juego(s)).`)
      } catch (err) {
        console.warn(`⚠️ [VIGILANTE 10:30 PM] Error al emitir confirmados (${err.message}); se mantienen sin emitir por seguridad.`)
      }
    }

    const watched = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      nba: finalWatchedNba,
      calibracion,
    }
    if (nowConfirmed.length > 0) {
      historial = registrarBoletosJornada(historial, watched)
      await saveHistorial(historial)
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(watched, null, 2) + '\n', 'utf8')
    console.log(
      `✅ [VIGILANTE 10:30 PM] Alertas en picks previos: ${alertasResumen.length} · Confirmados liberados: ${nowConfirmed.length} · Siguen en espera (GTD): ${enEsperaParteMedico.length}.`,
    )
    return
  }

  const hasExistingMorningPicks =
    sameDayAsPrevious &&
    isBeforeEveningWindow &&
    (
      (previousData?.futbol?.dobleSegura?.selecciones?.length || 0) > 0 ||
      (previousData?.nba?.dobleSegura?.selecciones?.length || 0) > 0 ||
      (previousData?.nba?.combinada1?.selecciones?.length || 0) > 0 ||
      (previousData?.parleySonador?.selecciones?.length || 0) > 0
    )

  if (hasExistingMorningPicks) {
    console.log('🛡️ Ya existe una lectura matutina publicada para hoy; se actualiza solo la cartelera y la auditoría sin borrar jugadas ya emitidas.')
    const kept = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      jornada: clock.fecha,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      calibracion,
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(kept, null, 2) + '\n', 'utf8')
    return
  }

  const futbolMatches = compactMatches.filter((m) => m.deporte === 'futbol' && m.region === 'europa')
  const intlMatches = compactMatches.filter((m) => m.deporte === 'futbol' && (m.region === 'arabe' || m.region === 'america'))
  const prevAnalyzedIds = new Set([
    ...(previousData?.nba?.analyzedIds || []),
    ...(previousData?.nba?.dobleSegura?.selecciones || []).map((x) => x.partidoId),
    ...(previousData?.nba?.combinada1?.selecciones || []).map((x) => x.partidoId),
    ...(previousData?.nba?.combinada2?.selecciones || []).map((x) => x.partidoId),
    ...(previousData?.nba?.trampa || []).map((x) => x.partidoId),
    ...(previousData?.nba?.enEsperaParteMedico || []).map((x) => x.partidoId),
    ...(previousData?.nba?.descartados || []).map((x) => x.partidoId),
  ].filter(Boolean))
  const nowMsT60 = Date.now()
  const carteleraHoraMap = new Map(cartelera.map((c) => [c.id, c.horaUtc]))
  const nbaMatches = compactMatches.filter((m) => m.deporte === 'nba')
  const earlyNbaMatches = nbaMatches.filter((m) => m.esTempranoNba)
  const regularNbaMatches = nbaMatches.filter((m) => !m.esTardioNba && !prevAnalyzedIds.has(m.id))
  const lateNbaMatches = nbaMatches.filter((m) => m.esTardioNba && !prevAnalyzedIds.has(m.id))
  const dueT60NbaMatches = isNbaT60Check
    ? nbaMatches.filter((m) => {
        if (prevAnalyzedIds.has(m.id)) return false
        const utcStr = m.horaUtc || carteleraHoraMap.get(m.id)
        const ts = utcStr ? Date.parse(utcStr) : NaN
        if (!Number.isFinite(ts)) return false
        const diffMin = (ts - nowMsT60) / 60000
        return diffMin >= 10 && diffMin <= 45
      })
    : []
  if (isNbaT60Check && dueT60NbaMatches.length === 0) {
    console.log('⏱️ [T-45 NBA] Ningún juego NBA pendiente en ventana (10–45 min antes del salto inicial). Salida rápida sin gastar Gemini ni Odds API.')
    return
  }
  if (isNbaT60Check) {
    console.log(`🎯 [T-45 NBA] ${dueT60NbaMatches.length} juego(s) NBA entrando en ventana previa (10–45 min): ${dueT60NbaMatches.map((m) => m.local?.nombre + ' vs ' + m.visitante?.nombre).join(', ')}`)
  }
  const eveningNbaCount = nbaMatches.length - earlyNbaMatches.length
  const lateNbaCount = lateNbaMatches.length
  const nbaToAnalyze = isNbaT60Check
    ? dueT60NbaMatches
    : isBeforeEveningWindow
      ? []
      : isNbaLateWindow
        ? lateNbaMatches
        : isNbaEveningWindow
          ? regularNbaMatches
          : nbaMatches

  let futbolParsed = null
  let nbaParsed = null
  let sonadorParsed = null
  let usedModelLabel = MODEL
  let nbaEstadoAnalisis = 'completo'
  let nbaMensajePendiente = null
  const notasDiagnostico = []

  // Motor independiente 1: FÚTBOL EUROPEO (se preserva intacto en la ventana vespertina NBA 7:30 PM VET)
  let futbolPromise = null
  const isNbaOnlyWindow = isNbaEveningWindow || isNbaLateWindow || isNbaT60Check
  if (isNbaOnlyWindow && previousData?.futbol) {
    console.log(
      isNbaLateWindow
        ? '⚽ [FÚTBOL] Tanda tardía NBA (9:30 PM VET): se conserva el análisis matutino de Fútbol sin cambios.'
        : '⚽ [FÚTBOL] Ventana vespertina NBA (7:30 PM VET): se conserva el análisis matutino de Fútbol sin cambios.',
    )
    futbolParsed = previousData.futbol
  } else if (futbolMatches.length > 0) {
    const futbolPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de FÚTBOL EUROPEO:
${JSON.stringify(futbolMatches, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica de la jornada europea",
  "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
  "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    futbolPromise = callGeminiJson({
      systemInstruction: SYSTEM_FUTBOL,
      userPrompt: futbolPrompt,
      candidateModels,
      label: 'FÚTBOL',
    })
  }

  // Motor independiente 1B: FÚTBOL INTERNACIONAL (Árabe + América) — aislado de Europa
  const intlPromise = !isNbaOnlyWindow && intlMatches.length > 0 ? (() => {
    const intlPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de LIGA ÁRABE y AMÉRICA:
${JSON.stringify(intlMatches, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica breve",
  "dobleSegura": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 70, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "selecciones": [ ... ] },
  "combinada2": { "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    return callGeminiJson({
      systemInstruction: SYSTEM_INTERNACIONAL,
      userPrompt: intlPrompt,
      candidateModels,
      label: 'INTERNACIONAL',
    }).catch((err) => {
      console.warn(`⚠️ [INTERNACIONAL] Omitido por error (${err.message}); Europa y NBA no se ven afectados.`)
      return null
    })
  })() : null

  // Motor independiente 2: NBA
  // - Mañana (< 3:00 PM VET): solo juegos tempranos (< 6:00 PM VET).
  // - 7:30 PM VET: solo juegos antes de las 10:00 PM VET (difiere Costa Oeste a las 9:30 PM VET).
  // - 9:30 PM VET: analiza juegos tardíos (>= 10:00 PM VET) y los fusiona con los previos.
  let nbaPromise = null
  if (isBeforeEveningWindow && nbaMatches.length > 0) {
    console.log(`🏀 [NBA] Mañana: ${nbaMatches.length} juego(s) diferidos a su ventana de parte médico oficial (~30–60 min antes en juegos de tarde; 7:30 PM y 9:30 PM VET nocturnos).`) 
    nbaEstadoAnalisis = 'pendiente-6pm'
    nbaMensajePendiente = earlyNbaMatches.length > 0
      ? `${earlyNbaMatches.length} juego(s) NBA de tarde se analizan automáticamente ~30–60 min antes del salto inicial · Nocturnos a las 7:30 PM VET · Costa Oeste a las 9:30 PM VET.`
      : 'Análisis NBA programado para las 7:30 PM VET (esperando parte médico oficial y descansos B2B para evitar ruido).'
    nbaParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  } else if (isNbaEveningWindow && nbaMatches.length > 0 && regularNbaMatches.length === 0) {
    console.log('🏀 [NBA] Todos los juegos NBA son >= 10:00 PM VET (Costa Oeste): diferidos al ciclo de las 9:30 PM VET.')
    nbaEstadoAnalisis = 'pendiente-930pm'
    nbaMensajePendiente = `Análisis de los ${lateNbaCount} juegos de la Costa Oeste (≥ 10:00 PM VET) programado para las 9:30 PM VET con el parte médico tardío.`
    nbaParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  } else if (isNbaLateWindow && lateNbaMatches.length === 0) {
    console.log('🏀 [NBA] Sin juegos tardíos pendientes (>= 10:00 PM VET) a las 9:30 PM VET; se conservan los boletos ya emitidos.')
    const keptLate = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      calibracion,
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(keptLate, null, 2) + '\n', 'utf8')
    return
  } else if (nbaToAnalyze.length > 0) {
    if (isBeforeEveningWindow && eveningNbaCount > 0) {
      nbaEstadoAnalisis = 'parcial-temprano'
      nbaMensajePendiente = `Mostrando solo juegos NBA antes de las 6:00 PM VET. Los ${eveningNbaCount} nocturnos se analizan a las 7:30 PM VET.`
    } else if (isNbaEveningWindow && lateNbaCount > 0) {
      nbaEstadoAnalisis = 'parcial-tardio'
      nbaMensajePendiente = `Mostrando juegos NBA antes de las 10:00 PM VET. Los ${lateNbaCount} de la Costa Oeste (≥ 10:00 PM VET) se analizan a las 9:30 PM VET.`
    }
    const nbaPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de NBA (con B2B, bajas, líneas ML/spread/O/U y métricas completas):
${JSON.stringify(nbaToAnalyze, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica de la jornada NBA",
  "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
  "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    nbaPromise = callGeminiJson({
      systemInstruction: SYSTEM_NBA,
      userPrompt: nbaPrompt,
      candidateModels,
      label: 'NBA',
    })
  } else {
    nbaParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  }

  const [resFut, resIntl, resNba] = await Promise.all([
    futbolPromise,
    intlPromise,
    nbaPromise,
  ])

  if (resFut) {
    futbolParsed = resFut.parsed
    usedModelLabel = resFut.usedModel
    if (futbolParsed.notaOperativa) notasDiagnostico.push(`Fútbol: ${futbolParsed.notaOperativa}`)
  } else if (!futbolParsed) {
    futbolParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  }

  if (resIntl?.parsed) {
    const ip = resIntl.parsed
    futbolParsed = {
      ...futbolParsed,
      dobleSegura: {
        ...futbolParsed.dobleSegura,
        selecciones: [...(futbolParsed.dobleSegura?.selecciones || []), ...(ip.dobleSegura?.selecciones || [])],
      },
      combinada1: {
        ...futbolParsed.combinada1,
        selecciones: [...(futbolParsed.combinada1?.selecciones || []), ...(ip.combinada1?.selecciones || [])],
      },
      combinada2: {
        ...futbolParsed.combinada2,
        selecciones: [...(futbolParsed.combinada2?.selecciones || []), ...(ip.combinada2?.selecciones || [])],
      },
      trampa: [...(futbolParsed.trampa || []), ...(ip.trampa || [])],
    }
    if (ip.notaOperativa) notasDiagnostico.push(`Árabe/América: ${ip.notaOperativa}`)
  }

  if (resNba) {
    nbaParsed = resNba.parsed
    usedModelLabel = resNba.usedModel
    if (nbaParsed.notaOperativa) notasDiagnostico.push(`NBA: ${nbaParsed.notaOperativa}`)
  }

  // Identificar partidos limpios (excluyendo trampas determinísticas, NBA aún pendiente y trampas marcadas por cada motor)
  const blockedIds = new Set(deterministicTrampas.keys())
  ;(futbolParsed?.trampa || []).forEach((t) => t?.partidoId && blockedIds.add(t.partidoId))
  ;(nbaParsed?.trampa || []).forEach((t) => t?.partidoId && blockedIds.add(t.partidoId))
  const analyzedNbaIds = new Set(nbaToAnalyze.map((m) => m.id))
  const cleanForSonador = compactMatches.filter((m) => {
    if (blockedIds.has(m.id)) return false
    if (m.deporte === 'nba' && !analyzedNbaIds.has(m.id)) return false
    return true
  })

  // Motor 3: Parley Soñador y SGP (solo sobre partidos YA aprobados por los dos motores)
  if (cleanForSonador.length >= 2) {
    const sonadorPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Partidos LIMPIOS aprobados (sin trampas) de hoy:
${JSON.stringify(cleanForSonador, null, 2)}

Devuelve exactamente:
{
  "parleySonador": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 70 } ] },
  "parleySonadorCombinado": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 65 } ] }
}
`.trim()
    const resSon = await callGeminiJson({
      systemInstruction: SYSTEM_SONADOR,
      userPrompt: sonadorPrompt,
      candidateModels,
      label: 'SOÑADOR',
    })
    sonadorParsed = resSon.parsed
  } else {
    sonadorParsed = { parleySonador: { selecciones: [] }, parleySonadorCombinado: { selecciones: [] } }
  }

  const combinedParsed = {
    futbol: futbolParsed,
    nba: nbaParsed,
    parleySonador: sonadorParsed.parleySonador,
    parleySonadorCombinado: sonadorParsed.parleySonadorCombinado,
  }
  const activeDeterministicTrampas = new Map(
    [...deterministicTrampas.entries()].filter(([id]) => {
      const m = compactMatches.find((x) => x.id === id)
      if (m?.deporte === 'nba') return analyzedNbaIds.has(id)
      return true
    }),
  )
  const sanitized = sanitizeOutput(combinedParsed, cartelera, enrichedById, activeDeterministicTrampas)

  const finalFutbol = isNbaOnlyWindow && previousData?.futbol ? previousData.futbol : sanitized.futbol

  const formatVetTanda = () => {
    try {
      return new Date().toLocaleTimeString('en-US', { timeZone: 'America/Caracas', hour: 'numeric', minute: '2-digit', hour12: true }) + ' VET'
    } catch {
      return 'Tarde VET'
    }
  }
  const shouldMergeNba = isNbaEveningWindow || isNbaLateWindow || isNbaT60Check
  const currentNbaTanda = isNbaT60Check ? formatVetTanda() : isNbaLateWindow ? '9:30 PM VET · Costa Oeste' : '7:30 PM VET'
  const tagTicketTanda = (ticket, fallbackTanda) => {
    if (!ticket?.selecciones?.length) return ticket
    return {
      ...ticket,
      selecciones: ticket.selecciones.map((s) => (s?.tanda ? s : { ...s, tanda: fallbackTanda })),
    }
  }

  const mergeTicketSels = (prevTicket, nextTicket) => {
    const taggedNext = tagTicketTanda(nextTicket, currentNbaTanda)
    if (!shouldMergeNba || !prevTicket?.selecciones?.length) return taggedNext
    const merged = []
    const seen = new Set()
    for (const sel of [
      ...prevTicket.selecciones.map((s) => (s?.tanda ? s : { ...s, tanda: '7:30 PM VET' })),
      ...(taggedNext?.selecciones || []),
    ]) {
      const key = `${sel.partidoId || ''}::${String(sel.mercado || '').toLowerCase().trim()}`
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(sel)
    }
    return {
      ...(taggedNext || prevTicket),
      selecciones: merged,
    }
  }

  const mergeNbaLate = (prevNba, nextNba) => {
    if (!shouldMergeNba || !prevNba) {
      return {
        ...nextNba,
        dobleSegura: tagTicketTanda(nextNba.dobleSegura, currentNbaTanda),
        combinada1: tagTicketTanda(nextNba.combinada1, currentNbaTanda),
        combinada2: tagTicketTanda(nextNba.combinada2, currentNbaTanda),
      }
    }
    const trampas = []
    const seenT = new Set()
    for (const t of [...(prevNba.trampa || []), ...(nextNba.trampa || [])]) {
      if (!t?.partidoId || seenT.has(t.partidoId)) continue
      seenT.add(t.partidoId)
      trampas.push(t)
    }
    return {
      ...nextNba,
      dobleSegura: mergeTicketSels(prevNba.dobleSegura, nextNba.dobleSegura),
      combinada1: mergeTicketSels(prevNba.combinada1, nextNba.combinada1),
      combinada2: mergeTicketSels(prevNba.combinada2, nextNba.combinada2),
      trampa: trampas,
    }
  }

  const mergeSonadorTickets = (prevTicket, nextTicket) => {
    if (!isNbaOnlyWindow || !prevTicket?.selecciones?.length) return nextTicket
    const isFutbolSel = (s) => {
      const pid = String(s?.partidoId || '').toLowerCase()
      const dep = String(s?.deporte || '').toLowerCase()
      return pid.startsWith('futbol-') || dep.includes('fút') || dep.includes('fut')
    }
    const keptPrev = shouldMergeNba
      ? prevTicket.selecciones
      : prevTicket.selecciones.filter(isFutbolSel)
    const newLegs = (shouldMergeNba
      ? (nextTicket?.selecciones || [])
      : (nextTicket?.selecciones || []).filter((s) => !isFutbolSel(s))
    ).map((s) => (isFutbolSel(s) || s?.tanda ? s : { ...s, tanda: currentNbaTanda }))
    const merged = []
    const seen = new Set()
    for (const sel of [...keptPrev, ...newLegs]) {
      const key = `${sel.partidoId || ''}::${String(sel.mercado || '').toLowerCase().trim()}`
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(sel)
    }
    if (merged.length === 0) return nextTicket
    const hasFut = merged.some(isFutbolSel)
    const hasOther = merged.some((s) => !isFutbolSel(s))
    return {
      ...(nextTicket || prevTicket),
      cintillo: hasFut && hasOther ? 'COMBINADO MULTI-DEPORTE' : hasFut ? 'FÚTBOL' : 'NBA',
      selecciones: merged,
    }
  }

  const finalNbaCore = mergeNbaLate(previousData?.nba, sanitized.nba)
  const freshBajasSnap = buildBajasSnapshot(compactMatches)
  const finalBajasSnap = shouldMergeNba
    ? { ...(previousData?.nba?.bajasSnapshot || {}), ...freshBajasSnap }
    : freshBajasSnap

  const finalSonador = mergeSonadorTickets(previousData?.parleySonador, sanitized.parleySonador)
  const finalSonadorCombinado = mergeSonadorTickets(
    previousData?.parleySonadorCombinado,
    sanitized.parleySonadorCombinado,
  )

  const finalData = {
    actualizadoEn: clock.nowIso,
    jornada: clock.fecha,
    cicloActual: clock.ciclo,
    modoExposicion: 'dividida',
    notaOperativa:
      notasDiagnostico.join(' · ') ||
      `Motores independientes (Fútbol + NBA) con datos reales de ESPN y ${usedModelLabel}.`,
    cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
    futbol: finalFutbol,
    nba: {
      ...finalNbaCore,
      estadoAnalisis: nbaEstadoAnalisis,
      parteMedicoHora: clock.horaVet,
      bajasSnapshot: finalBajasSnap,
      analyzedIds: Array.from(new Set([...prevAnalyzedIds, ...nbaToAnalyze.map((m) => m.id)])),
      enEsperaParteMedico: enEsperaParteMedico.filter((e) => {
        const analyzedNow = new Set([...prevAnalyzedIds, ...nbaToAnalyze.map((m) => m.id)])
        return analyzedNow.has(e.partidoId)
      }),
      descartados: (() => {
        if (nbaEstadoAnalisis === 'pendiente-6pm' || nbaEstadoAnalisis === 'pendiente-930pm') {
          return []
        }
        const analyzedNow = new Set([...prevAnalyzedIds, ...nbaToAnalyze.map((m) => m.id)])
        const heldIds = new Set(enEsperaParteMedico.map((e) => e.partidoId))
        const latePendingIds =
          nbaEstadoAnalisis === 'parcial-tardio'
            ? new Set(lateNbaMatches.map((m) => m.id))
            : nbaEstadoAnalisis === 'parcial-temprano'
              ? new Set(nbaMatches.filter((m) => !m.esTempranoNba).map((m) => m.id))
              : new Set()
        return (finalNbaCore.descartados || []).filter(
          (d) =>
            analyzedNow.has(d.partidoId) &&
            !heldIds.has(d.partidoId) &&
            !latePendingIds.has(d.partidoId),
        )
      })(),
      ...(nbaMensajePendiente ? { mensajePendiente: nbaMensajePendiente } : {}),
    },
    parleySonador: finalSonador,
    parleySonadorCombinado: finalSonadorCombinado,
    calibracion,
  }

  // 2. Guardar los boletos emitidos hoy para poder auditarlos mañana
  historial = registrarBoletosJornada(historial, finalData)
  await saveHistorial(historial)

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(finalData, null, 2) + '\n', 'utf8')
  console.log(
    `✅ Actualizado ${OUTPUT_PATH} · Cartelera: ${finalData.cartelera.length} · Soñador: ${finalData.parleySonador.selecciones.length} selecciones · Auditorías nuevas: ${auditRes.auditadas}.`,
  )
}

run().catch((err) => {
  console.error('❌ Error al actualizar la jornada:', err.message)
  process.exit(1)
})
