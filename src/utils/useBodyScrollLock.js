import { useEffect } from 'react'

let lockCount = 0
let savedScrollY = 0
let savedStyles = null

/**
 * Locks document/body scroll while a modal or sheet is open.
 * Reference-counted so stacked sheets restore scroll cleanly.
 */
export function useBodyScrollLock(active) {
  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof document === 'undefined') return undefined

    const html = document.documentElement
    const body = document.body

    if (lockCount === 0) {
      savedScrollY = window.scrollY || window.pageYOffset || 0
      savedStyles = {
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyOverscroll: body.style.overscrollBehavior,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyLeft: body.style.left,
        bodyRight: body.style.right,
        bodyWidth: body.style.width,
      }

      html.style.overflow = 'hidden'
      html.style.overscrollBehavior = 'none'
      body.style.overflow = 'hidden'
      body.style.overscrollBehavior = 'none'
      body.style.position = 'fixed'
      body.style.top = `-${savedScrollY}px`
      body.style.left = '0'
      body.style.right = '0'
      body.style.width = '100%'
    }

    lockCount += 1

    return () => {
      lockCount = Math.max(0, lockCount - 1)
      if (lockCount === 0 && savedStyles) {
        html.style.overflow = savedStyles.htmlOverflow
        html.style.overscrollBehavior = savedStyles.htmlOverscroll
        body.style.overflow = savedStyles.bodyOverflow
        body.style.overscrollBehavior = savedStyles.bodyOverscroll
        body.style.position = savedStyles.bodyPosition
        body.style.top = savedStyles.bodyTop
        body.style.left = savedStyles.bodyLeft
        body.style.right = savedStyles.bodyRight
        body.style.width = savedStyles.bodyWidth
        savedStyles = null
        window.scrollTo(0, savedScrollY)
      }
    }
  }, [active])
}
