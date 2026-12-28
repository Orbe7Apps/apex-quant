import React, { useEffect, useState } from 'react'
import { Logo } from './Logo'

const SPLASH_KEY = 'aq_splash_shown_v2'

export function SplashScreen({ ready = false, motion = 'suave' }) {
  const [phase, setPhase] = useState(() => {
    try {
      if (motion === 'reducida') return 'done'
      return sessionStorage.getItem(SPLASH_KEY) === '1' ? 'done' : 'show'
    } catch {
      return 'show'
    }
  })

  useEffect(() => {
    if (phase !== 'show') return
    const minWait = window.setTimeout(() => {
      if (ready) {
        setPhase('exit')
      }
    }, 1050)
    return () => window.clearTimeout(minWait)
  }, [phase, ready])

  useEffect(() => {
    if (phase === 'show' && ready) {
      const id = window.setTimeout(() => setPhase('exit'), 1050)
      return () => window.clearTimeout(id)
    }
  }, [phase, ready])

  useEffect(() => {
    if (phase !== 'exit') return
    try {
      sessionStorage.setItem(SPLASH_KEY, '1')
    } catch {
      // ignorar si sessionStorage no está disponible
    }
    const id = window.setTimeout(() => setPhase('done'), 420)
    return () => window.clearTimeout(id)
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      className={`gq-splash fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 ${
        phase === 'exit' ? 'gq-splash-exit' : ''
      }`}
      aria-hidden="true"
    >
      <div className="gq-splash-logo relative flex items-center justify-center">
        <span className="gq-splash-halo pointer-events-none absolute h-24 w-24 rounded-full" />
        <Logo size={76} />
      </div>

      <div className="gq-splash-text mt-5 text-center">
        <h1 className="text-[22px] font-extrabold tracking-tight text-white">
          Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
        </h1>
        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-500">
          Modelo cuantitativo
        </p>
      </div>

      <div className="mt-7 h-[2px] w-28 overflow-hidden rounded-full bg-white/[0.08]">
        <div className="gq-splash-progress h-full w-full rounded-full" />
      </div>
    </div>
  )
}
