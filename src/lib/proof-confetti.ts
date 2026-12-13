import type { CreateTypes, Options } from "canvas-confetti"

/** Néon palette — cyan / violet / pink (plus bright cyan for sparkle). */
const NEON_COLORS = ["#35D0FF", "#00ACE7", "#7C5CFF", "#FF5CA8"] as const

let canvas: HTMLCanvasElement | null = null
let fire: CreateTypes | null = null
let loading: Promise<CreateTypes> | null = null

function ensureCanvas(): HTMLCanvasElement {
  if (canvas && canvas.isConnected) {
    return canvas
  }

  const next = document.createElement("canvas")
  next.setAttribute("aria-hidden", "true")
  next.setAttribute("data-proof-confetti", "")
  Object.assign(next.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "80",
  })
  document.body.appendChild(next)
  canvas = next
  fire = null
  loading = null
  return next
}

async function getFire(): Promise<CreateTypes> {
  if (fire) {
    return fire
  }
  if (loading) {
    return loading
  }

  loading = import("canvas-confetti").then((mod) => {
    const confetti = mod.default
    const instance = confetti.create(ensureCanvas(), {
      resize: true,
      useWorker: true,
    })
    fire = instance
    return instance
  })

  return loading
}

function originFromAnchor(anchor: HTMLElement): Options["origin"] {
  const rect = anchor.getBoundingClientRect()
  const vw = window.innerWidth || 1
  const vh = window.innerHeight || 1
  return {
    x: (rect.left + rect.width / 2) / vw,
    // Slightly above card center so the burst reads from the proof body.
    y: (rect.top + rect.height * 0.4) / vh,
  }
}

/**
 * Short, tasteful Neon-colored burst from the proof card.
 * Canvas is full-viewport, pointer-events:none — no layout shift / clipping.
 */
export async function fireProofConfetti(
  anchor: HTMLElement | null
): Promise<void> {
  if (!anchor || typeof window === "undefined") {
    return
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return
  }

  const instance = await getFire()
  const origin = originFromAnchor(anchor)
  const base: Options = {
    origin,
    colors: [...NEON_COLORS],
    disableForReducedMotion: true,
  }

  // Speed = startVelocity + gravity. Lifetime = ticks (~60fps).
  // Prefer a fast pop that clears the card quickly — don't cut ticks so low
  // that particles vanish mid-flight.
  instance({
    ...base,
    particleCount: 55,
    spread: 70,
    startVelocity: 58,
    ticks: 75,
    gravity: 1.9,
    decay: 0.9,
    scalar: 0.95,
  })
  instance({
    ...base,
    particleCount: 28,
    spread: 110,
    startVelocity: 42,
    ticks: 65,
    gravity: 2.15,
    decay: 0.91,
    scalar: 0.8,
  })
}
