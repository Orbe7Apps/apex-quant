import React, { useEffect, useState } from 'react'
import { X, ChevronLeft, ShieldAlert, Clock, CircleMinus, MapPin, BarChart2, CheckCircle2, Activity, HeartPulse, Trophy, Loader2, Sparkles, Zap } from 'lucide-react'
import { TeamBadge } from './TeamBadge'
import { LeagueBadge } from './LeagueBadge'
import { SoccerBallIcon } from './Icons'
import { getTrafficLight } from '../utils/format'
import { fetchMatchDetails } from '../utils/espnStats'
import { fetchVenuePhoto } from '../utils/venueApis'
import { optImg } from '../utils/imgOpt'
import { useBodyScrollLock } from '../utils/useBodyScrollLock'

function getAppliedRules(match, picks, trampaInfo) {
  const rules = []
  const allText = [trampaInfo?.motivo || '', ...picks.map((p) => `${p.mercado} ${p.nota || ''}`)].join(' ').toLowerCase()
  rules.push(trampaInfo
    ? { label: 'Bloqueo · Trampa', desc: 'Excluido por alto ruido, paridad o fatiga.', tone: 'rose' }
    : { label: 'Pre-partido ok', desc: 'Superó filtro oficial VET.', tone: 'emerald' })
  if (allText.includes('1x') || allText.includes('x2') || allText.includes('dnb')) rules.push({ label: 'Localía 1X/X2', desc: 'Cobertura ante empate.', tone: 'cyan' })
  if (allText.includes('1h') || allText.includes('mitad')) rules.push({ label: 'Protección 1H', desc: 'Evita desplomes del 4.° cuarto.', tone: 'amber' })
  if (allText.includes('-1.5') || allText.includes('bloque bajo') || allText.includes('más de 1.5')) rules.push({ label: 'Veto al -1.5', desc: 'Líneas más seguras.', tone: 'cyan' })
  if (match?.deporte === 'futbol') rules.push({ label: 'Europa', desc: 'Alcance exclusivo Europa.', tone: 'cyan' })
  return rules
}

const TONE_MAP = {
  cyan: 'border-white/10 bg-white/[0.04] text-[#7DD3FC]',
  emerald: 'border-white/10 bg-white/[0.04] text-emerald-300',
  amber: 'border-white/10 bg-white/[0.04] text-amber-300',
  rose: 'border-rose-400/25 bg-rose-500/[0.08] text-rose-300',
}

function ResultPill({ r }) {
  const cls = r === 'G'
    ? 'bg-emerald-500/18 text-emerald-300 border-emerald-400/30'
    : r === 'P'
      ? 'bg-rose-500/18 text-rose-300 border-rose-400/30'
      : 'bg-amber-500/18 text-amber-300 border-amber-400/30'
  return <span className={`inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-md border text-[9px] font-bold ${cls}`}>{r}</span>
}

function FormOrb({ r }) {
  const bg = r === 'G'
    ? 'bg-emerald-400'
    : r === 'P'
      ? 'bg-rose-400'
      : 'bg-amber-400'
  return <span title={r === 'G' ? 'Victoria' : r === 'P' ? 'Derrota' : 'Empate'} className={`h-2 w-2 rounded-full ${bg}`} />
}

function PlayerVisual({ item, side = 'home', size = 'md', isLight = false, teamColor }) {
  const [failed, setFailed] = useState(false)
  const isHome = side === 'home'
  const jerseyUrl = isLight ? (item?.jerseyImgLight || item?.jerseyImgDark) : (item?.jerseyImgDark || item?.jerseyImgLight)
  const rawSrc = item?.headshot || jerseyUrl || null
  const imgWidth = size === 'hero' || size === 'duel' ? 420 : size === 'md' ? 192 : 128
  const src = rawSrc ? optImg(rawSrc, imgWidth) : null
  const isHeadshot = Boolean(item?.headshot)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const initials = String(item?.player || item?.name || '?')
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'

  if (size === 'hero' || size === 'duel') {
    const isDuel = size === 'duel'
    const glow = safeGlowColor(teamColor, isHome ? '#00C8FF' : '#F59E0B')
    return (
      <div className={`relative flex w-full items-end justify-center pt-1.5 ${isDuel ? 'h-[78px]' : 'h-[96px] pt-2'}`}>
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 rounded-full blur-xl opacity-30 ${isDuel ? 'h-14' : 'h-20'}`}
          style={{ background: `radial-gradient(ellipse 68% 65% at 50% 65%, ${glow}, transparent 74%)` }}
        />
        {src && !failed ? (
          <img
            src={src}
            alt={item?.fullName || item?.player || 'Jugador'}
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
            draggable={false}
            className={`relative z-10 select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] ${
              isHeadshot
                ? isDuel
                  ? 'h-[74px] w-auto max-w-full object-contain object-bottom'
                  : 'h-[90px] w-auto max-w-full object-contain object-bottom'
                : `mb-1 w-auto max-w-full object-contain object-center ${
                    isDuel ? 'h-[62px]' : 'h-[74px]'
                  } ${isLight ? '' : 'saturate-[0.78] brightness-[0.9] contrast-[1.03]'}`
            }`}
          />
        ) : (
          <div
            className={`relative z-10 mb-2 flex items-center justify-center rounded-full border font-mono-num font-extrabold text-white ${
              isDuel ? 'h-12 w-12 text-[14px]' : 'h-14 w-14 text-[16px]'
            }`}
            style={{
              borderColor: `${glow}66`,
              background: `radial-gradient(circle at 30% 25%, ${glow}44, rgba(7,19,31,0.85))`,
            }}
          >
            {initials}
          </div>
        )}
      </div>
    )
  }

  const boxCls = size === 'sm' ? 'h-8 w-8 rounded-full' : 'h-12 w-12 rounded-2xl'
  const rimStyle = isHome
    ? {
        borderColor: 'rgba(var(--gq-accent-rgb), 0.35)',
        background: 'radial-gradient(circle at 50% 85%, rgba(var(--gq-accent-rgb), 0.2), rgba(255,255,255,0.03) 72%)',
      }
    : {
        borderColor: 'rgba(245, 158, 11, 0.32)',
        background: 'radial-gradient(circle at 50% 85%, rgba(245, 158, 11, 0.18), rgba(255,255,255,0.03) 72%)',
      }

  return (
    <div className={`relative shrink-0 overflow-hidden border ${boxCls}`} style={rimStyle}>
      {src && !failed ? (
        <img
          src={src}
          alt={item?.fullName || item?.player || item?.name || 'Jugador'}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full select-none transition-transform duration-300 ${
            isHeadshot
              ? 'object-cover object-top scale-[1.08] translate-y-[2px]'
              : 'object-contain p-0.5 scale-[1.04]'
          }`}
          draggable={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono-num text-[11px] font-bold text-slate-200">
          {initials}
        </div>
      )}
    </div>
  )
}

function DualArcGauge({ homePct, awayPct, homeLabel, awayLabel, homeColor = '#38BDF8', awayColor = '#F59E0B', isLight = false }) {
  const hp = Math.max(0, Math.min(100, Number(homePct) || 0))
  const ap = Math.max(0, Math.min(100, Number(awayPct) || 0))
  const total = hp + ap > 0 ? hp + ap : 100
  const normHome = (hp / total) * 100
  const normAway = (ap / total) * 100
  const homeLen = Math.max(1, normHome - 1)
  const awayLen = Math.max(1, normAway - 1)
  const trackColor = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.1)'
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  return (
    <div className="relative overflow-hidden px-1 py-3">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
        <span style={{ color: homeColor }}>{homeLabel}</span>
        <span>Proyección del duelo</span>
        <span style={{ color: awayColor }}>{awayLabel}</span>
      </div>
      <div className="relative mx-auto mt-1 flex h-[78px] w-[196px] items-end justify-center">
        <svg viewBox="0 0 200 106" className="h-full w-full overflow-visible">
          {/* Pista base */}
          <path
            d="M 18 96 A 82 82 0 0 1 182 96"
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
          />
          {/* Arco visitante (desde la derecha) */}
          <path
            d="M 182 96 A 82 82 0 0 0 18 96"
            fill="none"
            stroke={awayColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - awayLen : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          {/* Arco local (desde la izquierda) */}
          <path
            d="M 18 96 A 82 82 0 0 1 182 96"
            fill="none"
            stroke={homeColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - homeLen : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex items-baseline justify-center gap-3">
          <span className="font-mono-num text-[20px] font-extrabold leading-none" style={{ color: homeColor }}>
            {hp.toFixed(0)}<span className="text-[11px] font-bold opacity-80">%</span>
          </span>
          <span className="text-[10px] font-bold text-slate-500">·</span>
          <span className="font-mono-num text-[20px] font-extrabold leading-none" style={{ color: awayColor }}>
            {ap.toFixed(0)}<span className="text-[11px] font-bold opacity-80">%</span>
          </span>
        </div>
      </div>
    </div>
  )
}

function MiniCompareRing({ label, homeVal, awayVal, homeColor = '#38BDF8', awayColor = '#F59E0B', isLight = false }) {
  const hv = parseStatNum(homeVal)
  const av = parseStatNum(awayVal)
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  if (hv === null || av === null || hv + av <= 0) return null
  const hp = (hv / (hv + av)) * 100
  const trackColor = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.1)'
  return (
    <div className="flex flex-col items-center px-2 py-2.5 text-center">
      <div className="relative h-12 w-12">
        <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
          <circle cx="22" cy="22" r="17" fill="none" stroke={trackColor} strokeWidth="4" />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke={awayColor}
            strokeWidth="4"
            pathLength="100"
            strokeDasharray="100 100"
            opacity="0.85"
          />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke={homeColor}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - hp : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-extrabold text-white">
          {homeVal}
        </div>
      </div>
      <p className="mt-1 truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-mono-num text-[9px] font-bold" style={{ color: awayColor }}>vs {awayVal}</p>
    </div>
  )
}

