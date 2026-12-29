import { useSyncExternalStore } from "react"

const KEY = "hide-watched"
const listeners = new Set<() => void>()
// Used when storage is blocked.
let fallback = false

function read() {
  try {
    return localStorage.getItem(KEY) === "1"
  } catch {
    return fallback
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function setHideWatched(value: boolean) {
  fallback = value
  try {
    localStorage.setItem(KEY, value ? "1" : "0")
  } catch {}
  listeners.forEach((listener) => listener())
}

/** Remembered in this browser, across categories. */
export function useHideWatched() {
  const hideWatched = useSyncExternalStore(subscribe, read, () => false)
  return [hideWatched, setHideWatched] as const
}
