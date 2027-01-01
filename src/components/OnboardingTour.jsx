import React, { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X, ArrowUpRight } from 'lucide-react'
import { Logo } from './Logo'

export const ONBOARDING_STORAGE_KEY = 'aq_onboarding_done_v2'

const WELCOME_TILES = [
  {
    step: 1,
    num: '01',
    title: 'Cartelera y Live',
    sub: 'Hora VET y pulsos reales',
  },
  {
    step: 2,
    num: '02',
    title: 'Partido real',
    sub: 'Momentum, stats y XI',
    accent: true,
  },
  {
    step: 6,
    num: '03',
    title: 'Boletos y Múltiple',
    sub: 'Fútbol, NBA y SGP',
  },
  {
    step: 9,
    num: '04',
    title: 'Auditoría y Banca',
    sub: 'Métricas y control 1 U',
  },
]

const TOUR_STEPS = [
  {
    id: 'bienvenida',
    tab: null,
    matchTab: null,
    isWelcome: true,
  },
  {
    id: 'cartelera',
    tab: 'cartelera',
    matchTab: null,
    title: 'Cartelera VET',
    desc: 'Buscador, filtros y cuenta regresiva bajo la hora. Toca cualquier juego para analizarlo.',
  },
  {
    id: 'match-resumen',
    tab: 'cartelera',
    matchTab: 'resumen',
    isMatchGroup: true,
    title: 'Partido · Resumen',
    desc: 'Probabilidad ESPN, momentum (toca un gol), líderes y picks del encuentro.',
  },
  {
    id: 'match-stats',
    tab: 'cartelera',
    matchTab: 'stats',
    isMatchGroup: true,
    title: 'Partido · Stats',
    desc: 'Comparativa real equipo vs equipo con filtros por ataque, control o tiro.',
  },
  {
    id: 'match-alineacion',
    tab: 'cartelera',
    matchTab: 'alineacion',
    isMatchGroup: true,
    title: 'Partido · Alineación',
    desc: 'XI Probable u Oficial con goles, asistencias y rojas. En NBA abre Bajas.',
  },
  {
    id: 'live',
    tab: 'live',
    matchTab: null,
    title: 'Apuestas Live',
    desc: 'Refresco automático cada 30 s y pulso verde sutil cuando cambia un marcador.',
  },
  {
    id: 'futbol',
    tab: 'futbol',
    matchTab: null,
    title: 'Boletos · Fútbol',
    desc: 'Principal, Conservadora y Agresiva con cuota mínima y juegos marcados como Trampa.',
  },
  {
    id: 'nba',
    tab: 'nba',
    matchTab: null,
    title: 'Boletos · NBA',
    desc: 'Análisis dinámico 30–45 min antes de cada partido con parte médico y cuotas frescas.',
  },
  {
    id: 'sonador',
    tab: 'sonador',
    matchTab: null,
    accentHex: '#A855F7',
    title: 'Múltiple y SGP',
    desc: 'Separados por deporte para no mezclar partidos de la mañana con la noche.',
    pills: ['Fútbol', 'NBA', 'Baseball (pronto)'],
  },
  {
    id: 'resultados',
    tab: 'resultados',
    matchTab: null,
    title: 'Resultados',
    desc: 'Validado con ESPN, rachas activas y tarjeta PNG compartible en 1 toque.',
  },
  {
    id: 'calibracion',
    tab: 'calibracion',
    matchTab: null,
    title: 'Calibración',
    desc: 'Acierto real por mercado, deporte, radar y evolución de bankroll.',
  },
  {
    id: 'banca',
    tab: 'banca',
    matchTab: null,
    title: 'Banca y Riesgo',
    desc: 'Ajusta la píldora de riesgo y mira al instante 1 U, reserva y cada jugada.',
    pills: ['0.25%', 'Rec. 1.0%', '5.0%'],
  },
  {
    id: 'agenda',
    tab: 'agenda',
    matchTab: null,
    title: 'Agenda VET',
    desc: 'Fútbol 7:30 AM, motor NBA dinámico cada 30 min (T-45) y auditoría 3:00 AM.',
    pills: ['7:30 AM', 'T-45 NBA', '3:00 AM'],
  },
  {
    id: 'siglas',
    tab: 'siglas',
    matchTab: null,
    title: 'Siglas y Ajustes',
    desc: 'Glosario rápido (1X, X2, DNB, 1H). En Ajustes cambias tema, color o repites esta guía.',
  },
]

