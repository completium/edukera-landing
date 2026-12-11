import { useEffect, useMemo, useState } from "react"

import { cn } from "@/lib/utils"

type PropName = "A" | "B"

type Token =
  | { kind: "prop"; name: PropName }
  | { kind: "text"; text: string }

type ProofLine = {
  num: number
  depth: number
  formula: Token[]
  refs?: string
  rule?: string
  justificationKey?: "hypothesis" | "reference"
}

const PROOF_LINES: ProofLine[] = [
  {
    num: 1,
    depth: 1,
    formula: [{ kind: "prop", name: "A" }],
    justificationKey: "hypothesis",
  },
  {
    num: 2,
    depth: 2,
    formula: [{ kind: "prop", name: "B" }],
    justificationKey: "hypothesis",
  },
  {
    num: 3,
    depth: 2,
    formula: [{ kind: "prop", name: "A" }],
    refs: "(1)",
    justificationKey: "reference",
  },
  {
    num: 4,
    depth: 1,
    formula: [
      { kind: "prop", name: "B" },
      { kind: "text", text: " ⇒ " },
      { kind: "prop", name: "A" },
    ],
    refs: "(2)…(3)",
    rule: "(⇒I)",
  },
  {
    num: 5,
    depth: 0,
    formula: [
      { kind: "prop", name: "A" },
      { kind: "text", text: " ⇒ (" },
      { kind: "prop", name: "B" },
      { kind: "text", text: " ⇒ " },
      { kind: "prop", name: "A" },
      { kind: "text", text: " )" },
    ],
    refs: "(1)…(4)",
    rule: "(⇒I)",
  },
]

export const PROOF_STEP_COUNT = PROOF_LINES.length

const SCOPES = [
  { from: 0, to: 3, depth: 1 },
  { from: 1, to: 2, depth: 2 },
]

const ROW_HEIGHT = 56
const NUM_WIDTH = 44
const SCOPE_WIDTH = 10
const SCOPE_STEP = 26

function ScopeBracket({
  top,
  height,
  left,
}: {
  top: number
  height: number
  left: number
}) {
  return (
    <div
      className="pointer-events-none absolute z-10 drop-shadow-[0_0_5px_rgba(53,208,255,0.7)]"
      style={{ top, left, height, width: SCOPE_WIDTH }}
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
  muted,
}: {
  tokens: Token[]
  hoveredProp: PropName | null
  onHover: (name: PropName | null) => void
  muted?: boolean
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
              muted
                ? "text-[#8d9bb5]"
                : hoveredProp === token.name
                  ? "bg-primary/25 text-[#35d0ff]"
                  : "text-[#f2f6ff]"
            )}
          >
            {token.name}
          </button>
        ) : (
          <span key={`t-${idx}`} className={muted ? "text-[#8d9bb5]" : undefined}>
            {token.text}
          </span>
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

export function ProofMockup({
  className,
  labels,
  stepLabel,
  onStepChange,
}: {
  className?: string
  labels: {
    hypothesis: string
    reference: string
    pending: string
    proveThat: string
  }
  stepLabel: (step: number, total: number) => string
  onStepChange?: (step: number, total: number) => void
}) {
  const [hoveredProp, setHoveredProp] = useState<PropName | null>(null)
  const [step, setStep] = useState(4)
  const [paused, setPaused] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    onStepChange?.(step, PROOF_STEP_COUNT)
  }, [onStepChange, step])

  useEffect(() => {
    if (reducedMotion || paused) {
      return
    }

    const timer = window.setInterval(() => {
      setStep((current) => (current >= PROOF_STEP_COUNT ? 1 : current + 1))
    }, 3200)

    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  const lines = useMemo(
    () =>
      PROOF_LINES.map((line) => ({
        ...line,
        justification:
          line.justificationKey === "hypothesis"
            ? labels.hypothesis
            : line.justificationKey === "reference"
              ? labels.reference
              : undefined,
      })),
    [labels.hypothesis, labels.reference]
  )

  const scopeLeft = (depth: number) => NUM_WIDTH + (depth - 1) * SCOPE_STEP + 6

  const formulaPadding = (depth: number) =>
    depth === 0 ? 8 : depth * SCOPE_STEP + 8

  const visibleScopes = SCOPES.filter((scope) => scope.from < step)

  return (
    <div
      className={cn("relative w-full", className)}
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

          <div className="mb-3 border-b border-dashed border-white/12 pb-4 font-proof text-[19px] text-[#c6d1e6] italic sm:text-2xl">
            {labels.proveThat}{" "}
            <span className="not-italic text-white">A ⇒ (B ⇒ A)</span>
          </div>

          <div
            className="relative"
            style={{ fontFamily: "var(--font-proof)" }}
            role="group"
            aria-label={`A ⇒ (B ⇒ A) — ${stepLabel(step, PROOF_STEP_COUNT)}`}
          >
            {visibleScopes.map((scope) => {
              const end = Math.min(scope.to, step - 1)
              if (end < scope.from) {
                return null
              }

              return (
                <ScopeBracket
                  key={`${scope.depth}-${scope.from}`}
                  top={scope.from * ROW_HEIGHT + 10}
                  height={(end - scope.from + 1) * ROW_HEIGHT - 8}
                  left={scopeLeft(scope.depth)}
                />
              )
            })}

            {lines.map((line) => {
              const isActive = line.num === step
              const isTodo = line.num > step
              const isDone = line.num < step

              return (
                <div
                  key={line.num}
                  className={cn(
                    "grid items-center transition-colors",
                    isActive &&
                      "animate-neon-glow mx-[-8px] rounded-xl border border-[rgba(0,172,231,0.5)] bg-linear-to-r from-[rgba(0,172,231,0.2)] to-[rgba(124,92,255,0.12)] px-2 sm:mx-[-12px] sm:px-3"
                  )}
                  style={{
                    gridTemplateColumns: `${NUM_WIDTH}px minmax(0, 1fr) auto`,
                    minHeight: ROW_HEIGHT,
                  }}
                >
                  <span
                    className={cn(
                      "text-sm tabular-nums sm:text-base",
                      isTodo ? "text-[#5f6d88]" : "text-[#5f6d88]"
                    )}
                  >
                    ({line.num})
                  </span>
                  <span
                    className={cn(
                      "text-[20px] leading-none italic sm:text-2xl",
                      isTodo ? "text-[#8d9bb5]" : "text-[#f2f6ff]"
                    )}
                    style={{ paddingLeft: formulaPadding(line.depth) }}
                  >
                    {(isDone || isActive || isTodo) && (
                      <FormulaTokens
                        tokens={line.formula}
                        hoveredProp={hoveredProp}
                        onHover={setHoveredProp}
                        muted={isTodo}
                      />
                    )}
                  </span>
                  <span
                    className={cn(
                      "pl-2 text-right font-mono text-[10.5px] sm:text-[12.5px]",
                      isActive
                        ? "text-[#5cffc4]"
                        : isTodo
                          ? "text-[#ff5ca8]"
                          : "text-[#7f8da9]"
                    )}
                  >
                    {isTodo
                      ? labels.pending
                      : line.rule
                        ? `${line.refs ?? ""} ${line.rule}`.trim()
                        : `${line.refs ? `${line.refs} ` : ""}${line.justification ?? ""}`.trim()}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
