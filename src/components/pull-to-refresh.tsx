"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const THRESHOLD = 64
const MAX_PULL = 96

/** Re-renders the page's server data when its scroll container is dragged down from the top. */
export function PullToRefresh() {
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)
  const [pull, setPull] = useState(0)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    let scroller = ref.current?.parentElement
    while (
      scroller &&
      !/auto|scroll/.test(getComputedStyle(scroller).overflowY)
    ) {
      scroller = scroller.parentElement
    }
    if (!scroller) return
    const el = scroller

    let start: { x: number; y: number } | null = null
    let distance = 0

    function onStart(e: TouchEvent) {
      const { clientX: x, clientY: y } = e.touches[0]
      start = e.touches.length === 1 && el.scrollTop <= 0 ? { x, y } : null
      distance = 0
    }

    function onMove(e: TouchEvent) {
      if (!start) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      // Sideways swipes and normal scrolling are left alone.
      if (distance === 0 && (dy <= 0 || Math.abs(dx) > dy)) {
        start = null
        return
      }
      e.preventDefault()
      distance = Math.max(0, Math.min(dy / 2, MAX_PULL))
      setPull(distance)
    }

    function onEnd(e: TouchEvent) {
      if (e.type === "touchend" && distance >= THRESHOLD) {
        startTransition(() => router.refresh())
      }
      start = null
      distance = 0
      setPull(0)
    }

    el.addEventListener("touchstart", onStart, { passive: true })
    el.addEventListener("touchmove", onMove, { passive: false })
    el.addEventListener("touchend", onEnd)
    el.addEventListener("touchcancel", onEnd)
    return () => {
      el.removeEventListener("touchstart", onStart)
      el.removeEventListener("touchmove", onMove)
      el.removeEventListener("touchend", onEnd)
      el.removeEventListener("touchcancel", onEnd)
    }
  }, [router])

  const offset = isPending ? THRESHOLD : pull

  return (
    <div
      ref={ref}
      role="status"
      className={cn(
        "pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+3.5rem)] z-20 rounded-full border bg-background p-2 shadow-md",
        offset === 0 && "invisible",
      )}
      style={{
        translate: `-50% ${offset / 2}px`,
        opacity: Math.min(offset / THRESHOLD, 1),
      }}
    >
      <Loader2
        className={cn("size-5", isPending && "animate-spin")}
        style={isPending ? undefined : { rotate: `${offset * 4}deg` }}
      />
      {isPending && <span className="sr-only">Refreshing</span>}
    </div>
  )
}
