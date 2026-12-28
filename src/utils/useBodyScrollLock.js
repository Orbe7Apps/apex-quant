import { useEffect } from 'react'

let lockCount = 0
let savedStyles = null
let touchMoveHandler = null

/**
 * Locks background document scroll while a modal or sheet is open
 * WITHOUT using `position: fixed` on body (which causes scroll-to-top jumps
 * on iOS/mobile browsers when opening a match modal or sheet).
 */
export function useBodyScrollLock(active) {
  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof document === 'undefined') return undefined

    const html = document.documentElement
    const body = document.body

    if (lockCount === 0) {
      savedStyles = {
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyOverscroll: body.style.overscrollBehavior,
      }

      html.style.overflow = 'hidden'
      html.style.overscrollBehavior = 'none'
      body.style.overflow = 'hidden'
      body.style.overscrollBehavior = 'none'

      touchMoveHandler = (e) => {
        const target = e.target
        if (!(target instanceof Element)) return
        // Allow scrolling inside marked modal/sheet scroll containers
        const scroller = target.closest('.overscroll-contain')
        if (!scroller) {
          if (e.cancelable) e.preventDefault()
          return
        }
        // Only prevent chaining when the inner container isn't actually scrollable
        if (scroller.scrollHeight <= scroller.clientHeight + 1) {
          if (e.cancelable) e.preventDefault()
        }
      }
      document.addEventListener('touchmove', touchMoveHandler, { passive: false })
    }

    lockCount += 1

    return () => {
      lockCount = Math.max(0, lockCount - 1)
      if (lockCount === 0 && savedStyles) {
        html.style.overflow = savedStyles.htmlOverflow
        html.style.overscrollBehavior = savedStyles.htmlOverscroll
        body.style.overflow = savedStyles.bodyOverflow
        body.style.overscrollBehavior = savedStyles.bodyOverscroll
        savedStyles = null
        if (touchMoveHandler) {
          document.removeEventListener('touchmove', touchMoveHandler)
          touchMoveHandler = null
        }
      }
    }
  }, [active])
}
