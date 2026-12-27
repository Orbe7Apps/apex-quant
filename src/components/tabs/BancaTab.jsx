import React, { useState, useMemo } from 'react'
import { Calculator, PieChart, CheckCircle2, XCircle, HelpCircle, ChevronDown } from 'lucide-react'
import {
  americanToImplied,
  americanToDecimal,
  formatBs,
  formatPct,
} from '../../utils/format'

export function BancaTab({ bankroll, modoExposicion, onModoChange }) {
  const [cuotaA, setCuotaA] = useState('-110')
  const [cuotaB, setCuotaB] = useState('-110')
  const [probReal, setProbReal] = useState('56')
  const [showHelp, setShowHelp] = useState(false)

  const unit = bankroll * 0.01

  const rows = useMemo(() => {
    if (modoExposicion === 'unico') {
      return [
        { label: 'Doble Segura · 2 Jugadas', u: 1.5, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]' },
        { label: 'Combinada 1 · La Más Segura', u: 1.0, color: 'text-emerald-400', dot: 'bg-emerald-400' },
        { label: 'Combinada 2 · Mejor Pago', u: 0.5, color: 'text-amber-400', dot: 'bg-amber-400' },
        { label: 'Múltiple (tope estricto)', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400' },
        { label: 'Parley Combinado SGP (alto riesgo)', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400' },
      ]
    }
    return [
      { label: 'Fútbol · Doble Segura', u: 1.0, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]' },
      { label: 'Fútbol · Combinada 1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400' },
      { label: 'Fútbol · Combinada 2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400' },
      { label: 'Basket · Doble Segura', u: 0.75, color: 'text-[#38BDF8]', dot: 'bg-[#38BDF8]' },
      { label: 'Basket · Combinada 1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400' },
      { label: 'Basket · Combinada 2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400' },
      { label: 'Múltiple Multi-Deporte', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400' },
      { label: 'Parley Combinado SGP (alto riesgo)', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400' },
    ]
  }, [modoExposicion])

  const totalU = rows.reduce((s, r) => s + r.u, 0)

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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Cabecera + Guía rápida sin caja pesada */}
      <section className="space-y-3">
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
                Guía rápida de unidades (U), modos y calculadora de valor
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
                El <strong className="text-white">Bankroll</strong> es el monto total que reservas para apostar. <strong className="text-[#7DD3FC]">1 Unidad (1 U) = 1%</strong> de ese total (hoy <span className="font-mono-num font-semibold text-white">{formatBs(unit)}</span>).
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

      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        {/* Asignación de Bankroll frameless */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                <PieChart className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span>Asignación de Bankroll</span>
              </h2>
              <p className="mt-1 text-[13px] text-zinc-400">
                1 U = <span className="font-mono-num font-bold text-white">{formatBs(unit)}</span>
              </p>
            </div>

            <div className="inline-flex w-full rounded-full bg-white/[0.06] p-1 sm:w-fit">
              <button
                type="button"
                onClick={() => onModoChange('unico')}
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
                onClick={() => onModoChange('dividida')}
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

          <div className="space-y-1.5">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.03] px-3.5 py-3 text-xs sm:text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${r.dot}`} />
                  <span className="truncate font-medium text-zinc-200">{r.label}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-mono-num">
                  <span className={`text-[11.5px] font-bold ${r.color}`}>{r.u.toFixed(2)} U</span>
                  <span className="min-w-[4.5rem] text-right text-[12px] font-bold text-white sm:min-w-[5rem]">
                    {formatBs(r.u * unit)}
                  </span>
                </div>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white/[0.08] px-3.5 py-3.5 text-xs font-bold sm:text-sm">
              <span className="whitespace-nowrap text-white">Exposición Total Diaria</span>
              <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-mono-num">
                <span className="text-[12px] text-[#38BDF8]">{totalU.toFixed(2)} U</span>
                <span className="min-w-[4.5rem] text-right text-[13px] font-black text-white sm:min-w-[5rem]">
                  {formatBs(totalU * unit)}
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
                  className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 ${
                    calc.isPosEV
                      ? 'bg-emerald-500/[0.12]'
                      : 'bg-rose-500/[0.12]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {calc.isPosEV ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-bold ${
                          calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {calc.isPosEV ? 'Valor Esperado (+EV)' : 'Sin Valor (-EV)'}
                      </p>
                      <p className="text-[11px] text-zinc-300/80">
                        {calc.isPosEV
                          ? 'Tu probabilidad real supera a la línea.'
                          : 'La cuota exige mayor probabilidad.'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num shrink-0 text-xl font-black ${
                      calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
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
    </div>
  )
}
