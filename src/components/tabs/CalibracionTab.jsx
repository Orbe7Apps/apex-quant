import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Legend,
} from 'recharts'
import {
  BarChart3,
  Activity,
  ClipboardCheck,
  TrendingUp,
  Target,
  Award,
  Layers,
  ShieldCheck,
  PieChart as PieChartIcon,
  Gauge,
  Lightbulb,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ChevronDown,
  LayoutGrid,
  Dribbble,
} from 'lucide-react'
import { SoccerBallIcon } from '../Icons'
import { formatBs } from '../../utils/format'
import { useCountUp } from '../../hooks/useCountUp'

const FILTERS = ['Todos', 'Fútbol', 'NBA', 'Baseball']
const FILTER_LABELS = {
  Todos: 'Todos',
  Fútbol: 'Fútbol',
  NBA: 'Basket',
  Baseball: 'Baseball',
}

const SPORT_COLORS = {
  Fútbol: '#00C8FF',
  NBA: '#22C55E',
  Baseball: '#F59E0B',
}

const tooltipStyle = {
  backgroundColor: '#09090B',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '12px',
  boxShadow: '0 10px 28px rgba(0,0,0,0.6)',
}

const tooltipItemStyle = { color: '#F1F5F9', fontWeight: 600 }
const tooltipLabelStyle = { color: '#38BDF8', fontWeight: 700, marginBottom: '2px' }

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function formatAuditDate(raw) {
  const m = String(raw || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return String(raw || '')
  const monthIdx = Number(m[2]) - 1
  return `${Number(m[3])} ${MONTHS_ES[monthIdx] || m[2]} ${m[1]}`
}

function parseAuditStatus(text) {
  const str = String(text || '').trim()
  const lower = str.toLowerCase()
  const fracMatch = str.match(/(\d+\s*\/\s*\d+)/)
  const hasPA = /\bpa\b|pago anticipado/i.test(str)
  const detail = fracMatch ? `${fracMatch[1].replace(/\s+/g, '')}${hasPA ? ' · PA' : ''}` : ''

  if (lower.includes('acertada') || lower.includes('ganada')) {
    return { kind: 'win', label: 'Acertada', detail }
  }
  if (lower.includes('fallada') || lower.includes('perdida')) {
    return { kind: 'loss', label: 'Fallada', detail }
  }
  return { kind: 'neutral', label: str || 'Sin datos', detail: '' }
}

function AuditTicketRow({ label, value }) {
  const info = parseAuditStatus(value)
  const cls =
    info.kind === 'win'
      ? 'border-emerald-400/22 bg-emerald-500/[0.08]'
      : info.kind === 'loss'
        ? 'border-rose-400/22 bg-rose-500/[0.07]'
        : 'border-white/8 bg-white/[0.03]'
  const textCls =
    info.kind === 'win'
      ? 'text-emerald-300'
      : info.kind === 'loss'
        ? 'text-rose-300'
        : 'text-slate-300'

  return (
    <div className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 ${cls}`}>
      <div className="flex min-w-0 items-center gap-2">
        {info.kind === 'win' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        ) : info.kind === 'loss' ? (
          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
        ) : (
          <MinusCircle className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-white">{label}</p>
          <p className={`truncate text-[10px] font-medium ${textCls}`}>{info.label}</p>
        </div>
      </div>
      {info.detail && (
        <span className={`font-mono-num shrink-0 rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[10.5px] font-bold ${textCls}`}>
          {info.detail}
        </span>
      )}
    </div>
  )
}

export function CalibracionTab({ calibracion, theme = 'dark' }) {
  const isLight = theme === 'light'
  const chartTooltipStyle = isLight
    ? {
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        border: '1px solid rgba(15, 23, 42, 0.14)',
        borderRadius: '12px',
        color: '#0F172A',
        fontSize: '12px',
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.14)',
      }
    : tooltipStyle
  const chartTooltipItemStyle = isLight ? { color: '#0F172A', fontWeight: 600 } : tooltipItemStyle
  const chartTooltipLabelStyle = isLight ? { color: '#0284C7', fontWeight: 700, marginBottom: '2px' } : tooltipLabelStyle
  const axisTickColor = isLight ? '#334155' : '#CBD5E1'
  const axisMutedColor = isLight ? '#64748B' : '#94A3B8'
  const gridStroke = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'
  const labelFill = isLight ? '#0F172A' : '#E2E8F0'
  const refLineColor = isLight ? '#0284C7' : '#7DD3FC'
  const legendColor = isLight ? '#334155' : '#CBD5E1'
  const [filtro, setFiltro] = useState('Todos')
  const [openAuditKey, setOpenAuditKey] = useState(null)

  const realesMap = calibracion.estadisticasReales || {}

  const marketData = useMemo(() => {
    const base =
      filtro === 'Todos'
        ? calibracion.aciertoPorMercado
        : calibracion.aciertoPorMercado.filter((m) =>
            filtro === 'Baseball'
              ? m.deporte === 'Baseball' || m.deporte === 'LVBP'
              : m.deporte === filtro,
          )
    return base.map((m) => {
      const depLabel = m.deporte === 'LVBP' ? 'Baseball' : m.deporte
      const esReal = Boolean(
        realesMap[`${depLabel}|${m.mercado}`] || realesMap[`${m.deporte}|${m.mercado}`],
      )
      return {
        ...m,
        deporte: depLabel,
        esReal,
        etiqueta: m.mercado === 'ML' ? `ML (${depLabel})` : m.mercado,
      }
    })
  }, [calibracion.aciertoPorMercado, filtro, realesMap])

  const auditoriasFiltradas = useMemo(() => {
    if (filtro === 'Todos') return calibracion.auditorias
    return calibracion.auditorias.filter((a) => {
      const d = a.deporte.toLowerCase()
      if (filtro === 'Baseball') {
        return d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')
      }
      return d.includes(filtro.toLowerCase())
    })
  }, [calibracion.auditorias, filtro])

  const kpis = useMemo(() => {
    const hasAnyReal = Object.keys(realesMap).length > 0
    const source = hasAnyReal ? marketData.filter((m) => m.esReal) : marketData
    const totalMuestra = source.reduce((s, m) => s + (m.muestra || 0), 0)
    const aciertosEst = source.reduce((s, m) => {
      const realEntry = realesMap[`${m.deporte}|${m.mercado}`]
      if (realEntry && Number.isFinite(realEntry.wins)) return s + realEntry.wins
      return s + (m.acierto / 100) * (m.muestra || 0)
    }, 0)
    const aciertoGlobal = totalMuestra > 0 ? (aciertosEst / totalMuestra) * 100 : 0
    const mejor = source.reduce(
      (best, m) => (!best || m.acierto > best.acierto ? m : best),
      null,
    )
    const serie = calibracion.evolucionBankroll || []
    const uInicial = serie[0]?.unidades || 100
    const uFinal = serie.at(-1)?.unidades || 100
    const roiPct = uInicial > 0 ? ((uFinal - uInicial) / uInicial) * 100 : 0
    const unidadesNetas = uFinal - uInicial

    // Acierto vs Fallo total para el donut (estrictamente real)
    const aciertosRound = Math.round(aciertosEst)
    const fallosRound = Math.max(0, totalMuestra - aciertosRound)

    // Anti-Escudo calculado desde radarDeportes según filtro activo
    const radarRow = (calibracion.radarDeportes || []).find((r) =>
      String(r.metrica || '').toLowerCase().includes('anti-escudo'),
    )
    let antiEscudoPct = null
    if (radarRow) {
      const getRadarVal = (k) =>
        Number(k === 'Baseball' ? (radarRow.Baseball ?? radarRow.LVBP) : radarRow[k])
      if (filtro !== 'Todos' && Number.isFinite(getRadarVal(filtro))) {
        antiEscudoPct = getRadarVal(filtro)
      } else {
        const vals = ['Fútbol', 'NBA', 'Baseball']
          .map((k) => getRadarVal(k))
          .filter((v) => Number.isFinite(v))
        if (vals.length > 0) {
          antiEscudoPct = vals.reduce((a, b) => a + b, 0) / vals.length
        }
      }
    }

    return {
      totalMuestra,
      aciertoGlobal,
      mejor,
      uInicial,
      uFinal,
      roiPct,
      unidadesNetas,
      aciertosRound,
      fallosRound,
      antiEscudoPct,
      soloReales: hasAnyReal,
    }
  }, [marketData, realesMap, calibracion.evolucionBankroll, calibracion.radarDeportes, filtro])

  const donutData = useMemo(() => {
    return [
      { name: 'Aciertos', value: kpis.aciertosRound, color: '#22C55E' },
      { name: 'Fallos', value: kpis.fallosRound, color: '#F43F5E' },
    ]
  }, [kpis.aciertosRound, kpis.fallosRound])

  const sportBreakdown = useMemo(() => {
    return ['Fútbol', 'NBA', 'Baseball'].map((dep) => {
      const realItems = Object.values(realesMap).filter((r) => {
        const rDep = r?.deporte === 'LVBP' ? 'Baseball' : r?.deporte
        return rDep === dep && Number(r?.total) > 0
      })
      if (realItems.length > 0) {
        const muestra = realItems.reduce((s, r) => s + Number(r.total || 0), 0)
        const wins = realItems.reduce((s, r) => s + Number(r.wins || 0), 0)
        const acierto = muestra > 0 ? (wins / muestra) * 100 : 0
        return {
          deporte: dep,
          acierto: Number(acierto.toFixed(1)),
          muestra,
          origen: 'real',
          color: SPORT_COLORS[dep],
        }
      }
      return {
        deporte: dep,
        acierto: 0,
        muestra: 0,
        origen: 'sin',
        color: SPORT_COLORS[dep],
      }
    })
  }, [realesMap])

  const radarData = useMemo(() => {
    const bySport = Object.fromEntries(sportBreakdown.map((s) => [s.deporte, s]))
    return (calibracion.radarDeportes || []).map((row) => {
      if (String(row.metrica || '').toLowerCase() !== 'acierto') return row
      return {
        ...row,
        Fútbol: bySport['Fútbol']?.muestra > 0 ? Math.round(bySport['Fútbol'].acierto) : row.Fútbol,
        NBA: bySport.NBA?.muestra > 0 ? Math.round(bySport.NBA.acierto) : row.NBA,
      }
    })
  }, [calibracion.radarDeportes, sportBreakdown])

  const ticketRates = useMemo(() => {
    const auds = calibracion.auditorias || []
    const calc = (key, label, color) => {
      if (auds.length === 0) return { label, pct: 0, wins: 0, total: 0, color }
      const wins = auds.filter((a) => String(a[key] || '').toLowerCase().includes('acertada')).length
      return {
        label,
        pct: Math.round((wins / auds.length) * 100),
        wins,
        total: auds.length,
        color,
      }
    }
    return [
      calc('dobleSegura', 'Doble Segura (Base)', '#00C8FF'),
      calc('combinada1', 'Combinada 1 · La Más Segura', '#22C55E'),
      calc('combinada2', 'Combinada 2 · Mejor Pago', '#F59E0B'),
      calc('sonador', 'Múltiple (0.25 U)', '#9333EA'),
    ]
  }, [calibracion.auditorias])

  const bankrollDeltaSeries = useMemo(() => {
    const serie = calibracion.evolucionBankroll || []
    return serie.map((pt, i) => ({
      fecha: pt.fecha,
      delta: i === 0 ? 0 : Number((pt.unidades - serie[i - 1].unidades).toFixed(2)),
    }))
  }, [calibracion.evolucionBankroll])

  const animAcierto = useCountUp(kpis.aciertoGlobal, 600)
  const animMuestra = useCountUp(kpis.totalMuestra, 520)
  const animUnidades = useCountUp(kpis.unidadesNetas, 620)

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {(() => {
          const CALIB_TABS = [
            { id: 'Todos', label: 'Todos', icon: LayoutGrid },
            { id: 'Fútbol', label: 'Fútbol', icon: SoccerBallIcon },
            { id: 'NBA', label: 'Basket', icon: Dribbble },
            {
              id: 'Baseball',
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
          const activeIdx = Math.max(0, CALIB_TABS.findIndex((t) => t.id === filtro))
          return (
            <div className="relative grid grid-cols-4 sm:mx-auto sm:max-w-lg">
              {CALIB_TABS.map((item) => {
                const TabIcon = item.icon
                const active = filtro === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFiltro(item.id)}
                    className={`gq-tap relative z-10 inline-flex items-center justify-center gap-1 whitespace-nowrap pb-2.5 pt-1.5 text-[12px] font-bold transition-colors sm:gap-1.5 sm:text-[13.5px] ${
                      active ? 'text-white' : 'text-slate-500 hover:text-slate-200'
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

      {/* 6 KPIs Resumen (tonos sólidos unificados con Boletos) */}
      <div key={filtro} className="gq-stagger-fast grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <div className="gq-card gq-glass-sky rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Acierto Global
            </span>
            <Target className="h-3.5 w-3.5 text-[#38BDF8]" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-black text-white">
            {animAcierto.toFixed(1)}%
          </p>
          <p className="text-[10px] text-zinc-500">Meta: ≥ 60%</p>
        </div>

        <div className="gq-card gq-glass-emerald rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Mejor Mercado
            </span>
            <Award className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-black text-emerald-400">
            {kpis.mejor ? `${kpis.mejor.acierto}%` : '—'}
          </p>
          <p className="truncate text-[10px] text-zinc-500">
            {kpis.mejor ? `${kpis.mejor.etiqueta}` : 'Sin datos'}
          </p>
        </div>

        <div className="gq-card gq-glass-amber rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Jugadas
            </span>
            <Layers className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {Math.round(animMuestra)}
          </p>
          <p className="text-[10px] text-zinc-500">
            {kpis.aciertosRound}G · {kpis.fallosRound}P ({FILTER_LABELS[filtro] || filtro})
          </p>
        </div>

        <div className="gq-card gq-glass-purple rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Crecimiento
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-purple-300" />
          </div>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              kpis.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {kpis.roiPct >= 0 ? '+' : ''}
            {kpis.roiPct.toFixed(1)}%
          </p>
          <p className="font-mono-num text-[10px] text-zinc-500">
            {calibracion.roiReal?.boletosReales > 0
              ? `ROI real ${calibracion.roiReal.yieldPct >= 0 ? '+' : ''}${calibracion.roiReal.yieldPct.toFixed(1)}% · ${calibracion.roiReal.boletosReales} bol.`
              : `Base ${kpis.uInicial.toFixed(1)} U → ${kpis.uFinal.toFixed(1)} U`}
          </p>
        </div>

        <div className="gq-card gq-glass-sky rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Unidades Netas
            </span>
            <Gauge className="h-3.5 w-3.5 text-[#38BDF8]" />
          </div>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              kpis.unidadesNetas >= 0 ? 'text-[#38BDF8]' : 'text-rose-400'
            }`}
          >
            {kpis.unidadesNetas >= 0 ? '+' : ''}
            {animUnidades.toFixed(1)} U
          </p>
          <p className="text-[10px] text-zinc-500">Beneficio acumulado</p>
        </div>

        <div className="gq-card gq-glass-emerald rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Anti-Escudo
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-emerald-300">
            {kpis.antiEscudoPct !== null ? `${Math.round(kpis.antiEscudoPct)}%` : '—'}
          </p>
          <p className="text-[10px] text-zinc-500">
            {filtro === 'Todos' ? 'Disciplina promedio' : `Disciplina ${FILTER_LABELS[filtro] || filtro}`}
          </p>
        </div>
      </div>

      {/* Fila 1: Anillo Acierto Global + Rendimiento Acumulado (U) sin cajas */}
      <div className="grid gap-8 pt-2 lg:grid-cols-2 lg:items-center">
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <PieChartIcon className="h-3.5 w-3.5 text-emerald-400" />
              Aciertos vs Fallos
            </h3>
            <span className="font-mono-num text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
              {FILTER_LABELS[filtro] || filtro}
            </span>
          </div>
          <div className="relative flex h-56 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                />
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="74%"
                  outerRadius="86%"
                  cornerRadius={999}
                  paddingAngle={4}
                  stroke="none"
                  animationDuration={850}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-4xl font-black tracking-tight text-white">
                {animAcierto.toFixed(1)}%
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                {marketData.length > 0 && marketData.every((m) => m.esReal)
                  ? 'Acierto Real'
                  : marketData.some((m) => m.esReal)
                    ? 'Real + Base'
                    : 'Base Histórica'}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-6 text-[11.5px] font-bold">
            <span className={`inline-flex items-center gap-2 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
              {kpis.aciertosRound} Aciertos
            </span>
            <span className={`inline-flex items-center gap-2 ${isLight ? 'text-rose-700' : 'text-rose-300'}`}>
              <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
              {kpis.fallosRound} Fallos
            </span>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between px-1">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <TrendingUp className="h-3.5 w-3.5 text-[#38BDF8]" />
              Rendimiento Acumulado
            </h3>
            <span className="font-mono-num text-[13px] font-black text-white">
              {kpis.uFinal.toFixed(1)} U
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={calibracion.evolucionBankroll}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gqBankrollGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.28} />
                    <stop offset="75%" stopColor="#38BDF8" stopOpacity={0.04} />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="fecha"
                  tick={{ fill: axisTickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisMutedColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={['dataMin - 2', 'dataMax + 2']}
                  tickFormatter={(v) => `${Number(v).toFixed(0)}`}
                />
                {kpis.uInicial > 0 && (
                  <ReferenceLine
                    y={kpis.uInicial}
                    stroke={axisMutedColor}
                    strokeDasharray="3 5"
                    strokeOpacity={0.45}
                  />
                )}
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  formatter={(v) => [`${Number(v).toFixed(2)} U`, 'Acumulado']}
                />
                <Area
                  type="monotone"
                  dataKey="unidades"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#gqBankrollGrad)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#7DD3FC', stroke: '#000', strokeWidth: 2 }}
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Fila 2: Desglose editorial por Boleto y Deporte (sin cajas) */}
      <div className="grid gap-8 pt-2 lg:grid-cols-2">
        <section className="space-y-3.5 px-1">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              Acierto por Boleto
            </h3>
            <span className="font-mono-num text-[10.5px] font-semibold text-zinc-500">
              {calibracion.auditorias?.length || 0} días
            </span>
          </div>
          <div className="space-y-4">
            {ticketRates.map((t) => (
              <div key={t.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-zinc-200">{t.label}</span>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-[10.5px] text-zinc-500">
                      {t.wins}/{t.total}
                    </span>
                    <span className="text-[15px] font-black text-white">{t.pct}%</span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="gq-bar-grow h-full rounded-full"
                    style={{
                      width: `${Math.max(4, t.pct)}%`,
                      backgroundColor: t.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3.5 px-1">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              Acierto por Deporte
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Real / Base
            </span>
          </div>
          <div className="space-y-4">
            {sportBreakdown.map((sp) => (
              <div key={sp.deporte} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-[12.5px] font-bold text-white">
                      {FILTER_LABELS[sp.deporte] || sp.deporte}
                    </span>
                    {sp.origen === 'real' && (
                      <span className="rounded-full bg-emerald-500/14 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-300">
                        Real
                      </span>
                    )}
                    {sp.origen === 'base' && (
                      <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-zinc-400">
                        Base
                      </span>
                    )}
                    {sp.origen === 'mixto' && (
                      <span className="rounded-full bg-sky-500/14 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sky-300">
                        Mixto
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-[10.5px] text-zinc-500">n={sp.muestra}</span>
                    <span className="text-[15px] font-black text-white">{sp.acierto}%</span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="gq-bar-grow h-full rounded-full"
                    style={{
                      width: `${Math.max(4, sp.acierto)}%`,
                      backgroundColor: sp.color,
                    }}
                  />
                </div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[10px] text-zinc-500">
              <span>
                <strong className="text-emerald-400">Real</strong> auditados del sistema
              </span>
              <span>
                <strong className="text-zinc-300">Base</strong> histórico inicial
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Fila 3: Variación por Jornada (barras limpias flotando) */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
            Variación por Jornada (U)
          </h3>
          <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Delta diario
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bankrollDeltaSeries} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
              <XAxis
                dataKey="fecha"
                tick={{ fill: axisTickColor, fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisMutedColor, fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={0} stroke={isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.14)'} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                itemStyle={chartTooltipItemStyle}
                labelStyle={chartTooltipLabelStyle}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                formatter={(v) => [`${Number(v) >= 0 ? '+' : ''}${v} U`, 'Cambio']}
              />
              <Bar dataKey="delta" radius={[6, 6, 6, 6]} maxBarSize={24} isAnimationActive={false}>
                {bankrollDeltaSeries.map((entry, i) => (
                  <Cell
                    key={`d-${i}`}
                    fill={entry.delta >= 0 ? '#22C55E' : '#F43F5E'}
                    fillOpacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Fila 4: Ranking horizontal por Mercado + Radar flotante */}
      <div className="grid gap-8 pt-2 lg:grid-cols-2">
        <section className="space-y-3.5 px-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <BarChart3 className="h-3.5 w-3.5 text-[#38BDF8]" />
              Ranking por Mercado
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-semibold text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" /> Fútbol
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" /> Basket
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" /> Baseball
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {[...marketData]
              .sort((a, b) => b.acierto - a.acierto)
              .map((m) => {
                const color = SPORT_COLORS[m.deporte] || '#38BDF8'
                return (
                  <div key={`${m.deporte}-${m.mercado}`} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate text-[12px] font-semibold text-zinc-100">
                          {m.etiqueta}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide ${
                            m.esReal
                              ? 'bg-emerald-500/14 text-emerald-300'
                              : 'bg-white/[0.08] text-zinc-400'
                          }`}
                        >
                          {m.esReal ? 'Real' : 'Base'}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-baseline gap-2 font-mono-num">
                        <span className="text-[10px] text-zinc-500">n={m.muestra}</span>
                        <span
                          className={`w-10 text-right text-[13px] font-black ${
                            m.acierto >= 60 ? 'text-white' : 'text-zinc-400'
                          }`}
                        >
                          {m.acierto}%
                        </span>
                      </div>
                    </div>
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="gq-bar-grow h-full rounded-full"
                        style={{
                          width: `${Math.max(3, m.acierto)}%`,
                          backgroundColor: color,
                          opacity: m.acierto >= 60 ? 0.92 : 0.45,
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 bottom-0 left-[60%] w-[1.5px] bg-white/30"
                        title="Meta 60%"
                      />
                    </div>
                  </div>
                )
              })}
            <p className="pt-0.5 text-[10px] text-zinc-500">
              Marca vertical blanca = meta <span className="font-mono-num text-zinc-300">60%</span> · ordenado de mayor a menor acierto.
            </p>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Fortaleza por Deporte
            </h3>
            <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              0–100
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={radarData}
                outerRadius="60%"
                cy="50%"
                margin={{ top: 14, right: 16, bottom: 8, left: 16 }}
              >
                <PolarGrid stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)'} />
                <PolarAngleAxis
                  dataKey="metrica"
                  tick={{ fill: labelFill, fontSize: 10.5, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                />
                {(filtro === 'Todos' || filtro === 'Fútbol') && (
                  <Radar
                    name="Fútbol"
                    dataKey="Fútbol"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    fill="#38BDF8"
                    fillOpacity={0.18}
                    dot={{ r: 2.5, fill: '#38BDF8' }}
                  />
                )}
                {(filtro === 'Todos' || filtro === 'NBA') && (
                  <Radar
                    name="Basket"
                    dataKey="NBA"
                    stroke="#22C55E"
                    strokeWidth={2}
                    fill="#22C55E"
                    fillOpacity={0.16}
                    dot={{ r: 2.5, fill: '#22C55E' }}
                  />
                )}
                {(filtro === 'Todos' || filtro === 'Baseball') && (
                  <Radar
                    name="Baseball"
                    dataKey="LVBP"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fill="#F59E0B"
                    fillOpacity={0.14}
                    dot={{ r: 2.5, fill: '#F59E0B' }}
                  />
                )}
                <Legend wrapperStyle={{ fontSize: '11px', color: legendColor }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>


      {/* Historial de auditorías (Obsidian limpio sin caja exterior) */}
      <section className="space-y-3 pt-2">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <div className="min-w-0">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              Historial de auditorías
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Toca una fecha para ver el detalle
            </p>
          </div>
          <span className="font-mono-num shrink-0 text-[10.5px] font-semibold text-zinc-500">
            {auditoriasFiltradas.length} {auditoriasFiltradas.length === 1 ? 'día' : 'días'}
          </span>
        </div>

        <div className="gq-stagger-fast space-y-2">
          {auditoriasFiltradas.length === 0 ? (
            <p className="rounded-2xl bg-white/[0.03] px-4 py-8 text-center text-xs text-zinc-500">
              Sin auditorías registradas para este filtro.
            </p>
          ) : (
            auditoriasFiltradas.map((a, idx) => {
              const key = `${a.fecha}-${a.deporte}-${idx}`
              const isOpen = openAuditKey === null ? idx === 0 : openAuditKey === key
              const tickets = [
                { label: 'Doble Segura', value: a.dobleSegura },
                { label: 'Combinada 1', value: a.combinada1 },
                { label: 'Combinada 2', value: a.combinada2 },
                { label: 'Múltiple', value: a.sonador },
              ]
              const statuses = tickets.map((t) => parseAuditStatus(t.value).kind)
              const wins = statuses.filter((s) => s === 'win').length
              const played = statuses.filter((s) => s === 'win' || s === 'loss').length
              const scorePct = played > 0 ? Math.round((wins / played) * 100) : null
              const scoreCls =
                scorePct === null
                  ? 'bg-white/[0.06] text-zinc-300'
                  : scorePct >= 60
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : scorePct >= 40
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-rose-500/15 text-rose-300'

              return (
                <article
                  key={key}
                  className="overflow-hidden rounded-2xl bg-white/[0.03]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenAuditKey(isOpen ? '__none__' : key)}
                    className="gq-tap flex w-full items-center justify-between gap-2.5 px-4 py-3 text-left transition hover:bg-white/[0.03]"
                    aria-expanded={isOpen}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono-num whitespace-nowrap text-[13px] font-bold text-white">
                        {formatAuditDate(a.fecha)}
                      </span>
                      <span className="truncate rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                        {a.deporte}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {played > 0 && (
                        <span className={`font-mono-num inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${scoreCls}`}>
                          {wins}/{played}
                        </span>
                      )}
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-500 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="gq-fade-up space-y-2.5 px-4 pb-3.5 pt-1">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {tickets.map((item) => (
                          <AuditTicketRow key={item.label} label={item.label} value={item.value} />
                        ))}
                      </div>

                      {a.ajuste && (
                        <div className="flex items-start gap-2.5 rounded-2xl bg-white/[0.04] px-3 py-2.5">
                          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Qué aprendió el modelo
                            </p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-zinc-200">
                              {a.ajuste}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
