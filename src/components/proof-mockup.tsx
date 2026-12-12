import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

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
    // State 1 — single goal
    [
      {
        id: "goal",
        depth: 0,
        formula: FORMULA.ABA,
        justification: { kind: "pending" },
        focused: true,
      },
    ],
    // State 2 — ⇒I opens scope above goal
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
    // State 3 — nested ⇒I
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
    // State 4 — reiteration, complete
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
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)"
const TRANSITION_MS = 520
const HOLD_MS = 2000
const COMPLETE_HOLD_MS = 2800

type ScopeRange = { depth: number; from: number; to: number }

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
        scopes.push({ depth, from: start, to: index - 1 })
        start = null
      }
    })
    if (start !== null) {
      scopes.push({ depth, from: start, to: lines.length - 1 })
    }
  }

  return scopes
}

function ScopeBracket({
  top,
  height,
  left,
  animate,
}: {
  top: number
  height: number
  left: number
  animate: boolean
}) {
  return (
    <div
      className="pointer-events-none absolute z-10 drop-shadow-[0_0_5px_rgba(53,208,255,0.7)]"
      style={{
        top,
        left,
        height,
        width: 10,
        transition: animate
          ? `top ${TRANSITION_MS}ms ${EASING}, height ${TRANSITION_MS}ms ${EASING}`
          : undefined,
      }}
    >
      <div className="relative h-full">
        <div className="absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-[#35d0ff]" />
        <div className="absolute top-2.5 bottom-2.5 left-0 border-l-2 border-[#35d0ff]" />
        <div className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-[#35d0ff]" />
      </div>
    </div>
  )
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
  const states = buildStates(labels.reiteration)
  const [step, setStep] = useState(() => {
    if (forcedState && forcedState >= 1 && forcedState <= PROOF_STEP_COUNT) {
      return forcedState
    }
    return 1
  })
  const [paused, setPaused] = useState(false)
  const [hoveredProp, setHoveredProp] = useState<PropName | null>(null)
  const reducedMotion = usePrefersReducedMotion()

  const stageRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef(new Map<LineId, HTMLDivElement>())
  const prevRects = useRef(new Map<LineId, DOMRect>())
  const prevIds = useRef<Set<LineId>>(new Set())
  const firstPaint = useRef(true)

  const lines = states[step - 1] ?? states[0]
  const scopes = computeScopes(lines)
  const complete = step === PROOF_STEP_COUNT
  const animate = !reducedMotion

  useEffect(() => {
    if (forcedState && forcedState >= 1 && forcedState <= PROOF_STEP_COUNT) {
      setStep(forcedState)
    }
  }, [forcedState])

  useEffect(() => {
    onStepChange?.(step, PROOF_STEP_COUNT)
  }, [onStepChange, step])

  useEffect(() => {
    if (forcedState || paused) {
      return
    }

    const hold = complete ? COMPLETE_HOLD_MS : HOLD_MS
    const timer = window.setTimeout(() => {
      setStep((current) => (current >= PROOF_STEP_COUNT ? 1 : current + 1))
    }, hold)

    return () => window.clearTimeout(timer)
  }, [complete, forcedState, paused, step])

  const captureRects = useCallback(() => {
    const next = new Map<LineId, DOMRect>()
    lineRefs.current.forEach((node, id) => {
      next.set(id, node.getBoundingClientRect())
    })
    prevRects.current = next
    prevIds.current = new Set(next.keys())
  }, [])

  useLayoutEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false
      captureRects()
      return
    }

    if (!animate) {
      captureRects()
      return
    }

    const incoming = new Set<LineId>()
    lines.forEach((line) => {
      if (!prevIds.current.has(line.id)) {
        incoming.add(line.id)
      }
    })

    lineRefs.current.forEach((node, id) => {
      const prev = prevRects.current.get(id)
      if (!prev) {
        return
      }
      const next = node.getBoundingClientRect()
      const dx = prev.left - next.left
      const dy = prev.top - next.top
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
        return
      }
      node.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: TRANSITION_MS, easing: EASING, fill: "both" }
      )
    })

    incoming.forEach((id) => {
      const node = lineRefs.current.get(id)
      if (!node) {
        return
      }
      node.animate(
        [
          {
            opacity: 0,
            transform: "translateY(-12px) scaleY(0.85)",
            transformOrigin: "top center",
          },
          { opacity: 1, transform: "translateY(0) scaleY(1)" },
        ],
        { duration: TRANSITION_MS, easing: EASING, fill: "both" }
      )
    })

    const clear = window.setTimeout(() => {
      captureRects()
    }, TRANSITION_MS + 40)

    return () => window.clearTimeout(clear)
  }, [animate, captureRects, lines, step])

  const setLineRef = (id: LineId, node: HTMLDivElement | null) => {
    if (node) {
      lineRefs.current.set(id, node)
    } else {
      lineRefs.current.delete(id)
    }
  }

  const scopeLeft = (depth: number) => NUM_WIDTH + (depth - 1) * SCOPE_STEP + 4
  const formulaPadding = (depth: number) =>
    depth === 0 ? 6 : depth * SCOPE_STEP + 6

  const stageMinHeight = 5 * ROW_HEIGHT

  return (
    <div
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
        <div className="rounded-[25px] bg-linear-to-b from-[rgba(18,24,44,0.96)] to-[rgba(10,14,28,0.98)] px-4 py-5 sm:px-6 sm:py-6">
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
            className="relative flex items-center overflow-hidden"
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
                <ScopeBracket
                  key={`${scope.depth}-${scope.from}-${scope.to}`}
                  top={scope.from * ROW_HEIGHT + 8}
                  height={(scope.to - scope.from + 1) * ROW_HEIGHT - 6}
                  left={scopeLeft(scope.depth)}
                  animate={animate}
                />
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
                    className={cn(
                      "grid items-center will-change-transform",
                      focused &&
                        "animate-neon-glow mx-[-8px] rounded-xl border border-[rgba(0,172,231,0.5)] bg-linear-to-r from-[rgba(0,172,231,0.2)] to-[rgba(124,92,255,0.12)] px-2 sm:mx-[-12px] sm:px-3"
                    )}
                    style={{
                      gridTemplateColumns: `${NUM_WIDTH}px minmax(0, 1fr) auto`,
                      minHeight: ROW_HEIGHT,
                    }}
                  >
                    <span
                      className="text-sm tabular-nums text-[#5f6d88] transition-[color] sm:text-base"
                      style={{
                        transitionDuration: `${TRANSITION_MS}ms`,
                        transitionTimingFunction: EASING,
                      }}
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
                      key={`${line.id}-${justifText}`}
                      className={cn(
                        "proof-justif pl-2 text-right font-mono text-[10.5px] sm:text-[12.5px]",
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
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
