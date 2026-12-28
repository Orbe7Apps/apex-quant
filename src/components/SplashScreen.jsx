import React, { useEffect, useState } from 'react'
import { Logo } from './Logo'

export function SplashScreen({ ready = false, motion = 'suave' }) {
  const [minDone, setMinDone] = useState(motion === 'reducida')
  const [phase, setPhase] = useState(() => (motion === 'reducida' ? 'done' : 'show'))

  // Garantiza que la animación inicial siempre se muestre de forma limpia en cada entrada
  useEffect(() => {
    if (phase !== 'show') return
    const id = window.setTimeout(() => setMinDone(true), 950)
    return () => window.clearTimeout(id)
  }, [phase])

  // Solo sale cuando terminó el mínimo visual Y los datos ya están listos
  useEffect(() => {
    if (phase === 'show' && minDone && ready) {
      setPhase('exit')
    }
  }, [phase, minDone, ready])

  useEffect(() => {
    if (phase !== 'exit') return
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
          {ready ? 'Listo' : 'Cargando datos en vivo'}
        </p>
      </div>

      <div className="gq-splash-track mt-7 h-[2px] w-28 overflow-hidden rounded-full">
        <div className="gq-splash-progress h-full w-full rounded-full" />
      </div>
    </div>
  )
}
