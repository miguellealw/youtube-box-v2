"use client"

import { useEffect, useRef, useState } from "react"
import { loadSubscriptionPage } from "@/lib/subscriptions-client"
import type { Subscription } from "@/lib/youtube"

/** YouTube pages can overlap; React keys must be unique per channel. */
function dedupeSubscriptionsByChannelId(items: Subscription[]): Subscription[] {
  const seen = new Set<string>()
  const out: Subscription[] = []
  for (const s of items) {
    if (seen.has(s.channelId)) continue
    seen.add(s.channelId)
    out.push(s)
  }
  return out
}

/**
 * The Subscriptions page's data: loads a page at a time as the sentinel scrolls
 * into view, and everything that's left once there's a search.
 */
export function useSubscriptions(search: string) {
  const [items, setItems] = useState<Subscription[]>([])
  const [nextPageToken, setNextPageToken] = useState<string | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fetchingAll, setFetchingAll] = useState(false)
  // Channels that just took the place of skeletons; only these fade in.
  const [arrivedIds, setArrivedIds] = useState<ReadonlySet<string>>(new Set())
  const sentinelRef = useRef<HTMLDivElement>(null)
  // Ref to avoid stale closure in the observer callback
  const nextTokenRef = useRef<string | null>(null)
  const loadingMoreRef = useRef(false)
  const fetchingAllRef = useRef(false)

  // Load the first page on mount
  useEffect(() => {
    loadSubscriptionPage()
      .then(({ items, nextPageToken }) => {
        setArrivedIds(new Set(items.map((s) => s.channelId)))
        setItems(dedupeSubscriptionsByChannelId(items))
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
  }, [])

  // IntersectionObserver: fires when sentinel scrolls into view
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          nextTokenRef.current &&
          !loadingMoreRef.current &&
          !fetchingAllRef.current
        ) {
          loadingMoreRef.current = true
          setLoadingMore(true)
          loadSubscriptionPage(nextTokenRef.current)
            .then(({ items: newItems, nextPageToken }) => {
              setArrivedIds(new Set(newItems.map((s) => s.channelId)))
              setItems((prev) =>
                dedupeSubscriptionsByChannelId([...prev, ...newItems]),
              )
              setNextPageToken(nextPageToken)
              nextTokenRef.current = nextPageToken
            })
            .catch(() =>
              setError("Failed to load more. Please scroll up and try again."),
            )
            .finally(() => {
              loadingMoreRef.current = false
              setLoadingMore(false)
            })
        }
      },
      { rootMargin: "200px" },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  // When user searches and there are unloaded pages, fetch all remaining pages
  useEffect(() => {
    if (!search || !nextTokenRef.current || fetchingAllRef.current) return

    let cancelled = false
    fetchingAllRef.current = true
    setFetchingAll(true)

    const fetchAll = async () => {
      let token = nextTokenRef.current
      while (token && !cancelled) {
        const page = await loadSubscriptionPage(token)
        if (cancelled) break
        setItems((prev) =>
          dedupeSubscriptionsByChannelId([...prev, ...page.items]),
        )
        token = page.nextPageToken
        nextTokenRef.current = page.nextPageToken
        setNextPageToken(page.nextPageToken)
      }
    }

    fetchAll()
      .catch(() => {
        if (!cancelled) setError("Failed to load all subscriptions for search.")
      })
      .finally(() => {
        fetchingAllRef.current = false
        setFetchingAll(false)
      })

    return () => {
      cancelled = true
    }
  }, [search])

  return {
    items,
    nextPageToken,
    initialLoading,
    loadingMore,
    fetchingAll,
    error,
    arrivedIds,
    // Rows that a search brings back didn't replace a skeleton.
    clearArrived: () => setArrivedIds(new Set()),
    sentinelRef,
  }
}
