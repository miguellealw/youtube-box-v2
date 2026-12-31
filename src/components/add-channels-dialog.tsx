"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AddChannelRow, ChannelSkeleton } from "@/components/add-channel-row"
import { ReauthNotice } from "@/components/reauth-notice"
import { useDialogSubscriptions } from "@/hooks/use-dialog-subscriptions"
import { assignChannel, removeChannel } from "@/actions/channels"
import { ListPlus } from "lucide-react"
import { toast } from "sonner"
import type { Subscription } from "@/lib/youtube"

export function AddChannelsDialog({
  categoryId,
  initialAssignedIds,
  onChannelChange,
}: {
  categoryId: string
  initialAssignedIds: string[]
  onChannelChange?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [assigned, setAssigned] = useState(new Set(initialAssignedIds))
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [previousAssignedIds, setPreviousAssignedIds] =
    useState(initialAssignedIds)
  // A server refresh (e.g. an undone removal) is newer than what's held here.
  if (initialAssignedIds !== previousAssignedIds) {
    setPreviousAssignedIds(initialAssignedIds)
    setAssigned(new Set(initialAssignedIds))
  }
  const {
    items,
    nextPageToken,
    initialLoading,
    loadingMore,
    loadingAll,
    error,
    arrivedIds,
    clearArrived,
    scrollRef,
    handleScroll,
  } = useDialogSubscriptions(open, search)
  const router = useRouter()

  async function toggle(sub: Subscription) {
    if (pendingId) return
    setPendingId(sub.channelId)
    try {
      if (assigned.has(sub.channelId)) {
        const result = await removeChannel(sub.channelId, categoryId)
        if (result.success) {
          setAssigned((prev) => {
            const next = new Set(prev)
            next.delete(sub.channelId)
            return next
          })
          toast.success(`Removed ${sub.channelName}`)
          onChannelChange?.()
          router.refresh()
        }
      } else {
        const result = await assignChannel(categoryId, {
          channelId: sub.channelId,
          channelName: sub.channelName,
          channelThumbnail: sub.channelThumbnail,
          subscriberCount: sub.subscriberCount,
        })
        if (result.success) {
          setAssigned((prev) => new Set([...prev, sub.channelId]))
          toast.success(`Added ${sub.channelName}`)
          onChannelChange?.()
          router.refresh()
        }
      }
    } finally {
      setPendingId(null)
    }
  }

  const filtered = items.filter((s) =>
    s.channelName.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) clearArrived()
      }}
    >
      <DialogTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/50 hover:text-foreground"
          />
        }
      >
        <ListPlus className="h-3.5 w-3.5" />
        Add channels
      </DialogTrigger>
      <DialogContent className="flex flex-col max-h-[80vh] overflow-hidden max-sm:h-[85dvh] sm:max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add channels to category</DialogTitle>
        </DialogHeader>
        <Input
          placeholder="Search subscriptions…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            clearArrived()
          }}
        />
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto min-h-0 -mx-4 px-4"
        >
          {error &&
            (error === "reauth_required" ? (
              <ReauthNotice className="my-2" />
            ) : (
              <p className="text-sm text-destructive py-2">{error}</p>
            ))}
          <ul className="space-y-1.5 pb-2">
            {initialLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <ChannelSkeleton key={i} />
                ))
              : filtered.map((sub) => (
                  <AddChannelRow
                    key={sub.channelId}
                    subscription={sub}
                    isAdded={assigned.has(sub.channelId)}
                    isPending={pendingId === sub.channelId}
                    disabled={!!pendingId}
                    arrived={arrivedIds.has(sub.channelId)}
                    onToggle={() => toggle(sub)}
                  />
                ))}
            {(loadingMore || loadingAll) &&
              Array.from({ length: 3 }).map((_, i) => (
                <ChannelSkeleton key={`more-${i}`} />
              ))}
          </ul>
          {loadingAll && (
            <p className="text-center text-xs text-muted-foreground pb-4">
              Loading all subscriptions…
            </p>
          )}
          {!initialLoading &&
            !loadingAll &&
            !nextPageToken &&
            items.length > 0 && (
              <p className="text-center text-xs text-muted-foreground pb-4">
                All {items.length} subscriptions loaded
              </p>
            )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
