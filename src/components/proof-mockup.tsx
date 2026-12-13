import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { fireProofConfetti } from "@/lib/proof-confetti"
import { cn } from "@/lib/utils"

type PropName = "A" | "B"

type Token =
  | { kind: "prop"; name: PropName }
  | { kind: "text"; text: string }

type LineId = "goal" | "hyp-A" | "goal-BA" | "hyp-B" | "goal-A"

type Justification =
  | { kind: "pending" }
  | { kind: "hypothesis" }
  | { kind: "rule"; text: string }
  | { kind: "reiteration"; text: string }

type ProofLine = {
  id: LineId
  depth: number
  formula: Token[]
  justification: Justification
  focused?: boolean
}

export const PROOF_STEP_COUNT = 4

const FORMULA = {
  A: [{ kind: "prop", name: "A" }] as Token[],
  B: [{ kind: "prop", name: "B" }] as Token[],
  BA: [
    { kind: "prop", name: "B" },
    { kind: "text", text: " ⇒ " },
    { kind: "prop", name: "A" },
  ] as Token[],
  ABA: [
    { kind: "prop", name: "A" },
    { kind: "text", text: " ⇒ (" },
    { kind: "prop", name: "B" },
    { kind: "text", text: " ⇒ " },
    { kind: "prop", name: "A" },
    { kind: "text", text: " )" },
  ] as Token[],
}

function buildStates(reitLabel: string): ProofLine[][] {
  return [
    [
      {
        id: "goal",
        depth: 0,
        formula: FORMULA.ABA,
        justification: { kind: "pending" },
        focused: true,
      },
    ],
    [
      {
        id: "hyp-A",
        depth: 1,
        formula: FORMULA.A,
        justification: { kind: "hypothesis" },
      },
      {
        id: "goal-BA",
        depth: 1,
        formula: FORMULA.BA,
        justification: { kind: "pending" },
        focused: true,
      },
      {
        id: "goal",
        depth: 0,
        formula: FORMULA.ABA,
        justification: { kind: "rule", text: "(1)…(2) (⇒I)" },
      },
    ],
    [
      {
        id: "hyp-A",
        depth: 1,
        formula: FORMULA.A,
        justification: { kind: "hypothesis" },
      },
      {
        id: "hyp-B",
        depth: 2,
        formula: FORMULA.B,
        justification: { kind: "hypothesis" },
      },
      {
        id: "goal-A",
        depth: 2,
        formula: FORMULA.A,
        justification: { kind: "pending" },
        focused: true,
      },
      {
        id: "goal-BA",
        depth: 1,
        formula: FORMULA.BA,
        justification: { kind: "rule", text: "(2)…(3) (⇒I)" },
      },
      {
        id: "goal",
        depth: 0,
        formula: FORMULA.ABA,
        justification: { kind: "rule", text: "(1)…(4) (⇒I)" },
      },
    ],
    [
      {
        id: "hyp-A",
        depth: 1,
        formula: FORMULA.A,
        justification: { kind: "hypothesis" },
      },
      {
        id: "hyp-B",
        depth: 2,
        formula: FORMULA.B,
        justification: { kind: "hypothesis" },
      },
      {
        id: "goal-A",
        depth: 2,
        formula: FORMULA.A,
        justification: { kind: "reiteration", text: reitLabel },
      },
      {
        id: "goal-BA",
        depth: 1,
        formula: FORMULA.BA,
        justification: { kind: "rule", text: "(2)…(3) (⇒I)" },
      },
      {
        id: "goal",
        depth: 0,
        formula: FORMULA.ABA,
        justification: { kind: "rule", text: "(1)…(4) (⇒I)" },
      },
    ],
  ]
}