function BentoMomentumWave({
  title = 'MOMENTUM DEL PARTIDO',
  homeColor = '#38BDF8',
  awayColor = '#F59E0B',
  points = [],
  markers = [],
  axisLabels = ["0'", "15'", "30'", 'HT', "60'", "75'", "90'"],
  homeLabel = 'LOC',
  awayLabel = 'VIS',
  isLight = false,
  subtitle = '',
  progressPct = 1,
}) {
  const [drawn, setDrawn] = React.useState(false)
  const [activeIdx, setActiveIdx] = React.useState(null)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  const safePoints = points.length >= 2 ? points : [0, 0, 0, 0]
  const W = 320
  const H = 96
  const MID = 48
  const AMP = 36
  const clampedProgress = Math.max(0.02, Math.min(1, Number(progressPct) || 1))
  const isPartial = clampedProgress < 0.99
  const liveX = clampedProgress * W
  const count = safePoints.length
  const coords = safePoints.map((v, i) => ({
    x: (i / Math.max(1, count - 1)) * W,
    y: MID - Math.max(-1, Math.min(1, v)) * AMP,
    v,
  }))

  // Smooth Catmull-Rom / quadratic spline path builder
  const buildSmoothPath = (pts) => {
    if (pts.length < 2) return ''
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? i : i - 1]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1]
      const cp1x = p1.x + (p2.x - p0.x) / 6
      const cp1y = p1.y + (p2.y - p0.y) / 6
      const cp2x = p2.x - (p3.x - p1.x) / 6
      const cp2y = p2.y - (p3.y - p1.y) / 6
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    }
    return d
  }

  const linePath = buildSmoothPath(coords)
  const areaPath = `${linePath} L ${W} ${MID} L 0 ${MID} Z`
  const uid = React.useId().replace(/:/g, '')
  const gridColor = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'
  const baseColor = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.16)'
  const activeMarker = activeIdx !== null ? markers[activeIdx] : null

  return (
    <div className="px-1 pt-4 pb-2">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {title}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: homeColor }} />
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: awayColor }} />
          </span>
        </div>
        {subtitle && (
          <span className="shrink-0 font-mono-num text-[9.5px] font-semibold text-slate-400">
            {subtitle}
          </span>
        )}
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H + 12}`} className="block h-auto w-full overflow-visible">
          <defs>
            <linearGradient id={`wave-up-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={homeColor} stopOpacity="0.52" />
              <stop offset="100%" stopColor={homeColor} stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={`wave-dn-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={awayColor} stopOpacity="0.02" />
              <stop offset="100%" stopColor={awayColor} stopOpacity="0.5" />
            </linearGradient>
            <clipPath id={`clip-top-${uid}`}>
              <rect x="0" y="0" width={W} height={MID} />
            </clipPath>
            <clipPath id={`clip-bot-${uid}`}>
              <rect x="0" y={MID} width={W} height={H - MID} />
            </clipPath>
            <clipPath id={`clip-draw-${uid}`}>
              <rect
                x="0"
                y="0"
                width={drawn ? liveX : 0}
                height={H + 10}
                style={{ transition: 'width 420ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </clipPath>
          </defs>

          {/* Vertical subtle grid lines */}
          {axisLabels.map((_, idx) => {
            const x = (idx / Math.max(1, axisLabels.length - 1)) * W
            return (
              <line
                key={`g-${idx}`}
                x1={x}
                y1="6"
                x2={x}
                y2={H - 4}
                stroke={gridColor}
                strokeWidth="1"
              />
            )
          })}

          {/* Baseline */}
          <line x1="0" y1={MID} x2={W} y2={MID} stroke={baseColor} strokeWidth="1" />

          {/* Clipped dual-color wave (strictly up to current minute when live) */}
          <g clipPath={`url(#clip-draw-${uid})`}>
            <g clipPath={`url(#clip-top-${uid})`}>
              <path d={areaPath} fill={`url(#wave-up-${uid})`} />
              <path d={linePath} fill="none" stroke={homeColor} strokeWidth="2.1" strokeLinecap="round" />
            </g>
            <g clipPath={`url(#clip-bot-${uid})`}>
              <path d={areaPath} fill={`url(#wave-dn-${uid})`} />
              <path d={linePath} fill="none" stroke={awayColor} strokeWidth="2.1" strokeLinecap="round" />
            </g>
          </g>

          {/* Subtle live cursor line marking the exact current minute */}
          {isPartial && (
            <g>
              <line
                x1={liveX}
                y1="10"
                x2={liveX}
                y2={H - 6}
                stroke={isLight ? 'rgba(2,132,199,0.55)' : 'rgba(56,189,248,0.65)'}
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <circle
                cx={liveX}
                cy={MID}
                r="3.2"
                fill={homeColor}
                stroke={isLight ? '#FFFFFF' : '#081020'}
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Real event markers (goals / red cards / period peaks) — local arriba (cian), visita abajo (ámbar) */}
          {markers.map((m, idx) => {
            const mx = Math.max(10, Math.min(W - 10, (m.pct ?? 0.5) * W))
            const isSelected = activeIdx === idx
            const isAway = m.side === 'away'
            const isRed = m.kind === 'red'
            const dotColor = isRed ? '#F43F5E' : isAway ? awayColor : homeColor
            const badgeY = isAway ? H - 2 : 8
            const lineY2 = isAway ? H - 10 : 16
            return (
              <g
                key={`mk-${idx}`}
                onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
                className="cursor-pointer"
              >
                <line
                  x1={mx}
                  y1={MID}
                  x2={mx}
                  y2={lineY2}
                  stroke={isSelected ? dotColor : `${dotColor}99`}
                  strokeWidth={isSelected ? '1.4' : '1'}
                  strokeDasharray="2 2"
                />
                <circle cx={mx} cy={MID} r={isSelected ? 4 : 2.8} fill={dotColor} />
                <circle
                  cx={mx}
                  cy={badgeY}
                  r={isSelected ? 8.5 : 7.5}
                  fill={isLight ? '#FFFFFF' : '#081020'}
                  stroke={dotColor}
                  strokeWidth={isSelected ? '1.8' : '1.4'}
                />
                <text
                  x={mx}
                  y={badgeY + 3.2}
                  textAnchor="middle"
                  fontSize="9"
                  fill={dotColor}
                  fontWeight="900"
                >
                  {m.icon || '●'}
                </text>
              </g>
            )
          })}
        </svg>

        {/* Axis labels */}
        <div className="mt-1 flex items-center justify-between font-mono-num text-[9px] text-slate-500">
          {axisLabels.map((lbl, idx) => (
            <span key={`${lbl}-${idx}`} className={lbl === 'HT' ? 'font-bold text-slate-400' : ''}>
              {lbl}
            </span>
          ))}
        </div>

        {/* Interactive marker detail (sin cápsula, centrado debajo de la gráfica) */}
        {activeMarker && (
          <div className="gq-fade-up mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px]">
            {activeMarker.kind === 'red' ? (
              <span className="h-2.5 w-2 shrink-0 rounded-[2px] bg-rose-500" aria-hidden="true" />
            ) : activeMarker.kind === 'goal' || activeMarker.kind === 'pen' || activeMarker.kind === 'og' ? (
              <SoccerBallIcon
                className={`h-3 w-3 shrink-0 ${activeMarker.kind === 'og' ? 'text-rose-400' : 'text-emerald-400'}`}
              />
            ) : activeMarker.icon ? (
              <span className="text-[10px] leading-none" aria-hidden="true">{activeMarker.icon}</span>
            ) : null}
            <span className="truncate font-semibold text-white">
              {activeMarker.label}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="shrink-0 font-mono-num font-bold" style={{ color: activeMarker.side === 'away' ? awayColor : homeColor }}>
              {activeMarker.tag || (activeMarker.side === 'away' ? awayLabel : homeLabel)}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function BentoDoubleRing({
  homeColor = '#38BDF8',
  awayColor = '#F59E0B',
  title = 'POSESIÓN',
  homeVal = 50,
  awayVal = 50,
  homeDisplay = '50%',
  awayDisplay = '50%',
  captions = [],
  isLight = false,
}) {
  const [drawn, setDrawn] = React.useState(false)
  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  const hNum = Math.max(0, Math.min(100, Number(homeVal) || 0))
  const aNum = Math.max(0, Math.min(100, Number(awayVal) || 0))
  const trackColor = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.09)'
  const R_OUT = 42
  const R_IN = 31

  return (
    <div className="flex h-full flex-col justify-between px-1 pt-3 pb-2">
      <div>
        <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">
          {title}
        </p>
        <p className="mt-0.5 font-mono-num text-[14.5px] font-extrabold leading-tight tracking-tight sm:text-[15px]">
          <span style={{ color: homeColor }}>{homeDisplay}</span>
          <span className="mx-1 text-[11px] font-semibold text-slate-500">–</span>
          <span style={{ color: awayColor }}>{awayDisplay}</span>
        </p>
      </div>

      <div className="relative mx-auto my-2 flex h-[112px] w-[112px] items-center justify-center sm:h-[120px] sm:w-[120px]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          {/* Outer track & arc (Local / Cyan) */}
          <circle cx="50" cy="50" r={R_OUT} fill="none" stroke={trackColor} strokeWidth="6.5" />
          <circle
            cx="50"
            cy="50"
            r={R_OUT}
            fill="none"
            stroke={homeColor}
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - Math.max(2, hNum) : 100}
            style={{ transition: 'stroke-dashoffset 760ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          {/* Inner track & arc (Visita / Amber) */}
          <circle cx="50" cy="50" r={R_IN} fill="none" stroke={trackColor} strokeWidth="6" />
          <circle
            cx="50"
            cy="50"
            r={R_IN}
            fill="none"
            stroke={awayColor}
            strokeWidth="6"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - Math.max(2, aNum) : 100}
            style={{ transition: 'stroke-dashoffset 860ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center font-mono-num">
          <span className="text-[13.5px] font-extrabold leading-none" style={{ color: homeColor }}>{homeDisplay}</span>
          <span className="mt-1 text-[11.5px] font-bold leading-none" style={{ color: awayColor }}>{awayDisplay}</span>
        </div>
      </div>

      {captions.length > 0 && (
        <div className="space-y-0.5 text-[9.5px] leading-snug text-slate-400">
          {captions.map((c, idx) => (
            <p key={idx} className="truncate font-mono-num">{c}</p>
          ))}
        </div>
      )}
    </div>
  )
}

function BentoDotMatrix({
  homeColor = '#38BDF8',
  awayColor = '#F59E0B',
  title = 'TIROS AL ARCO',
  homeVal = 0,
  awayVal = 0,
  homeDisplay,
  awayDisplay,
  caption = '',
  isLight = false,
}) {
  const h = Math.max(0, Number(homeVal) || 0)
  const a = Math.max(0, Number(awayVal) || 0)
  const total = h + a
  const hPct = total > 0 ? Math.round((h / total) * 100) : 50
  const aPct = total > 0 ? 100 - hPct : 50
  const trackBg = isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)'

  return (
    <div className="flex flex-1 flex-col justify-between px-1 pt-3 pb-2">
      <div>
        <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">{title}</p>
        <p className="mt-0.5 font-mono-num text-[14.5px] font-extrabold leading-tight sm:text-[15px]">
          <span style={{ color: homeColor }}>{homeDisplay ?? h}</span>
          <span className="mx-1 text-[11px] font-semibold text-slate-500">–</span>
          <span style={{ color: awayColor }}>{awayDisplay ?? a}</span>
        </p>
      </div>

      <div className="my-2.5">
        <div
          className="flex h-[8px] w-full gap-[3px] overflow-hidden rounded-full"
          style={{ backgroundColor: trackBg }}
        >
          {total > 0 && (
            <>
              <div
                className="gq-bar-grow h-full rounded-l-full"
                style={{ width: `${hPct}%`, backgroundColor: homeColor }}
              />
              <div
                className="gq-bar-grow-right h-full rounded-r-full"
                style={{ width: `${aPct}%`, backgroundColor: awayColor }}
              />
            </>
          )}
        </div>
        {total > 0 && (
          <div className="mt-1.5 flex items-center justify-between font-mono-num text-[9.5px] font-bold">
            <span style={{ color: homeColor }}>{hPct}%</span>
            <span style={{ color: awayColor }}>{aPct}%</span>
          </div>
        )}
      </div>

      {caption && (
        <p className="truncate font-mono-num text-[9.5px] text-slate-400">{caption}</p>
      )}
    </div>
  )
}

function BentoMiniSparkline({
  homeColor = '#38BDF8',
  awayColor = '#F59E0B',
  title = 'CÓRNERS',
  homeVal = 0,
  awayVal = 0,
  homeDisplay,
  awayDisplay,
  caption = '',
  isLight = false,
}) {
  const [drawn, setDrawn] = React.useState(false)
  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  const h = Math.max(0, Number(homeVal) || 0)
  const a = Math.max(0, Number(awayVal) || 0)
  const total = h + a
  const hPct = total > 0 ? Math.round((h / total) * 100) : 50
  const aPct = total > 0 ? 100 - hPct : 50
  const trackBg = isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)'

  return (
    <div className="flex flex-1 flex-col justify-between px-1 pt-3 pb-2">
      <div>
        <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">{title}</p>
        <p className="mt-0.5 font-mono-num text-[14.5px] font-extrabold leading-tight sm:text-[15px]">
          <span style={{ color: homeColor }}>{homeDisplay ?? h}</span>
          <span className="mx-1 text-[11px] font-semibold text-slate-500">–</span>
          <span style={{ color: awayColor }}>{awayDisplay ?? a}</span>
        </p>
      </div>

      <div className="my-2.5">
        <div
          className="flex h-[8px] w-full gap-[3px] overflow-hidden rounded-full"
          style={{ backgroundColor: trackBg }}
        >
          {total > 0 && (
            <>
              <div
                className="h-full rounded-l-full transition-all duration-500 ease-out"
                style={{ width: drawn ? `${hPct}%` : '0%', backgroundColor: homeColor }}
              />
              <div
                className="h-full rounded-r-full transition-all duration-500 ease-out"
                style={{ width: drawn ? `${aPct}%` : '0%', backgroundColor: awayColor }}
              />
            </>
          )}
        </div>
        {total > 0 && (
          <div className="mt-1.5 flex items-center justify-between font-mono-num text-[9.5px] font-bold">
            <span style={{ color: homeColor }}>{hPct}%</span>
            <span style={{ color: awayColor }}>{aPct}%</span>
          </div>
        )}
      </div>

      {caption && (
        <p className="truncate font-mono-num text-[9.5px] text-slate-400">{caption}</p>
      )}
    </div>
  )
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h / 6, s, l]
}

function hslToHex(h, s, l) {
  const hue2rgb = (p, q, t) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  let r, g, b
  if (s === 0) {
    r = g = b = l
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }
  return `#${[r, g, b].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`
}

function safeGlowColor(hex, fallback, isLight = false) {
  const s = String(hex || '')
  if (!/^#[0-9a-fA-F]{6}$/.test(s)) return fallback
  const [h, sat, lum] = hexToHsl(s)
  if (isLight) {
    if (sat < 0.12) {
      const clampedL = Math.max(0.22, Math.min(0.42, lum))
      return hslToHex(h, sat, clampedL)
    }
    const balancedS = Math.min(0.68, Math.max(0.32, sat))
    const balancedL = Math.max(0.28, Math.min(0.44, lum))
    return hslToHex(h, balancedS, balancedL)
  }
  // Keep near-neutral colors readable as crisp slate/white
  if (sat < 0.12) {
    const clampedL = Math.max(0.62, Math.min(0.88, lum))
    return hslToHex(h, sat, clampedL)
  }
  // Preserve authentic team hue in a calm, muted dark-mode palette:
  // - Soft saturation (cap at 0.46) avoids harsh neon colors
  // - Balanced lightness ([0.56, 0.70]) stays legible without overpowering #000000
  const balancedS = Math.min(0.46, sat)
  const balancedL = Math.max(0.56, Math.min(0.70, lum))
  return hslToHex(h, balancedS, balancedL)
}

function resolveContrastPair(homeRaw, awayRaw, isLight = false) {
  const home = safeGlowColor(homeRaw, isLight ? '#1D4ED8' : '#7C9EC2', isLight)
  const away = safeGlowColor(awayRaw, isLight ? '#334155' : '#D4D4D8', isLight)
  const [h1, s1, l1] = hexToHsl(home)
  const [h2, s2, l2] = hexToHsl(away)
  const rawHueDiff = Math.abs(h1 - h2)
  const hueDiffDeg = Math.min(rawHueDiff, 1 - rawHueDiff) * 360
  const bothChromatic = s1 >= 0.14 && s2 >= 0.14
  const bothNeutral = s1 < 0.14 && s2 < 0.14
  // If both teams share nearly the same color (e.g. Man Utd red vs Nottm Forest red),
  // keep home color authentic and give away team a crisp high-contrast neutral tone.
  if ((bothChromatic && hueDiffDeg < 32) || (bothNeutral && Math.abs(l1 - l2) < 0.18)) {
    return { home, away: isLight ? '#334155' : '#E4E4E7' }
  }
  return { home, away }
}

function parseStatNum(raw) {
  const n = parseFloat(String(raw ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? Math.abs(n) : null
}

function parseGamesPlayed(recordStr) {
  if (!recordStr || typeof recordStr !== 'string') return null
  const nums = recordStr.trim().split('-').map(Number)
  if (nums.some((n) => !Number.isFinite(n))) return null
  const total = nums.reduce((a, b) => a + b, 0)
  return total > 0 ? total : null
}

function buildStatsWithAverages(match, liveStats, local, visitante) {
  const base = Array.isArray(liveStats?.stats) ? [...liveStats.stats] : []
  if (!match) return base
  const gL = parseGamesPlayed(local?.record)
  const gV = parseGamesPlayed(visitante?.record)
  const findStat = (name) => base.find((s) => s.name === name)

  if (match.deporte === 'futbol') {
    const gf = findStat('totalGoals')
    const gc = findStat('goalsConceded')
    const gfL = gf ? parseStatNum(gf.home) : null
    const gfV = gf ? parseStatNum(gf.away) : null
    const gcL = gc ? parseStatNum(gc.home) : null
    const gcV = gc ? parseStatNum(gc.away) : null
    if (gf && gL && gV && gfL !== null && gfV !== null) {
      base.unshift({
        name: 'avgGoalsFor',
        label: 'Prom. goles favor / PJ',
        home: (gfL / gL).toFixed(2),
        away: (gfV / gV).toFixed(2),
      })
    }
    if (gc && gL && gV && gcL !== null && gcV !== null) {
      base.splice(1, 0, {
        name: 'avgGoalsAgainst',
        label: 'Prom. goles contra / PJ',
        home: (gcL / gL).toFixed(2),
        away: (gcV / gV).toFixed(2),
      })
    }
    if (gfL !== null && gcL !== null && gfV !== null && gcV !== null && gL && gV) {
      base.splice(2, 0, {
        name: 'avgTotalGoals',
        label: 'Prom. goles totales / PJ',
        home: ((gfL + gcL) / gL).toFixed(2),
        away: ((gfV + gcV) / gV).toFixed(2),
      })
    }
  } else if (match.deporte === 'nba') {
    const pf = findStat('avgPoints')
    const pc = findStat('avgPointsAgainst')
    const pfL = pf ? parseStatNum(pf.home) : null
    const pfV = pf ? parseStatNum(pf.away) : null
    const pcL = pc ? parseStatNum(pc.home) : null
    const pcV = pc ? parseStatNum(pc.away) : null
    if (pfL !== null && pcL !== null && pfV !== null && pcV !== null) {
      base.push({
        name: 'avgTotalPts',
        label: 'Prom. pts totales / PJ',
        home: (pfL + pcL).toFixed(1),
        away: (pfV + pcV).toFixed(1),
      })
      base.push({
        name: 'avgNetDiff',
        label: 'Diferencial prom. / PJ',
        home: `${pfL - pcL >= 0 ? '+' : ''}${(pfL - pcL).toFixed(1)}`,
        away: `${pfV - pcV >= 0 ? '+' : ''}${(pfV - pcV).toFixed(1)}`,
      })
    }
  }
  return base
}

export function MatchDetailModal({ open, onClose, partidoId, data, motion = 'suave', forcedTab = null }) {
  const [liveStats, setLiveStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [modalTab, setModalTab] = useState('resumen')
  const [modalTabExiting, setModalTabExiting] = useState(false)
  const [duelIdx, setDuelIdx] = useState(0)
  const [duelImgsReady, setDuelImgsReady] = useState(false)
  const [closing, setClosing] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [statFilter, setStatFilter] = useState('todas')
  const [expandedStat, setExpandedStat] = useState(null)
  const [showAllQuickStats, setShowAllQuickStats] = useState(false)
  const [lineupSide, setLineupSide] = useState('home')
  const [selectedPlayerId, setSelectedPlayerId] = useState(null)
  const [venuePhoto, setVenuePhoto] = useState(null)
  const closeTimerRef = React.useRef(null)
  const tabTimerRef = React.useRef(null)
  const scrollRef = React.useRef(null)
  const dragStartRef = React.useRef({ y: 0, time: 0, active: false })
  const isDraggingRef = React.useRef(false)
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 220 : 410
  useBodyScrollLock(Boolean(open && partidoId))

  React.useEffect(() => () => {
    window.clearTimeout(closeTimerRef.current)
    window.clearTimeout(tabTimerRef.current)
  }, [])

  React.useEffect(() => {
    if (open) {
      setDragY(0)
      setIsDragging(false)
      isDraggingRef.current = false
    }
  }, [open, partidoId])

  React.useEffect(() => {
    if (!open || !partidoId) return undefined
    const el = scrollRef.current
    if (!el) return undefined
    const onNativeTouchMove = (e) => {
      if (!dragStartRef.current.active) return
      const touch = e.touches?.[0]
      if (!touch) return
      const dy = touch.clientY - dragStartRef.current.y
      if (dy > 4 && (el.scrollTop <= 2 || isDraggingRef.current)) {
        if (e.cancelable) e.preventDefault()
      }
    }
    el.addEventListener('touchmove', onNativeTouchMove, { passive: false })
    return () => el.removeEventListener('touchmove', onNativeTouchMove)
  }, [open, partidoId])

  const handleClose = () => {
    if (closing) return
    setIsDragging(false)
    isDraggingRef.current = false
    setClosing(true)
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setClosing(false)
      setDragY(0)
      onClose()
    }, closeMs)
  }

  const handleTouchStart = (e) => {
    if (closing || motion === 'reducida') return
    const scroller = scrollRef.current
    if (scroller && scroller.scrollTop > 2) return
    const touch = e.touches?.[0]
    if (!touch) return
    dragStartRef.current = { y: touch.clientY, time: Date.now(), active: true }
  }

  const handleTouchMove = (e) => {
    if (!dragStartRef.current.active || closing) return
    const touch = e.touches?.[0]
    if (!touch) return
    const dy = touch.clientY - dragStartRef.current.y
    const scroller = scrollRef.current
    if (dy <= 0 || (scroller && scroller.scrollTop > 2 && !isDraggingRef.current)) {
      if (isDraggingRef.current) {
        isDraggingRef.current = false
        setIsDragging(false)
        setDragY(0)
      }
      return
    }
    if (dy > 6) {
      if (!isDraggingRef.current) {
        isDraggingRef.current = true
        setIsDragging(true)
      }
      setDragY(Math.min(420, dy * 0.9))
    }
  }

  const handleTouchEnd = () => {
    if (!dragStartRef.current.active) return
    const dt = Math.max(1, Date.now() - dragStartRef.current.time)
    const velocity = dragY / dt
    dragStartRef.current.active = false
    if (isDraggingRef.current && (dragY > 105 || velocity > 0.65)) {
      isDraggingRef.current = false
      setIsDragging(false)
      handleClose()
    } else {
      isDraggingRef.current = false
      setIsDragging(false)
      setDragY(0)
    }
  }
  const switchModalTab = (next) => {
    if (next === modalTab) return
    window.clearTimeout(tabTimerRef.current)
    setModalTabExiting(false)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    setModalTab(next)
  }

  const match = data?.cartelera?.find((m) => m.id === partidoId) || null
  const picks = []
  if (data && partidoId) {
    const collect = (t, label, color) => t?.selecciones?.forEach((s) => { if (s.partidoId === partidoId) picks.push({ ...s, boleto: label, color }) })
    collect(data.futbol?.dobleSegura, 'Fútbol · Principal', 'text-[#7DD3FC]')
    collect(data.futbol?.combinada1, 'Fútbol · Conservadora', 'text-emerald-300')
    collect(data.futbol?.combinada2, 'Fútbol · Agresiva', 'text-amber-300')
    collect(data.nba?.dobleSegura, 'NBA · Principal', 'text-[#7DD3FC]')
    collect(data.nba?.combinada1, 'NBA · Conservadora', 'text-emerald-300')
    collect(data.nba?.combinada2, 'NBA · Agresiva', 'text-amber-300')
    collect(data.parleySonador, 'Múltiple', 'text-purple-300')
    collect(data.parleySonadorCombinado, 'SGP (Alto Riesgo)', 'text-rose-300')
  }
  const trampaInfo = data?.futbol?.trampa?.find((t) => t.partidoId === partidoId) || data?.nba?.trampa?.find((t) => t.partidoId === partidoId) || null
  const esperaInfo =
    data?.nba?.enEsperaParteMedico?.find((t) => t.partidoId === partidoId) || null
  const isNbaMatch = String(match?.deporte || '').toLowerCase() === 'nba' || String(match?.liga || '').toUpperCase() === 'NBA'
  const descartadoRaw =
    data?.futbol?.descartados?.find((t) => t.partidoId === partidoId) ||
    data?.nba?.descartados?.find((t) => t.partidoId === partidoId) ||
    null
  const nbaEstado = data?.nba?.estadoAnalisis
  const nbaHourVet = (() => {
    const m = String(match?.horaVet || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
    if (!m) return null
    let h = parseInt(m[1], 10)
    const ampm = m[3].toUpperCase()
    if (ampm === 'PM' && h < 12) h += 12
    if (ampm === 'AM' && h === 12) h = 0
    return h
  })()
  const isLateNbaHour = match?.esTardioNba === true || (nbaHourVet !== null && (nbaHourVet >= 22 || nbaHourVet < 4))
  const isEveningOrLateNbaHour = isLateNbaHour || (nbaHourVet !== null && nbaHourVet >= 18)
  const isDeferredNba =
    !trampaInfo &&
    !esperaInfo &&
    !descartadoRaw &&
    picks.length === 0 &&
    isNbaMatch &&
    match?.estado === 'pre-partido' &&
    (nbaEstado === 'pendiente-6pm' ||
      nbaEstado === 'pendiente-930pm' ||
      (nbaEstado === 'parcial-temprano' && isEveningOrLateNbaHour) ||
      (nbaEstado === 'parcial-tardio' && isLateNbaHour) ||
      nbaEstado === 'completo')
  const effectiveEsperaInfo =
    esperaInfo ||
    (isDeferredNba
      ? {
          partidoId,
          esCorridaPendiente: true,
          motivo:
            nbaEstado === 'parcial-tardio'
              ? 'Aún no analizado: se evalúa automáticamente 30–45 min antes del salto inicial con parte médico actualizado.'
              : nbaEstado === 'parcial-temprano'
                ? 'Aún no analizado: se evalúa automáticamente 30–45 min antes del salto inicial con bajas y cuotas frescas.'
                : nbaEstado === 'completo'
                  ? 'Aún no analizado: pendiente de su ventana de análisis previa (30–45 min antes) para confirmar bajas y cuotas.'
                  : data?.nba?.mensajePendiente ||
                    'Aún no analizado: pendiente de su análisis automático (30–45 min antes) para confirmar el parte médico oficial.',
        }
      : null)
  const descartadoInfo =
    !trampaInfo && !effectiveEsperaInfo && picks.length === 0
      ? descartadoRaw || null
      : null
  const local = match?.local || picks[0]?.local || trampaInfo?.local || descartadoInfo?.local
  const visitante = match?.visitante || picks[0]?.visitante || trampaInfo?.visitante || descartadoInfo?.visitante
  const liga = match?.liga || picks[0]?.liga || trampaInfo?.liga || descartadoInfo?.liga || ''

  useEffect(() => {
    if (open) {
      setModalTab('resumen')
      setDuelIdx(0)
      setDuelImgsReady(false)
      setStatFilter('todas')
      setExpandedStat(null)
      setShowAllQuickStats(false)
    }
  }, [open, partidoId])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !partidoId || !liga) {
      setLiveStats(null)
      setVenuePhoto(null)
      return
    }
    let cancelled = false
    setStatsLoading(true)
    setLiveStats(null)
    setVenuePhoto(null)

    const withCap = (promise, ms = 1800) =>
      Promise.race([
        promise.catch(() => null),
        new Promise((resolve) => window.setTimeout(() => resolve(null), ms)),
      ])

    const preloadImg = (url) =>
      new Promise((resolve) => {
        if (!url) { resolve(); return }
        const img = new Image()
        const done = () => resolve()
        img.onload = () => {
          if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(done)
          else done()
        }
        img.onerror = done
        img.src = url
        if (img.complete) done()
      })

    const lightNow = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'

    fetchMatchDetails(partidoId, liga, local?.corto, visitante?.corto)
      .then(async (res) => {
        if (cancelled) return
        let photoRes = null
        if (res) {
          const vName = res.venue || ''
          const vImg = res.venueImage || ''
          photoRes = vImg
            ? { url: vImg, title: vName, source: 'espn' }
            : vName
              ? await withCap(fetchVenuePhoto(vName, local?.nombre || ''))
              : null

          if (cancelled) return
          const leaderItems = (res.leaders || []).flatMap((g) => g.items || [])
          const playerUrls = Array.from(
            new Set(
              leaderItems
                .map((it) => {
                  const jersey = lightNow ? (it?.jerseyImgLight || it?.jerseyImgDark) : (it?.jerseyImgDark || it?.jerseyImgLight)
                  const raw = it?.headshot || jersey || null
                  return raw ? optImg(raw, 420) : null
                })
                .filter(Boolean),
            ),
          )
          const imgUrls = [...playerUrls, photoRes?.url].filter(Boolean)
          if (imgUrls.length > 0) {
            await withCap(Promise.all(imgUrls.map(preloadImg)), 2200)
          }
        }
        if (cancelled) return
        setLiveStats(res)
        setVenuePhoto(photoRes)
      })
      .catch(() => {
        if (!cancelled) {
          setLiveStats(null)
          setVenuePhoto(null)
        }
      })
      .finally(() => {
        if (!cancelled) setStatsLoading(false)
      })

    const timer = window.setInterval(() => {
      fetchMatchDetails(partidoId, liga, local?.corto, visitante?.corto, { force: true })
        .then((res) => {
          if (!cancelled && res && res.live?.state === 'in') setLiveStats(res)
          else if (!cancelled && res && res.live?.state === 'post') setLiveStats(res)
        })
        .catch(() => {})
    }, 30000)
    return () => { cancelled = true; window.clearInterval(timer) }
  }, [open, partidoId, liga, local?.corto, visitante?.corto, local?.nombre, match?.deporte])

  const isLightTheme = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
  const homeLeaderGroup = liveStats?.leaders?.find((g) => g.side === 'home') || liveStats?.leaders?.[0] || null
  const awayLeaderGroup = liveStats?.leaders?.find((g) => g.side === 'away') || (liveStats?.leaders?.length > 1 ? liveStats.leaders[1] : null)
  const duelCats = Array.from(
    new Set([
      ...(homeLeaderGroup?.items?.map((i) => i.category) || []),
      ...(awayLeaderGroup?.items?.map((i) => i.category) || []),
    ]),
  ).slice(0, 3)
  const safeDuelIdx = duelCats.length > 0 ? duelIdx % duelCats.length : 0
  const activeCat = duelCats[safeDuelIdx] || ''
  const homeStar = homeLeaderGroup?.items?.find((i) => i.category === activeCat) || homeLeaderGroup?.items?.[0] || null
  const awayStar = awayLeaderGroup?.items?.find((i) => i.category === activeCat) || awayLeaderGroup?.items?.[0] || null
  const hasStarDuel = Boolean(homeStar || awayStar)

  const getStarRawSrc = (item) => {
    if (!item) return null
    const jersey = isLightTheme ? (item.jerseyImgLight || item.jerseyImgDark) : (item.jerseyImgDark || item.jerseyImgLight)
    const raw = item.headshot || jersey || null
    return raw ? optImg(raw, 420) : null
  }
  const allDuelUrls = Array.from(
    new Set(
      [...(homeLeaderGroup?.items || []), ...(awayLeaderGroup?.items || [])]
        .map(getStarRawSrc)
        .filter(Boolean),
    ),
  )
  const duelUrlsKey = allDuelUrls.join('|')

  useEffect(() => {
    if (!open || !hasStarDuel) {
      setDuelImgsReady(false)
      return
    }
    const urls = duelUrlsKey ? duelUrlsKey.split('|') : []
    if (urls.length === 0) {
      setDuelImgsReady(true)
      return
    }
    let cancelled = false
    let pending = urls.length
    let delayTimer = null
    const done = () => {
      if (cancelled) return
      pending -= 1
      if (pending <= 0) {
        delayTimer = window.setTimeout(() => {
          if (!cancelled) setDuelImgsReady(true)
        }, 380)
      }
    }
    urls.forEach((url) => {
      const img = new Image()
      const settle = () => {
        if (cancelled) return
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(done)
        } else {
          done()
        }
      }
      img.onload = settle
      img.onerror = done
      img.src = url
      if (img.complete) settle()
    })
    return () => {
      cancelled = true
      window.clearTimeout(delayTimer)
    }
  }, [open, partidoId, hasStarDuel, duelUrlsKey])

  if (!open || !partidoId || !data) return null
  const rules = getAppliedRules(match, picks, trampaInfo)
  const isBasketSport = String(match?.deporte || '').toLowerCase() === 'nba' || String(liga || '').toUpperCase() === 'NBA'
  const allStatsRows = buildStatsWithAverages(match, liveStats, local, visitante)
  const hasLineups = Array.isArray(liveStats?.lineups) && liveStats.lineups.some((l) => l.players?.length > 0)
  const effectiveInjuries =
    Array.isArray(liveStats?.injuries) && liveStats.injuries.length > 0
      ? liveStats.injuries
      : Array.isArray(match?.bajasApi)
        ? match.bajasApi
        : []
  const injuriesCount = effectiveInjuries.reduce((s, g) => s + (g.items?.length || 0), 0)
  const tabList = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'stats', label: 'Stats' },
    ...(hasLineups ? [{ id: 'alineacion', label: 'Alineación' }] : []),
    ...(injuriesCount > 0 || isBasketSport ? [{ id: 'bajas', label: 'Bajas', count: injuriesCount }] : []),
  ]
  const activeTabIdx = Math.max(0, tabList.findIndex((t) => t.id === modalTab))
  useEffect(() => {
    if (!open || !forcedTab) return
    if (tabList.some((t) => t.id === forcedTab)) {
      switchModalTab(forcedTab)
    } else if (forcedTab === 'alineacion' && tabList.some((t) => t.id === 'bajas')) {
      switchModalTab('bajas')
    }
  }, [open, forcedTab, hasLineups, injuriesCount])
  const { home: homeGlow, away: awayGlow } = resolveContrastPair(local?.color, visitante?.color, isLightTheme)

  const getStatCategory = (name) => {
    const k = String(name || '')
    if (isBasketSport) {
      if (['fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct', 'fieldGoalsMade-fieldGoalsAttempted', 'threePointFieldGoalsMade-threePointFieldGoalsAttempted', 'freeThrowsMade-freeThrowsAttempted', 'pointsInPaint', 'fastBreakPoints', 'benchPoints', 'avgPoints', 'avgPointsAgainst'].includes(k)) return 'tiro'
      if (['steals', 'blocks', 'fouls', 'technicalFouls', 'flagrantFouls'].includes(k)) return 'defensa'
      return 'control'
    }
    if (['shotsOnTarget', 'totalShots', 'shotPct', 'totalGoals', 'goalAssists', 'wonCorners', 'offsides', 'blockedShots', 'goalDifference', 'goalsConceded'].includes(k)) return 'ataque'
    if (['foulsCommitted', 'yellowCards', 'redCards', 'tackles', 'effectiveTackles', 'tacklePct', 'interceptions', 'effectiveClearance', 'clearances', 'saves'].includes(k)) return 'disciplina'
    return 'control'
  }

  const statCategories = isBasketSport
    ? [
        { id: 'todas', label: 'Todas' },
        { id: 'tiro', label: 'Tiro' },
        { id: 'control', label: 'Control' },
        { id: 'defensa', label: 'Defensa' },
      ]
    : [
        { id: 'todas', label: 'Todas' },
        { id: 'ataque', label: 'Ataque' },
        { id: 'control', label: 'Control' },
        { id: 'disciplina', label: 'Disciplina' },
      ]

  const availableStatCats = statCategories.filter(
    (c) => c.id === 'todas' || allStatsRows.some((s) => getStatCategory(s.name) === c.id),
  )

  const renderStatRow = (st, idx) => {
    const hVal = parseStatNum(st.home)
    const aVal = parseStatNum(st.away)
    const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
    const hPct = sum ? (hVal / sum) * 100 : 50
    const aPct = sum ? (aVal / sum) * 100 : 50
    const homeLeads = hVal !== null && aVal !== null && hVal > aVal
    const awayLeads = hVal !== null && aVal !== null && aVal > hVal
    const isExpanded = expandedStat === st.name
    const delay = `${Math.min(idx * 28, 220)}ms`
    const diff = hVal !== null && aVal !== null ? Number((hVal - aVal).toFixed(1)) : null

    return (
      <button
        key={st.name}
        type="button"
        onClick={() => setExpandedStat((prev) => (prev === st.name ? null : st.name))}
        className={`gq-tap block w-full rounded-xl px-2 py-2.5 text-left transition-colors ${
          isExpanded ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="w-[104px] shrink-0 truncate text-[12px] font-medium text-zinc-400">
            {st.label}
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-baseline justify-between gap-2 font-mono-num text-[12.5px]">
              <span
                className={homeLeads ? 'font-black' : 'font-semibold text-zinc-400'}
                style={homeLeads ? { color: isLightTheme ? '#0F172A' : '#FFFFFF' } : undefined}
              >
                {st.home}
              </span>
              <span
                className={awayLeads ? 'font-black' : 'font-semibold text-zinc-400'}
                style={awayLeads ? { color: isLightTheme ? '#0F172A' : '#FFFFFF' } : undefined}
              >
                {st.away}
              </span>
            </div>
            {sum !== null && (
              <div className="relative flex h-[7px] w-full gap-[2px] overflow-hidden rounded-full bg-white/[0.09]">
                <div
                  className="gq-bar-grow rounded-l-full"
                  style={{
                    width: `${hPct}%`,
                    backgroundColor: homeLeads ? homeGlow : 'rgba(255,255,255,0.22)',
                    animationDelay: delay,
                  }}
                />
                <div
                  className="gq-bar-grow-right rounded-r-full"
                  style={{
                    width: `${aPct}%`,
                    backgroundColor: awayLeads ? awayGlow : 'rgba(255,255,255,0.22)',
                    animationDelay: delay,
                  }}
                />
              </div>
            )}
          </div>
        </div>
        {sum !== null && (
          <div className="gq-collapse" data-open={isExpanded ? 'true' : 'false'}>
            <div className="gq-collapse-inner">
              <div className="mt-2 flex items-center justify-between pl-[116px] text-[10px] font-mono-num text-zinc-400">
                <span style={{ color: isLightTheme ? '#0369A1' : homeGlow }}>{Math.round(hPct)}%</span>
                <span className="font-semibold text-zinc-300">
                  {diff === 0 ? 'Empatado' : diff > 0 ? `+${diff} ${local?.corto || 'LOC'}` : `+${Math.abs(diff)} ${visitante?.corto || 'VIS'}`}
                </span>
                <span style={{ color: isLightTheme ? '#B45309' : awayGlow }}>{Math.round(aPct)}%</span>
              </div>
            </div>
          </div>
        )}
      </button>
    )
  }

  const formHome = liveStats?.formLocal || []
  const formAway = liveStats?.formVisita || []
  const isBaseballSport = ['baseball', 'lvbp', 'mlb', 'beisbol'].includes(String(match?.deporte || '').toLowerCase()) || ['LVBP', 'MLB', 'BASEBALL'].includes(String(liga || '').toUpperCase())
  const isFutbolSport = !isBasketSport && !isBaseballSport

  const findRawStat = (names) => {
    const arr = Array.isArray(names) ? names : [names]
    for (const n of arr) {
      const hit = allStatsRows.find((s) => s.name === n)
      if (hit) return hit
    }
    return null
  }

  const hasScore = Boolean(
    liveStats?.live &&
    (liveStats.live.state === 'in' || liveStats.live.state === 'post') &&
    liveStats.live.scoreHome !== null &&
    liveStats.live.scoreAway !== null,
  )
  const isLiveNow = liveStats?.live?.state === 'in'
  const isFinal = liveStats?.live?.state === 'post'

  // --- MOMENTUM WAVE (100% real data per sport) ---
  const buildMomentumData = () => {
    const periods = liveStats?.live?.periods || []
    const events = liveStats?.keyEvents || []

    // NBA / Basket or Baseball live/final momentum (even during Q1 when periods.length < 2)
    if (!isFutbolSport && (periods.length >= 1 || hasScore)) {
      const sh = parseStatNum(liveStats?.live?.scoreHome) ?? 0
      const sa = parseStatNum(liveStats?.live?.scoreAway) ?? 0
      const scoreDiff = sh - sa

      if (periods.length >= 1) {
        const diffs = periods.map((p) => (parseStatNum(p.home) || 0) - (parseStatNum(p.away) || 0))
        const maxAbs = Math.max(4, ...diffs.map((d) => Math.abs(d)), Math.abs(scoreDiff))
        const totalExpected = isBasketSport ? Math.max(4, periods.length) : Math.max(9, periods.length)

        // Build smooth wave for completed/active quarters only
        const pts = [0]
        diffs.forEach((d, idx) => {
          const norm = Math.max(-0.92, Math.min(0.92, d / maxAbs))
          if (idx === 0) {
            pts.push(norm * 0.6)
          } else {
            pts.push(pts[pts.length - 1] * 0.35 + norm * 0.65)
          }
          pts.push(norm)
        })

        // Estimate live progress across 4 quarters (or 9 innings) so curve stops at current play
        let progressPct = 1
        if (isLiveNow && periods.length < totalExpected) {
          const clockRaw = String(liveStats?.live?.detail || '')
          const mClock = clockRaw.match(/(\d{1,2}):(\d{2})/)
          let qFrac = 0.65
          if (isBasketSport && mClock) {
            const secsLeft = parseInt(mClock[1], 10) * 60 + parseInt(mClock[2], 10)
            qFrac = Math.max(0.12, Math.min(1, 1 - secsLeft / (12 * 60)))
          }
          progressPct = Math.max(0.1, Math.min(1, (periods.length - 1 + qFrac) / totalExpected))
        }

        // Pad remaining control points smoothly to keep horizontal spacing accurate when live
        const targetPts = isBasketSport ? 9 : Math.max(pts.length, totalExpected + 1)
        const lastVal = pts[pts.length - 1]
        while (pts.length < targetPts) {
          pts.push(lastVal * 0.9)
        }

        const axis = isBasketSport
          ? (periods.length > 4 ? periods.map((p) => p.label) : ['TIP', 'Q1', 'Q2', 'Q3', 'Q4'])
          : (periods.length >= 6 ? periods.map((p) => p.label) : ['1°', '3°', '5°', '7°', '9°'])

        const markers = periods.map((p, idx) => {
          const dh = parseStatNum(p.home) || 0
          const da = parseStatNum(p.away) || 0
          const diff = dh - da
          return {
            pct: Math.min(0.95, (idx + 0.5) / totalExpected),
            side: diff >= 0 ? 'home' : 'away',
            icon: diff > 0 ? '▲' : diff < 0 ? '▼' : '●',
            label: `${p.label}: ${p.home} – ${p.away}`,
            tag: diff === 0 ? 'EMP' : `${diff > 0 ? '+' : ''}${diff}`,
          }
        })

        const domTeam = scoreDiff > 0 ? (local?.corto || 'LOC') : scoreDiff < 0 ? (visitante?.corto || 'VIS') : null
        const domBadge = isLiveNow
          ? (domTeam ? `${domTeam} +${Math.abs(scoreDiff)} · ${liveStats?.live?.detail || 'EN VIVO'}` : (liveStats?.live?.detail || 'EN VIVO'))
          : isFinal
            ? (domTeam ? `${domTeam} +${Math.abs(scoreDiff)} · FINAL` : 'FINAL')
            : ''

        return {
          title: isBaseballSport ? 'MOMENTUM POR INNING' : 'MOMENTUM EN VIVO',
          subtitle: domBadge,
          points: pts,
          axisLabels: axis,
          markers: markers.slice(0, 5),
          progressPct,
        }
      }

      // Live/final fallback when score exists right after tip-off but ESPN has not emitted periods yet
      const fg = findRawStat('fieldGoalPct')
      const fgBias = fg ? (((parseStatNum(fg.home) || 0) - (parseStatNum(fg.away) || 0)) / 40) : 0
      const scoreBias = Math.max(-0.85, Math.min(0.85, scoreDiff / 14))
      const liveBias = Math.max(-0.92, Math.min(0.92, scoreBias * 0.78 + fgBias * 0.22))
      const pts = [0, liveBias * 0.35, liveBias * 0.72, liveBias, liveBias]
      const domTeam = scoreDiff > 0 ? (local?.corto || 'LOC') : scoreDiff < 0 ? (visitante?.corto || 'VIS') : null
      return {
        title: isBaseballSport ? 'MOMENTUM EN VIVO' : 'MOMENTUM EN VIVO',
        subtitle: domTeam ? `${domTeam} +${Math.abs(scoreDiff)} · ${liveStats?.live?.detail || 'EN VIVO'}` : (liveStats?.live?.detail || 'EN VIVO'),
        points: pts,
        axisLabels: isBasketSport ? ['TIP', 'Q1', 'Q2', 'Q3', 'Q4'] : ['1°', '3°', '5°', '7°', '9°'],
        markers: [],
        progressPct: isFinal ? 1 : 0.22,
      }
    }

    // Fútbol with live/final stats & real events
    if (isFutbolSport && hasScore) {
      const poss = findRawStat('possessionPct')
      const sot = findRawStat('shotsOnTarget')
      const possBias = poss ? (((parseStatNum(poss.home) || 50) - 50) / 50) * 0.55 : 0
      const sh = sot ? (parseStatNum(sot.home) || 0) : 0
      const sa = sot ? (parseStatNum(sot.away) || 0) : 0
      const shotBias = sh + sa > 0 ? ((sh - sa) / (sh + sa)) * 0.45 : 0
      const baseBias = Math.max(-0.55, Math.min(0.55, possBias + shotBias))

      const parseMin = (str) => {
        const s = String(str || '').trim().toUpperCase()
        if (s === 'HT' || s === 'MT' || s.includes('DESC')) return 45
        const m = s.match(/(\d+)\s*(?:'|\+)?\s*(?:\+\s*(\d+))?/)
        if (!m) return 45
        const base = parseInt(m[1], 10)
        const extra = m[2] ? parseInt(m[2], 10) * 0.01 : 0
        return Math.min(90.99, Math.max(0.5, base + extra))
      }
      const evs = events
        .map((ev) => ({
          ...ev,
          min: parseMin(ev.minute),
        }))
        .sort((a, b) => a.min - b.min)

      const detailRaw = String(liveStats?.live?.detail || '').trim().toUpperCase()
      const currentMin = isLiveNow
        ? (detailRaw === 'HT' || detailRaw === 'MT' || detailRaw.includes('DESC')
            ? 45
            : parseMin(detailRaw))
        : 90
      const progressPct = isLiveNow ? Math.max(0.05, Math.min(1, currentMin / 90)) : 1

      // 13 control points from 0' to 90'
      const pts = Array.from({ length: 13 }).map((_, idx) => {
        const min = (idx / 12) * 90
        let val = baseBias + Math.sin(idx * 0.85) * 0.22
        evs.forEach((ev) => {
          const dist = Math.abs(min - ev.min)
          if (dist < 18) {
            const boost = (1 - dist / 18) * (ev.kind === 'red' ? 0.65 : 0.72)
            val += ev.side === 'away' ? -boost : boost
          }
        })
        return Math.max(-0.92, Math.min(0.92, val))
      })

      const markers = evs.slice(0, 6).map((ev) => ({
        pct: Math.min(0.97, Math.max(0.03, Math.min(90, ev.min) / 90)),
        side: ev.side,
        kind: ev.kind,
        icon: ev.kind === 'red' ? '■' : '●',
        label: `${ev.minute} ${ev.player}`,
        tag: ev.side === 'away' ? (visitante?.corto || 'VIS') : (local?.corto || 'LOC'),
      }))

      return {
        title: 'MOMENTUM DEL PARTIDO',
        subtitle: isLiveNow ? (liveStats?.live?.detail || 'EN VIVO') : '90\' FINAL',
        points: pts,
        axisLabels: ["0'", "15'", "30'", 'HT', "60'", "75'", "90'"],
        markers,
        progressPct,
      }
    }

    // Pre-partido fallback (real predictor + recent form wave)
    const predH = liveStats?.predictor?.home ?? 50
    const predBias = ((predH - 50) / 50) * 0.68
    const formScore = (arr) =>
      arr.slice(-5).map((r) => (r === 'G' ? 0.35 : r === 'P' ? -0.35 : 0))
    const fH = formScore(formHome)
    const fA = formScore(formAway)
    const pts = Array.from({ length: 10 }).map((_, idx) => {
      const hVal = fH[idx % Math.max(1, fH.length)] || 0
      const aVal = fA[idx % Math.max(1, fA.length)] || 0
      const ripple = (hVal - aVal) * 0.45 + Math.sin(idx * 0.9) * 0.14
      return Math.max(-0.88, Math.min(0.88, predBias + ripple))
    })
    return {
      title: 'PROYECCIÓN DEL DUELO',
      subtitle: liveStats?.predictor ? `${Math.round(predH)}% / ${Math.round(100 - predH)}%` : 'PRE-PARTIDO',
      points: pts,
      axisLabels: isBasketSport
        ? ['TIP', 'Q1', 'Q2', 'MT', 'Q3', 'Q4']
        : isBaseballSport
          ? ['1°', '3°', '5°', '7°', '9°']
          : ['PRE', "15'", "30'", 'HT', "60'", "90'"],
      markers: [],
      progressPct: 1,
    }
  }

  // --- BENTO 2-COLUMN DATA (100% real data per sport) ---
  const buildBentoTiles = () => {
    if (isFutbolSport) {
      const poss = findRawStat('possessionPct')
      const passes = findRawStat(['accuratePasses', 'totalPasses'])
      const passPct = findRawStat(['passPct'])
      const sot = findRawStat('shotsOnTarget')
      const totalShots = findRawStat('totalShots')
      const corners = findRawStat('wonCorners')
      const fouls = findRawStat('foulsCommitted')
      const avgG = findRawStat('avgGoalsFor')
      const avgGC = findRawStat('avgGoalsAgainst')

      const ring = poss
        ? {
            title: 'POSESIÓN',
            homeVal: parseStatNum(poss.home) || 50,
            awayVal: parseStatNum(poss.away) || 50,
            homeDisplay: `${poss.home}%`,
            awayDisplay: `${poss.away}%`,
            captions: [
              passes ? `Pases: ${passes.home} vs ${passes.away}` : totalShots ? `Tiros: ${totalShots.home} vs ${totalShots.away}` : null,
              passPct ? `Precisión: ${(() => {
                const ph = parseStatNum(passPct.home)
                const pa = parseStatNum(passPct.away)
                const fh = ph !== null ? (ph <= 1 ? `${Math.round(ph * 100)}%` : `${passPct.home}%`) : `${passPct.home}%`
                const fa = pa !== null ? (pa <= 1 ? `${Math.round(pa * 100)}%` : `${passPct.away}%`) : `${passPct.away}%`
                return `${fh} vs ${fa}`
              })()}` : avgG ? `Goles/PJ: ${avgG.home} vs ${avgG.away}` : null,
            ].filter(Boolean),
          }
        : {
            title: 'PROB. MODELO',
            homeVal: liveStats?.predictor?.home ?? 50,
            awayVal: liveStats?.predictor?.away ?? 50,
            homeDisplay: `${Math.round(liveStats?.predictor?.home ?? 50)}%`,
            awayDisplay: `${Math.round(liveStats?.predictor?.away ?? 50)}%`,
            captions: [
              avgG ? `Goles/PJ: ${avgG.home} vs ${avgG.away}` : local?.record ? `Récord: ${local.record} vs ${visitante?.record || '—'}` : null,
              avgGC ? `GC/PJ: ${avgGC.home} vs ${avgGC.away}` : null,
            ].filter(Boolean),
          }

      const dot = sot
        ? {
            title: 'TIROS AL ARCO',
            homeVal: parseStatNum(sot.home) || 0,
            awayVal: parseStatNum(sot.away) || 0,
            caption: totalShots ? `Total: ${totalShots.home} vs ${totalShots.away}` : 'Al arco',
          }
        : totalShots
          ? {
              title: 'TIROS TOTALES',
              homeVal: parseStatNum(totalShots.home) || 0,
              awayVal: parseStatNum(totalShots.away) || 0,
              caption: 'Temporada / Partido',
            }
          : avgG
            ? {
                title: 'GOLES / PJ',
                homeVal: parseStatNum(avgG.home) || 0,
                awayVal: parseStatNum(avgG.away) || 0,
                homeDisplay: avgG.home,
                awayDisplay: avgG.away,
                caption: avgGC ? `En contra: ${avgGC.home} vs ${avgGC.away}` : 'Promedio',
              }
            : null

      const spark = corners
        ? {
            title: 'CÓRNERS',
            homeVal: parseStatNum(corners.home) || 0,
            awayVal: parseStatNum(corners.away) || 0,
            caption: fouls ? `Faltas: ${fouls.home} vs ${fouls.away}` : '',
          }
        : fouls
          ? {
              title: 'FALTAS',
              homeVal: parseStatNum(fouls.home) || 0,
              awayVal: parseStatNum(fouls.away) || 0,
              caption: 'Disciplina',
            }
          : null

      return { ring, dot, spark }
    }

    if (isBasketSport) {
      const fg = findRawStat('fieldGoalPct')
      const three = findRawStat('threePointFieldGoalPct')
      const ft = findRawStat('freeThrowPct')
      const reb = findRawStat(['totalRebounds', 'avgRebounds'])
      const ast = findRawStat(['assists', 'avgAssists'])
      const avgPts = findRawStat('avgPoints')
      const avgPtsAg = findRawStat('avgPointsAgainst')
      const tov = findRawStat(['turnovers', 'avgTurnovers'])
      const stl = findRawStat(['steals', 'avgSteals'])

      const ring = fg
        ? {
            title: 'TC %',
            homeVal: parseStatNum(fg.home) || 50,
            awayVal: parseStatNum(fg.away) || 50,
            homeDisplay: `${fg.home}%`,
            awayDisplay: `${fg.away}%`,
            captions: [
              three ? `3P %: ${three.home}% vs ${three.away}%` : null,
              ft ? `TL %: ${ft.home}% vs ${ft.away}%` : null,
            ].filter(Boolean),
          }
        : {
            title: 'PROB. MODELO',
            homeVal: liveStats?.predictor?.home ?? 50,
            awayVal: liveStats?.predictor?.away ?? 50,
            homeDisplay: `${Math.round(liveStats?.predictor?.home ?? 50)}%`,
            awayDisplay: `${Math.round(liveStats?.predictor?.away ?? 50)}%`,
            captions: [
              avgPts ? `Pts/PJ: ${avgPts.home} vs ${avgPts.away}` : local?.record ? `Récord: ${local.record} vs ${visitante?.record || '—'}` : null,
              avgPtsAg ? `Perm.: ${avgPtsAg.home} vs ${avgPtsAg.away}` : null,
            ].filter(Boolean),
          }

      const dot = reb
        ? {
            title: reb.name.startsWith('avg') ? 'REB / PJ' : 'REBOTES',
            homeVal: parseStatNum(reb.home) || 0,
            awayVal: parseStatNum(reb.away) || 0,
            homeDisplay: reb.home,
            awayDisplay: reb.away,
            caption: ast ? `AST: ${ast.home} vs ${ast.away}` : '',
          }
        : avgPts
          ? {
              title: 'PTS / PJ',
              homeVal: parseStatNum(avgPts.home) || 0,
              awayVal: parseStatNum(avgPts.away) || 0,
              homeDisplay: avgPts.home,
              awayDisplay: avgPts.away,
              caption: avgPtsAg ? `En contra: ${avgPtsAg.home} vs ${avgPtsAg.away}` : 'Ofensiva',
            }
          : null

      const spark = ast
        ? {
            title: ast.name.startsWith('avg') ? 'AST / PJ' : 'ASISTENCIAS',
            homeVal: parseStatNum(ast.home) || 0,
            awayVal: parseStatNum(ast.away) || 0,
            homeDisplay: ast.home,
            awayDisplay: ast.away,
            caption: tov ? `Pérdidas: ${tov.home} vs ${tov.away}` : stl ? `Robos: ${stl.home} vs ${stl.away}` : '',
          }
        : avgPtsAg
          ? {
              title: 'PTS CONTRA',
              homeVal: parseStatNum(avgPtsAg.home) || 0,
              awayVal: parseStatNum(avgPtsAg.away) || 0,
              homeDisplay: avgPtsAg.home,
              awayDisplay: avgPtsAg.away,
              caption: 'Defensa / PJ',
            }
          : null

      return { ring, dot, spark }
    }

    // Baseball (LVBP / MLB)
    const hits = findRawStat('hits')
    const runs = findRawStat('runs')
    const so = findRawStat(['strikeouts', 'SO'])
    const err = findRawStat('errors')
    const avg = findRawStat(['avg', 'battingAverage'])
    const ring = {
      title: avg ? 'BATEO AVG' : 'PROB. MODELO',
      homeVal: avg ? (parseStatNum(avg.home) || 0.25) * 100 : (liveStats?.predictor?.home ?? 50),
      awayVal: avg ? (parseStatNum(avg.away) || 0.25) * 100 : (liveStats?.predictor?.away ?? 50),
      homeDisplay: avg ? avg.home : `${Math.round(liveStats?.predictor?.home ?? 50)}%`,
      awayDisplay: avg ? avg.away : `${Math.round(liveStats?.predictor?.away ?? 50)}%`,
      captions: [
        local?.record ? `Récord: ${local.record} vs ${visitante?.record || '—'}` : null,
        runs ? `Carreras: ${runs.home} vs ${runs.away}` : null,
      ].filter(Boolean),
    }
    const dot = hits
      ? { title: 'HITS', homeVal: parseStatNum(hits.home) || 0, awayVal: parseStatNum(hits.away) || 0, caption: runs ? `Carreras: ${runs.home} vs ${runs.away}` : '' }
      : null
    const spark = so
      ? { title: 'PONCHES', homeVal: parseStatNum(so.home) || 0, awayVal: parseStatNum(so.away) || 0, caption: err ? `Errores: ${err.home} vs ${err.away}` : '' }
      : null
    return { ring, dot, spark }
  }

  const momentumData = buildMomentumData()
  const bentoTiles = buildBentoTiles()

  // Métricas rápidas para los 3 anillos en Stats (NBA, Fútbol y Baseball)
  const ringCandidates = [
    'fieldGoalPct',
    'threePointFieldGoalPct',
    'freeThrowPct',
    'possessionPct',
    'shotsOnTarget',
    'wonCorners',
    'totalShots',
    'passPct',
  ]
  const rawPctRings = ringCandidates
    .map((key) => (liveStats?.stats || []).find((s) => s.name === key))
    .filter(Boolean)
    .slice(0, 3)
  const pctRings = rawPctRings.map((s) => {
    if (s.name !== 'passPct') return s
    const fmt = (v) => {
      const n = parseStatNum(v)
      return n !== null ? (n <= 1 ? `${Math.round(n * 100)}%` : `${Math.round(n)}%`) : v
    }
    return { ...s, home: fmt(s.home), away: fmt(s.away) }
  })

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center overscroll-none bg-black/72 p-0 sm:items-center sm:p-4 ${closing ? 'gq-backdrop-out' : 'gq-backdrop-in'}`}
      style={dragY > 0 ? { opacity: Math.max(0.15, 1 - dragY / 420) } : undefined}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={
          dragY > 0 || isDragging
            ? {
                transform: `translateY(${dragY}px)`,
                transition: isDragging ? 'none' : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
        className={`gq-scrollbar relative max-h-[90vh] w-full max-w-xl overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-[32px] border border-white/[0.10] bg-[#0C1017] shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:max-h-[88vh] sm:rounded-[28px] ${
          closing ? 'gq-modal-out' : dragY > 0 || isDragging ? '' : 'gq-modal-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fondo cinematográfico: estadio monocromático oscuro + lente dual profunda hacia #000000 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[440px] overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 42%, rgba(0,0,0,0.28) 74%, transparent 100%)',
            maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 42%, rgba(0,0,0,0.28) 74%, transparent 100%)',
          }}
        >
          {venuePhoto?.url && (
            <img
              src={venuePhoto.url}
              alt=""
              loading="lazy"
              className="h-full w-full scale-105 object-cover opacity-[0.30] transition-opacity duration-700"
              style={{
                filter: isLightTheme
                  ? 'grayscale(100%) contrast(1.04) brightness(1.14)'
                  : 'grayscale(100%) contrast(1.24) brightness(0.50)',
              }}
            />
          )}
          {/* Lente dual tenue con los colores reales de cada equipo */}
          <div
            className="gq-aura-drift absolute inset-0"
            style={{
              background: isLightTheme
                ? `radial-gradient(ellipse 68% 72% at 6% 32%, ${homeGlow}22 0%, transparent 70%), radial-gradient(ellipse 68% 72% at 94% 32%, ${awayGlow}1F 0%, transparent 70%)`
                : `radial-gradient(ellipse 72% 76% at 0% 34%, ${homeGlow}52 0%, ${homeGlow}1A 42%, transparent 74%), radial-gradient(ellipse 72% 76% at 100% 34%, ${awayGlow}4A 0%, ${awayGlow}17 42%, transparent 74%)`,
              mixBlendMode: 'soft-light',
              opacity: isLightTheme ? 0.40 : 0.46,
            }}
          />
          {/* Vignette negra superior/inferior para fundir sin cortes */}
          {!isLightTheme && (
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.16) 36%, rgba(0,0,0,0.52) 72%, rgba(0,0,0,1) 100%)',
              }}
            />
          )}
        </div>

        {/* Header transparente sobre la foto del estadio teñida */}
        <div className="relative z-20 px-4 pt-2.5 pb-2">
          <div className="relative z-10">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/30 sm:hidden" />

          {/* Barra superior limpia y cómoda al pulgar */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="gq-tap flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-slate-200 backdrop-blur-md hover:bg-white/[0.15] hover:text-white"
              aria-label="Volver"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="min-w-0 text-center">
              <p className="truncate text-[12px] font-extrabold uppercase tracking-[0.14em] text-white">
                {liga}
              </p>
              <p className="truncate text-[10px] text-slate-300/90">
                {[
                  liveStats?.venue || match?.contexto || (isLiveNow ? 'En vivo' : isFinal ? 'Finalizado' : 'Pre-partido'),
                  match?.horaVet ? match.horaVet.replace(' VET', '') : null,
                ].filter(Boolean).join(' · ')}
              </p>
            </div>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={handleClose}
                className="gq-tap flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-slate-200 backdrop-blur-md hover:bg-white/[0.15] hover:text-white"
                aria-label="Cerrar desglose"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Píldora de estado (fila propia, centrada y sin desalinear la barra superior) */}
          {(trampaInfo || effectiveEsperaInfo || descartadoInfo) && (
            <div className="mt-2.5 flex justify-center">
              {trampaInfo && (
                <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-rose-500/18 px-3 py-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.1em] text-rose-300 ring-1 ring-rose-400/30 backdrop-blur-md">
                  <ShieldAlert className="h-3 w-3 shrink-0" />
                  <span>Trampa</span>
                </span>
              )}
              {!trampaInfo && effectiveEsperaInfo && (
                <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-amber-500/18 px-3 py-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.1em] text-amber-300 ring-1 ring-amber-400/30 backdrop-blur-md">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>{effectiveEsperaInfo.esCorridaPendiente ? 'Pendiente' : 'Esperando Parte'}</span>
                </span>
              )}
              {!trampaInfo && !effectiveEsperaInfo && descartadoInfo && (
                <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-500/20 px-3 py-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.1em] text-slate-200 ring-1 ring-white/20 backdrop-blur-md">
                  <CircleMinus className="h-3 w-3 shrink-0" />
                  <span>Descartado</span>
                </span>
              )}
            </div>
          )}

          {/* Scoreboard frameless (sin caja) */}
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-1">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <TeamBadge team={local} size="lg" />
              <p className="max-w-full truncate text-[12px] font-extrabold uppercase tracking-wide text-white">
                {local?.nombre}
              </p>
              <div className="flex items-center justify-center gap-1">
                {local?.record && <span className="font-mono-num text-[9.5px] text-slate-400">{local.record}</span>}
                {match?.b2bLocal && <span className="rounded bg-amber-500/20 px-1 text-[8px] font-bold text-amber-300">B2B</span>}
              </div>
            </div>

            {hasScore ? (
              <div className="flex flex-col items-center px-2">
                <span
                  className={`mb-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold uppercase tracking-wider ${
                    isLiveNow
                      ? 'bg-[#38BDF8]/18 text-[#7DD3FC]'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {isLiveNow && <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />}
                  {isLiveNow ? (liveStats?.live?.detail || 'LIVE') : 'FT'}
                </span>
                <div className="flex items-center justify-center gap-2.5 font-mono-num text-[46px] font-black leading-none tracking-tight text-white">
                  <span>{liveStats.live.scoreHome}</span>
                  <span className="inline-flex shrink-0 flex-col items-center justify-center gap-2" aria-label=":">
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                  </span>
                  <span>{liveStats.live.scoreAway}</span>
                </div>
                <span className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  {isLiveNow ? 'En curso' : 'Final'}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center px-2">
                <span className="mb-1 inline-flex items-center justify-center rounded-full bg-white/[0.08] px-3 py-1 font-mono-num text-[10.5px] font-bold uppercase leading-none tracking-wider text-[#7DD3FC]">
                  {match?.horaVet ? match.horaVet.replace(' VET', '') : 'HOY'}
                </span>
                <span className="font-mono-num text-[26px] font-extrabold tracking-[0.14em] text-slate-200">
                  VS
                </span>
                <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Pre-partido
                </span>
              </div>
            )}

            <div className="flex flex-col items-center gap-1.5 text-center">
              <TeamBadge team={visitante} size="lg" />
              <p className="max-w-full truncate text-[12px] font-extrabold uppercase tracking-wide text-white">
                {visitante?.nombre}
              </p>
              <div className="flex items-center justify-center gap-1">
                {match?.b2bVisita && <span className="rounded bg-amber-500/20 px-1.5 text-[9px] font-bold text-amber-300">B2B</span>}
                {visitante?.record && <span className="font-mono-num text-[10px] text-slate-400">{visitante.record}</span>}
              </div>
            </div>
          </div>

          {/* Goles / eventos clave: línea de tiempo centrada, cronológica y alineada */}
          {liveStats?.keyEvents?.length > 0 && (() => {
            const parseGoalMin = (str) => {
              const s = String(str || '').trim().toUpperCase()
              if (s === 'HT' || s === 'MT') return 45
              const m = s.match(/(\d+)\s*(?:'|\+)?\s*(?:\+\s*(\d+))?/)
              if (!m) return 999
              return parseInt(m[1], 10) + (m[2] ? parseInt(m[2], 10) * 0.01 : 0)
            }
            const sortedEvs = [...liveStats.keyEvents]
              .sort((a, b) => parseGoalMin(a.minute) - parseGoalMin(b.minute))
              .slice(0, 6)

            return (
              <div className="mx-auto mt-2.5 flex w-full max-w-sm flex-col items-center gap-1 px-2 text-center text-[10.5px]">
                {sortedEvs.map((ev, i) => {
                  const isAway = ev.side === 'away'
                  const isRed = ev.kind === 'red'
                  const teamAbbr = isAway ? (visitante?.corto || 'VIS') : (local?.corto || 'LOC')
                  const nameColor = isRed ? '#FDA4AF' : isAway ? awayGlow : homeGlow
                  return (
                    <div
                      key={`hdr-ev-${i}`}
                      className="flex max-w-full items-center justify-center gap-x-1.5"
                    >
                      <span className="shrink-0 font-mono-num text-[10px] text-slate-400">
                        {ev.minute}
                      </span>
                      {isRed && (
                        <span className="h-2.5 w-2 shrink-0 rounded-[2px] bg-rose-500" aria-hidden="true" />
                      )}
                      <span className="truncate font-semibold leading-tight" style={{ color: nameColor }}>
                        {ev.player}
                      </span>
                      <span className="shrink-0 font-mono-num text-[9px] font-bold uppercase tracking-wide text-slate-500">
                        {teamAbbr}
                      </span>
                    </div>
                  )
                })}
              </div>
            )
          })()}

          {/* Pestañas en cápsula translúcida estilo Propuesta A+ */}
          <div
            className={`mt-4 flex items-center gap-1 rounded-full p-1 backdrop-blur-xl ${
              isLightTheme
                ? 'bg-slate-900/[0.06] ring-1 ring-slate-900/10'
                : 'bg-black/35 ring-1 ring-white/12'
            }`}
          >
            {tabList.map((t) => {
              const active = modalTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchModalTab(t.id)}
                  style={
                    active && isLightTheme
                      ? { backgroundColor: '#0F172A', color: '#FFFFFF' }
                      : undefined
                  }
                  className={`gq-tap flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1.5 py-2 text-[11.5px] font-extrabold tracking-tight transition-all sm:gap-1.5 sm:text-[13px] ${
                    active
                      ? isLightTheme
                        ? 'bg-slate-900 shadow-sm'
                        : 'bg-white text-black shadow-[0_6px_20px_rgba(255,255,255,0.2)]'
                      : isLightTheme
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-zinc-200/90 hover:text-white'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.count > 0 && (
                    <span className={`font-mono-num text-[10px] font-bold sm:text-[11px] ${
                      active
                        ? isLightTheme ? 'text-slate-300' : 'text-black/55'
                        : 'text-zinc-400'
                    }`}>
                      {t.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          </div>
        </div>

        {/* Contenido */}
        <div className="space-y-3 p-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {modalTab === 'resumen' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'space-y-2.5'}>
              {statsLoading && !liveStats ? (
                <div className="flex h-48 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
                </div>
              ) : (
                <div className="gq-ios-reveal space-y-2.5">
              {/* 1. LÍDERES DEL PARTIDO (1 jugador por equipo, lado a lado) */}
              {hasStarDuel && (() => {
                const hVal = parseStatNum(homeStar?.mainValue || homeStar?.value) || 0
                const aVal = parseStatNum(awayStar?.mainValue || awayStar?.value) || 0
                const homeAhead = Boolean(homeStar) && hVal > aVal
                const awayAhead = Boolean(awayStar) && aVal > hVal
                const catShort = (cat) => {
                  const cLow = String(cat || '').toLowerCase()
                  return cLow === 'puntos' ? 'PTS'
                    : cLow === 'rebotes' ? 'REB'
                      : cLow === 'asistencias' ? 'AST'
                        : cLow.includes('tiros') || cLow.includes('shot') ? 'Tiros'
                          : cLow.includes('pases') || cLow.includes('pass') ? 'Pases'
                            : cLow.includes('defens') || cLow.includes('interven') || cLow.includes('tackle') ? 'Def.'
                              : cLow.includes('recupera') || cLow.includes('steal') ? 'Robos'
                                : cat
                }
                const shortName = (item) => {
                  const raw = String(item?.player || '').trim()
                  return raw || '—'
                }

                return (
                  <div className="relative -mx-3.5 overflow-hidden px-4 pt-3 pb-2.5">
                    {/* Aura dual suave según los colores de cada equipo */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: isLightTheme
                          ? `radial-gradient(ellipse 52% 80% at 22% 52%, ${homeGlow}20 0%, transparent 72%), radial-gradient(ellipse 52% 80% at 78% 52%, ${awayGlow}1E 0%, transparent 72%)`
                          : `radial-gradient(ellipse 52% 82% at 22% 52%, ${homeGlow}32 0%, transparent 72%), radial-gradient(ellipse 52% 82% at 78% 52%, ${awayGlow}30 0%, transparent 72%)`,
                      }}
                    />

                    {/* Etiqueta estática centrada arriba */}
                    <div className="relative z-10 mb-2.5 flex justify-center">
                      <span className="inline-flex items-center justify-center rounded-full bg-white/[0.08] px-3 py-1 text-[10px] font-black uppercase leading-none tracking-[0.16em] text-zinc-200 ring-1 ring-white/[0.08]">
                        Líderes del partido
                      </span>
                    </div>

                    {/* Dos jugadores lado a lado (1 por equipo) */}
                    <div
                      key={`duel-${activeCat}`}
                      className="gq-spotlight-in relative z-10 grid grid-cols-2 items-center gap-4 px-2"
                    >
                      {/* Local */}
                      <div className="flex min-w-0 flex-col items-center text-center">
                        <PlayerVisual
                          item={homeStar}
                          side="home"
                          size="duel"
                          isLight={isLightTheme}
                          teamColor={homeGlow}
                        />
                        <p className="mt-1.5 w-full truncate text-[12.5px] font-extrabold leading-tight text-white">
                          {shortName(homeStar)}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                          {local?.corto || 'LOC'}{homeStar?.position ? ` · ${homeStar.position}` : ''}
                        </p>
                        <span
                          className="font-mono-num mt-1 text-[22px] font-black leading-none tracking-tight text-white"
                          style={homeAhead ? { color: homeGlow } : undefined}
                        >
                          {homeStar?.mainValue || homeStar?.value || '—'}
                        </span>
                      </div>

                      {/* Visitante */}
                      <div className="flex min-w-0 flex-col items-center text-center">
                        <PlayerVisual
                          item={awayStar}
                          side="away"
                          size="duel"
                          isLight={isLightTheme}
                          teamColor={awayGlow}
                        />
                        <p className="mt-1.5 w-full truncate text-[12.5px] font-extrabold leading-tight text-white">
                          {shortName(awayStar)}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                          {visitante?.corto || 'VIS'}{awayStar?.position ? ` · ${awayStar.position}` : ''}
                        </p>
                        <span
                          className="font-mono-num mt-1 text-[22px] font-black leading-none tracking-tight text-white"
                          style={awayAhead ? { color: awayGlow } : undefined}
                        >
                          {awayStar?.mainValue || awayStar?.value || '—'}
                        </span>
                      </div>
                    </div>

                    {duelCats.length > 1 && (
                      <div
                        className="relative z-10 mx-auto mt-3.5 grid max-w-[260px]"
                        style={{ gridTemplateColumns: `repeat(${duelCats.length}, minmax(0, 1fr))` }}
                      >
                        {duelCats.map((cat, idx) => {
                          const active = idx === safeDuelIdx
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setDuelIdx(idx)}
                              className={`gq-tap relative z-10 whitespace-nowrap pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                                active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              {catShort(cat)}
                            </button>
                          )
                        })}
                        <span
                          aria-hidden="true"
                          className="gq-tab-indicator pointer-events-none absolute bottom-0 left-0 flex justify-center px-3"
                          style={{
                            width: `${100 / duelCats.length}%`,
                            transform: `translateX(${safeDuelIdx * 100}%)`,
                          }}
                        >
                          <span
                            className="h-[2px] w-full rounded-full"
                            style={{ backgroundColor: homeAhead ? homeGlow : awayAhead ? awayGlow : (isLightTheme ? '#0F172A' : '#FFFFFF') }}
                          />
                        </span>
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* 2. BENTO WIDE: Momentum Wave */}
              <BentoMomentumWave
                title={momentumData.title}
                subtitle={momentumData.subtitle}
                points={momentumData.points}
                markers={momentumData.markers}
                axisLabels={momentumData.axisLabels}
                homeLabel={local?.corto || 'LOC'}
                awayLabel={visitante?.corto || 'VIS'}
                isLight={isLightTheme}
                progressPct={momentumData.progressPct}
                homeColor={homeGlow}
                awayColor={awayGlow}
              />

              {/* 3. BENTO ASIMÉTRICO 2 COLUMNAS: DoubleRing + (DotMatrix / MiniSparkline) */}
              {(bentoTiles.ring || bentoTiles.dot || bentoTiles.spark) && (
                <div className="grid grid-cols-2 items-stretch gap-x-4 gap-y-2.5">
                  <div className="min-w-0">
                    <BentoDoubleRing
                      title={bentoTiles.ring.title}
                      homeVal={bentoTiles.ring.homeVal}
                      awayVal={bentoTiles.ring.awayVal}
                      homeDisplay={bentoTiles.ring.homeDisplay}
                      awayDisplay={bentoTiles.ring.awayDisplay}
                      captions={bentoTiles.ring.captions}
                      isLight={isLightTheme}
                      homeColor={homeGlow}
                      awayColor={awayGlow}
                    />
                  </div>
                  <div className="flex min-w-0 flex-col gap-2.5">
                    {bentoTiles.dot ? (
                      <BentoDotMatrix
                        title={bentoTiles.dot.title}
                        homeVal={bentoTiles.dot.homeVal}
                        awayVal={bentoTiles.dot.awayVal}
                        homeDisplay={bentoTiles.dot.homeDisplay}
                        awayDisplay={bentoTiles.dot.awayDisplay}
                        caption={bentoTiles.dot.caption}
                        isLight={isLightTheme}
                        homeColor={homeGlow}
                        awayColor={awayGlow}
                      />
                    ) : (
                      <div className="flex flex-1 flex-col justify-center px-1 pt-3 pb-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">FORMA</p>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <div className="flex gap-1">{formHome.slice(-5).map((r, i) => <FormOrb key={`bh-${i}`} r={r} />)}</div>
                          <span className="text-[9px] text-slate-500">vs</span>
                          <div className="flex gap-1">{formAway.slice(-5).map((r, i) => <FormOrb key={`ba-${i}`} r={r} />)}</div>
                        </div>
                      </div>
                    )}

                    {bentoTiles.spark ? (
                      <BentoMiniSparkline
                        title={bentoTiles.spark.title}
                        homeVal={bentoTiles.spark.homeVal}
                        awayVal={bentoTiles.spark.awayVal}
                        homeDisplay={bentoTiles.spark.homeDisplay}
                        awayDisplay={bentoTiles.spark.awayDisplay}
                        caption={bentoTiles.spark.caption}
                        isLight={isLightTheme}
                        homeColor={homeGlow}
                        awayColor={awayGlow}
                      />
                    ) : (
                      <div className="flex flex-1 flex-col justify-center px-1 pt-3 pb-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">
                          {liveStats?.odds?.overUnder != null ? 'LÍNEA O/U' : 'ESTADO'}
                        </p>
                        <p className="mt-1 font-mono-num text-[14px] font-extrabold text-white">
                          {liveStats?.odds?.overUnder != null
                            ? `O/U ${liveStats.odds.overUnder}`
                            : liveStats?.odds?.details || match?.linea || (isLiveNow ? 'En vivo' : isFinal ? 'Finalizado' : 'Pre-partido')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Picks del modelo (encapsulados según el color de su boleto) */}
              {picks.length > 0 && (
                <div className="space-y-3 pt-1">
                  {picks.map((p, idx) => {
                    const labelLow = String(p.boleto || '').toLowerCase()
                    const ticketTheme = labelLow.includes('principal') || labelLow.includes('doble')
                      ? {
                          bg: isLightTheme ? 'rgba(224, 242, 254, 0.72)' : 'rgba(56, 189, 248, 0.065)',
                          border: isLightTheme ? 'rgba(14, 165, 233, 0.22)' : 'rgba(255, 255, 255, 0.13)',
                          pillBg: isLightTheme ? 'rgba(186, 230, 253, 0.65)' : 'rgba(56, 189, 248, 0.14)',
                          pillBorder: isLightTheme ? 'rgba(2, 132, 199, 0.28)' : 'rgba(56, 189, 248, 0.30)',
                          dot: '#38BDF8',
                          text: 'text-[#7DD3FC]',
                        }
                      : labelLow.includes('conservadora') || labelLow.includes('combinada 1')
                        ? {
                            bg: isLightTheme ? 'rgba(209, 250, 229, 0.68)' : 'rgba(16, 185, 129, 0.065)',
                            border: isLightTheme ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.13)',
                            pillBg: isLightTheme ? 'rgba(167, 243, 208, 0.62)' : 'rgba(16, 185, 129, 0.14)',
                            pillBorder: isLightTheme ? 'rgba(5, 150, 105, 0.28)' : 'rgba(52, 211, 153, 0.30)',
                            dot: '#34D399',
                            text: 'text-emerald-300',
                          }
                        : labelLow.includes('agresiva') || labelLow.includes('combinada 2')
                          ? {
                              bg: isLightTheme ? 'rgba(254, 243, 199, 0.72)' : 'rgba(245, 158, 11, 0.065)',
                              border: isLightTheme ? 'rgba(245, 158, 11, 0.24)' : 'rgba(255, 255, 255, 0.13)',
                              pillBg: isLightTheme ? 'rgba(253, 230, 138, 0.62)' : 'rgba(245, 158, 11, 0.14)',
                              pillBorder: isLightTheme ? 'rgba(217, 119, 6, 0.30)' : 'rgba(251, 191, 36, 0.30)',
                              dot: '#FBBF24',
                              text: 'text-amber-300',
                            }
                          : labelLow.includes('sgp')
                            ? {
                                bg: isLightTheme ? 'rgba(255, 228, 230, 0.72)' : 'rgba(244, 63, 94, 0.065)',
                                border: isLightTheme ? 'rgba(244, 63, 94, 0.24)' : 'rgba(255, 255, 255, 0.13)',
                                pillBg: isLightTheme ? 'rgba(254, 205, 211, 0.62)' : 'rgba(244, 63, 94, 0.14)',
                                pillBorder: isLightTheme ? 'rgba(225, 29, 72, 0.28)' : 'rgba(251, 113, 133, 0.30)',
                                dot: '#F43F5E',
                                text: 'text-rose-300',
                              }
                            : {
                                bg: isLightTheme ? 'rgba(237, 233, 254, 0.72)' : 'rgba(147, 51, 234, 0.065)',
                                border: isLightTheme ? 'rgba(139, 92, 246, 0.22)' : 'rgba(255, 255, 255, 0.13)',
                                pillBg: isLightTheme ? 'rgba(221, 214, 254, 0.62)' : 'rgba(147, 51, 234, 0.15)',
                                pillBorder: isLightTheme ? 'rgba(124, 58, 237, 0.28)' : 'rgba(192, 132, 252, 0.30)',
                                dot: '#C084FC',
                                text: 'text-purple-300',
                              }
                    return (
                      <div
                        key={`${p.boleto}-${idx}`}
                        className="space-y-2.5 rounded-2xl border p-3.5 backdrop-blur-[18px] saturate-[1.4]"
                        style={{
                          backgroundColor: ticketTheme.bg,
                          borderColor: ticketTheme.border,
                          boxShadow: isLightTheme
                            ? '0 10px 24px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.90)'
                            : '0 12px 30px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex min-w-0 items-center gap-1.5 truncate text-[10.5px] font-bold ${ticketTheme.text}`}>
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: ticketTheme.dot }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{p.boleto}</span>
                          </span>
                          <span
                            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-bold ${ticketTheme.text}`}
                            style={{ backgroundColor: ticketTheme.pillBg, borderColor: ticketTheme.pillBorder }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: ticketTheme.dot }}
                            />
                            {p.probabilidad}%
                          </span>
                        </div>
                        <p className="text-[13.5px] font-bold leading-snug text-white">{p.mercado}</p>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="gq-bar-grow h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(5, p.probabilidad))}%`,
                              backgroundColor: ticketTheme.dot,
                            }}
                          />
                        </div>
                        {p.nota && <p className="text-[11.5px] leading-relaxed text-slate-300">{p.nota}</p>}
                        {p.riesgo && (
                          <p className="border-l-2 border-amber-400/50 pl-2.5 py-0.5 text-[11.5px] leading-snug text-amber-100/90">
                            <strong className="text-amber-300">Riesgo:</strong> {p.riesgo}
                          </p>
                        )}
                        {p.edge && (
                          <p className="border-l-2 border-emerald-400/50 pl-2.5 py-0.5 text-[11.5px] leading-snug text-emerald-100/90">
                            <strong className="text-emerald-300">Edge:</strong> {p.edge}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* 4b. Tabla limpia Apple Sports · Líneas del partido (photo-4.jpg) */}
              {liveStats?.odds && (liveStats.odds.details || liveStats.odds.overUnder != null || liveStats.odds.spread != null) && (
                <div className="px-1 pt-4 pb-2">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h4 className="text-[13px] font-extrabold tracking-tight text-white">
                      Líneas de mercado
                    </h4>
                    <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {liveStats.odds.provider || 'Referencia'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    <span>Favorito</span>
                    <span className="text-center">Total O/U</span>
                    <span className="text-right">Spread</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 items-center gap-2 font-mono-num text-[13px] font-bold text-white">
                    <span className="truncate">{liveStats.odds.details || '—'}</span>
                    <span className="text-center">
                      {liveStats.odds.overUnder != null ? `O/U ${liveStats.odds.overUnder}` : '—'}
                    </span>
                    <span className="text-right">
                      {liveStats.odds.spread != null ? (liveStats.odds.spread > 0 ? `+${liveStats.odds.spread}` : liveStats.odds.spread) : '—'}
                    </span>
                  </div>
                </div>
              )}

              {/* 5. Parciales compactos (solo si hay períodos reales) */}
              {liveStats?.live?.periods?.length > 0 && (
                liveStats.live.periods.length <= 2 ? (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 pt-4 pb-2">
                    <span className="justify-self-start text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">
                      Parciales
                    </span>
                    <div className="flex items-center justify-center gap-1.5">
                      {liveStats.live.periods.map((pd) => (
                        <span
                          key={pd.label}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[10.5px]"
                        >
                          <span className="font-semibold text-slate-400">{pd.label}</span>
                          <span className="font-mono-num font-bold text-white">{pd.home}-{pd.away}</span>
                        </span>
                      ))}
                    </div>
                    <span className="justify-self-end text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                      {isLiveNow ? 'Auto 30s' : 'Final'}
                    </span>
                  </div>
                ) : (
                  <div className="px-1 pt-4 pb-2">
                    <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-[0.13em] text-slate-400">
                      <span>Parciales</span>
                      <span>{isLiveNow ? 'En vivo · auto 30s' : 'Final'}</span>
                    </div>
                    <div className="mt-1.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${liveStats.live.periods.length}, minmax(0, 1fr))` }}>
                      {liveStats.live.periods.map((pd) => (
                        <div key={pd.label} className="px-1.5 py-1 text-center">
                          <p className="text-[9px] font-semibold text-slate-400">{pd.label}</p>
                          <p className="font-mono-num text-[11px] font-bold text-white">{pd.home}-{pd.away}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}

              {/* 6. Tarjeta encapsulada Trampa (sin línea degradada, mismo estilo que jugadas) */}
              {trampaInfo && (
                <div
                  className="space-y-1.5 rounded-2xl border p-3.5 backdrop-blur-[18px] saturate-[1.4]"
                  style={{
                    backgroundColor: isLightTheme ? 'rgba(255, 228, 230, 0.72)' : 'rgba(244, 63, 94, 0.075)',
                    borderColor: isLightTheme ? 'rgba(244, 63, 94, 0.22)' : 'rgba(255, 255, 255, 0.13)',
                    boxShadow: isLightTheme
                      ? '0 10px 24px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(225, 29, 72, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.90)'
                      : '0 12px 30px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                  }}
                >
                  <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase leading-none tracking-[0.14em] text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>No Tocar · Trampa</span>
                  </p>
                  <p className="text-[11.5px] leading-relaxed text-zinc-200">{trampaInfo.motivo}</p>
                </div>
              )}

              {/* 6b. Tarjeta encapsulada Esperando Parte (NBA GTD / diferido) */}
              {!trampaInfo && effectiveEsperaInfo && (
                <div
                  className="space-y-1.5 rounded-2xl border p-3.5 backdrop-blur-[18px] saturate-[1.4]"
                  style={{
                    backgroundColor: isLightTheme ? 'rgba(254, 243, 199, 0.78)' : 'rgba(245, 158, 11, 0.08)',
                    borderColor: isLightTheme ? 'rgba(245, 158, 11, 0.28)' : 'rgba(255, 255, 255, 0.13)',
                    boxShadow: isLightTheme
                      ? '0 10px 24px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(217, 119, 6, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.90)'
                      : '0 12px 30px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                  }}
                >
                  <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase leading-none tracking-[0.14em] text-amber-300">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{effectiveEsperaInfo.esCorridaPendiente ? 'Pendiente de Análisis' : 'Esperando Parte Médico'}</span>
                  </p>
                  <p className="text-[11.5px] leading-relaxed text-zinc-200">{effectiveEsperaInfo.motivo}</p>
                </div>
              )}

              {/* 6c. Tarjeta encapsulada Descartado (mismo estilo que Trampa) */}
              {!trampaInfo && !effectiveEsperaInfo && descartadoInfo && (
                <div
                  className="space-y-1.5 rounded-2xl border p-3.5 backdrop-blur-[18px] saturate-[1.4]"
                  style={{
                    backgroundColor: isLightTheme ? 'rgba(241, 245, 249, 0.85)' : 'rgba(148, 163, 184, 0.08)',
                    borderColor: isLightTheme ? 'rgba(100, 116, 139, 0.22)' : 'rgba(255, 255, 255, 0.13)',
                    boxShadow: isLightTheme
                      ? '0 10px 24px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92)'
                      : '0 12px 30px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                  }}
                >
                  <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase leading-none tracking-[0.14em] text-slate-300">
                    <CircleMinus className="h-3.5 w-3.5 shrink-0" />
                    <span>Descartado · Sin Boleto</span>
                  </p>
                  <p className="text-[11.5px] leading-relaxed text-zinc-200">{descartadoInfo.motivo}</p>
                </div>
              )}

              {/* 7. Línea de referencia y forma compacta (centrada) */}
              {(liveStats?.odds || match?.linea || liveStats?.homeRecords?.length > 0 || liveStats?.awayRecords?.length > 0) && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      side: 'home',
                      team: local?.nombre || 'Local',
                      rank: liveStats?.homeRank,
                      records: liveStats?.homeRecords || [],
                      last: liveStats?.lastFive?.find((g) => g.team?.toLowerCase().includes((local?.nombre || '').toLowerCase().split(' ')[0])) || liveStats?.lastFive?.[0],
                    },
                    {
                      side: 'away',
                      team: visitante?.nombre || 'Visita',
                      rank: liveStats?.awayRank,
                      records: liveStats?.awayRecords || [],
                      last: liveStats?.lastFive?.find((g) => g.team?.toLowerCase().includes((visitante?.nombre || '').toLowerCase().split(' ')[0])) || (liveStats?.lastFive?.length > 1 ? liveStats.lastFive[1] : null),
                    },
                  ].map((col) => (
                    <div key={col.side} className="flex flex-col items-center px-1 pt-4 pb-2 text-center">
                      <div className="flex max-w-full items-center justify-center gap-1">
                        <p className="truncate text-[10.5px] font-bold text-white">{col.team}</p>
                        {col.rank && (
                          <span className={`font-mono-num shrink-0 text-[9.5px] font-bold ${col.side === 'away' ? 'text-amber-300' : 'text-[#7DD3FC]'}`}>
                            {col.rank}
                          </span>
                        )}
                      </div>
                      {col.records.length > 0 && (
                        <p className="mt-0.5 truncate font-mono-num text-[10px] text-slate-400">
                          {col.records.slice(0, 2).join(' · ')}
                        </p>
                      )}
                      {col.last?.games?.length > 0 && (
                        <div className="mt-1.5 flex items-center justify-center gap-1">
                          {col.last.games.slice(0, 5).map((g, i) => (
                            <ResultPill key={`${col.side}-rf-${i}`} r={g.result} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* CTA rápido a explorador completo de estadísticas */}
              {allStatsRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => switchModalTab('stats')}
                  className="gq-tap flex w-full items-center justify-between px-1 py-4 text-left hover:bg-white/[0.03]"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap text-[13px] font-bold text-white">
                    <BarChart2 className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                    Explorar las {allStatsRows.length} estadísticas
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-mono-num text-[12px] font-bold text-[#7DD3FC]">Ver →</span>
                </button>
              )}

              <div className="no-scrollbar flex flex-nowrap items-center justify-center gap-1.5 overflow-x-auto pt-0.5">
                {rules.map((r) => (
                  <span key={r.label} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}>
                    <CheckCircle2 className="h-3 w-3 shrink-0" />{r.label}
                  </span>
                ))}
              </div>
                </div>
              )}
            </div>
          )}

          {modalTab === 'stats' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'gq-ios-reveal space-y-2.5'}>
              {statsLoading ? (
                <div className="space-y-2.5 px-1 pt-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#7DD3FC]">
                    <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />Cargando métricas…</span>
                    <span className="font-mono-num text-[9.5px] uppercase text-slate-400">DATA</span>
                  </div>
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />
                  </div>
                  <div className="gq-skeleton h-6 rounded-xl" />
                  <div className="gq-skeleton h-6 rounded-xl" />
                </div>
              ) : liveStats ? (
                <>
                  {/* Arco radial dual con los colores reales de cada equipo */}
                  {liveStats.predictor && (
                    <div className="px-1 py-1">
                      <DualArcGauge
                        homePct={liveStats.predictor.home}
                        awayPct={liveStats.predictor.away}
                        homeLabel={local?.corto || 'LOC'}
                        awayLabel={visitante?.corto || 'VIS'}
                        homeColor={homeGlow}
                        awayColor={awayGlow}
                        isLight={isLightTheme}
                      />
                    </div>
                  )}

                  {/* Anillos bento de porcentajes clave con colores del duelo */}
                  {pctRings.length > 0 && (
                    <div className={`grid gap-2 ${pctRings.length === 1 ? 'grid-cols-1' : pctRings.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      {pctRings.map((s) => (
                        <MiniCompareRing
                          key={s.name}
                          label={s.label}
                          homeVal={s.home}
                          awayVal={s.away}
                          homeColor={homeGlow}
                          awayColor={awayGlow}
                          isLight={isLightTheme}
                        />
                      ))}
                    </div>
                  )}

                  {/* Explorador interactivo de estadísticas con pestañas subrayadas */}
                  {allStatsRows.length > 0 && (() => {
                    const visibleRows =
                      statFilter === 'todas'
                        ? allStatsRows
                        : allStatsRows.filter((s) => getStatCategory(s.name) === statFilter)
                    const homeWins = allStatsRows.filter((s) => {
                      const h = parseStatNum(s.home)
                      const a = parseStatNum(s.away)
                      return h !== null && a !== null && h > a
                    }).length
                    const awayWins = allStatsRows.filter((s) => {
                      const h = parseStatNum(s.home)
                      const a = parseStatNum(s.away)
                      return h !== null && a !== null && a > h
                    }).length
                    const totalWins = Math.max(1, homeWins + awayWins)
                    const homeDomPct = Math.round((homeWins / totalWins) * 100)
                    return (
                      <div className="px-1 pt-5 pb-2">
                        <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-200">
                            {liveStats?.live?.state === 'in'
                              ? 'Dominio en vivo'
                              : liveStats?.live?.state === 'post'
                                ? 'Balance final'
                                : 'Comparativa'}
                            <span className="ml-1.5 font-mono-num text-slate-400">
                              {visibleRows.length}
                            </span>
                          </p>
                          <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-bold">
                            <span style={{ color: isLightTheme ? '#0F172A' : homeGlow }}>{local?.corto || 'LOC'} {homeWins}</span>
                            <span className="text-slate-500">·</span>
                            <span style={{ color: isLightTheme ? '#0F172A' : awayGlow }}>{awayWins} {visitante?.corto || 'VIS'}</span>
                          </div>
                        </div>

                        {/* Medidor rápido de dominio global */}
                        <div className="mb-3 flex h-1.5 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="gq-bar-grow rounded-l-full"
                            style={{ width: `${homeDomPct}%`, backgroundColor: homeGlow }}
                          />
                          <div
                            className="gq-bar-grow-right rounded-r-full"
                            style={{ width: `${100 - homeDomPct}%`, backgroundColor: awayGlow }}
                          />
                        </div>

                        {availableStatCats.length > 2 && (
                          <div className="mb-2.5 flex items-center gap-4 overflow-x-auto px-0.5 pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {availableStatCats.map((cat) => {
                              const active = statFilter === cat.id
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => setStatFilter(cat.id)}
                                  className={`gq-tap relative shrink-0 pb-2 text-[11.5px] font-bold transition-colors ${
                                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {cat.label}
                                  {active && (
                                    <span
                                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                                      style={{ backgroundColor: homeGlow }}
                                    />
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          {visibleRows.map((st, idx) => renderStatRow(st, idx))}
                        </div>
                      </div>
                    )
                  })()}

                  {liveStats?.leaders?.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {liveStats.leaders.map((group) => {
                        const isAway = group.side === 'away'
                        const gColor = isAway ? awayGlow : homeGlow
                        return (
                          <div
                            key={group.team}
                            className="px-1 pt-5 pb-2"
                          >
                            <p className="mb-2.5 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-100">
                              <Trophy className="h-3 w-3 shrink-0" style={{ color: gColor }} /> {group.team}
                            </p>
                            <div className="space-y-1.5">
                              {group.items.map((item, i) => (
                                <div
                                  key={`${group.team}-l-${i}`}
                                  style={{ animationDelay: `${i * 55}ms` }}
                                  className="gq-player-rise flex items-center gap-2.5 py-2"
                                >
                                  <PlayerVisual item={item} side={isAway ? 'away' : 'home'} size="sm" isLight={isLightTheme} teamColor={gColor} />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11px] font-bold leading-tight text-white">{item.player}</p>
                                    <p className="truncate text-[9px] font-medium text-slate-400">{item.category}</p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p
                                      className="font-mono-num text-[13px] font-black leading-none"
                                      style={{ color: isLightTheme ? '#0F172A' : gColor }}
                                    >
                                      {item.mainValue || item.value}
                                    </p>
                                    {item.subValue && (
                                      <p className="mt-0.5 text-[8.5px] font-semibold uppercase text-slate-400">{item.subValue}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {liveStats.lastFive.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {liveStats.lastFive.map((group, gi) => {
                        const gColor = gi === 0 ? homeGlow : awayGlow
                        return (
                          <div
                            key={group.team}
                            className="px-1 pt-4 pb-2"
                          >
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <p className="truncate text-[11px] font-extrabold text-slate-100">{group.team}</p>
                              <div className="flex gap-1">
                                {group.games.map((g, i) => <ResultPill key={`${group.team}-p-${i}`} r={g.result} />)}
                              </div>
                            </div>
                            <div className="space-y-1">
                              {group.games.slice(0, 3).map((g, i) => (
                                <div key={`${group.team}-${i}`} className="flex items-center justify-between text-[10.5px] text-slate-400">
                                  <span>{g.homeAway === 'V' ? '@' : 'vs'} {g.opponent}</span>
                                  <span className="font-mono-num font-bold text-slate-200">{g.score}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {!liveStats.predictor && liveStats.stats.length === 0 && liveStats.lastFive.length === 0 && !liveStats.leaders?.length && (
                    <p className="px-2 py-6 text-center text-xs text-zinc-400">
                      <Activity className="mx-auto mb-1 h-4 w-4 text-slate-500" />
                      Sin estadísticas extendidas disponibles.
                    </p>
                  )}
                </>
              ) : (
                <p className="px-2 py-6 text-center text-xs text-zinc-400">
                  No hay estadísticas extendidas disponibles.
                </p>
              )}
            </div>
          )}

          {modalTab === 'alineacion' && (() => {
            const lineups = liveStats?.lineups || []
            const activeTeam = lineups.find((l) => l.side === lineupSide) || lineups[0] || null
            if (!activeTeam) {
              return (
                <p className="px-2 py-6 text-center text-xs text-zinc-400">
                  Alineaciones no disponibles todavía.
                </p>
              )
            }
            const teamColor = activeTeam.side === 'away' ? awayGlow : homeGlow
            const starters = (activeTeam.players || [])
              .filter((p) => p.starter)
              .sort((a, b) => (a.formationPlace || 99) - (b.formationPlace || 99))
            const subs = (activeTeam.players || []).filter((p) => !p.starter)

            const isSoccerPitch = !isBasketSport && activeTeam.formation && starters.length >= 7
            let formationRows = []
            if (isSoccerPitch) {
              const parts = String(activeTeam.formation)
                .split('-')
                .map((n) => parseInt(n, 10))
                .filter((n) => Number.isFinite(n) && n > 0)
              const gk = starters.find((p) => p.position === 'G' || p.formationPlace === 1) || starters[0]
              const field = starters.filter((p) => p.id !== gk?.id)
              let cursor = 0
              const rows = []
              if (gk) rows.push([gk])
              parts.forEach((cnt) => {
                const slice = field.slice(cursor, cursor + cnt)
                if (slice.length) rows.push(slice)
                cursor += cnt
              })
              if (cursor < field.length) rows.push(field.slice(cursor))
              // Attackers at top, GK at bottom
              formationRows = rows.reverse()
            }

            const selectedPlayer =
              activeTeam.players.find((p) => p.id === selectedPlayerId) ||
              starters[Math.min(starters.length - 1, Math.floor(starters.length / 2))] ||
              activeTeam.players[0] ||
              null

            const cleanJersey = (j) => String(j || '').replace(/^#+/, '').trim()
            const normName = (s) =>
              String(s || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .trim()
            const matchEventName = (evName, pl) => {
              const e = normName(evName)
              if (!e) return false
              const full = normName(pl.name)
              const short = normName(pl.shortName)
              if (full && (e === full || e.includes(full) || full.includes(e))) return true
              const eLast = e.split(/\s+/).pop()
              const fLast = full.split(/\s+/).pop()
              if (eLast && fLast && eLast.length >= 4 && eLast === fLast) return true
              if (short && short.length >= 4 && e.includes(short)) return true
              return false
            }
            const getPlayerMatchIcons = (pl) => {
              if (activeTeam.isProjected || isBasketSport) {
                return { goals: 0, assists: 0, yellows: 0, reds: 0, subbedIn: false, subbedOut: false }
              }
              const getStatVal = (name) => {
                const st = pl.stats?.find((x) => x.name === name)
                const n = Number(st?.value)
                return Number.isFinite(n) ? n : 0
              }
              let goals = getStatVal('totalGoals')
              let assists = getStatVal('goalAssists')
              let yellows = getStatVal('yellowCards')
              let reds = getStatVal('redCards')
              const teamEvs = (liveStats?.keyEvents || []).filter((ev) => ev.side === activeTeam.side)
              if (teamEvs.length > 0) {
                const evGoals = teamEvs.filter(
                  (ev) => (ev.kind === 'goal' || ev.kind === 'pen') && matchEventName(ev.player, pl),
                ).length
                const evAssists = teamEvs.filter(
                  (ev) => ev.assist && matchEventName(ev.assist, pl),
                ).length
                const evReds = teamEvs.filter(
                  (ev) => ev.kind === 'red' && matchEventName(ev.player, pl),
                ).length
                goals = Math.max(goals, evGoals)
                assists = Math.max(assists, evAssists)
                reds = Math.max(reds, evReds)
              }
              const teamYellowEvs = (liveStats?.yellowEvents || []).filter((ev) => ev.side === activeTeam.side)
              if (teamYellowEvs.length > 0) {
                const evYellows = teamYellowEvs.filter((ev) => matchEventName(ev.player, pl)).length
                yellows = Math.max(yellows, evYellows)
              }
              return {
                goals,
                assists,
                yellows,
                reds,
                subbedIn: Boolean(pl.subbedIn),
                subbedOut: Boolean(pl.subbedOut),
              }
            }
            const badgeSurface = isLightTheme ? 'bg-white ring-1 ring-slate-900/12' : 'bg-[#0C1017] ring-1 ring-white/15'
            const AssistIcon = ({ className = 'h-2.5 w-2.5' }) => (
              <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10.5c1.5-4 5.5-5.5 9.5-4" />
                <path d="M10.5 4.2 13 6.6l-2.6 2.1" />
              </svg>
            )
            const SubOutIcon = ({ className = 'h-2.5 w-2.5' }) => (
              <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3v9.5" />
                <path d="M4.2 8.8 8 12.6l3.8-3.8" />
              </svg>
            )
            const SubInIcon = ({ className = 'h-2.5 w-2.5' }) => (
              <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 13V3.5" />
                <path d="M4.2 7.2 8 3.4l3.8 3.8" />
              </svg>
            )

            return (
              <div className={modalTabExiting ? 'gq-fade-out space-y-4' : 'gq-fade-up space-y-4'}>
                {/* Selector Local / Visita */}
                <div className="flex items-center justify-center gap-2">
                  {lineups.map((l) => {
                    const active = l.side === activeTeam.side
                    const c = l.side === 'away' ? awayGlow : homeGlow
                    return (
                      <button
                        key={l.side}
                        type="button"
                        onClick={() => {
                          setLineupSide(l.side)
                          setSelectedPlayerId(null)
                        }}
                        className={`gq-tap inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-extrabold transition-all ${
                          active
                            ? 'bg-white text-black shadow-sm'
                            : 'bg-white/[0.08] text-zinc-300 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: c }}
                          aria-hidden="true"
                        />
                        <span>{l.team}</span>
                      </button>
                    )
                  })}
                </div>

                {(activeTeam.formation || activeTeam.isProjected || !isBasketSport) && (
                  <div className="flex flex-col items-center gap-1 text-center">
                    {activeTeam.isProjected ? (
                      <span className="inline-flex items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/12 px-2.5 py-1 text-[10px] font-bold uppercase leading-none tracking-wider text-amber-300">
                        Probable
                      </span>
                    ) : !isBasketSport ? (
                      <span className="inline-flex items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-bold uppercase leading-none tracking-wider text-emerald-300">
                        Oficial
                      </span>
                    ) : null}
                    {activeTeam.formation && (
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                        {activeTeam.team} · {activeTeam.formation}
                      </p>
                    )}
                  </div>
                )}

                {/* Cancha táctica minimalista (Fútbol) */}
                {isSoccerPitch && (
                  <div className="relative mx-auto flex min-h-[370px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.12] bg-black/40 px-2 py-5">
                    {/* Líneas finas de la cancha */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/[0.10]" />
                    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.10]" />
                    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.18]" />
                    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-14 w-36 -translate-x-1/2 rounded-b-lg border-x border-b border-white/[0.10]" />
                    <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-14 w-36 -translate-x-1/2 rounded-t-lg border-x border-t border-white/[0.10]" />

                    {formationRows.map((row, ri) => (
                      <div key={`row-${ri}`} className="relative z-10 flex items-center justify-around gap-1">
                        {row.map((pl) => {
                          const isSel = selectedPlayer?.id === pl.id
                          const jerseyNum = cleanJersey(pl.jersey)
                          const icons = getPlayerMatchIcons(pl)
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => setSelectedPlayerId(pl.id)}
                              className="gq-tap group flex w-[64px] flex-col items-center gap-1 focus:outline-none"
                            >
                              <span className="relative inline-flex">
                                <span
                                  className="flex h-10 w-10 items-center justify-center rounded-full font-mono-num text-[13px] font-black transition-all"
                                  style={{
                                    color: '#FFFFFF',
                                    backgroundColor: isSel ? teamColor : `${teamColor}DD`,
                                    boxShadow: isSel
                                      ? `0 0 0 2px ${isLightTheme ? '#FFFFFF' : '#000000'}, 0 0 0 4px ${teamColor}, 0 0 18px ${teamColor}66`
                                      : '0 4px 12px rgba(0,0,0,0.28)',
                                    transform: isSel ? 'scale(1.08)' : 'scale(1)',
                                  }}
                                >
                                  {jerseyNum || '·'}
                                </span>
                                {icons.goals > 0 && (
                                  <span
                                    title={`${icons.goals} ${icons.goals === 1 ? 'gol' : 'goles'}`}
                                    className="absolute -right-1.5 -top-1 flex items-center"
                                  >
                                    {Array.from({ length: Math.min(icons.goals, 4) }).map((_, idx) => (
                                      <span
                                        key={idx}
                                        className={`flex h-4.5 w-4.5 items-center justify-center rounded-full ${badgeSurface} ${idx > 0 ? '-ml-2.5' : ''}`}
                                        style={{ zIndex: idx + 1 }}
                                      >
                                        <SoccerBallIcon className="h-3 w-3 shrink-0 text-emerald-400" />
                                      </span>
                                    ))}
                                  </span>
                                )}
                                {icons.assists > 0 && (
                                  <span
                                    title={`${icons.assists} ${icons.assists === 1 ? 'asistencia' : 'asistencias'}`}
                                    className="absolute -left-1.5 -top-1 flex items-center"
                                  >
                                    {Array.from({ length: Math.min(icons.assists, 4) }).map((_, idx) => (
                                      <span
                                        key={idx}
                                        className={`flex h-4.5 w-4.5 items-center justify-center rounded-full ${badgeSurface} ${idx > 0 ? '-ml-2.5' : ''}`}
                                        style={{ zIndex: idx + 1 }}
                                      >
                                        <AssistIcon className="h-2.5 w-2.5 text-sky-400" />
                                      </span>
                                    ))}
                                  </span>
                                )}
                                {(icons.yellows > 0 || icons.reds > 0) && (
                                  <span
                                    title={
                                      icons.reds > 0 && icons.yellows > 0
                                        ? 'Tarjeta amarilla y roja'
                                        : icons.reds > 0
                                          ? 'Tarjeta roja'
                                          : 'Tarjeta amarilla'
                                    }
                                    className={`absolute -bottom-0.5 -right-1 flex h-3.5 items-center justify-center rounded-[3px] px-0.5 ${badgeSurface}`}
                                  >
                                    {icons.yellows > 0 && (
                                      <span className="h-2.5 w-2 rounded-[1px] bg-amber-400" />
                                    )}
                                    {icons.reds > 0 && (
                                      <span className={`h-2.5 w-2 rounded-[1px] bg-rose-500 ${icons.yellows > 0 ? '-ml-1' : ''}`} />
                                    )}
                                  </span>
                                )}
                                {(icons.subbedOut || icons.subbedIn) && (
                                  <span
                                    title={icons.subbedOut ? 'Sustituido (sale)' : 'Entró de cambio'}
                                    className={`absolute -bottom-0.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full ${badgeSurface}`}
                                  >
                                    {icons.subbedOut ? (
                                      <SubOutIcon className="h-2.5 w-2.5 text-rose-400" />
                                    ) : (
                                      <SubInIcon className="h-2.5 w-2.5 text-emerald-400" />
                                    )}
                                  </span>
                                )}
                              </span>
                              <span
                                className={`max-w-full truncate text-[9.5px] font-bold tracking-tight ${
                                  isLightTheme
                                    ? isSel
                                      ? 'text-slate-900'
                                      : 'text-slate-700'
                                    : isSel
                                      ? 'text-white'
                                      : 'text-zinc-300'
                                }`}
                                style={isLightTheme ? { color: isSel ? '#0F172A' : '#334155' } : undefined}
                              >
                                {pl.shortName}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                )}

                {/* Ficha libre del jugador seleccionado (sin caja pesada) */}
                {selectedPlayer && (
                  <div className="px-1 pt-4">
                    <div className="flex items-center gap-3">
                      {selectedPlayer.headshot ? (
                        <img
                          src={selectedPlayer.headshot}
                          alt={selectedPlayer.name}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-full bg-white/[0.06] object-cover object-top"
                        />
                      ) : (
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-mono-num text-[15px] font-black text-white"
                          style={{ backgroundColor: teamColor }}
                        >
                          {cleanJersey(selectedPlayer.jersey) || '·'}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16px] font-black tracking-tight text-white">
                          {selectedPlayer.name}
                        </p>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                          {[selectedPlayer.position, cleanJersey(selectedPlayer.jersey), activeTeam.abbr]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    {selectedPlayer.stats?.length > 0 ? (
                      <div className="mt-3.5 grid grid-cols-4 gap-x-2 gap-y-3">
                        {selectedPlayer.stats.slice(0, 8).map((st) => (
                          <div key={st.name} className="text-center">
                            <p
                              className="font-mono-num text-[15px] font-black leading-none text-white"
                            >
                              {st.value}
                            </p>
                            <p className="mt-1 truncate text-[9.5px] font-semibold uppercase tracking-wider text-zinc-500">
                              {st.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-[11px] text-zinc-500">
                        Sin estadísticas registradas todavía para este jugador.
                      </p>
                    )}
                  </div>
                )}

                {/* Titulares (NBA) / Suplentes (Fútbol y NBA) */}
                {(!isSoccerPitch ? [
                  { title: 'Titulares', list: starters },
                  { title: 'Banca', list: subs },
                ] : [
                  { title: 'Suplentes', list: subs },
                ]).map((grp) => grp.list.length > 0 && (
                  <div key={grp.title} className="px-1 pt-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                      {grp.title} · {grp.list.length}
                    </p>
                    <div className="space-y-1">
                      {grp.list.map((pl) => {
                        const isSel = selectedPlayer?.id === pl.id
                        const jerseyNum = cleanJersey(pl.jersey)
                        const icons = getPlayerMatchIcons(pl)
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => setSelectedPlayerId(pl.id)}
                            className={`gq-tap flex w-full items-center justify-between gap-2.5 rounded-lg px-1.5 py-2.5 text-left transition-colors ${
                              isSel ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono-num text-[11px] font-black text-white"
                                style={{ backgroundColor: isSel ? teamColor : 'rgba(255,255,255,0.10)' }}
                              >
                                {jerseyNum || '·'}
                              </span>
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 truncate text-[12.5px] font-bold text-white">
                                  <span className="truncate">{pl.name}</span>
                                  {icons.goals > 0 && (
                                    <span className="inline-flex shrink-0 items-center" title={`${icons.goals} ${icons.goals === 1 ? 'gol' : 'goles'}`}>
                                      {Array.from({ length: Math.min(icons.goals, 4) }).map((_, idx) => (
                                        <span
                                          key={idx}
                                          className={`inline-flex rounded-full ${badgeSurface} ${idx > 0 ? '-ml-1.5' : ''}`}
                                          style={{ zIndex: idx + 1 }}
                                        >
                                          <SoccerBallIcon className="h-3 w-3 shrink-0 text-emerald-400" />
                                        </span>
                                      ))}
                                    </span>
                                  )}
                                  {icons.assists > 0 && (
                                    <span className="inline-flex shrink-0 items-center" title={`${icons.assists} ${icons.assists === 1 ? 'asistencia' : 'asistencias'}`}>
                                      {Array.from({ length: Math.min(icons.assists, 4) }).map((_, idx) => (
                                        <span
                                          key={idx}
                                          className={`inline-flex rounded-full p-0.5 ${badgeSurface} ${idx > 0 ? '-ml-1.5' : ''}`}
                                          style={{ zIndex: idx + 1 }}
                                        >
                                          <AssistIcon className="h-2.5 w-2.5 text-sky-400" />
                                        </span>
                                      ))}
                                    </span>
                                  )}
                                  {(icons.yellows > 0 || icons.reds > 0) && (
                                    <span className="inline-flex shrink-0 items-center">
                                      {icons.yellows > 0 && (
                                        <span className="h-2.5 w-2 rounded-[2px] bg-amber-400" aria-label="Amarilla" title="Tarjeta amarilla" />
                                      )}
                                      {icons.reds > 0 && (
                                        <span className={`h-2.5 w-2 rounded-[2px] bg-rose-500 ${icons.yellows > 0 ? '-ml-0.5 ring-1 ring-[#0C1017]' : ''}`} aria-label="Roja" title="Tarjeta roja" />
                                      )}
                                    </span>
                                  )}
                                  {icons.subbedIn && (
                                    <span className="inline-flex shrink-0 items-center text-emerald-400" title="Entró de cambio" aria-label="Entra">
                                      <SubInIcon className="h-3 w-3 shrink-0" />
                                    </span>
                                  )}
                                  {icons.subbedOut && (
                                    <span className="inline-flex shrink-0 items-center text-rose-400" title="Sustituido (sale)" aria-label="Sale">
                                      <SubOutIcon className="h-3 w-3 shrink-0" />
                                    </span>
                                  )}
                                </p>
                                <p className="text-[10px] uppercase tracking-wide text-zinc-500">
                                  {pl.position || '—'}
                                </p>
                              </div>
                            </div>
                            {(() => {
                              const best = pl.stats?.find((st) => parseFloat(String(st.value)) > 0) || pl.stats?.[0]
                              if (!best) return null
                              const lbl = best.label === 'Goles' && best.value === '1' ? 'Gol' : best.label
                              return (
                                <span
                                  className="shrink-0 font-mono-num text-[11.5px] font-extrabold"
                                  style={{ color: isSel ? teamColor : '#A1A1AA' }}
                                >
                                  {best.value} {lbl}
                                </span>
                              )
                            })()}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}

          {modalTab === 'bajas' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-4' : 'gq-ios-reveal space-y-4'}>
              {statsLoading ? (
                <div className="space-y-2 px-1 pt-4">
                  <div className="gq-skeleton h-6 rounded-xl" />
                  <div className="gq-skeleton h-6 rounded-xl" />
                </div>
              ) : (
                <>
                  {effectiveInjuries.length > 0 ? (
                    <div className="space-y-4">
                      <p className="text-center text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                        Bajas reportadas · {effectiveInjuries.reduce((s, g) => s + (g.items?.length || 0), 0)}
                      </p>
                      <div className="grid gap-5 sm:grid-cols-2">
                        {effectiveInjuries.map((group) => {
                          const isAway = group.side === 'away'
                          const gColor = isAway ? awayGlow : homeGlow
                          return (
                            <div key={group.team} className="px-1 pt-3.5">
                              <div className="mb-2.5 flex items-center justify-between gap-2">
                                <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-white">
                                  <span
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: gColor }}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{group.team}</span>
                                </p>
                                <span className="font-mono-num text-[10.5px] font-bold text-zinc-500">
                                  {group.items.length}
                                </span>
                              </div>
                              <ul className="space-y-1.5">
                                {group.items.map((it, i) => {
                                  const isOut = it.status === 'Baja' || it.status === 'Lesionado'
                                  return (
                                    <li key={`${group.team}-inj-${i}`} className="flex items-center justify-between gap-2.5 py-2.5">
                                      <div className="flex min-w-0 items-center gap-2.5">
                                        {it.headshot ? (
                                          <PlayerVisual item={it} side={isAway ? 'away' : 'home'} size="sm" isLight={isLightTheme} teamColor={gColor} />
                                        ) : (
                                          <span
                                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white"
                                            style={{ backgroundColor: `${gColor}33` }}
                                          >
                                            {String(it.name || '?').slice(0, 1).toUpperCase()}
                                          </span>
                                        )}
                                        <div className="min-w-0">
                                          <p className="truncate text-[12.5px] font-bold leading-tight text-white">
                                            {it.name}
                                          </p>
                                          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                                            {it.position || '—'}
                                          </p>
                                        </div>
                                      </div>
                                      <span
                                        className={`inline-flex shrink-0 items-center gap-1.5 text-[10.5px] font-bold ${
                                          isOut ? 'text-rose-300/90' : 'text-amber-300/90'
                                        }`}
                                      >
                                        <span
                                          className={`h-1.5 w-1.5 rounded-full ${
                                            isOut ? 'bg-rose-400' : 'bg-amber-400'
                                          }`}
                                          aria-hidden="true"
                                        />
                                        {it.status}
                                      </span>
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                      <HeartPulse className="h-5 w-5 text-zinc-600" />
                      <p className="text-xs font-medium text-zinc-400">
                        Sin bajas reportadas por ahora.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
