"use client"

import { useCallback, useEffect, useState } from "react"

const SUBS_LAYOUT_KEY = "youtube-box:subs-layout"
export type SubsLayout = "stacked" | "grid"

export function useSubscriptionsLayout() {
  const [layout, setLayout] = useState<SubsLayout>("stacked")

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SUBS_LAYOUT_KEY)
      if (raw === "grid" || raw === "stacked") setLayout(raw)
    } catch {
      /* ignore */
    }
  }, [])

  const setLayoutPersist = useCallback((next: SubsLayout) => {
    setLayout(next)
    try {
      localStorage.setItem(SUBS_LAYOUT_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  return [layout, setLayoutPersist] as const
}
