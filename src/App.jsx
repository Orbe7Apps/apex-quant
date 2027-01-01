import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react'
import {
  Calendar,
  Dribbble,
  Sparkles,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCheck,
  Info,
  LayoutGrid,
  Radio,
  Ticket,
  Wallet,
} from 'lucide-react'
import { SoccerBallIcon } from './components/Icons'
import { Header } from './components/Header'
import { MobileNav } from './components/MobileNav'
import { SportTicketsView } from './components/TicketSection'
import { SplashScreen } from './components/SplashScreen'
import { SportUnderlineTabs } from './components/SportUnderlineTabs'
import { OnboardingTour, ONBOARDING_STORAGE_KEY } from './components/OnboardingTour'
import { CarteleraTab } from './components/tabs/CarteleraTab'
import { DEFAULT_ENABLED_LEAGUES } from './utils/leagues'

const MatchDetailModal = lazy(() =>
  import('./components/MatchDetailModal').then((m) => ({ default: m.MatchDetailModal })),
)
const AjustesSheet = lazy(() =>
  import('./components/AjustesSheet').then((m) => ({ default: m.AjustesSheet })),
)
const ParleySonadorTab = lazy(() =>
  import('./components/tabs/ParleySonadorTab').then((m) => ({ default: m.ParleySonadorTab })),
)
const CalibracionTab = lazy(() =>
  import('./components/tabs/CalibracionTab').then((m) => ({ default: m.CalibracionTab })),
)
const ResultadosTab = lazy(() =>
  import('./components/tabs/ResultadosTab').then((m) => ({ default: m.ResultadosTab })),
)
const BancaTab = lazy(() =>
  import('./components/tabs/BancaTab').then((m) => ({ default: m.BancaTab })),
)
const SiglasTab = lazy(() =>
  import('./components/tabs/SiglasTab').then((m) => ({ default: m.SiglasTab })),
)
const AgendaTab = lazy(() =>
  import('./components/tabs/AgendaTab').then((m) => ({ default: m.AgendaTab })),
)
const LiveTab = lazy(() =>
  import('./components/tabs/LiveTab').then((m) => ({ default: m.LiveTab })),
)

const PREFS_KEY = 'gemini_quant_prefs_v1'

const DEFAULT_PREFS = {
  theme: 'dark',
  accent: 'cyan',
  numFont: 'outfit',
  motion: 'suave',
  density: 'comoda',
  showNoteMobile: true,
  bankroll: 0,
  bankrollCurrency: 'USD',
  unitPct: 1,
  modoExposicion: 'unico',
  enabledLeagues: DEFAULT_ENABLED_LEAGUES,
}

const BOLETOS_SUBTABS = [
  { id: 'todos-boletos', label: 'Todos', icon: LayoutGrid },
  { id: 'futbol', label: 'Fútbol', icon: SoccerBallIcon },
  { id: 'nba', label: 'Basket', icon: Dribbble },
  { id: 'sonador', label: 'Múltiple', icon: Sparkles, accent: 'purple' },
]
const BOLETOS_IDS = BOLETOS_SUBTABS.map((t) => t.id)

const TABS = [
  { id: 'cartelera', label: 'Cartelera (VET)', icon: Calendar },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'boletos', label: 'Boletos', icon: Ticket, matchIds: BOLETOS_IDS },
  { id: 'resultados', label: 'Resultados', icon: CheckCheck },
  { id: 'calibracion', label: 'Calibración', icon: BarChart3 },
]

