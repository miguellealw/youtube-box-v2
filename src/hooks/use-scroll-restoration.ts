"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { usePathname } from "next/navigation"

export function useScrollRestoration<T extends HTMLElement>() {
  const pathname = usePathname()
  const ref = useRef<T>(null)
  // Tracks whether we're in the middle of a restoration so scroll events
  // during the programmatic scroll don't overwrite the saved position with 0.
  const restoringRef = useRef(false)
  const lastPathRef = useRef<string | null>(null)
  // The path that back or forward just led to.
  const poppedPathRef = useRef<string | null>(null)

  useEffect(() => {
    const onPopState = () => {
      poppedPathRef.current = window.location.pathname
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  // A layout effect, so the old route's listener is gone before the new content can
  // clamp the scroll position. That also means there is nothing to save on the way out.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const key = `scroll:${pathname}`
    // A route's loading.tsx is showing in place of the page.
    const isLoading = () => el.querySelector("[data-route-loading]") !== null

    const save = () => {
      if (!restoringRef.current && !isLoading()) {
        sessionStorage.setItem(key, String(el.scrollTop))
      }
    }
    el.addEventListener("scroll", save, { passive: true })

    // Restore after back, forward or a reload. Following a link starts at the top.
    const followedLink =
      lastPathRef.current !== null &&
      lastPathRef.current !== pathname &&
      poppedPathRef.current !== pathname
    lastPathRef.current = pathname
    poppedPathRef.current = null
    if (followedLink) {
      sessionStorage.removeItem(key)
      el.scrollTo({ top: 0, behavior: "instant" })
    }

    const saved = sessionStorage.getItem(key)
    const target = saved ? parseInt(saved, 10) : 0

    const timers: ReturnType<typeof setTimeout>[] = []
    let rafId = 0
    let observer: MutationObserver | undefined

    const tryRestore = () => {
      // scrollTo with instant behavior works more reliably on iOS Safari
      // than direct scrollTop assignment.
      el.scrollTo({ top: target, behavior: "instant" })
      if (el.scrollTop >= target - 1) {
        restoringRef.current = false
      }
    }

    // Try at multiple points because Server Component content may stream in
    // after the first attempt, leaving scrollHeight too small to reach the
    // target. Each retry catches a later paint cycle.
    const restore = () => {
      restoringRef.current = true
      tryRestore()
      rafId = requestAnimationFrame(tryRestore)
      timers.push(
        setTimeout(tryRestore, 50),
        setTimeout(tryRestore, 150),
        setTimeout(() => {
          tryRestore()
          restoringRef.current = false
        }, 500),
      )
    }

    // Someone who starts scrolling the skeleton shouldn't be yanked away afterwards.
    const cancelWait = () => observer?.disconnect()

    if (target > 0) {
      if (isLoading()) {
        observer = new MutationObserver(() => {
          if (isLoading()) return
          cancelWait()
          restore()
        })
        observer.observe(el, { childList: true, subtree: true })
        el.addEventListener("wheel", cancelWait, { passive: true })
        el.addEventListener("touchmove", cancelWait, { passive: true })
      } else {
        restore()
      }
    }

    return () => {
      restoringRef.current = false
      el.removeEventListener("scroll", save)
      el.removeEventListener("wheel", cancelWait)
      el.removeEventListener("touchmove", cancelWait)
      cancelWait()
      cancelAnimationFrame(rafId)
      timers.forEach(clearTimeout)
    }
  }, [pathname])

  return ref
}
