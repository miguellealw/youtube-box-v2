"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"

// Decorative loop of channels being sorted into categories.

const CARD_WIDTH = 304
const CARD_HEIGHT = 136
const CARDS_TOP = 224

const categories = [
  { emoji: "💻", name: "Tech", x: 0, y: CARDS_TOP },
  { emoji: "🍳", name: "Cooking", x: 336, y: CARDS_TOP },
  { emoji: "🎵", name: "Music", x: 0, y: CARDS_TOP + 168 },
  { emoji: "🎮", name: "Gaming", x: 336, y: CARDS_TOP + 168 },
]

// Each loop shows the next two names from every list.
const channelNames = [
  // Tech
  [
    "Linus Tech Tips",
    "Marques Brownlee",
    "Fireship",
    "Mrwhosetheboss",
    "Jeff Geerling",
    "Dave2D",
    "ShortCircuit",
    "The Verge",
    "Unbox Therapy",
    "Austin Evans",
  ],
  // Cooking
  [
    "Joshua Weissman",
    "Babish Culinary Universe",
    "Ethan Chlebowski",
    "J. Kenji López-Alt",
    "Adam Ragusea",
    "Bon Appétit",
    "Maangchi",
    "Gordon Ramsay",
    "Pro Home Cooks",
    "Tasty",
  ],
  // Music
  [
    "NPR Music",
    "COLORS",
    "KEXP",
    "Rick Beato",
    "Lofi Girl",
    "Adam Neely",
    "Boiler Room",
    "12tone",
    "Genius",
    "Polyphonic",
  ],
  // Gaming
  [
    "Game Maker's Toolkit",
    "videogamedunkey",
    "Markiplier",
    "Digital Foundry",
    "jacksepticeye",
    "Summoning Salt",
    "Ludwig",
    "IGN",
    "Dream",
    "GameSpot",
  ],
]

// The chips, in the order they get sorted. x and y are where each one starts,
// spaced so that the longest names don't overlap.
const slots = [
  { category: 0, color: "bg-sky-700", x: 150, y: 0 },
  { category: 1, color: "bg-amber-700", x: 30, y: 44 },
  { category: 2, color: "bg-violet-700", x: 400, y: 44 },
  { category: 3, color: "bg-emerald-700", x: 220, y: 88 },
  { category: 1, color: "bg-orange-800", x: 400, y: 132 },
  { category: 0, color: "bg-teal-700", x: 20, y: 132 },
  { category: 3, color: "bg-indigo-700", x: 410, y: 176 },
  { category: 2, color: "bg-rose-700", x: 160, y: 176 },
]

const STEP_MS = 1500
const HOLD_STEPS = 2
const FADE_STEP = slots.length + HOLD_STEPS + 1
const RESET_STEP = FADE_STEP + 1
const LOOP_STEPS = RESET_STEP + 1

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function LandingSortingAnimation({ className }: { className?: string }) {
  const reducedMotion = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = setInterval(
      () => setTick((current) => current + 1),
      STEP_MS,
    )
    return () => clearInterval(timer)
  }, [reducedMotion])

  const step = tick % LOOP_STEPS
  // The names change on the reset step, while the chips are hidden.
  const loop = Math.floor((tick + 1) / LOOP_STEPS)
  const channels = slots.map((slot, i) => {
    const names = channelNames[slot.category]
    const row = slots
      .slice(0, i)
      .filter((other) => other.category === slot.category).length
    return { ...slot, row, name: names[(loop * 2 + row) % names.length] }
  })

  // With reduced motion, show the sorted result and leave it there.
  const sorted = reducedMotion
    ? slots.length
    : step === RESET_STEP
      ? 0
      : Math.min(step, slots.length)
  const hidden = !reducedMotion && step >= FADE_STEP

  return (
    <div
      className={cn("relative h-[528px] w-[640px] shrink-0", className)}
      aria-hidden
    >
      {categories.map((category, i) => {
        const count = channels
          .slice(0, sorted)
          .filter((channel) => channel.category === i).length
        const receiving = sorted > 0 && channels[sorted - 1].category === i

        return (
          <div
            key={category.name}
            className={cn(
              "absolute rounded-2xl border bg-white/[0.04] px-4 py-3 backdrop-blur-xl transition-colors duration-1000 ease-in-out",
              receiving && step <= slots.length
                ? "border-white/30"
                : "border-white/10",
            )}
            style={{
              left: category.x,
              top: category.y,
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
            }}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <span>{category.emoji}</span>
              {category.name}
              <span className="ml-auto text-xs text-foreground/50 tabular-nums">
                {count}
              </span>
            </div>
          </div>
        )
      })}

      {channels.map((channel, i) => {
        const isSorted = i < sorted
        const card = categories[channel.category]
        const x = isSorted ? card.x + 12 : channel.x
        const y = isSorted ? card.y + 42 + channel.row * 42 : channel.y

        return (
          <div
            key={i}
            className={cn(
              "absolute top-0 left-0 flex h-9 items-center gap-2 rounded-full border border-white/10 bg-black/40 pr-4 pl-1.5 text-[13px] whitespace-nowrap ease-[cubic-bezier(0.65,0,0.35,1)]",
              // While hidden between loops, jump back to the start unseen.
              step === RESET_STEP
                ? "transition-none"
                : "transition-[translate,opacity] duration-[1800ms]",
              hidden && "opacity-0",
            )}
            style={{ translate: `${x}px ${y}px` }}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-[11px] font-semibold",
                channel.color,
              )}
            >
              {channel.name[0].toUpperCase()}
            </span>
            {channel.name}
          </div>
        )
      })}
    </div>
  )
}