const MATCH_SWITCH = [
  { step: 2, label: 'Resumen' },
  { step: 3, label: 'Stats' },
  { step: 4, label: 'Alineación' },
]

export function OnboardingTour({
  open,
  onClose,
  onSelectTab,
  onDemoMatch,
  motion = 'suave',
}) {
  const [stepIdx, setStepIdx] = useState(0)
  const [closing, setClosing] = useState(false)

  const step = TOUR_STEPS[stepIdx]
  const totalGuideSteps = TOUR_STEPS.length - 1
  const isFirst = stepIdx === 0
  const isLast = stepIdx === TOUR_STEPS.length - 1
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 180 : 280

  useEffect(() => {
    if (!open) return
    setStepIdx(0)
    setClosing(false)
  }, [open])

  useEffect(() => {
    if (!open) return
    if (step.tab) onSelectTab?.(step.tab)
    if (step.matchTab) onDemoMatch?.(true, step.matchTab)
    else onDemoMatch?.(false, null)
  }, [open, step, onSelectTab, onDemoMatch])

  const finish = () => {
    if (closing) return
    setClosing(true)
    onDemoMatch?.(false, null)
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, '1')
    } catch {
      // ignorar si localStorage no está disponible
    }
    window.setTimeout(() => {
      setClosing(false)
      onClose?.()
    }, closeMs)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight') {
        if (isLast) finish()
        else setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  const isWelcome = Boolean(step.isWelcome)
  const accent = step.accentHex || 'var(--gq-accent)'

  // ── Portada Bento interactiva ──
  if (isWelcome) {
    return (
      <div
        className={`fixed inset-0 z-[80] flex items-center justify-center bg-black/62 p-4 backdrop-blur-[4px] ${
          closing ? 'gq-backdrop-out' : 'gq-backdrop-in'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Bienvenido a Apex Quant"
      >
        <div
          className={`gq-tour-card relative w-full max-w-sm overflow-hidden rounded-[28px] p-5 ${
            closing ? 'gq-modal-out' : 'gq-modal-in'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <Logo size={34} />
              <div>
                <h2 className="gq-tour-title text-[20px] font-black leading-none tracking-tight text-white">
                  Apex <span style={{ color: 'var(--gq-accent)' }}>Quant</span>
                </h2>
                <p className="gq-tour-muted mt-1 text-[11.5px] font-medium text-zinc-400">
                  Datos reales. Sin relleno.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={finish}
              className="gq-tour-chip gq-tap inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-zinc-400 transition hover:text-white"
              aria-label="Omitir recorrido"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="gq-tour-desc mt-4 text-[12.5px] leading-relaxed text-zinc-300">
            Elige por dónde empezar o recorre la app en orden. Abriremos un partido real en vivo durante la guía.
          </p>

          {/* Cuadrícula Bento 2×2 interactiva */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {WELCOME_TILES.map((t) => (
              <button
                key={t.num}
                type="button"
                onClick={() => setStepIdx(t.step)}
                className="gq-tour-tile gq-tap group flex flex-col justify-between rounded-2xl p-3 text-left transition"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono-num text-[10px] font-bold tracking-wider"
                    style={{ color: t.accent ? '#34D399' : 'var(--gq-accent)' }}
                  >
                    {t.num}
                  </span>
                  <ArrowUpRight className="gq-tour-muted h-3.5 w-3.5 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div className="mt-3">
                  <p className="gq-tour-title text-[12.5px] font-extrabold leading-tight text-white">
                    {t.title}
                  </p>
                  <p className="gq-tour-muted mt-0.5 text-[10.5px] leading-snug text-zinc-400">
                    {t.sub}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={finish}
              className="gq-tour-muted gq-tap px-2 py-2 text-[12px] font-semibold text-zinc-400 transition hover:text-white"
            >
              Omitir
            </button>
            <button
              type="button"
              onClick={() => setStepIdx(1)}
              className="gq-tap inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[12.5px] font-extrabold text-[#04131A] shadow-sm transition hover:brightness-105 active:scale-[0.98]"
              style={{ backgroundColor: 'var(--gq-accent)' }}
            >
              Recorrer todo
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Coach Dock compacto y 100% opaco ──
  const stepNumStr = String(stepIdx).padStart(2, '0')

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex justify-center px-3 sm:px-5 ${
        step.matchTab
          ? 'pb-[max(0.7rem,env(safe-area-inset-bottom))]'
          : 'pb-[max(5.15rem,calc(env(safe-area-inset-bottom)+4.5rem))] md:pb-5'
      }`}
      role="dialog"
      aria-modal="false"
      aria-label="Guía interactiva de Apex Quant"
    >
      <div
        className={`gq-tour-card pointer-events-auto w-full max-w-md overflow-hidden rounded-[22px] px-4 pt-3 pb-3.5 ${
          closing ? 'gq-modal-out' : ''
        }`}
      >
        {/* Barra segmentada tipo story (tocable para saltar a cualquier paso) */}
        <div className="mb-3 flex items-center gap-1">
          {TOUR_STEPS.slice(1).map((s, idx) => {
            const target = idx + 1
            const done = target < stepIdx
            const active = target === stepIdx
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(target)}
                aria-label={`Paso ${target}: ${s.title}`}
                className="group flex h-2 flex-1 items-center"
              >
                <span
                  className={`gq-tour-seg block h-[2.5px] w-full rounded-full transition-all duration-200 ${
                    active || done ? '' : 'bg-white/14 group-hover:bg-white/30'
                  }`}
                  style={
                    active || done
                      ? {
                          backgroundColor: active ? accent : 'rgba(255,255,255,0.42)',
                          opacity: done ? 0.65 : 1,
                        }
                      : undefined
                  }
                />
              </button>
            )
          })}
        </div>

        {/* Cabecera minimalista: índice + título + cerrar */}
        <div className="flex items-start justify-between gap-2">
          <div key={step.id} className="gq-fade-up min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className="font-mono-num shrink-0 text-[11px] font-black tracking-wide"
                style={{ color: accent }}
              >
                {stepNumStr}
              </span>
              <h3 className="gq-tour-title truncate text-[15px] font-extrabold tracking-tight text-white">
                {step.title}
              </h3>
              <span className="gq-tour-muted shrink-0 font-mono-num text-[10px] font-semibold text-zinc-500">
                /{totalGuideSteps}
              </span>
            </div>
            <p className="gq-tour-desc mt-1 text-[12px] leading-snug text-zinc-300">
              {step.desc}
            </p>
          </div>

          <button
            type="button"
            onClick={finish}
            className="gq-tour-chip gq-tap inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-zinc-400 transition hover:text-white"
            aria-label="Cerrar guía"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Fila inferior: controles contextuales (izquierda) + navegación compacta (derecha) */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {step.isMatchGroup ? (
              <div className="gq-tour-chip inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.05] p-0.5">
                {MATCH_SWITCH.map((ms) => {
                  const active = stepIdx === ms.step
                  return (
                    <button
                      key={ms.step}
                      type="button"
                      onClick={() => setStepIdx(ms.step)}
                      className={`gq-tap whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                        active ? 'bg-white text-zinc-950 shadow-sm' : 'gq-tour-muted text-zinc-400 hover:text-white'
                      }`}
                    >
                      {ms.label}
                    </button>
                  )
                })}
              </div>
            ) : step.pills ? (
              step.pills.map((p) => (
                <span
                  key={p}
                  className={`gq-tour-chip whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                    p.startsWith('Rec.')
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                      : 'border-white/[0.08] bg-white/[0.04] text-zinc-300'
                  }`}
                >
                  {p}
                </span>
              ))
            ) : (
              <button
                type="button"
                onClick={finish}
                className="gq-tour-muted gq-tap whitespace-nowrap text-[11px] font-semibold text-zinc-500 transition hover:text-white"
              >
                Omitir guía
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              aria-label="Paso anterior"
              className="gq-tour-btn-sec gq-tap inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.10] bg-white/[0.06] text-zinc-200 transition hover:bg-white/[0.12]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLast) finish()
                else setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
              }}
              className="gq-tap inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-[11.5px] font-extrabold text-[#04131A] transition hover:brightness-105 active:scale-[0.97]"
              style={{ backgroundColor: isLast ? accent : '#FFFFFF', color: isLast ? '#04131A' : '#09090B' }}
            >
              {isLast ? 'Listo' : 'Siguiente'}
              {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