const ROW_HEIGHT = 52
const NUM_WIDTH = 44
const SCOPE_STEP = 22
const EASING = "cubic-bezier(0.16, 1, 0.3, 1)"
/** Even travel for open-space FLIP so the continuing conclusion does not look like a jump. */
const OPEN_EASING = "cubic-bezier(0.4, 0.0, 0.2, 1)"
const OPEN_MS = 520
const ENTER_MS = 440
const STAGGER_MS = 130
const LINE_STAGGER_MS = 90
const HOLD_MS = 1800
const COMPLETE_HOLD_MS = 2600

export const PROOF_ANIM_TOTAL_MS =
  OPEN_MS + STAGGER_MS + ENTER_MS + LINE_STAGGER_MS * 2

type ScopeRange = {
  key: string
  depth: number
  from: number
  to: number
  height: number
  top: number
}

function computeScopes(lines: ProofLine[]): ScopeRange[] {
  const scopes: ScopeRange[] = []
  const maxDepth = Math.max(0, ...lines.map((line) => line.depth))

  for (let depth = 1; depth <= maxDepth; depth += 1) {
    let start: number | null = null
    lines.forEach((line, index) => {
      if (line.depth >= depth) {
        if (start === null) {
          start = index
        }
      } else if (start !== null) {
        const from = start
        const to = index - 1
        scopes.push({
          key: `scope-${depth}`,
          depth,
          from,
          to,
          top: from * ROW_HEIGHT + 8,
          height: (to - from + 1) * ROW_HEIGHT - 6,
        })
        start = null
      }
    })
    if (start !== null) {
      const from = start
      const to = lines.length - 1
      scopes.push({
        key: `scope-${depth}`,
        depth,
        from,
        to,
        top: from * ROW_HEIGHT + 8,
        height: (to - from + 1) * ROW_HEIGHT - 6,
      })
    }
  }

  return scopes
}

