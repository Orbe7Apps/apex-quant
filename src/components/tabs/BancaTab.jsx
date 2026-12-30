import React, { useState, useMemo } from 'react'
import {
  Calculator,
  PieChart,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronDown,
  Wallet,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  americanToImplied,
  americanToDecimal,
  formatMoney,
  formatPct,
} from '../../utils/format'

const PRESETS_BY_CURRENCY = {
  USD: [50, 100, 250, 500, 1000],
  Bs: [500, 1000, 2500, 5000, 10000],
}

const MIN_UNIT_PCT = 0.25
const MAX_UNIT_PCT = 5.0
const REC_UNIT_PCT = 1.0

export function BancaTab({
  bankroll = 0,
  currency = 'USD',
  onBankrollChange,
  onCurrencyChange,
  modoExposicion = 'unico',
  onModoChange,
  unitPct = REC_UNIT_PCT,
  onUnitPctChange,
}) {
  const [cuotaA, setCuotaA] = useState('-110')
  const [cuotaB, setCuotaB] = useState('-110')
  const [probReal, setProbReal] = useState('56')
  const [showHelp, setShowHelp] = useState(false)

  const hasBankroll = Number(bankroll) > 0
  const effectiveBankroll = hasBankroll ? Number(bankroll) : 0
  const safeUnitPct = Math.min(
    MAX_UNIT_PCT,
    Math.max(MIN_UNIT_PCT, Number.isFinite(Number(unitPct)) ? Number(unitPct) : REC_UNIT_PCT),
  )
  const unit = effectiveBankroll * (safeUnitPct / 100)
  const presets = PRESETS_BY_CURRENCY[currency] || PRESETS_BY_CURRENCY.USD
  const isRecommended = Math.abs(safeUnitPct - REC_UNIT_PCT) < 0.01

  const sliderProgressPct = ((safeUnitPct - MIN_UNIT_PCT) / (MAX_UNIT_PCT - MIN_UNIT_PCT)) * 100
  const recMarkerPct = ((REC_UNIT_PCT - MIN_UNIT_PCT) / (MAX_UNIT_PCT - MIN_UNIT_PCT)) * 100

  const riskMeta =
    safeUnitPct < 0.85
      ? { label: 'Conservador', color: 'text-[#38BDF8]', badge: 'bg-[#38BDF8]/15 text-[#7DD3FC]', hex: '#38BDF8' }
      : safeUnitPct <= 1.15
        ? { label: 'Recomendado', color: 'text-emerald-400', badge: 'bg-emerald-500/15 text-emerald-300', hex: '#34D399' }
        : safeUnitPct <= 2.0
          ? { label: 'Moderado', color: 'text-amber-400', badge: 'bg-amber-500/15 text-amber-300', hex: '#FBBF24' }
          : { label: 'Agresivo', color: 'text-rose-400', badge: 'bg-rose-500/15 text-rose-300', hex: '#F43F5E' }

  const rows = useMemo(() => {
    if (modoExposicion === 'unico') {
      return [
        { label: 'Doble Segura · 2 Jugadas', short: 'Doble', u: 1.5, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]', hex: '#38BDF8' },
        { label: 'Combinada 1 · La Más Segura', short: 'Comb. 1', u: 1.0, color: 'text-emerald-400', dot: 'bg-emerald-400', hex: '#34D399' },
        { label: 'Combinada 2 · Mejor Pago', short: 'Comb. 2', u: 0.5, color: 'text-amber-400', dot: 'bg-amber-400', hex: '#FBBF24' },
        { label: 'Múltiple (tope estricto)', short: 'Múltiple', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400', hex: '#C084FC' },
        { label: 'Parley SGP (alto riesgo)', short: 'SGP', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400', hex: '#F43F5E' },
      ]
    }
    return [
      { label: 'Fútbol · Doble Segura', short: 'Fútbol D.', u: 1.0, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]', hex: '#38BDF8' },
      { label: 'Fútbol · Combinada 1', short: 'Fútbol C1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400', hex: '#34D399' },
      { label: 'Fútbol · Combinada 2', short: 'Fútbol C2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400', hex: '#FBBF24' },
      { label: 'Basket · Doble Segura', short: 'Basket D.', u: 0.75, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]', hex: '#38BDF8' },
      { label: 'Basket · Combinada 1', short: 'Basket C1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400', hex: '#34D399' },
      { label: 'Basket · Combinada 2', short: 'Basket C2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400', hex: '#FBBF24' },
      { label: 'Múltiple Multi-Deporte', short: 'Múltiple', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400', hex: '#C084FC' },
      { label: 'Parley SGP (alto riesgo)', short: 'SGP', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400', hex: '#F43F5E' },
    ]
  }, [modoExposicion])

  const totalU = useMemo(() => rows.reduce((s, r) => s + r.u, 0), [rows])
  const totalRiskPct = totalU * safeUnitPct
  const totalEnJuego = totalU * unit
  const totalReserva = Math.max(0, effectiveBankroll - totalEnJuego)
  const reservaPct = Math.max(0, 100 - totalRiskPct)

  // Condensed segments for the visual bar (aggregate same-color categories cleanly in Dividida mode)
  const barSegments = useMemo(() => {
    const map = new Map()
    for (const r of rows) {
      const prev = map.get(r.hex) || { hex: r.hex, u: 0 }
      prev.u += r.u
      map.set(r.hex, prev)
    }
    return Array.from(map.values())
  }, [rows])

  const calc = useMemo(() => {
    const impA = americanToImplied(cuotaA)
    const impB = americanToImplied(cuotaB)
    const decA = americanToDecimal(cuotaA)
    const realPct = Number(probReal)

    if (!impA || !impB) return null
    const overround = impA + impB
    const vig = (overround - 1) * 100
    const fairA = (impA / overround) * 100
    const fairB = (impB / overround) * 100
    const ev =
      Number.isFinite(realPct) && decA
        ? ((realPct / 100) * decA - 1) * 100
        : null

    return {
      impA: impA * 100,
      impB: impB * 100,
      vig,
      fairA,
      fairB,
      ev,
      decA,
      isPosEV: ev !== null && ev > 0,
    }
  }, [cuotaA, cuotaB, probReal])

  const formatPreset = (val) => {
    if (currency === 'Bs') return val.toLocaleString('es-VE')
    return `$${val.toLocaleString('en-US')}`
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Cabecera + Entrada directa de Mi Banca */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <Wallet className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Mi Banca</span>
            </h2>
            <p className="mt-1 text-[12.5px] text-zinc-500">
              Escribe cuánto dinero tienes para calcular cada jugada al instante.
            </p>
          </div>

          <div className="inline-flex shrink-0 rounded-full bg-white/[0.06] p-1">
            {[
              { id: 'USD', label: 'USD' },
              { id: 'Bs', label: 'Bs' },
            ].map((cur) => {
              const active = currency === cur.id
              return (
                <button
                  key={cur.id}
                  type="button"
                  onClick={() => onCurrencyChange?.(cur.id)}
                  className={`gq-tap rounded-full px-3 py-1 text-[11px] font-bold transition-all ${
                    active ? 'bg-white text-black shadow-sm' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cur.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Input grande limpio + botón borrar */}
        <div className="space-y-1.5">
          <div className="gq-card gq-glass-sky flex items-center gap-2.5 rounded-2xl px-4 py-3">
            <span className="font-mono-num shrink-0 text-lg font-black text-[#38BDF8]">
              {currency === 'Bs' ? 'Bs' : '$'}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={hasBankroll ? String(bankroll) : ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/\s/g, '')
                if (raw === '') {
                  onBankrollChange?.(0)
                  return
                }
                let normalized = raw
                if (currency === 'Bs') {
                  // En Bs (es-VE): si hay punto(s) de miles (ej. 4.800 o 480.000) quitarlos; coma = decimal
                  if (/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(raw)) {
                    normalized = raw.replace(/\./g, '').replace(',', '.')
                  } else {
                    normalized = raw.replace(',', '.')
                  }
                } else {
                  normalized = raw.replace(/,/g, '')
                }
                const parsed = Number(normalized)
                if (Number.isFinite(parsed) && parsed >= 0) {
                  onBankrollChange?.(parsed)
                }
              }}
              placeholder={currency === 'Bs' ? '4800' : '100'}
              aria-label="Monto total de tu banca"
              className="font-mono-num min-w-0 flex-1 bg-transparent text-2xl font-black tracking-tight text-white placeholder-zinc-600 outline-none"
            />
            {hasBankroll && (
              <button
                type="button"
                onClick={() => onBankrollChange?.(0)}
                className="gq-tap flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-zinc-400 transition hover:bg-white/[0.14] hover:text-white"
                aria-label="Limpiar monto"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {hasBankroll && (
            <p className="px-1 font-mono-num text-[11px] font-semibold text-zinc-400">
              Total registrado: <span className="text-white">{formatMoney(effectiveBankroll, currency)}</span>
            </p>
          )}
        </div>

        {/* Atajos rápidos de monto */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {presets.map((val) => {
            const active = Number(bankroll) === val
            return (
              <button
                key={val}
                type="button"
                onClick={() => onBankrollChange?.(val)}
                className={`gq-tap shrink-0 rounded-full px-3 py-1.5 font-mono-num text-[11.5px] font-bold transition-all ${
                  active
                    ? 'bg-white text-black shadow-sm'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                {formatPreset(val)}
              </button>
            )
          })}
        </div>

        {/* Línea interactiva con píldora para ajustar el riesgo de la banca */}
        <div className="gq-card space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                  Riesgo por unidad (1 U)
                </p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${riskMeta.badge}`}>
                  {riskMeta.label}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-zinc-500">
                Desliza la píldora para ajustar cuánto arriesgar en cada jugada.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono-num">
              <span className={`text-lg font-black ${riskMeta.color}`}>
                {safeUnitPct.toFixed(2)}%
              </span>
              {!isRecommended && (
                <button
                  type="button"
                  onClick={() => onUnitPctChange?.(REC_UNIT_PCT)}
                  className="gq-tap rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  Recomendado 1%
                </button>
              )}
            </div>
          </div>

          <div className="relative pb-6">
            <div className="relative flex h-5 items-center">
              {/* Pista visual con relleno proporcional */}
              <div className="pointer-events-none relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${sliderProgressPct}%`,
                    background: `linear-gradient(90deg, #38BDF8 0%, ${riskMeta.hex} 100%)`,
                  }}
                />
              </div>

              {/* Marca del valor recomendado (1.0%) sobre la línea */}
              <div
                className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${recMarkerPct}%` }}
              >
                <span className="h-5 w-[2px] rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
                <span className="mt-1 whitespace-nowrap font-mono-num text-[9.5px] font-bold text-emerald-400">
                  Rec. 1.0%
                </span>
              </div>

              {/* Input range accesible con píldora deslizable */}
              <input
                type="range"
                min={MIN_UNIT_PCT}
                max={MAX_UNIT_PCT}
                step="0.05"
                value={safeUnitPct}
                onChange={(e) => onUnitPctChange?.(Number(e.target.value))}
                aria-label="Porcentaje de banca por unidad (1 U)"
                className="gq-risk-slider absolute inset-x-0 top-0 h-5 w-full"
                style={{ '--gq-thumb-color': riskMeta.hex }}
              />
            </div>

            {/* Etiquetas de extremos */}
            <div className="pointer-events-none mt-1 flex items-center justify-between font-mono-num text-[10px] font-semibold text-zinc-500">
              <span>{MIN_UNIT_PCT.toFixed(2)}%</span>
              <span>{MAX_UNIT_PCT.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Resumen rápido: 1 U · En juego hoy · En reserva */}
        <div className="gq-stagger-fast grid grid-cols-3 gap-2">
          <div className="gq-card rounded-2xl px-3 py-3 text-center">
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">
              1 U ({safeUnitPct.toFixed(2)}%)
            </p>
            <p className="font-mono-num mt-1 truncate text-[13.5px] font-black text-white sm:text-[15px]">
              {hasBankroll ? formatMoney(unit, currency) : '—'}
            </p>
          </div>
          <div className="gq-card gq-glass-sky rounded-2xl px-3 py-3 text-center">
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#7DD3FC]">En juego hoy</p>
            <p className="font-mono-num mt-1 truncate text-[13.5px] font-black text-[#38BDF8] sm:text-[15px]">
              {hasBankroll ? formatMoney(totalEnJuego, currency) : `${totalRiskPct.toFixed(2)}%`}
            </p>
          </div>
          <div className="gq-card gq-glass-emerald rounded-2xl px-3 py-3 text-center">
            <p className="flex items-center justify-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3 w-3" /> Reserva
            </p>
            <p className="font-mono-num mt-1 truncate text-[13.5px] font-black text-emerald-400 sm:text-[15px]">
              {hasBankroll ? formatMoney(totalReserva, currency) : `${reservaPct.toFixed(1)}%`}
            </p>
          </div>
        </div>
      </section>

      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        {/* Distribución por jugada con barra proporcional */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <PieChart className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>Distribución por jugada</span>
            </h2>

            <div className="inline-flex w-full rounded-full bg-white/[0.06] p-1 sm:w-fit">
              <button
                type="button"
                onClick={() => onModoChange?.('unico')}
                className={`gq-tap flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-all sm:flex-none ${
                  modoExposicion === 'unico'
                    ? 'bg-white text-black shadow-[0_4px_14px_rgba(255,255,255,0.14)]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                1 Deporte (3.35 U)
              </button>
              <button
                type="button"
                onClick={() => onModoChange?.('dividida')}
                className={`gq-tap flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-all sm:flex-none ${
                  modoExposicion === 'dividida'
                    ? 'bg-white text-black shadow-[0_4px_14px_rgba(255,255,255,0.14)]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Dividida (3.60 U)
              </button>
            </div>
          </div>

          {/* Barra visual proporcional del día */}
          <div className="space-y-1.5">
            <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-white/[0.05] p-0.5">
              {barSegments.map((seg) => (
                <div
                  key={seg.hex}
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(seg.u / totalU) * 100}%`,
                    backgroundColor: seg.hex,
                  }}
                />
              ))}
            </div>
            <p className="text-[10.5px] text-zinc-500">
              Proporción de riesgo diaria · se refleja automáticamente en <strong className="text-zinc-300">Boletos</strong>.
            </p>
          </div>

          {/* Lista por jugada */}
          <div className="space-y-1.5">
            {rows.map((r) => {
              const sharePct = Math.round((r.u / totalU) * 100)
              return (
                <div key={r.label} className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.03] px-3.5 py-3 text-xs sm:text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${r.dot}`} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-100">{r.label}</p>
                      <p className="font-mono-num text-[10px] text-zinc-500">
                        {sharePct}% del día · {(r.u * safeUnitPct).toFixed(2)}% de tu banca
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end font-mono-num">
                    <span className="text-[13px] font-black text-white">
                      {hasBankroll ? formatMoney(r.u * unit, currency) : '—'}
                    </span>
                    <span className={`text-[10.5px] font-bold ${r.color}`}>
                      {r.u.toFixed(2)} U
                    </span>
                  </div>
                </div>
              )
            })}

            <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.06] px-3.5 py-3.5 text-xs font-bold sm:text-sm">
              <div>
                <p className="text-white">Exposición Total Diaria</p>
                <p className="font-mono-num text-[10px] font-medium text-zinc-400">
                  {totalRiskPct.toFixed(2)}% en juego · {reservaPct.toFixed(2)}% protegido
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end font-mono-num">
                <span className="text-[14px] font-black text-white">
                  {hasBankroll ? formatMoney(totalEnJuego, currency) : '—'}
                </span>
                <span className="text-[11px] font-bold text-[#38BDF8]">
                  {totalU.toFixed(2)} U
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Calculadora Vig y +EV frameless */}
        <section className="min-w-0 space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              <Calculator className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>Calculadora Vig y Valor (+EV)</span>
            </h2>
            <p className="mt-1 text-[12.5px] text-zinc-500">
              Convierte cuotas americanas (+/-) a probabilidad implícita sin margen.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Lado A
              </span>
              <input
                type="text"
                value={cuotaA}
                onChange={(e) => setCuotaA(e.target.value)}
                placeholder="-110"
                className="font-mono-num mt-1.5 w-full rounded-2xl bg-white/[0.06] px-3 py-2.5 text-[15px] font-bold text-white outline-none transition focus:bg-white/[0.10]"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Lado B
              </span>
              <input
                type="text"
                value={cuotaB}
                onChange={(e) => setCuotaB(e.target.value)}
                placeholder="-110"
                className="font-mono-num mt-1.5 w-full rounded-2xl bg-white/[0.06] px-3 py-2.5 text-[15px] font-bold text-white outline-none transition focus:bg-white/[0.10]"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Prob. Real %
              </span>
              <input
                type="number"
                min="1"
                max="99"
                step="0.5"
                value={probReal}
                onChange={(e) => setProbReal(e.target.value)}
                className="font-mono-num mt-1.5 w-full rounded-2xl bg-white/[0.06] px-3 py-2.5 text-[15px] font-bold text-white outline-none transition focus:bg-white/[0.10]"
              />
            </label>
          </div>

          {calc ? (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-white/[0.04] px-2 py-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">Implícita A</p>
                  <p className="font-mono-num mt-1 text-lg font-black text-white">
                    {formatPct(calc.impA)}
                  </p>
                  <p className="font-mono-num text-[10px] text-zinc-500">
                    Dec {calc.decA?.toFixed(2)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] px-2 py-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">Vig</p>
                  <p className="font-mono-num mt-1 text-lg font-black text-amber-400">
                    {formatPct(calc.vig, 2)}
                  </p>
                  <p className="text-[10px] text-zinc-500">Comisión</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] px-2 py-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">Justa A / B</p>
                  <p className="font-mono-num mt-1.5 text-[12.5px] font-black text-[#38BDF8]">
                    {formatPct(calc.fairA)} / {formatPct(calc.fairB)}
                  </p>
                  <p className="text-[10px] text-zinc-500">Sin Vig</p>
                </div>
              </div>

              {calc.ev !== null && (
                <div
                  className={`gq-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 ${
                    calc.isPosEV ? 'gq-glass-emerald' : 'gq-glass-rose'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {calc.isPosEV ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-[13px] font-bold ${calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {calc.isPosEV ? 'Valor Esperado (+EV)' : 'Sin Valor (-EV)'}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {calc.isPosEV
                          ? 'Tu probabilidad real supera a la línea.'
                          : 'La cuota exige mayor probabilidad.'}
                      </p>
                    </div>
                  </div>
                  <span className={`font-mono-num shrink-0 text-xl font-black ${calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {calc.ev > 0 ? '+' : ''}
                    {calc.ev.toFixed(2)}%
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-2xl bg-white/[0.04] p-3.5 text-xs text-zinc-400">
              Ingresa cuotas americanas válidas (distintas de 0), por ejemplo <code className="text-[#38BDF8]">-115</code> y <code className="text-[#38BDF8]">-105</code>.
            </p>
          )}
        </section>
      </div>

      {/* Guía rápida colapsable al final para no estorbar el flujo principal */}
      <section className="space-y-3 pt-1">
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          className="gq-tap flex w-full items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.07]"
          aria-expanded={showHelp}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[#38BDF8]">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-white">
                ¿Cómo funciona Banca / +EV?
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                Guía rápida de unidades (U), reserva y valor esperado
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-semibold text-zinc-300">
            {showHelp ? 'Ocultar' : 'Ver guía'}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${showHelp ? 'rotate-180' : ''}`} />
          </span>
        </button>

        {showHelp && (
          <div className="gq-fade-up grid gap-2.5 text-[11.5px] leading-relaxed text-zinc-300 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/[0.03] p-3.5">
              <p className="font-bold text-white">1. ¿Qué es el Bankroll y 1 U?</p>
              <p className="mt-1 text-zinc-400">
                El <strong className="text-white">Bankroll</strong> es el dinero total que reservas para apostar. <strong className="text-[#7DD3FC]">1 Unidad (1 U) = 1%</strong> de ese total ({hasBankroll ? formatMoney(unit, currency) : 'depende de tu monto'}).
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.03] p-3.5">
              <p className="font-bold text-white">2. ¿1 Deporte o Dividida?</p>
              <p className="mt-1 text-zinc-400">
                Usa <strong className="text-white">1 Deporte (3.35 U)</strong> cuando solo juegas Fútbol <em>o</em> Basket. Usa <strong className="text-white">Dividida (3.60 U)</strong> cuando juegas ambos el mismo día.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.03] p-3.5">
              <p className="font-bold text-white">3. Reparto por riesgo</p>
              <p className="mt-1 text-zinc-400">
                La <strong className="text-[#7DD3FC]">Doble Segura</strong> lleva más peso porque exige mayor probabilidad. El <strong className="text-purple-300">Múltiple (0.25 U)</strong> y <strong className="text-rose-300">SGP (0.10 U)</strong> tienen tope estricto.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.03] p-3.5">
              <p className="font-bold text-white">4. Calculadora Vig y +EV</p>
              <p className="mt-1 text-zinc-400">
                Ingresa la cuota americana de tu jugada (<strong className="text-white">Lado A</strong>), la del rival (<strong className="text-white">Lado B</strong>) y tu probabilidad real. Si sale <strong className="text-emerald-300">+EV</strong>, hay valor.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
