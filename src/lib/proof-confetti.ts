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

  // Duration ≈ ticks / ~60fps. Keep this snappy (~0.7–0.9s), not a long float.
  instance({
    ...base,
    particleCount: 52,
    spread: 64,
    startVelocity: 32,
    ticks: 52,
    gravity: 1.25,
    decay: 0.88,
    scalar: 0.95,
  })
  instance({
    ...base,
    particleCount: 24,
    spread: 96,
    startVelocity: 20,
    ticks: 42,
    gravity: 1.4,
    decay: 0.9,
    scalar: 0.8,
  })
}
