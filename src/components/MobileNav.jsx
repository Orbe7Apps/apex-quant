import React, { useState, useRef, useEffect } from 'react'
import {
  Calendar,
  Dribbble,
  Sparkles,
  Plus,
  X,
  CheckCheck,
  BarChart3,
  BookOpen,
  CalendarClock,
  Settings,
  Radio,
  Ticket,
  Wallet,
} from 'lucide-react'
import { useBodyScrollLock } from '../utils/useBodyScrollLock'

const BOLETOS_IDS = ['todos-boletos', 'futbol', 'nba', 'sonador']

const PRIMARY_TABS = [
  { id: 'cartelera', label: 'Cartelera', icon: Calendar },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'boletos', label: 'Boletos', icon: Ticket, matchIds: BOLETOS_IDS },
  { id: 'resultados', label: 'Resultados', icon: CheckCheck },
]

const MORE_TABS = [
  { id: 'calibracion', label: 'Calibración', desc: 'Aciertos y métricas', icon: BarChart3, color: 'text-purple-300 bg-white/[0.05] border-white/[0.06]' },
  { id: 'banca', label: 'Banca / +EV', desc: 'Unidades y calculadora', icon: Wallet, color: 'text-emerald-300 bg-white/[0.05] border-white/[0.06]' },
  { id: 'siglas', label: 'Siglas', desc: 'Glosario rápido', icon: BookOpen, color: 'text-amber-300 bg-white/[0.05] border-white/[0.06]' },
  { id: 'agenda', label: 'Agenda', desc: 'Horarios y checklist', icon: CalendarClock, color: 'text-[#7DD3FC] bg-white/[0.05] border-white/[0.06]' },
]

export function MobileNav({ activeTab, onSelectTab, onOpenSettings, motion = 'suave', liveCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuClosing, setMenuClosing] = useState(false)
  useBodyScrollLock(menuOpen)
  const closeTimerRef = useRef(null)
  const settingsTimerRef = useRef(null)
  const isMoreActive = MORE_TABS.some((t) => t.id === activeTab)
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 220 : 410

  useEffect(() => () => {
    window.clearTimeout(closeTimerRef.current)
    window.clearTimeout(settingsTimerRef.current)
  }, [])

  const closeMenu = () => {
    if (!menuOpen || menuClosing) return
    setMenuClosing(true)
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setMenuOpen(false)
      setMenuClosing(false)
    }, closeMs)
  }

  const handleSelect = (id) => {
    onSelectTab(id)
    closeMenu()
  }

  const handleOpenSettings = () => {
    closeMenu()
    window.clearTimeout(settingsTimerRef.current)
    settingsTimerRef.current = window.setTimeout(() => onOpenSettings?.(), closeMs)
  }

  return (
    <>
      {/* Sheet deslizable desde abajo para el botón "+" / Más */}
      {menuOpen && (
        <div
          className={`fixed inset-0 z-50 flex touch-none items-end overscroll-none bg-black/68 md:hidden ${menuClosing ? 'gq-backdrop-out' : 'gq-backdrop-in'}`}
          onClick={closeMenu}
          role="dialog"
          aria-modal="true"
          aria-label="Más secciones"
        >
          <div
            className={`w-full touch-pan-y overscroll-contain rounded-t-[28px] bg-[#0A0A0D]/96 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-16px_42px_rgba(0,0,0,0.55)] ${menuClosing ? 'gq-sheet-out' : 'gq-sheet-in'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/18" />
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Más
              </span>
              <button
                type="button"
                onClick={closeMenu}
                className="gq-tap rounded-full p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                aria-label="Cerrar menú"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="gq-ios-reveal grid gap-1.5">
              <button
                type="button"
                onClick={handleOpenSettings}
                className="gq-card gq-tap flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-white"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.05] text-slate-200">
                  <Settings className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-tight text-white">Ajustes</p>
                  <p className="truncate text-[11px] text-slate-400">Tema, banca y animaciones</p>
                </div>
              </button>

              {MORE_TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelect(tab.id)}
                    className={`gq-tap flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left backdrop-blur-xl ${
                      active
                        ? 'border-[#38BDF8]/35 bg-[#00C8FF]/12 text-white'
                        : 'border-white/8 bg-white/[0.045] text-slate-200 active:scale-[0.99]'
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tab.color}`}>
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white leading-tight">{tab.label}</p>
                        {tab.id === 'live' && liveCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-rose-200">
                            <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-rose-400" />
                            {liveCount}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-slate-400">{tab.desc}</p>
                    </div>
                    {active && <span className="h-2 w-2 rounded-full bg-[#00C8FF]" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Barra inferior flotante estilo Minimal Glass iOS con indicador deslizante */}
      <nav
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        aria-label="Navegación móvil"
      >
        <div className="pointer-events-auto relative mx-auto max-w-md rounded-full border border-white/[0.12] bg-[#141417]/90 p-1.5 shadow-[0_14px_42px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-2xl">
          {(() => {
            const primaryIdx = PRIMARY_TABS.findIndex((t) =>
              t.matchIds ? t.matchIds.includes(activeTab) : t.id === activeTab,
            )
            const activeIndex = menuOpen || isMoreActive ? 4 : primaryIdx >= 0 ? primaryIdx : 0
            const isPurpleActive = !menuOpen && !isMoreActive && activeTab === 'sonador'
            return (
              <div className="relative grid grid-cols-5">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isPurpleActive
                      ? 'bg-[#7C3AED]/32 ring-1 ring-purple-400/40'
                      : 'ring-1'
                  }`}
                  style={{
                    transform: `translateX(${activeIndex * 100}%)`,
                    ...(isPurpleActive
                      ? {}
                      : {
                          backgroundColor: 'rgba(var(--gq-accent-rgb), 0.22)',
                          ['--tw-ring-color']: 'rgba(var(--gq-accent-rgb), 0.42)',
                        }),
                  }}
                />

                {PRIMARY_TABS.map((tab) => {
                  const Icon = tab.icon
                  const isTabActive =
                    !menuOpen &&
                    !isMoreActive &&
                    (tab.matchIds ? tab.matchIds.includes(activeTab) : activeTab === tab.id)
                  const isPurple = isTabActive && activeTab === 'sonador'
                  const targetId = tab.id === 'boletos' ? 'todos-boletos' : tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelect(targetId)}
                      className={`gq-tap relative z-10 flex flex-col items-center justify-center gap-1 rounded-full py-2.5 text-[10.5px] font-bold transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C8FF]/60 ${
                        isTabActive
                          ? isPurple
                            ? 'text-purple-100'
                            : 'text-[#7DD3FC]'
                          : 'text-slate-400'
                      }`}
                    >
                      <span className="relative">
                        <Icon className="h-5 w-5" />
                        {tab.id === 'live' && liveCount > 0 && (
                          <span
                            className="gq-live-dot absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-rose-400 ring-2 ring-[#080F1E]"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="leading-none">{tab.label}</span>
                    </button>
                  )
                })}

                <button
                  type="button"
                  onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
                  className={`gq-tap relative z-10 flex flex-col items-center justify-center gap-1 rounded-full py-2.5 text-[10.5px] font-bold transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C8FF]/60 ${
                    menuOpen || isMoreActive
                      ? 'text-[#7DD3FC]'
                      : 'text-slate-400'
                  }`}
                  aria-expanded={menuOpen}
                  aria-label="Abrir más opciones"
                >
                  <Plus className={`h-5 w-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuOpen ? 'rotate-45' : ''}`} />
                  <span className="leading-none">Más</span>
                </button>
              </div>
            )
          })()}
        </div>
      </nav>
    </>
  )
}
