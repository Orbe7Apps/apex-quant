import React, { useEffect, useRef } from 'react'
import { Filter, RefreshCw, Search, Settings, X } from 'lucide-react'
import { Logo } from './Logo'

export function Header({
  onReload,
  onOpenSettings,
  loading,
  activeTab,
  showPreFilter = false,
  soloPrepartido = false,
  onTogglePre,
  showSearch = false,
  searchOpen = false,
  searchQuery = '',
  onToggleSearch,
  onSearchChange,
  searchPlaceholder = 'Buscar equipo, ciudad o liga...',
}) {
  const inputRef = useRef(null)
  const isSearchVisible = showSearch && searchOpen

  useEffect(() => {
    if (isSearchVisible) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 120)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [isSearchVisible])

  return (
    <header className="sticky top-0 z-40 bg-[#050507]/82 pt-[calc(env(safe-area-inset-top)+0.6rem)] backdrop-blur-2xl md:pt-0">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo size={30} />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-[16px] font-bold tracking-tight text-white sm:text-[17px]">
              Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
            </h1>
            <p className="hidden truncate text-[10px] text-slate-500 sm:block">
              Inteligencia cuantitativa
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {showPreFilter && (
            <button
              type="button"
              onClick={onTogglePre}
              className={`gq-tap inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-bold transition ${
                soloPrepartido
                  ? 'bg-[#38BDF8]/18 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                  : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Solo pre-partido"
              aria-pressed={soloPrepartido}
            >
              <Filter className="h-3.5 w-3.5 shrink-0" />
              <span>Pre</span>
            </button>
          )}

          {showSearch && (
            <button
              type="button"
              onClick={onToggleSearch}
              className={`gq-tap relative inline-flex h-8 w-8 items-center justify-center rounded-full transition sm:h-9 sm:w-9 ${
                searchOpen || searchQuery.trim()
                  ? 'bg-[#38BDF8]/18 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                  : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
              title={searchOpen ? 'Cerrar búsqueda' : 'Buscar'}
              aria-label={searchOpen ? 'Cerrar búsqueda' : 'Buscar'}
              aria-expanded={isSearchVisible}
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={onReload}
            disabled={loading}
            className="gq-tap inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:opacity-45 sm:h-9 sm:w-9"
            title="Recargar datos y estado en vivo"
            aria-label="Actualizar"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              style={loading ? { color: 'var(--gq-accent-light)' } : undefined}
            />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="gq-tap hidden h-9 w-9 items-center justify-center rounded-full text-slate-300 hover:bg-white/[0.08] hover:text-white md:inline-flex"
            title="Ajustes y apariencia"
            aria-label="Abrir ajustes"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="gq-collapse" data-open={isSearchVisible ? 'true' : 'false'}>
          <div className="gq-collapse-inner">
            <div className="mx-auto max-w-4xl px-4 pb-2.5 pt-0.5 sm:px-6">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-2xl border border-white/[0.08] bg-white/[0.05] py-2 pl-10 pr-10 text-[13px] text-white placeholder-slate-500 transition focus:border-[#38BDF8]/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery) {
                      onSearchChange?.('')
                      inputRef.current?.focus()
                    } else {
                      onToggleSearch?.()
                    }
                  }}
                  aria-label={searchQuery ? 'Limpiar búsqueda' : 'Cerrar búsqueda'}
                  className="gq-tap absolute right-2.5 top-1/2 z-10 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
