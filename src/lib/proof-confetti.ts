import type { CreateTypes } from "canvas-confetti"

/** Néon palette — cyan / violet / pink. Physics stay at canvas-confetti defaults (`fire({})`). */
const NEON_COLORS = ["#35D0FF", "#00ACE7", "#7C5CFF", "#FF5CA8"] as const

let canvasEl: HTMLCanvasElement | null = null
let fire: CreateTypes | null = null
let loading: Promise<CreateTypes> | null = null

async function getFire(canvas: HTMLCanvasElement): Promise<CreateTypes> {
  if (fire && canvasEl === canvas) {
    return fire
  }

  canvasEl = canvas
  fire = null
  loading = import("canvas-confetti").then((mod) => {
    const instance = mod.default.create(canvas, {
      resize: true,
      useWorker: true,
    })
    fire = instance
    return instance
  })

  return loading
}

/**
 * Same call as the Magic UI Confetti demo: `confettiRef.current?.fire({})`.
 * The canvas fills the proof card (`absolute inset-0 size-full`), so default
 * velocity reads like that demo. Only the colors are overridden to Néon.
 */
export async function fireProofConfetti(
  canvas: HTMLCanvasElement | null
): Promise<void> {
  if (!canvas || typeof window === "undefined") {
    return
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return
  }

  const instance = await getFire(canvas)
  await instance({
    colors: [...NEON_COLORS],
    disableForReducedMotion: true,
  })
}
