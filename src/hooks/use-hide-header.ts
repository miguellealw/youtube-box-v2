import { useEffect, type RefObject } from "react"
import { usePathname } from "next/navigation"

// How far to scroll one way before the header reacts, so a resting finger doesn't flicker it.
const THRESHOLD = 8
// The header never hides this close to the top.
const HEADER_HEIGHT = 48

/**
 * Sets `data-header-hidden` on the scroll container while scrolling down, and removes it
 * on the way back up. An attribute rather than state, so scrolling doesn't re-render.
 */
export function useHideHeader(ref: RefObject<HTMLElement | null>) {
  const pathname = usePathname()

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let last = el.scrollTop
    el.removeAttribute("data-header-hidden")

    const onScroll = () => {
      // Clamped so that the bounce past either end on iOS doesn't count as scrolling.
      const top = Math.max(
        0,
        Math.min(el.scrollTop, el.scrollHeight - el.clientHeight),
      )
      if (top > HEADER_HEIGHT && Math.abs(top - last) <= THRESHOLD) return
      el.toggleAttribute(
        "data-header-hidden",
        top > HEADER_HEIGHT && top > last,
      )
      last = top
    }
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [pathname, ref])
}
