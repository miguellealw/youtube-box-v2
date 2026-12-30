import { useEffect, useSyncExternalStore } from "react"

// Dialogs are bottom sheets below Tailwind's `sm` breakpoint.
const SHEET_QUERY = "(max-width: 639px)"

let openDialogs = 0
let stopTrackingKeyboard: (() => void) | undefined
const listeners = new Set<() => void>()

/** Publishes how much of the screen the on-screen keyboard covers, as `--keyboard-inset`. */
function trackKeyboard() {
  const viewport = window.visualViewport
  if (!viewport) return
  const root = document.documentElement
  const update = () => {
    const covered = window.innerHeight - viewport.height - viewport.offsetTop
    // Pinch zoom also shrinks the visual viewport, and small differences are browser toolbars.
    const inset = viewport.scale > 1.01 || covered < 80 ? 0 : covered
    root.style.setProperty("--keyboard-inset", `${inset}px`)
  }
  update()
  viewport.addEventListener("resize", update)
  viewport.addEventListener("scroll", update)
  return () => {
    viewport.removeEventListener("resize", update)
    viewport.removeEventListener("scroll", update)
    root.style.removeProperty("--keyboard-inset")
  }
}

/** Rendered inside every dialog popup, so it is mounted exactly while one is on screen. */
export function DialogPresence() {
  useEffect(() => {
    if (openDialogs++ === 0) stopTrackingKeyboard = trackKeyboard()
    listeners.forEach((notify) => notify())
    return () => {
      if (--openDialogs === 0) stopTrackingKeyboard?.()
      listeners.forEach((notify) => notify())
    }
  }, [])
  return null
}

function subscribe(notify: () => void) {
  const query = window.matchMedia(SHEET_QUERY)
  listeners.add(notify)
  query.addEventListener("change", notify)
  return () => {
    listeners.delete(notify)
    query.removeEventListener("change", notify)
  }
}

export function useSheetOpen() {
  return useSyncExternalStore(
    subscribe,
    () => openDialogs > 0 && window.matchMedia(SHEET_QUERY).matches,
    () => false,
  )
}
