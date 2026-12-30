import React, { useEffect, useState } from 'react'
import {
  Calendar,
  Radio,
  Dribbble,
  Sparkles,
  CheckCheck,
  BarChart3,
  Wallet,
  BookOpen,
  CalendarClock,
  Sliders,
  Activity,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
  Compass,
  Play,
} from 'lucide-react'
import { SoccerBallIcon } from './Icons'
import { Logo } from './Logo'

export const ONBOARDING_STORAGE_KEY = 'aq_onboarding_done_v2'

const TOUR_STEPS = [
  {
    id: 'bienvenida',
    tab: null,
    matchTab: null,
    icon: Compass,
    title: 'Bienvenido a Apex Quant',
    badge: 'Guía rápida',
    isWelcome: true,
    desc: 'En menos de 1 minuto te mostramos todas las secciones y abrimos un partido real para que veas cada dato en acción.',
    highlights: ['Cartelera', 'Partido real', 'Boletos', 'Resultados', 'Banca'],
  },
  {
    id: 'cartelera',
    tab: 'cartelera',
    matchTab: null,
    icon: Calendar,
    title: 'Cartelera (Hora VET)',
    badge: 'Inicio',
    desc: 'Todos los partidos del día con buscador, filtro En vivo / Pre-partido y cuenta regresiva debajo de la hora (se resalta cuando falta menos de 1 hora).',
  },
  {
    id: 'match-resumen',
    tab: 'cartelera',
    matchTab: 'resumen',
    icon: Play,
    title: 'Dentro del partido · Resumen',
    badge: 'Demo en vivo',
    desc: 'Abrimos un partido real: aquí ves probabilidad ESPN, marcador, línea de momentum (toca un gol para ver su detalle), líderes y picks sugeridos.',
  },
  {
    id: 'match-stats',
    tab: 'cartelera',
    matchTab: 'stats',
    icon: Activity,
    title: 'Dentro del partido · Stats',
    badge: 'Demo en vivo',
    desc: 'Comparativa equipo vs equipo en tiempo real: remates, posesión, tiros al arco (o porcentajes, rebotes y pérdidas en NBA) junto a promedios y filtros.',
  },
  {
    id: 'match-alineacion',
    tab: 'cartelera',
    matchTab: 'alineacion',
    icon: Users,
    title: 'Alineación y Bajas',
    badge: 'Demo en vivo',
    desc: 'Cancha con XI Probable u Oficial, formación e íconos de gol, asistencia y roja sobre cada jugador. En NBA muestra automáticamente las Bajas médicas.',
  },
  {
    id: 'live',
    tab: 'live',
    matchTab: null,
    icon: Radio,
    title: 'Apuestas Live',
    badge: 'Tiempo real',
    desc: 'Seguimiento automático de juegos en curso con pulso verde suave cuando cambia un marcador y señales detectadas al instante.',
  },
  {
    id: 'futbol',
    tab: 'futbol',
    matchTab: null,
    icon: SoccerBallIcon,
    title: 'Boletos · Fútbol',
    badge: 'Boletos',
    desc: 'Picks organizados en Doble Segura, Combinada 1 y Combinada 2 con pisos mínimos de cuota, más los partidos bloqueados como Trampa.',
  },
  {
    id: 'nba',
    tab: 'nba',
    matchTab: null,
    icon: Dribbble,
    title: 'Boletos · Basket (NBA)',
    badge: 'Boletos',
    desc: 'Separado en dos tandas para evitar bajas sorpresa: 6:30 PM VET (juegos tempranos) y 9:30 PM VET (Costa Oeste con parte médico tardío).',
  },
  {
    id: 'sonador',
    tab: 'sonador',
    matchTab: null,
    icon: Sparkles,
    title: 'Múltiple y SGP',
    badge: 'Alto pago',
    accentClass: 'text-purple-400',
    desc: 'Alterna entre Múltiple estándar y SGP correlacionado, ahora separados por deporte (Fútbol, NBA y futuro Baseball) para no mezclar horarios.',
  },
  {
    id: 'resultados',
    tab: 'resultados',
    matchTab: null,
    icon: CheckCheck,
    title: 'Resultados',
    badge: 'Verificación',
    desc: 'Boletos auditados contra marcadores oficiales de ESPN, rachas activas reales y botón para compartir el balance diario en PNG (Tarjeta o Story).',
  },
  {
    id: 'calibracion',
    tab: 'calibracion',
    matchTab: null,
    icon: BarChart3,
    title: 'Calibración',
    badge: 'Métricas reales',
    desc: 'Rendimiento real por mercado, deporte y radar, evolución del bankroll y auditorías con fallback de IA tras cada jornada.',
  },
  {
    id: 'banca',
    tab: 'banca',
    matchTab: null,
    icon: Wallet,
    title: 'Banca y Riesgo',
    badge: 'Gestión',
    desc: 'Ingresa tu monto (USD o Bs) y mueve la píldora de riesgo (0.25%–5% con marca Rec. 1.0%) para calcular 1 U, reserva y cuánto apostar en cada jugada.',
  },
  {
    id: 'agenda',
    tab: 'agenda',
    matchTab: null,
    icon: CalendarClock,
    title: 'Agenda',
    badge: '5 corridas VET',
    desc: 'Horarios automáticos del día: 7:30 AM (Fútbol), 6:30 PM (NBA), 9:30 PM (Costa Oeste), 10:30 PM (vigilante de bajas) y 3:00 AM (auditoría).',
  },
  {
    id: 'siglas-ajustes',
    tab: 'siglas',
    matchTab: null,
    icon: BookOpen,
    title: 'Siglas y Ajustes',
    badge: 'Personaliza',
    desc: 'En Siglas tienes el glosario (1X, X2, DNB, 1H, BTTS). En Ajustes (arriba a la derecha) cambias tema claro/oscuro, color, ligas o repites esta guía.',
    footerHint: 'Puedes volver a abrir este tutorial desde Ajustes cuando quieras.',
  },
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
  const isFirst = stepIdx === 0
  const isLast = stepIdx === TOUR_STEPS.length - 1
  const progressPct = ((stepIdx + 1) / TOUR_STEPS.length) * 100
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 200 : 320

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

  const Icon = step.icon
  const isWelcome = Boolean(step.isWelcome)
  const iconColor = step.accentClass || 'text-[#38BDF8]'

  return (
    <div
      className={`fixed inset-0 z-[80] flex justify-center p-3 sm:p-5 ${
        isWelcome
          ? 'items-center bg-black/55 backdrop-blur-[3px] pb-[max(0.85rem,env(safe-area-inset-bottom))]'
          : step.matchTab
            ? 'pointer-events-none items-end pb-[max(0.75rem,env(safe-area-inset-bottom))]'
            : 'pointer-events-none items-end pb-[max(5.2rem,calc(env(safe-area-inset-bottom)+4.5rem))] md:pb-5'
      } ${closing ? 'gq-backdrop-out' : isWelcome ? 'gq-backdrop-in' : ''}`}
      role="dialog"
      aria-modal={isWelcome ? 'true' : 'false'}
      aria-label="Guía interactiva de Apex Quant"
    >
      <div
        className={`gq-tour-card pointer-events-auto relative w-full max-w-md overflow-hidden rounded-[24px] p-3.5 sm:p-4 ${
          closing ? 'gq-modal-out' : 'gq-modal-in'
        }`}
      >
        {/* Barra superior de progreso integrada */}
        {!isWelcome && (
          <div className="gq-tour-track -mx-3.5 -mt-3.5 mb-3 h-1 overflow-hidden bg-white/[0.08] sm:-mx-4 sm:-mt-4">
            <div
              className="h-full rounded-r-full transition-all duration-300 ease-out"
              style={{
                width: `${progressPct}%`,
                backgroundColor: step.accentClass ? '#A855F7' : 'var(--gq-accent)',
              }}
            />
          </div>
        )}

        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {isWelcome ? (
              <Logo size={28} />
            ) : (
              <span className="gq-tour-chip flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.10] bg-white/[0.06]">
                <Icon className={`h-4 w-4 ${iconColor}`} />
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <span
                className={`gq-tour-chip rounded-full border border-white/[0.10] bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300 ${
                  step.matchTab ? '!border-emerald-500/35 !bg-emerald-500/15 !text-emerald-400' : ''
                }`}
              >
                {step.badge}
              </span>
              {!isWelcome && (
                <span className="gq-tour-muted font-mono-num text-[11px] font-semibold text-zinc-400">
                  {stepIdx} / {TOUR_STEPS.length - 1}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={finish}
            className="gq-tour-chip gq-tap inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.10] bg-white/[0.06] text-zinc-300 transition hover:bg-white/[0.14] hover:text-white"
            aria-label="Cerrar guía"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Contenido animado */}
        <div key={step.id} className="gq-fade-up mt-3">
          <h3 className="gq-tour-title text-[17px] font-extrabold tracking-tight text-white">
            {step.title}
          </h3>
          <p className="gq-tour-desc mt-1.5 text-[12.5px] leading-relaxed text-zinc-300">
            {step.desc}
          </p>

          {step.highlights && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {step.highlights.map((label) => (
                <span
                  key={label}
                  className="gq-tour-chip rounded-full border border-white/[0.10] bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-semibold text-zinc-200"
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          {step.footerHint && (
            <p className="gq-tour-muted mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <Sliders className="h-3 w-3 shrink-0" />
              {step.footerHint}
            </p>
          )}
        </div>

        {/* Puntos indicadores */}
        {!isWelcome && (
          <div className="mt-3.5 flex items-center justify-center gap-1">
            {TOUR_STEPS.slice(1).map((s, idx) => {
              const target = idx + 1
              const active = target === stepIdx
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIdx(target)}
                  aria-label={`Ir a ${s.title}`}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    active ? 'w-4' : 'gq-tour-dot w-1.5 bg-white/20 hover:bg-white/35'
                  }`}
                  style={
                    active
                      ? { backgroundColor: s.accentClass ? '#A855F7' : 'var(--gq-accent)' }
                      : undefined
                  }
                />
              )
            })}
          </div>
        )}

        {/* Navegación */}
        <div className="mt-4 flex items-center justify-between gap-2">
          {isFirst ? (
            <button
              type="button"
              onClick={finish}
              className="gq-tour-muted gq-tap rounded-full px-3 py-2 text-xs font-semibold text-zinc-400 transition hover:text-white"
            >
              Omitir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="gq-tour-chip gq-tap inline-flex items-center gap-1 rounded-full border border-white/[0.10] bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.12]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) finish()
              else setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
            }}
            className="gq-tap inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-sm transition hover:brightness-95 active:scale-[0.98]"
            style={
              isLast || isWelcome
                ? { backgroundColor: 'var(--gq-accent)', color: '#03131A' }
                : undefined
            }
          >
            {isWelcome ? 'Iniciar recorrido' : isLast ? 'Empezar' : 'Siguiente'}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  )
}
