import React from 'react'
import { RefreshCw, Settings } from 'lucide-react'
import { Logo } from './Logo'

export function Header({
  onReload,
  onOpenSettings,
  loading,
  activeTab,
}) {
  const logoSport = activeTab === 'futbol' ? 'futbol' : activeTab === 'nba' ? 'nba' : 'default'

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#060B17]/82 pt-[calc(env(safe-area-inset-top)+0.6rem)] backdrop-blur-2xl md:pt-0">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo sport={logoSport} size={30} />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-[16px] font-bold tracking-tight text-white sm:text-[17px]">
              Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
            </h1>
            <p className="hidden truncate text-[10px] text-slate-500 sm:block">
              Inteligencia cuantitativa
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            onClick={onReload}
            disabled={loading}
            className="gq-tap inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:opacity-45 sm:h-9 sm:w-9"
            title="Recargar datos de la jornada"
            aria-label="Recargar jornada"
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
    </header>
  )
}