function FormulaTokens({
  tokens,
  hoveredProp,
  onHover,
}: {
  tokens: Token[]
  hoveredProp: PropName | null
  onHover: (name: PropName | null) => void
}) {
  return (
    <>
      {tokens.map((token, idx) =>
        token.kind === "prop" ? (
          <button
            key={`${token.name}-${idx}`}
            type="button"
            onMouseEnter={() => onHover(token.name)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(token.name)}
            onBlur={() => onHover(null)}
            className={cn(
              "cursor-default rounded-sm px-0.5 transition-colors focus-neon",
              hoveredProp === token.name
                ? "bg-primary/25 text-[#35d0ff]"
                : "text-[#f2f6ff]"
            )}
          >
            {token.name}
          </button>
        ) : (
          <span key={`t-${idx}`}>{token.text}</span>
        )
      )}
    </>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  return reduced
}

function formatJustification(
  justification: Justification,
  labels: { hypothesis: string; pending: string }
) {
  switch (justification.kind) {
    case "pending":
      return labels.pending
    case "hypothesis":
      return labels.hypothesis
    case "rule":
    case "reiteration":
      return justification.text
  }
}

export function ProofMockup({
  className,
  labels,
  stepLabel,
  onStepChange,
  forcedState,
}: {
  className?: string
  labels: {
    hypothesis: string
    reference: string
    pending: string
    proveThat: string
    reiteration: string
  }
  stepLabel: (step: number, total: number) => string
  onStepChange?: (step: number, total: number) => void
  /** 1-based state index; freezes animation when set (for screenshots). */
  forcedState?: number
}) {
  const states = useMemo(
    () => buildStates(labels.reiteration),
    [labels.reiteration]
  )
  const [step, setStep] = useState(() => {
    if (forcedState && forcedState >= 1 && forcedState <= PROOF_STEP_COUNT) {
      return forcedState
    }
    return 1
  })
  const [paused, setPaused] = useState(false)
  const [hoveredProp, setHoveredProp] = useState<PropName | null>(null)
  // Hold-timer latch only — avoid setState(true) mid-layout so React does not
  // re-render and clobber FLIP / WAAPI inline styles before first paint.
  const [holdGate, setHoldGate] = useState(0)
  const reducedMotion = usePrefersReducedMotion()

  const rootRef = useRef<HTMLDivElement>(null)
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef(new Map<LineId, HTMLDivElement>())
  const contentRefs = useRef(new Map<LineId, HTMLDivElement>())
  const scopeRefs = useRef(new Map<string, HTMLDivElement>())
  const prevRects = useRef(new Map<LineId, DOMRect>())
  const prevIds = useRef<Set<LineId>>(new Set())
  const prevScopeHeights = useRef(new Map<string, number>())
  const prevScopeKeys = useRef<Set<string>>(new Set())
  /** Viewport top of the stage wrapper — used so FLIP deltas include flex re-centering. */
  const prevStageTop = useRef(0)
  const firstPaint = useRef(true)
  const runningAnims = useRef<Animation[]>([])
  const animatingRef = useRef(false)

  const lines = states[step - 1] ?? states[0]
  const scopes = useMemo(() => computeScopes(lines), [lines])
  const complete = step === PROOF_STEP_COUNT
  const animate = !reducedMotion

  const setAnimatingFlag = useCallback((value: boolean) => {
    animatingRef.current = value
    rootRef.current?.setAttribute(
      "data-proof-animating",
      value ? "true" : "false"
    )
  }, [])

  const captureSnapshot = useCallback(() => {
    const nextRects = new Map<LineId, DOMRect>()
    lineRefs.current.forEach((node, id) => {
      nextRects.set(id, node.getBoundingClientRect())
    })
    prevRects.current = nextRects
    prevIds.current = new Set(nextRects.keys())
    prevStageTop.current =
      stageRef.current?.getBoundingClientRect().top ?? 0

    const nextScopes = new Map<string, number>()
    const nextKeys = new Set<string>()
    scopeRefs.current.forEach((node, key) => {
      nextScopes.set(key, node.getBoundingClientRect().height)
      nextKeys.add(key)
    })
    prevScopeHeights.current = nextScopes
    prevScopeKeys.current = nextKeys
  }, [])

  const cancelRunning = useCallback(() => {
    runningAnims.current.forEach((animation) => animation.cancel())
    runningAnims.current = []
  }, [])

  useEffect(() => {
    if (forcedState && forcedState >= 1 && forcedState <= PROOF_STEP_COUNT) {
      setStep(forcedState)
    }
  }, [forcedState])

  useEffect(() => {
    onStepChange?.(step, PROOF_STEP_COUNT)
  }, [onStepChange, step])

  useEffect(() => {
    if (forcedState || paused || animatingRef.current) {
      return
    }

    const hold = complete ? COMPLETE_HOLD_MS : HOLD_MS
    const timer = window.setTimeout(() => {
      // Refresh First rects immediately before leaving this state so FLIP
      // starts from what the user currently sees (fonts/layout/scroll settled),
      // not a stale snapshot from first paint.
      captureSnapshot()
      setStep((current) => (current >= PROOF_STEP_COUNT ? 1 : current + 1))
    }, hold)

    return () => window.clearTimeout(timer)
  }, [captureSnapshot, complete, forcedState, holdGate, paused, step])

  // Confetti when the proof reaches its final complete state (and again each loop).
  // Skip ?proofStep=1..3 deep links and prefers-reduced-motion.
  useEffect(() => {
    if (!complete || reducedMotion) {
      return
    }
    if (
      typeof forcedState === "number" &&
      forcedState >= 1 &&
      forcedState < PROOF_STEP_COUNT
    ) {
      return
    }

    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) {
        return
      }
      // Magic UI demo: fire({}) on a canvas that fills the card.
      void fireProofConfetti(confettiCanvasRef.current)
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [complete, forcedState, reducedMotion, step])

  // Keep scope heights on the DOM (not React style) so WAAPI height tweens
  // are not reset by a later render.
  useLayoutEffect(() => {
    if (animatingRef.current) {
      return
    }
    scopes.forEach((scope) => {
      const bar = scopeRefs.current.get(scope.key)
      if (bar) {
        bar.style.height = `${scope.height}px`
      }
    })
  }, [scopes])

  useLayoutEffect(() => {
    // Skip the initial paint (and React StrictMode remount) until we have a prior snapshot.
    if (firstPaint.current || prevIds.current.size === 0) {
      firstPaint.current = false
      captureSnapshot()
      return
    }

    if (!animate) {
      captureSnapshot()
      return
    }

    cancelRunning()

    const incoming = lines
      .map((line) => line.id)
      .filter((id) => !prevIds.current.has(id))
    const continuing = lines
      .map((line) => line.id)
      .filter((id) => prevIds.current.has(id))
    const newScopes = scopes
      .map((scope) => scope.key)
      .filter((key) => !prevScopeKeys.current.has(key))
    const grownScopes = scopes.filter((scope) => {
      const prev = prevScopeHeights.current.get(scope.key)
      return prev !== undefined && Math.abs(prev - scope.height) > 1
    })

    const hasOpenAnimation =
      incoming.length > 0 || newScopes.length > 0 || grownScopes.length > 0

    // No scope/space change (e.g. StrictMode re-run on the same step, or final
    // justification-only update): refresh snapshot without blocking the timeline.
    if (!hasOpenAnimation) {
      continuing.forEach((id) => {
        const content = contentRefs.current.get(id)
        const justif = content?.querySelector<HTMLElement>("[data-justif]")
        const num = content?.querySelector<HTMLElement>("[data-linenum]")
        ;[justif, num].forEach((el) => {
          if (!el) {
            return
          }
          el.animate(
            [
              { opacity: 0.35, filter: "blur(1px)" },
              { opacity: 1, filter: "blur(0px)" },
            ],
            { duration: ENTER_MS, easing: EASING, fill: "both" }
          )
        })
      })
      captureSnapshot()
      return
    }

    // --- Phase prep (Last layout already painted) ---
    // Hide incoming content & new bars in-place so reserved space stays,
    // then FLIP continuing lines back to their previous positions.
    setAnimatingFlag(true)

    incoming.forEach((id) => {
      const content = contentRefs.current.get(id)
      if (!content) {
        return
      }
      content.style.opacity = "0"
      content.style.transform = "scale(0.96) translateY(8px)"
      content.style.transformOrigin = "center center"
    })

    newScopes.forEach((key) => {
      const bar = scopeRefs.current.get(key)
      if (!bar) {
        return
      }
      bar.style.transformOrigin = "top center"
      bar.style.transform = "scaleY(0)"
      bar.style.opacity = "0"
    })

    // Grown outer scopes: start from previous height (explicit), keep top.
    grownScopes.forEach((scope) => {
      const bar = scopeRefs.current.get(scope.key)
      const prevHeight = prevScopeHeights.current.get(scope.key)
      if (!bar || prevHeight === undefined || newScopes.includes(scope.key)) {
        return
      }
      bar.style.height = `${prevHeight}px`
    })

    void stageRef.current?.offsetHeight

    // Last positions after the new layout (including flex re-centering of the stage).
    // Invert in-place and KEEP the inline transform until WAAPI takes over — clearing
    // it first flashes the conclusion at its final (too-low) position for a frame.
    const stageTop = stageRef.current?.getBoundingClientRect().top ?? 0
    const stageDy = prevStageTop.current - stageTop

    const flipDelta = new Map<LineId, { dx: number; dy: number }>()
    continuing.forEach((id) => {
      const node = lineRefs.current.get(id)
      if (!node) {
        return
      }
      const next = node.getBoundingClientRect()
      const prev = prevRects.current.get(id)
      if (!prev) {
        return
      }
      // Compose FLIP from (a) shift of the line inside the stage and (b) stage
      // re-center, so a scroll between snapshots cannot inflate the delta.
      const prevOffsetInStage = prev.top - prevStageTop.current
      const nextOffsetInStage = next.top - stageTop
      const dy = stageDy + (prevOffsetInStage - nextOffsetInStage)
      const dx = prev.left - next.left
      flipDelta.set(id, { dx, dy })
      if (Math.abs(dy) >= 0.5 || Math.abs(dx) >= 0.5) {
        node.style.transform = `translate(${dx}px, ${dy}px)`
      }
      // Continuing content must stay fully visible (never enter-fade).
      const content = contentRefs.current.get(id)
      if (content) {
        content.style.opacity = "1"
      }
    })

    void stageRef.current?.offsetHeight

    const play = (animation: Animation) => {
      runningAnims.current.push(animation)
      return animation
    }

    // --- Phase 1: open space — continuing lines slide apart (FLIP play) ---
    continuing.forEach((id) => {
      const node = lineRefs.current.get(id)
      const delta = flipDelta.get(id)
      if (!node || !delta) {
        return
      }
      const { dx, dy } = delta
      if (Math.abs(dy) < 0.5 && Math.abs(dx) < 0.5) {
        node.style.transform = ""
        return
      }
      play(
        node.animate(
          [
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: "translate(0px, 0px)" },
          ],
          { duration: OPEN_MS, easing: OPEN_EASING, fill: "forwards" }
        )
      )
    })

    grownScopes.forEach((scope) => {
      const bar = scopeRefs.current.get(scope.key)
      const prevHeight = prevScopeHeights.current.get(scope.key)
      if (!bar || prevHeight === undefined || newScopes.includes(scope.key)) {
        return
      }
      play(
        bar.animate(
          [
            { height: `${prevHeight}px` },
            { height: `${scope.height}px` },
          ],
          { duration: OPEN_MS, easing: OPEN_EASING, fill: "forwards" }
        )
      )
    })

    // --- Phase 2 (overlap / stagger): bars draw + lines fade/zoom in ---
    // Keep fill:"both" so delayed entrances stay hidden (scaleY 0 / opacity 0)
    // during the open-space phase instead of flashing the final look.
    newScopes.forEach((key, scopeIndex) => {
      const bar = scopeRefs.current.get(key)
      if (!bar) {
        return
      }
      play(
        bar.animate(
          [
            { transform: "scaleY(0)", opacity: 0 },
            { transform: "scaleY(1)", opacity: 1 },
          ],
          {
            duration: ENTER_MS + 100,
            delay: STAGGER_MS + scopeIndex * 40,
            easing: EASING,
            fill: "both",
          }
        )
      )
    })

    incoming.forEach((id, index) => {
      const content = contentRefs.current.get(id)
      if (!content) {
        return
      }
      play(
        content.animate(
          [
            { opacity: 0, transform: "scale(0.96) translateY(8px)" },
            { opacity: 1, transform: "scale(1) translateY(0px)" },
          ],
          {
            duration: ENTER_MS,
            delay: STAGGER_MS + index * LINE_STAGGER_MS,
            easing: EASING,
            fill: "both",
          }
        )
      )
    })

    continuing.forEach((id) => {
      const content = contentRefs.current.get(id)
      const justif = content?.querySelector<HTMLElement>("[data-justif]")
      const num = content?.querySelector<HTMLElement>("[data-linenum]")
      ;[justif, num].forEach((el) => {
        if (!el) {
          return
        }
        play(
          el.animate(
            [
              { opacity: 0.35, filter: "blur(1px)" },
              { opacity: 1, filter: "blur(0px)" },
            ],
            {
              duration: ENTER_MS,
              delay: STAGGER_MS,
              easing: EASING,
              fill: "both",
            }
          )
        )
      })
    })

    const doneAt =
      OPEN_MS + STAGGER_MS + ENTER_MS + incoming.length * LINE_STAGGER_MS
    const clear = window.setTimeout(() => {
      runningAnims.current.forEach((animation) => {
        try {
          animation.commitStyles()
        } catch {
          // ignore
        }
        animation.cancel()
      })
      runningAnims.current = []

      incoming.forEach((id) => {
        const content = contentRefs.current.get(id)
        if (content) {
          content.style.opacity = ""
          content.style.transform = ""
          content.style.transformOrigin = ""
        }
      })
      continuing.forEach((id) => {
        const node = lineRefs.current.get(id)
        if (node) {
          node.style.transform = ""
        }
        const content = contentRefs.current.get(id)
        if (content) {
          content.style.opacity = ""
        }
      })
      scopes.forEach((scope) => {
        const bar = scopeRefs.current.get(scope.key)
        if (bar) {
          bar.style.transform = ""
          bar.style.opacity = ""
          bar.style.height = `${scope.height}px`
        }
      })
      captureSnapshot()
      setAnimatingFlag(false)
      setHoldGate((value) => value + 1)
    }, doneAt + 30)

    return () => {
      window.clearTimeout(clear)
      cancelRunning()
      setAnimatingFlag(false)
    }
    // Intentionally keyed on `step` only so layout animations are not restarted by render identity churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, step])

  const setLineRef = (id: LineId, node: HTMLDivElement | null) => {
    if (node) {
      lineRefs.current.set(id, node)
    } else {
      lineRefs.current.delete(id)
    }
  }

  const setContentRef = (id: LineId, node: HTMLDivElement | null) => {
    if (node) {
      contentRefs.current.set(id, node)
    } else {
      contentRefs.current.delete(id)
    }
  }

  const setScopeRef = (key: string, node: HTMLDivElement | null) => {
    if (node) {
      scopeRefs.current.set(key, node)
      if (!animatingRef.current) {
        const scope = scopes.find((entry) => entry.key === key)
        if (scope) {
          node.style.height = `${scope.height}px`
        }
      }
    } else {
      scopeRefs.current.delete(key)
    }
  }

  const scopeLeft = (depth: number) => NUM_WIDTH + (depth - 1) * SCOPE_STEP + 4
  const formulaPadding = (depth: number) =>
    depth === 0 ? 6 : depth * SCOPE_STEP + 6

  const stageMinHeight = 5 * ROW_HEIGHT

  return (
    <div
      ref={rootRef}
      className={cn("relative w-full", className)}
      data-proof-state={step}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false)
        }
      }}
    >
      <div
        className="relative rounded-[26px] p-px shadow-[0_60px_100px_-30px_rgba(0,0,0,0.8)]"
        style={{
          background:
            "linear-gradient(140deg, rgba(53,208,255,0.8), rgba(124,92,255,0.35) 40%, rgba(255,92,168,0.6))",
        }}
      >
        <div className="relative rounded-[25px] bg-linear-to-b from-[rgba(18,24,44,0.96)] to-[rgba(10,14,28,0.98)] px-4 py-5 sm:px-6 sm:py-6">
          <canvas
            ref={confettiCanvasRef}
            aria-hidden
            data-proof-confetti=""
            className="pointer-events-none absolute top-0 left-0 z-0 size-full"
          />
          <div className="mb-5 flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" aria-hidden />
            <span className="size-2.5 rounded-full bg-[#febc2e]" aria-hidden />
            <span className="size-2.5 rounded-full bg-[#28c840]" aria-hidden />
            <span className="ml-auto rounded-full border border-[rgba(0,172,231,0.3)] bg-[rgba(0,172,231,0.12)] px-2.5 py-1 font-mono text-[12px] text-[#35d0ff]">
              {stepLabel(step, PROOF_STEP_COUNT)}
            </span>
          </div>

          <div className="mb-3 flex items-end justify-between gap-3 border-b border-dashed border-white/12 pb-4">
            <div className="font-proof text-[19px] text-[#c6d1e6] italic sm:text-2xl">
              {labels.proveThat}{" "}
              <span className="not-italic text-white">A ⇒ (B ⇒ A)</span>
            </div>
            {complete && (
              <span
                className={cn(
                  "shrink-0 rounded-full border border-[rgba(92,255,196,0.35)] bg-[rgba(92,255,196,0.12)] px-2.5 py-1 font-mono text-[11px] text-[#5cffc4]",
                  animate && "proof-qed-in"
                )}
              >
                ✓ QED
              </span>
            )}
          </div>

          <div
            // No overflow clip: box-shadow / rounded focus must paint fully.
            // Horizontal inset keeps the highlight inside the card chrome.
            className="relative flex items-center overflow-visible px-6 sm:px-7"
            style={{ minHeight: stageMinHeight }}
          >
            <div
              ref={stageRef}
              className="relative w-full"
              style={{ fontFamily: "var(--font-proof)" }}
              role="group"
              aria-label={`A ⇒ (B ⇒ A) — ${stepLabel(step, PROOF_STEP_COUNT)}`}
            >
              {scopes.map((scope) => (
                <div
                  key={scope.key}
                  ref={(node) => setScopeRef(scope.key, node)}
                  data-scope={scope.key}
                  className="pointer-events-none absolute z-10 origin-top drop-shadow-[0_0_5px_rgba(53,208,255,0.7)]"
                  style={{
                    top: scope.top,
                    left: scopeLeft(scope.depth),
                    width: 10,
                  }}
                >
                  <div className="relative h-full">
                    <div className="absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-[#35d0ff]" />
                    <div className="absolute top-2.5 bottom-2.5 left-0 border-l-2 border-[#35d0ff]" />
                    <div className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-[#35d0ff]" />
                  </div>
                </div>
              ))}

              {lines.map((line, index) => {
                const focused = Boolean(line.focused)
                const justifText = formatJustification(line.justification, labels)
                const isPending = line.justification.kind === "pending"

                return (
                  <div
                    key={line.id}
                    ref={(node) => setLineRef(line.id, node)}
                    data-line-id={line.id}
                    className="will-change-transform"
                    style={{ minHeight: ROW_HEIGHT }}
                  >
                    <div
                      ref={(node) => setContentRef(line.id, node)}
                      className={cn(
                        "grid h-full items-center",
                        focused &&
                          // Stage padding (px-6/7) + proof-focus-glow sized to fit
                          // inside overflow-hidden (no negative margins).
                          "proof-focus-glow rounded-xl border border-[rgba(0,172,231,0.5)] bg-linear-to-r from-[rgba(0,172,231,0.2)] to-[rgba(124,92,255,0.12)] px-2 sm:px-3"
                      )}
                      style={{
                        gridTemplateColumns: `${NUM_WIDTH}px minmax(0, 1fr) auto`,
                        minHeight: ROW_HEIGHT,
                      }}
                    >
                      <span
                        data-linenum
                        className="text-sm tabular-nums text-[#5f6d88] sm:text-base"
                      >
                        ({index + 1})
                      </span>
                      <span
                        className="text-[20px] leading-none italic text-[#f2f6ff] sm:text-[22px]"
                        style={{ paddingLeft: formulaPadding(line.depth) }}
                      >
                        <FormulaTokens
                          tokens={line.formula}
                          hoveredProp={hoveredProp}
                          onHover={setHoveredProp}
                        />
                      </span>
                      <span
                        data-justif
                        className={cn(
                          "pl-2 text-right font-mono text-[10.5px] sm:text-[12.5px]",
                          focused
                            ? "text-[#5cffc4]"
                            : isPending
                              ? "text-[#ff5ca8]"
                              : "text-[#7f8da9]"
                        )}
                      >
                        {justifText}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
