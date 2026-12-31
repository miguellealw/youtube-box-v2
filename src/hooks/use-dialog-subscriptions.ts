"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { loadSubscriptionPage } from "@/lib/subscriptions-client"
import type { Subscription } from "@/lib/youtube"

/**
 * The "Add channels" dialog's data: loads on first open, a page at a time as the
 * list scrolls, and everything that's left once there's a search.
 */
export function useDialogSubscriptions(open: boolean, search: string) {
  const [items, setItems] = useState<Subscription[]>([])
  const [nextPageToken, setNextPageToken] = useState<string | null>(null)
  const [initialLoading, setInitialLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadingAll, setLoadingAll] = useState(false)
  // Channels that just took the place of skeletons; only these fade in.
  const [arrivedIds, setArrivedIds] = useState<ReadonlySet<string>>(new Set())
  const markArrived = (subs: Subscription[]) =>
    setArrivedIds(new Set(subs.map((s) => s.channelId)))
  const scrollRef = useRef<HTMLDivElement>(null)
  const nextTokenRef = useRef<string | null>(null)
  const loadingMoreRef = useRef(false)
  const loadingAllRef = useRef(false)
  const hasLoaded = useRef(false)

  useEffect(() => {
    if (!open || hasLoaded.current) return
    hasLoaded.current = true
    setInitialLoading(true)
    loadSubscriptionPage()
      .then(({ items, nextPageToken }) => {
        markArrived(items)
        setItems(items)
        setNextPageToken(nextPageToken)
        nextTokenRef.current = nextPageToken
      })
      .catch((err) => {
        if (err instanceof Error && err.message === "reauth_required") {
          setError("reauth_required")
        } else {
          setError("Could not load subscriptions. Please try again.")
        }
      })
      .finally(() => setInitialLoading(false))
  }, [open])

  const loadAll = useCallback(async () => {
    if (loadingAllRef.current || !nextTokenRef.current) return
    loadingAllRef.current = true
    setLoadingAll(true)
    try {
      let token: string | null = nextTokenRef.current
      while (token) {
        const { items: newItems, nextPageToken } =
          await loadSubscriptionPage(token)
        markArrived(newItems)
        setItems((prev) => [...prev, ...newItems])
        setNextPageToken(nextPageToken)
        nextTokenRef.current = nextPageToken
        token = nextPageToken
      }
    } catch {
      setError(
        "Failed to load all subscriptions. Search results may be incomplete.",
      )
    } finally {
      loadingAllRef.current = false
      setLoadingAll(false)
    }
  }, [])

  useEffect(() => {
    if (search && nextTokenRef.current && !loadingAllRef.current) {
      loadAll()
    }
  }, [search, loadAll])

  const handleScroll = useCallback(() => {
    const el = scrollRef.current
    if (
      !el ||
      loadingMoreRef.current ||
      loadingAllRef.current ||
      !nextTokenRef.current
    )
      return
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
      loadingMoreRef.current = true
      setLoadingMore(true)
      loadSubscriptionPage(nextTokenRef.current)
        .then(({ items: newItems, nextPageToken }) => {
          markArrived(newItems)
          setItems((prev) => [...prev, ...newItems])
          setNextPageToken(nextPageToken)
          nextTokenRef.current = nextPageToken
        })
        .catch(() => setError("Failed to load more. Please try again."))
        .finally(() => {
          loadingMoreRef.current = false
          setLoadingMore(false)
        })
    }
  }, [])

  return {
    items,
    nextPageToken,
    initialLoading,
    loadingMore,
    loadingAll,
    error,
    arrivedIds,
    // Rows that a search brings back, or that are already loaded when the
    // dialog reopens, didn't replace a skeleton.
    clearArrived: () => setArrivedIds(new Set()),
    scrollRef,
    handleScroll,
  }
}
