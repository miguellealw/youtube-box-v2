"use client"

import { useSyncExternalStore } from "react"
import { MeshGradient } from "@paper-design/shaders-react"

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function LandingBackground() {
  const reducedMotion = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  )

  return (
    // Fills its parent and fades into the page color at the bottom. The CSS
    // gradient shows before the shader loads, and if WebGL is unavailable.
    <div
      className="animate-in fade-in duration-[2500ms] ease-in-out pointer-events-none absolute inset-0 mask-b-from-65% bg-[radial-gradient(ellipse_at_top_left,#4a0000,#000_70%)]"
      aria-hidden
    >
      <MeshGradient
        className="size-full"
        colors={["#6E0000", "#000000", "#000000", "#4A0000", "#000000"]}
        distortion={0.45}
        swirl={0.1}
        grainMixer={0.2}
        grainOverlay={0.4}
        speed={reducedMotion ? 0 : 0.3}
        frame={1309}
      />
    </div>
  )
}