const SECONDARY_TABS = [
  { id: 'banca', label: 'Banca', icon: Wallet },
  { id: 'siglas', label: 'Siglas', icon: BookOpen },
  { id: 'agenda', label: 'Agenda', icon: CalendarClock },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('cartelera')
  const [tabExiting, setTabExiting] = useState(false)
  const tabTimerRef = useRef(null)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedMatchId, setSelectedMatchId] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [tourForcedTab, setTourForcedTab] = useState(null)
  const tourOpenedMatchRef = useRef(false)
  const handleDemoMatch = useCallback(
    (shouldOpen, tabName) => {
      if (shouldOpen) {
        const list = data?.cartelera || []
        const demoMatch =
          list.find((m) => m.deporte === 'futbol' && m.estado === 'in') ||
          list.find((m) => m.deporte === 'futbol') ||
          list[0]
        if (!demoMatch) return
        setSelectedMatchId((prev) => {
          if (!prev) tourOpenedMatchRef.current = true
          return prev || demoMatch.id
        })
        setTourForcedTab(tabName || 'resumen')
      } else {
        setTourForcedTab(null)
        if (tourOpenedMatchRef.current) {
          tourOpenedMatchRef.current = false
          setSelectedMatchId(null)
        }
      }
    },
    [data],
  )
  const [liveCount, setLiveCount] = useState(0)
  const [soloPrepartido, setSoloPrepartido] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [carteleraRefreshing, setCarteleraRefreshing] = useState(false)
  const carteleraRefreshRef = useRef(null)
  const [resultadosRefreshing, setResultadosRefreshing] = useState(false)
  const resultadosRefreshRef = useRef(null)
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)
  const lastFetchAtRef = useRef(0)
  const lastUpdatedRef = useRef(null)
  const showToast = useCallback((msg) => {
    setToast(msg)
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1900)
  }, [])
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null')
      if (!raw || typeof raw !== 'object') return DEFAULT_PREFS
      const merged = { ...DEFAULT_PREFS, ...raw }
      if (merged.accent === 'rose') merged.accent = 'red'
      return merged
    } catch {
      return DEFAULT_PREFS
    }
  })

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = prefs.theme || 'dark'
    root.dataset.accent = prefs.accent
    root.dataset.numfont = prefs.numFont
    root.dataset.motion = prefs.motion
    root.dataset.density = prefs.density
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', prefs.theme === 'light' ? '#F3F6FB' : '#10141C')
    }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [prefs])

  const handlePrefsChange = useCallback((patch) => {
    setPrefs((prev) => ({ ...prev, ...patch }))
    if (patch.theme) showToast(patch.theme === 'light' ? 'Modo claro activado' : 'Modo oscuro activado')
    else if (patch.accent) showToast('Color actualizado')
    else if (patch.enabledLeagues) showToast(`${patch.enabledLeagues.length} ligas activas`)
    else if (patch.motion) showToast('Animaciones actualizadas')
  }, [showToast])

  const handleResetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS)
    showToast('Ajustes restablecidos')
  }, [showToast])

  const fetchJornada = useCallback(async (manual = false, silent = false) => {
    if (!silent) setLoading(true)
    if (!silent) setError(null)
    try {
      const res = await fetch(`./data/jornada.json?t=${Date.now()}`, {
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const prevStamp = lastUpdatedRef.current
      lastFetchAtRef.current = Date.now()
      lastUpdatedRef.current = json?.actualizadoEn || null
      setData(json)
      if (manual) showToast('Jornada actualizada')
      else if (silent && prevStamp && json?.actualizadoEn && json.actualizadoEn !== prevStamp) {
        showToast('Nueva jornada actualizada')
      }
    } catch (err) {
      if (!silent) {
        setError(`No se pudo cargar /data/jornada.json (${err.message}).`)
      }
      if (manual) showToast('Error al actualizar')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    fetchJornada()
  }, [fetchJornada])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return
      const elapsed = Date.now() - lastFetchAtRef.current
      if (elapsed >= 120000) {
        fetchJornada(false, true)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [fetchJornada])

  useEffect(() => () => {
    window.clearTimeout(tabTimerRef.current)
    window.clearTimeout(toastTimerRef.current)
  }, [])

  const handleSelectTab = useCallback((nextTab) => {
    if (nextTab === activeTab) return
    window.clearTimeout(tabTimerRef.current)
    setTabExiting(false)
    setSearchOpen(false)
    setSearchQuery('')
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    setActiveTab(nextTab)
  }, [activeTab])

  useEffect(() => {
    if (!data) return
    let alreadyDone = false
    try {
      alreadyDone = localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1'
    } catch {
      alreadyDone = false
    }
    if (alreadyDone) return
    const waitMs = prefs.motion === 'reducida' ? 280 : 1550
    const id = window.setTimeout(() => setTourOpen(true), waitMs)
    return () => window.clearTimeout(id)
  }, [data, prefs.motion])

  const trampaIds = useMemo(() => {
    const ids = new Set()
    if (!data) return ids
    data.futbol?.trampa?.forEach((t) => ids.add(t.partidoId))
    data.nba?.trampa?.forEach((t) => ids.add(t.partidoId))
    return ids
  }, [data])

  const filteredData = useMemo(() => {
    if (!data) return null
    const enabled = new Set(
      Array.isArray(prefs.enabledLeagues) ? prefs.enabledLeagues : DEFAULT_ENABLED_LEAGUES,
    )
    const keepMatch = (item) => !item?.liga || enabled.has(item.liga)
    const filterTicket = (t) => {
      if (!t) return t
      const sels = (t.selecciones || []).filter(keepMatch)
      const prod = sels.reduce((acc, s) => acc * ((Number(s.probabilidad) || 50) / 100), 1)
      return {
        ...t,
        selecciones: sels,
        probConjunta: sels.length > 0 ? Number((prod * 100).toFixed(1)) : 0,
      }
    }
    const nbaEnabled = enabled.has('NBA')
    const sonadorSels = (data.parleySonador?.selecciones || []).filter(keepMatch)
    const sportsInSon = new Set(sonadorSels.map((s) => s.deporte))
    const cintillo =
      sportsInSon.size === 1 && sportsInSon.has('Fútbol')
        ? 'FÚTBOL'
        : sportsInSon.size === 1 && sportsInSon.has('NBA')
          ? 'NBA'
          : 'COMBINADO MULTI-DEPORTE'
    return {
      ...data,
      cartelera: (data.cartelera || []).filter(keepMatch),
      futbol: data.futbol
        ? {
            ...data.futbol,
            dobleSegura: filterTicket(data.futbol.dobleSegura),
            combinada1: filterTicket(data.futbol.combinada1),
            combinada2: filterTicket(data.futbol.combinada2),
            trampa: (data.futbol.trampa || []).filter(keepMatch),
          }
        : data.futbol,
      nba: nbaEnabled
        ? data.nba
        : {
            estadoAnalisis: 'pendiente-6pm',
            mensajePendiente: 'Activá "NBA" en Ajustes → Ligas y competiciones para ver sus análisis.',
            dobleSegura: { titulo: 'Principal', unidades: 0.75, unidadesUnSoloDeporte: 1.5, probConjunta: 0, selecciones: [] },
            combinada1: { titulo: 'Conservadora · Alta Prob.', unidades: 0.5, unidadesUnSoloDeporte: 1.0, probConjunta: 0, selecciones: [] },
            combinada2: { titulo: 'Agresiva · Mejor Pago', unidades: 0.25, unidadesUnSoloDeporte: 0.5, probConjunta: 0, selecciones: [] },
            trampa: [],
          },
      parleySonador: data.parleySonador
        ? { ...data.parleySonador, cintillo, selecciones: sonadorSels }
        : data.parleySonador,
      parleySonadorCombinado: data.parleySonadorCombinado
        ? {
            ...data.parleySonadorCombinado,
            selecciones: (data.parleySonadorCombinado.selecciones || []).filter(keepMatch),
          }
        : data.parleySonadorCombinado,
    }
  }, [data, prefs.enabledLeagues])

  const pickMatchIds = useMemo(() => {
    const ids = new Set()
    if (!filteredData) return ids
    const addTicket = (t) => {
      for (const s of t?.selecciones || []) {
        if (s?.partidoId) ids.add(s.partidoId)
      }
    }
    addTicket(filteredData.futbol?.dobleSegura)
    addTicket(filteredData.futbol?.combinada1)
    addTicket(filteredData.futbol?.combinada2)
    addTicket(filteredData.nba?.dobleSegura)
    addTicket(filteredData.nba?.combinada1)
    addTicket(filteredData.nba?.combinada2)
    addTicket(filteredData.parleySonador)
    addTicket(filteredData.parleySonadorCombinado)
    return ids
  }, [filteredData])

  const trampaMatchIds = useMemo(() => {
    const ids = new Set()
    if (!filteredData) return ids
    for (const list of [filteredData.futbol?.trampa, filteredData.nba?.trampa]) {
      for (const item of list || []) {
        if (item?.partidoId) ids.add(item.partidoId)
      }
    }
    return ids
  }, [filteredData])

  const descartadoMatchIds = useMemo(() => {
    const ids = new Set()
    if (!filteredData) return ids
    for (const list of [filteredData.futbol?.descartados, filteredData.nba?.descartados]) {
      for (const item of list || []) {
        if (item?.partidoId) ids.add(item.partidoId)
      }
    }
    return ids
  }, [filteredData])

  const esperaMatchIds = useMemo(() => {
    const ids = new Set()
    if (!filteredData) return ids
    for (const list of [filteredData.futbol?.enEsperaParteMedico, filteredData.nba?.enEsperaParteMedico]) {
      for (const item of list || []) {
        if (item?.partidoId) ids.add(item.partidoId)
      }
    }
    return ids
  }, [filteredData])

  return (
    <div className="min-h-screen flex flex-col">
      <SplashScreen ready={Boolean(data) || Boolean(error)} motion={prefs.motion} />
      <Header
        onReload={() => {
          fetchJornada(true)
          if (activeTab === 'cartelera') carteleraRefreshRef.current?.()
          if (activeTab === 'resultados') resultadosRefreshRef.current?.()
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        loading={
          loading ||
          (activeTab === 'cartelera' && carteleraRefreshing) ||
          (activeTab === 'resultados' && resultadosRefreshing)
        }
        activeTab={activeTab}
        showPreFilter={activeTab === 'cartelera'}
        soloPrepartido={soloPrepartido}
        onTogglePre={() => setSoloPrepartido((v) => !v)}
        showSearch={activeTab === 'cartelera' || activeTab === 'resultados'}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          activeTab === 'resultados'
            ? 'Buscar equipo, ciudad o mercado...'
            : 'Buscar equipo, ciudad o liga...'
        }
      />

      <nav className="hidden border-b border-white/8 bg-[#060B17]/40 backdrop-blur-xl md:block">
        <div className="gq-scrollbar mx-auto flex max-w-7xl justify-center gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = tab.matchIds ? tab.matchIds.includes(activeTab) : activeTab === tab.id
            const isSonador = active && activeTab === 'sonador'
            const targetId = tab.id === 'boletos' ? 'futbol' : tab.id
            return (
              <button
                key={tab.id}
                onClick={() => handleSelectTab(targetId)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? isSonador
                      ? 'border-[#9333EA]/60 bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_0_16px_rgba(124,58,237,0.35)]'
                      : 'border-[#00C8FF]/60 bg-[#00C8FF]/15 text-[#00C8FF] shadow-[0_0_16px_rgba(0,200,255,0.18)]'
                    : 'border-transparent bg-[#0E1F33]/60 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.id === 'live' && liveCount > 0 && (
                  <span className="gq-live-dot ml-0.5 h-1.5 w-1.5 rounded-full bg-rose-400" />
                )}
              </button>
            )
          })}
          <span className="mx-1 h-5 w-px shrink-0 bg-white/10" aria-hidden="true" />
          {SECONDARY_TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11.5px] font-medium transition ${
                  active
                    ? 'border-[#00C8FF]/45 bg-[#00C8FF]/12 text-[#7DD3FC]'
                    : 'border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-3.5 pb-28 sm:px-6 sm:py-5 md:pb-6">
        {error && (
          <div className="mb-4 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {!data && loading ? (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="gq-skeleton h-7 w-32 rounded-full" />
              <div className="gq-skeleton h-8 w-44 rounded-full" />
            </div>
            {[0, 1].map((card) => (
              <div key={card} className="gq-card rounded-[22px] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="gq-skeleton h-4 w-36 rounded-full" />
                  <div className="gq-skeleton h-5 w-8 rounded-full" />
                </div>
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-3 py-1.5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="gq-skeleton h-7 w-14 shrink-0 rounded-full" />
                      <div className="space-y-1.5 flex-1">
                        <div className="gq-skeleton h-3.5 w-3/4 rounded-full" />
                        <div className="gq-skeleton h-2.5 w-1/3 rounded-full" />
                      </div>
                    </div>
                    <div className="gq-skeleton h-4 w-11 shrink-0 rounded-full" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : data ? (
          <>
            {BOLETOS_IDS.includes(activeTab) && (
              <div className="mb-5 border-b border-white/[0.08]">
                <SportUnderlineTabs
                  tabs={BOLETOS_SUBTABS}
                  activeId={activeTab}
                  onChange={handleSelectTab}
                />
              </div>
            )}

            <div key={activeTab} className={tabExiting ? 'gq-fade-out' : 'gq-tab-in'}>
              <Suspense
                fallback={
                  <div className="flex min-h-[220px] items-center justify-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-[var(--gq-accent)]" />
                  </div>
                }
              >
              {activeTab === 'cartelera' && (
                <CarteleraTab
                  cartelera={filteredData.cartelera}
                  jornada={filteredData.jornada}
                  pickMatchIds={pickMatchIds}
                  trampaMatchIds={trampaMatchIds}
                  descartadoMatchIds={descartadoMatchIds}
                  esperaMatchIds={esperaMatchIds}
                  onSelectMatch={setSelectedMatchId}
                  onLiveCountChange={setLiveCount}
                  onOpenLive={() => handleSelectTab('live')}
                  soloPrepartido={soloPrepartido}
                  onSoloPrepartidoChange={setSoloPrepartido}
                  onRefreshingChange={setCarteleraRefreshing}
                  refreshTriggerRef={carteleraRefreshRef}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                />
              )}
              {activeTab === 'live' && (
                <LiveTab
                  cartelera={filteredData.cartelera}
                  appData={filteredData}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'todos-boletos' && (
                <div className="space-y-8">
                  <SportTicketsView
                    title="Fútbol"
                    shortSport="FÚTBOL"
                    icon={<SoccerBallIcon className="h-5 w-5 text-[#38BDF8]" />}
                    data={filteredData.futbol}
                    fecha={data.fecha || data.jornada}
                    theme={prefs.theme}
                    showNoteMobile={prefs.showNoteMobile}
                    bankroll={prefs.bankroll}
                    bankrollCurrency={prefs.bankrollCurrency}
                    unitPct={Number(prefs.unitPct) || 1}
                    onSelectMatch={setSelectedMatchId}
                    onToast={showToast}
                  />
                  <SportTicketsView
                    title="Basket"
                    shortSport="NBA"
                    icon={<Dribbble className="h-5 w-5 text-amber-400" />}
                    data={filteredData.nba}
                    fecha={data.fecha || data.jornada}
                    theme={prefs.theme}
                    showNoteMobile={prefs.showNoteMobile}
                    bankroll={prefs.bankroll}
                    bankrollCurrency={prefs.bankrollCurrency}
                    unitPct={Number(prefs.unitPct) || 1}
                    onSelectMatch={setSelectedMatchId}
                    onToast={showToast}
                  />
                  <ParleySonadorTab
                    sonador={filteredData.parleySonador}
                    sonadorCombinado={filteredData.parleySonadorCombinado}
                    trampaIds={trampaIds}
                    bankroll={prefs.bankroll}
                    bankrollCurrency={prefs.bankrollCurrency}
                    unitPct={Number(prefs.unitPct) || 1}
                    onSelectMatch={setSelectedMatchId}
                  />
                </div>
              )}
              {activeTab === 'futbol' && (
                <SportTicketsView
                  title="Fútbol"
                  shortSport="FÚTBOL"
                  icon={<SoccerBallIcon className="h-5 w-5 text-[#38BDF8]" />}
                  data={filteredData.futbol}
                  fecha={data.fecha || data.jornada}
                  theme={prefs.theme}
                  showNoteMobile={prefs.showNoteMobile}
                  bankroll={prefs.bankroll}
                  bankrollCurrency={prefs.bankrollCurrency}
                  unitPct={Number(prefs.unitPct) || 1}
                  onSelectMatch={setSelectedMatchId}
                  onToast={showToast}
                />
              )}
              {activeTab === 'nba' && (
                <SportTicketsView
                  title="Basket"
                  shortSport="NBA"
                  icon={<Dribbble className="h-5 w-5 text-amber-400" />}
                  data={filteredData.nba}
                  fecha={data.fecha || data.jornada}
                  theme={prefs.theme}
                  showNoteMobile={prefs.showNoteMobile}
                  bankroll={prefs.bankroll}
                  bankrollCurrency={prefs.bankrollCurrency}
                  unitPct={Number(prefs.unitPct) || 1}
                  onSelectMatch={setSelectedMatchId}
                  onToast={showToast}
                />
              )}
              {activeTab === 'sonador' && (
                <ParleySonadorTab
                  sonador={filteredData.parleySonador}
                  sonadorCombinado={filteredData.parleySonadorCombinado}
                  trampaIds={trampaIds}
                  bankroll={prefs.bankroll}
                  bankrollCurrency={prefs.bankrollCurrency}
                  unitPct={Number(prefs.unitPct) || 1}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'resultados' && (
                <ResultadosTab
                  bankroll={prefs.bankroll}
                  bankrollCurrency={prefs.bankrollCurrency}
                  unitPct={Number(prefs.unitPct) || 1}
                  theme={prefs.theme}
                  onToast={showToast}
                  auditorias={data.calibracion?.auditorias}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                  onRefreshingChange={setResultadosRefreshing}
                  refreshTriggerRef={resultadosRefreshRef}
                />
              )}
              {activeTab === 'calibracion' && (
                <CalibracionTab calibracion={data.calibracion} theme={prefs.theme} />
              )}
              {activeTab === 'banca' && (
                <BancaTab
                  bankroll={Number(prefs.bankroll) || 0}
                  currency={prefs.bankrollCurrency || 'USD'}
                  onBankrollChange={(bankroll) => handlePrefsChange({ bankroll })}
                  onCurrencyChange={(bankrollCurrency) => handlePrefsChange({ bankrollCurrency })}
                  modoExposicion={prefs.modoExposicion || 'unico'}
                  onModoChange={(modoExposicion) => handlePrefsChange({ modoExposicion })}
                  unitPct={Number(prefs.unitPct) || 1}
                  onUnitPctChange={(unitPct) => handlePrefsChange({ unitPct })}
                />
              )}
              {activeTab === 'siglas' && <SiglasTab />}
              {activeTab === 'agenda' && <AgendaTab />}
              </Suspense>
            </div>
          </>
        ) : null}
      </main>

      <Suspense fallback={null}>
        {selectedMatchId && (
          <MatchDetailModal
            open={Boolean(selectedMatchId)}
            partidoId={selectedMatchId}
            data={data}
            motion={prefs.motion}
            forcedTab={tourForcedTab}
            onClose={() => {
              tourOpenedMatchRef.current = false
              setTourForcedTab(null)
              setSelectedMatchId(null)
            }}
          />
        )}
        {settingsOpen && (
          <AjustesSheet
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            prefs={prefs}
            onPrefsChange={handlePrefsChange}
            onResetPrefs={handleResetPrefs}
            onReplayTour={() => setTourOpen(true)}
          />
        )}
      </Suspense>

      <OnboardingTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onSelectTab={handleSelectTab}
        onDemoMatch={handleDemoMatch}
        motion={prefs.motion}
      />

      <footer className="border-t border-white/8 bg-[#060B17]/30 px-4 py-3 pb-28 text-center text-[11px] text-slate-500 md:pb-3">
        Apex Quant · Solo informativo.
      </footer>

      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setSettingsOpen(true)}
        motion={prefs.motion}
        liveCount={liveCount}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="gq-fade-up pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6"
        >
          <div className="gq-toast rounded-2xl border border-white/[0.12] bg-[#0C1017]/90 px-4 py-2.5 text-[12px] font-bold tracking-tight text-white shadow-[0_14px_34px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
