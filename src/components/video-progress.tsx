"use client"

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react"

/** Video ID and the fraction played, from 0 to 1 */
export type ProgressEntry = [videoId: string, fraction: number]

const ProgressContext = createContext<ReadonlyMap<string, number>>(new Map())
const SetProgressContext = createContext<
  (videoId: string, fraction: number | null) => void
>(() => {})

export function VideoProgressProvider({
  entries,
  children,
}: {
  entries: ProgressEntry[]
  children: ReactNode
}) {
  const [state, setState] = useState(() => ({ entries, map: new Map(entries) }))
  // A server refresh replaces what the player reported in the meantime.
  if (state.entries !== entries) setState({ entries, map: new Map(entries) })

  const setProgress = useCallback(
    (videoId: string, fraction: number | null) => {
      setState((prev) => {
        const map = new Map(prev.map)
        if (fraction === null) map.delete(videoId)
        else map.set(videoId, fraction)
        return { ...prev, map }
      })
    },
    [],
  )

  return (
    <SetProgressContext value={setProgress}>
      <ProgressContext value={state.map}>{children}</ProgressContext>
    </SetProgressContext>
  )
}

export const useSetProgress = () => useContext(SetProgressContext)

/** Sits along the bottom of a thumbnail; renders nothing for unstarted videos. */
export function ProgressBar({ videoId }: { videoId: string }) {
  const fraction = useContext(ProgressContext).get(videoId)
  if (fraction === undefined) return null

  return (
    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/30">
      <div
        className="h-full bg-red-600"
        style={{ width: `${fraction * 100}%` }}
      />
    </div>
  )
}
