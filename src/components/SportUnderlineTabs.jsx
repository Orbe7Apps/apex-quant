import React, { useLayoutEffect, useRef, useState } from 'react'

/**
 * Horizontal swipeable underline sport selector with smooth sliding indicator.
 * Matches Boletos comfortable touch size across Cartelera, Boletos, and filters.
 */
export function SportUnderlineTabs({ tabs, activeId, onChange, className = '' }) {
  const scrollRef = useRef(null)
  const btnRefs = useRef({})
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false })

  useLayoutEffect(() => {
    const update = () => {
      const btn = btnRefs.current[activeId]
      if (!btn) return
      setIndicator({
        left: btn.offsetLeft + 12,
        width: Math.max(24, btn.offsetWidth - 24),
        ready: true,
      })
    }
    update()

    const activeBtn = btnRefs.current[activeId]
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }

    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [activeId, tabs.length])

  const activeTab = tabs.find((t) => t.id === activeId)
  const isPurple = activeTab?.accent === 'purple'

  return (
    <div
      ref={scrollRef}
      className={`no-scrollbar overflow-x-auto overscroll-x-contain ${className}`}
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div className="relative flex min-w-max items-center justify-start sm:mx-auto sm:justify-center">
        {tabs.map((item) => {
          const TabIcon = item.icon
          const active = item.id === activeId
          const itemPurple = item.accent === 'purple'
          const muted = item.muted && !active
          return (
            <button
              key={item.id}
              ref={(el) => { btnRefs.current[item.id] = el }}
              type="button"
              onClick={() => onChange(item.id)}
              className={`gq-tap relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-4 pb-3 pt-1.5 text-[13.5px] font-bold transition-colors ${
                active
                  ? itemPurple
                    ? 'text-[#A855F7]'
                    : 'text-white'
                  : itemPurple
                    ? 'text-[#9333EA]/80 hover:text-[#A855F7]'
                    : muted
                      ? 'text-slate-600 hover:text-slate-400'
                      : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              <TabIcon className={`h-4 w-4 shrink-0 ${itemPurple ? 'text-[#A855F7]' : ''}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPurple ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7]' : 'bg-[#38BDF8]'
          } ${indicator.ready ? 'opacity-100' : 'opacity-0'}`}
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: `${indicator.width}px`,
          }}
        />
      </div>
    </div>
  )
}
