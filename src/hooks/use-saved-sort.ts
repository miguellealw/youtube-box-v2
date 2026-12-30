import { useSyncExternalStore } from "react"

const KEY = "saved-sort"
const listeners = new Set<() => void>()
// Used when storage is blocked.
let fallback = "expiring"

export type SavedSort = "expiring" | "recent"

function read(): SavedSort {
  let value = fallback
  try {
    value = localStorage.getItem(KEY) ?? "expiring"
  } catch {}
  return value === "recent" ? "recent" : "expiring"
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function setSavedSort(value: SavedSort) {
  fallback = value
  try {
    localStorage.setItem(KEY, value)
  } catch {}
  listeners.forEach((listener) => listener())
}

/** Remembered in this browser. */
export function useSavedSort() {
  const sort = useSyncExternalStore(
    subscribe,
    read,
    (): SavedSort => "expiring",
  )
  return [sort, setSavedSort] as const
}
