import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { ExternalLinkIcon, MailIcon, MenuIcon, XIcon } from "lucide-react"

import { content, LANGUAGES, type Language, type SiteContent } from "@/content"
import { detectInitialLanguage, persistLanguage } from "@/lib/language"
import { useActiveSection } from "@/lib/use-active-section"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ProofMockup } from "@/components/proof-mockup"

const appUrl = "https://app.edukera.com/"
const docsUrl = "https://app.edukera.com/?doc=1"
const quickTourUrl = "https://app.edukera.com/?qt=1"
const rocqUrl = "https://rocq-prover.org/"
const contactHref = "mailto:contact@edukera.com"

const HOME_NAV_SECTIONS = [
  { id: "intro", label: (copy: SiteContent) => copy.nav.benefits },
  { id: "price", label: (copy: SiteContent) => copy.nav.teachers },
  { id: "train", label: (copy: SiteContent) => copy.nav.training },
] as const

const HOME_SECTION_IDS = HOME_NAV_SECTIONS.map((section) => section.id)

const BENEFIT_GLOWS = ["#00ACE7", "#7C5CFF", "#FF5CA8"] as const
const PRACTICE_GLOWS = ["#00ACE7", "#7C5CFF", "#FF5CA8"] as const

export function App() {
  const [language, setLanguage] = useState<Language>(() =>
    detectInitialLanguage()
  )
  const copy = content[language]
  const route = useRoute()

  useEffect(() => {
    persistLanguage(language)
    document.title = copy.meta.title
    setMetaDescription(copy.meta.description)
    document.documentElement.classList.add("dark")
  }, [copy, language])

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="neon-glyphs" aria-hidden />
      <BackgroundBlobs />
      <SiteHeader
        copy={copy}
        language={language}
        route={route}
        onLanguageChange={setLanguage}
      />
      {route === "legal" ? (
        <LegalPage copy={copy} />
      ) : route === "terms" ? (
        <TermsPage copy={copy} />
      ) : (
        <LandingPage copy={copy} />
      )}
      <SiteFooter copy={copy} />
    </div>
  )
}

function useRoute() {
  return useMemo(() => {
    const path = window.location.pathname.replace(/\/$/, "")

    if (path === "/legal") {
      return "legal"
    }

    if (path === "/tac" || path === "/terms") {
      return "terms"
    }

    return "home"
  }, [])
}

function setMetaDescription(description: string) {
  const existing = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]'
  )

  if (existing) {
    existing.content = description
    return
  }

  const meta = document.createElement("meta")
  meta.name = "description"
  meta.content = description
  document.head.append(meta)
}

function highlightText(text: string, highlights: string[]) {
  if (highlights.length === 0) {
    return text
  }

  const sorted = [...highlights].sort((a, b) => b.length - a.length)
  const pattern = new RegExp(
    `(${sorted.map((item) => escapeRegExp(item)).join("|")})`,
    "gi"
  )
  const parts = text.split(pattern)

  return parts.map((part, index) => {
    const matched = sorted.some(
      (item) => item.toLowerCase() === part.toLowerCase()
    )
    return matched ? (
      <span key={`${part}-${index}`} className="text-neon-grad">
        {part}
      </span>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    )
  })
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function formatStepLabel(template: string, step: number, total: number) {
  return template
    .replace("{n}", String(step))
    .replace("{total}", String(total))
}

function BackgroundBlobs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute top-[-120px] left-[-200px] size-[620px] rounded-full opacity-35 blur-[110px]"
        style={{ background: "#7C5CFF" }}
      />
      <div
        className="absolute top-[120px] right-[-180px] size-[560px] rounded-full opacity-[0.38] blur-[110px]"
        style={{ background: "#00ACE7" }}
      />
      <div
        className="absolute top-[760px] right-[20%] size-[420px] rounded-full opacity-[0.16] blur-[110px]"
        style={{ background: "#FF5CA8" }}
      />
    </div>
  )
}

function NeonButton({
  href,
  children,
  variant = "primary",
  className,
  external,
}: {
  href: string
  children: ReactNode
  variant?: "primary" | "glass"
  className?: string
  external?: boolean
}) {
  return (
    <Button
      asChild
      className={cn(
        "h-auto rounded-full px-6 py-3.5 font-display text-base font-semibold transition duration-250 focus-neon",
        variant === "primary" && "btn-neon border-transparent hover:-translate-y-0.5 motion-safe-lift",
        variant === "glass" && "btn-glass hover:bg-white/10",
        className
      )}
    >
      <a
        href={href}
        {...(external
          ? { target: "_blank", rel: "noreferrer" }
          : undefined)}
      >
        {children}
      </a>
    </Button>
  )
}

function SiteHeader({
  copy,
  language,
  route,
  onLanguageChange,
}: {
  copy: SiteContent
  language: Language
  route: string
  onLanguageChange: (language: Language) => void
}) {
  const isHome = route === "home"
  const activeSection = useActiveSection(HOME_SECTION_IDS, 96)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [route, language])

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  return (
    <header className="site-header-glass fixed inset-x-0 top-0 z-50">
      <nav
        className="mx-auto flex h-[var(--site-header-height)] w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-8"
        aria-label="Primary"
      >
        <a
          href="/"
          className="focus-neon flex shrink-0 items-center rounded-md"
          aria-label="Edukera"
        >
          <img src="/img/logo.png" alt="Edukera" className="h-6 w-auto sm:h-7" />
        </a>

        {isHome && (
          <ul className="hidden items-center gap-7 text-sm font-medium text-[#8d9bb5] md:flex">
            {HOME_NAV_SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "focus-neon rounded-md transition hover:text-white",
                    activeSection === section.id && "text-white"
                  )}
                  aria-current={
                    activeSection === section.id ? "true" : undefined
                  }
                >
                  {section.label(copy)}
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="flex gap-0.5 rounded-full border border-white/12 p-0.5 font-mono text-xs text-[#8d9bb5]"
            role="group"
            aria-label="Language"
          >
            {LANGUAGES.map((candidate) => (
              <button
                key={candidate}
                type="button"
                onClick={() => onLanguageChange(candidate)}
                className={cn(
                  "focus-neon rounded-full px-2.5 py-1 uppercase transition",
                  language === candidate
                    ? "bg-white/12 text-white"
                    : "hover:text-white"
                )}
                aria-pressed={language === candidate}
              >
                {candidate}
              </button>
            ))}
          </div>
          <NeonButton
            href={appUrl}
            external
            className="hidden px-5 py-2.5 text-sm sm:inline-flex"
          >
            {copy.nav.launchApp}
          </NeonButton>
          {isHome && (
            <button
              type="button"
              className="focus-neon inline-flex size-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={menuOpen ? copy.nav.closeMenu : copy.nav.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <XIcon className="size-5" />
              ) : (
                <MenuIcon className="size-5" />
              )}
            </button>
          )}
        </div>
      </nav>

      {isHome && menuOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-white/12 md:hidden"
        >
          <ul className="mx-auto flex max-w-[1200px] flex-col gap-1 px-4 py-3">
            {HOME_NAV_SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "focus-neon block rounded-xl px-3 py-3 text-base font-medium text-[#8d9bb5] transition hover:bg-white/[0.06] hover:text-white",
                    activeSection === section.id && "bg-white/[0.06] text-white"
                  )}
                  aria-current={
                    activeSection === section.id ? "true" : undefined
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  {section.label(copy)}
                </a>
              </li>
            ))}
            <li className="pt-2 sm:hidden">
              <NeonButton
                href={appUrl}
                external
                className="w-full justify-center px-5 py-3 text-sm"
              >
                {copy.nav.launchApp}
              </NeonButton>
            </li>
          </ul>
        </div>
      )}
    </header>
  )
}

function LandingPage({ copy }: { copy: SiteContent }) {
  return (
    <main className="relative z-10">
      <HeroSection copy={copy} />
      <BenefitsSection copy={copy} />
      <TeachersSection copy={copy} />
      <QuoteSection copy={copy} />
      <TrainingSection copy={copy} />
      <UsedBySection copy={copy} />
      <CoqSection copy={copy} />
      <FinalCtaSection copy={copy} />
    </main>
  )
}

function HeroSection({ copy }: { copy: SiteContent }) {
  const [stepMeta, setStepMeta] = useState({ step: 1, total: 4 })
  const onStepChange = useCallback((step: number, total: number) => {
    setStepMeta({ step, total })
  }, [])

  const forcedProofState = useMemo(() => {
    const raw = new URLSearchParams(window.location.search).get("proofStep")
    const value = raw ? Number(raw) : NaN
    return value >= 1 && value <= 4 ? value : undefined
  }, [])

  const hint =
    stepMeta.step === 2 || stepMeta.step === 3
      ? copy.hero.ruleHint
      : copy.hero.tutorialBadge

  return (
    <section
      id="index-banner"
      className="relative overflow-x-clip px-4 pt-[calc(var(--site-header-height)+2.5rem)] pb-16 md:px-8 md:pt-[calc(var(--site-header-height)+4.5rem)] md:pb-[110px]"
    >
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-[50px]">
        <div className="animate-neon-fade-up flex flex-col gap-6">
          <span className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.055] px-4 py-2 font-mono text-[12.5px] text-[#35d0ff]">
            <i className="size-1.5 rounded-full bg-[#5cffc4] shadow-[0_0_12px_#5cffc4]" aria-hidden />
            {copy.hero.eyebrow}
          </span>
          <h1 className="font-display text-[42px] leading-[1.05] font-bold text-balance sm:text-[58px] lg:text-[78px]">
            {highlightText(copy.hero.title, copy.hero.highlighted)}
          </h1>
          <p className="max-w-[520px] text-[17.5px] leading-relaxed text-[#8d9bb5] sm:text-xl">
            {copy.hero.description}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <NeonButton href={appUrl} external className="w-full sm:w-auto">
              {copy.hero.launchApp}
              <ExternalLinkIcon data-icon="inline-end" />
            </NeonButton>
            <NeonButton href="#intro" variant="glass" className="w-full sm:w-auto">
              {copy.hero.learnMore}
            </NeonButton>
          </div>
        </div>

        <div className="animate-neon-fade-up relative [animation-delay:120ms]">
          <div className="perspective-[1600px]">
            <div className="relative before:absolute before:inset-[-40px] before:bg-[radial-gradient(closest-side,rgba(124,92,255,0.5),transparent_70%),radial-gradient(closest-side_at_70%_70%,rgba(0,172,231,0.4),transparent_70%)] before:blur-[30px] before:content-['']">
              <div className="absolute top-[-26px] right-0 z-20 hidden rounded-[14px] border border-white/12 bg-[rgba(18,24,44,0.8)] px-4 py-2.5 font-mono text-[13px] text-[#5cffc4] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.6)] backdrop-blur-[14px] sm:block">
                ✓ {copy.hero.tutorialBadge}
              </div>
              <div className="relative z-10 origin-center lg:rotate-y-[-9deg] lg:rotate-x-[4deg] lg:transform-3d">
                <ProofMockup
                  labels={{
                    hypothesis: copy.hero.justifHypothesis,
                    reference: copy.hero.justifReference,
                    pending: copy.hero.justifPending,
                    proveThat: copy.hero.proveThat,
                    reiteration: copy.hero.justifReiteration,
                  }}
                  stepLabel={(step, total) =>
                    formatStepLabel(copy.hero.stepLabel, step, total)
                  }
                  onStepChange={onStepChange}
                  forcedState={forcedProofState}
                />
              </div>
              <div className="absolute bottom-[-22px] left-6 z-20 hidden max-w-[min(100%,320px)] rounded-[14px] border border-white/12 bg-[rgba(18,24,44,0.8)] px-4 py-2.5 font-display text-sm text-white shadow-[0_20px_40px_-10px_rgba(0,0,0,0.6)] backdrop-blur-[14px] sm:block">
                {hint}
              </div>
            </div>
          </div>

          <p className="relative z-10 mt-14 max-w-[420px] text-right text-sm text-[#8d9bb5] max-lg:mt-10 max-lg:text-left sm:ml-auto">
            {copy.hero.discoverDescription}
          </p>
          <div className="relative z-10 mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <NeonButton
              href={docsUrl}
              external
              variant="glass"
              className="w-full justify-center sm:w-auto"
            >
              {copy.hero.launchDoc}
              <ExternalLinkIcon data-icon="inline-end" />
            </NeonButton>
            <NeonButton
              href={quickTourUrl}
              external
              className="w-full justify-center sm:w-auto"
            >
              {copy.hero.tutorialCta}
              <ExternalLinkIcon data-icon="inline-end" />
            </NeonButton>
          </div>
        </div>
      </div>
    </section>
  )
}

function UsedBySection({ copy }: { copy: SiteContent }) {
  return (
    <section id="used_by" className="relative px-4 pt-20 md:px-8 md:pt-[120px]">
      <div className="mx-auto max-w-[1200px] text-center">
        <h2 className="mb-6 font-mono text-[12.5px] font-medium tracking-[0.2em] text-[#8d9bb5] uppercase">
          {copy.usedBy.title}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8 lg:gap-3.5">
          {copy.usedBy.schools.map((school) => (
            <a
              key={school.name}
              href={school.href}
              target="_blank"
              rel="noreferrer"
              className="motion-safe-lift grid h-[76px] place-items-center rounded-[18px] bg-white/93 p-3 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.7)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-10px_rgba(0,172,231,0.5)] focus-neon sm:h-[84px]"
            >
              <img
                src={school.logo}
                alt={school.name}
                className="max-h-14 max-w-full object-contain"
              />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

function BenefitsSection({ copy }: { copy: SiteContent }) {
  return (
    <section id="intro" className="relative px-4 pt-20 md:px-8 md:pt-[130px]">
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-8 max-w-[680px] md:mb-14">
          <p className="mb-4 flex items-center gap-3 font-mono text-[12.5px] tracking-[0.18em] text-[#35d0ff] uppercase before:h-0.5 before:w-7 before:bg-[linear-gradient(100deg,#35D0FF_0%,#7C5CFF_55%,#FF5CA8_100%)] before:content-['']">
            {copy.benefits.eyebrow}
          </p>
          <h2 className="font-display text-[34px] font-bold sm:text-[44px] md:text-[60px]">
            {highlightText(copy.benefits.title, [copy.benefits.titleHighlight])}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {copy.benefits.items.map((feature, index) => (
            <article
              key={feature.title}
              className="glass-card motion-safe-lift group relative overflow-hidden rounded-[26px] px-7 pt-8 pb-9 transition duration-300 hover:-translate-y-1.5 hover:border-white/25"
              style={{ ["--c" as string]: BENEFIT_GLOWS[index] }}
            >
              <div
                className="pointer-events-none absolute top-[-90px] right-[-90px] size-[220px] rounded-full opacity-35 blur-[70px] transition group-hover:opacity-60"
                style={{ background: BENEFIT_GLOWS[index] }}
                aria-hidden
              />
              <span className="absolute top-6 right-6 font-mono text-[13px] text-[#56637e]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="relative mb-12 grid size-[62px] place-items-center rounded-[18px] border border-[rgba(0,172,231,0.35)] bg-[rgba(0,172,231,0.12)]">
                <img src={feature.icon} alt="" className="size-[30px] object-contain" />
              </div>
              <h3 className="relative mb-2.5 font-display text-[30px]">{feature.title}</h3>
              <p className="relative text-[16.5px] text-[#8d9bb5]">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function TeachersSection({ copy }: { copy: SiteContent }) {
  return (
    <section id="price" className="relative px-4 pt-20 md:px-8 md:pt-[130px]">
      <div className="mx-auto grid max-w-[1200px] gap-4.5 md:grid-cols-6 md:gap-[18px]">
        <div
          className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/12 p-6 md:col-span-3 md:row-span-2 md:min-h-[480px] md:p-8"
          style={{
            backgroundImage:
              "linear-gradient(180deg, rgba(7,10,20,0.35), rgba(7,10,20,0.92)), url('/img/desk-small.jpg')",
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
        >
          <div>
            <p className="mb-4 flex items-center gap-3 font-mono text-[12.5px] tracking-[0.18em] text-[#35d0ff] uppercase before:h-0.5 before:w-7 before:bg-[linear-gradient(100deg,#35D0FF_0%,#7C5CFF_55%,#FF5CA8_100%)] before:content-['']">
              {copy.teachers.eyebrow}
            </p>
            <h2 className="font-display text-[34px] font-bold text-balance md:text-[46px]">
              {highlightText(copy.teachers.title, [copy.teachers.titleHighlight])}
            </h2>
          </div>
          <div>
            <NeonButton href={appUrl} external>
              {copy.teachers.button}
              <ExternalLinkIcon data-icon="inline-end" />
            </NeonButton>
          </div>
        </div>

        {copy.teachers.bullets.map((bullet, index) => (
          <article
            key={bullet}
            className="glass-card relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-[26px] p-6 md:col-span-3 md:min-h-[230px] md:p-7"
          >
            {copy.teachers.bulletTags[index]?.length > 0 && (
              <div className="absolute top-6 right-6 flex max-w-[260px] flex-wrap justify-end gap-2 max-sm:static max-sm:mb-4 max-sm:justify-start">
                {copy.teachers.bulletTags[index].map((tag, tagIndex) => (
                  <span
                    key={`${tag}-${tagIndex}`}
                    className={cn(
                      "rounded-full border border-white/12 bg-white/6 px-3 py-1.5 font-mono text-xs text-white",
                      tag.toLowerCase() === "canvas" &&
                        "border-[rgba(255,92,168,0.5)] text-[#ffb3d4]",
                      (tag.toLowerCase() === "moodle" ||
                        tag.toLowerCase() === "exercise" ||
                        tag.toLowerCase() === "exercice") &&
                        tagIndex === 1 &&
                        "border-[rgba(53,208,255,0.5)] text-[#a5e7ff]"
                    )}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {index === 3 && (
              <svg
                className="absolute top-6 right-5 h-[70px] w-[170px] max-sm:static max-sm:mb-4 max-sm:w-full"
                viewBox="0 0 170 70"
                fill="none"
                aria-hidden
              >
                <defs>
                  <linearGradient id="spark-grad" x1="0" x2="1">
                    <stop stopColor="#35D0FF" />
                    <stop offset="1" stopColor="#FF5CA8" />
                  </linearGradient>
                </defs>
                <path
                  d="M2 58 C 22 54, 30 24, 52 30 S 86 58, 106 34 S 146 6, 168 14"
                  stroke="url(#spark-grad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <p className="mb-3 font-mono text-xs text-[#35d0ff]">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h3 className="font-display text-[22px] leading-tight md:text-[25px]">
              {bullet}
            </h3>
          </article>
        ))}
      </div>
    </section>
  )
}

function QuoteSection({ copy }: { copy: SiteContent }) {
  return (
    <section
      id="quote"
      className="relative overflow-hidden px-4 pt-24 text-center md:px-8 md:pt-[150px]"
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-proof text-[340px] leading-none text-[rgba(124,92,255,0.09)] italic select-none md:text-[620px]"
        aria-hidden
      >
        ∀
      </div>
      <div className="relative mx-auto max-w-[1200px]">
        <blockquote className="mx-auto max-w-[1050px] font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance sm:text-[42px] md:text-[64px]">
          “{copy.quote.before}
          <span className="text-neon-grad">{copy.quote.highlight}</span>
          {copy.quote.after}”
        </blockquote>
        <a
          href="https://fr.wikipedia.org/wiki/David_Hilbert"
          target="_blank"
          rel="noreferrer"
          className="mt-9 inline-flex rounded-full border border-white/12 bg-white/[0.055] px-4.5 py-2.5 font-mono text-[13px] tracking-[0.14em] text-[#8d9bb5] uppercase transition hover:text-white focus-neon"
        >
          {copy.quote.author}
          <ExternalLinkIcon className="ml-2 size-3.5" />
        </a>
      </div>
    </section>
  )
}

function TrainingSection({ copy }: { copy: SiteContent }) {
  return (
    <section id="train" className="relative px-4 pt-20 md:px-8 md:pt-[130px]">
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-8 flex flex-col justify-between gap-8 md:mb-14 md:flex-row md:items-end">
          <div className="max-w-[600px]">
            <p className="mb-4 flex items-center gap-3 font-mono text-[12.5px] tracking-[0.18em] text-[#35d0ff] uppercase before:h-0.5 before:w-7 before:bg-[linear-gradient(100deg,#35D0FF_0%,#7C5CFF_55%,#FF5CA8_100%)] before:content-['']">
              {copy.train.eyebrow}
            </p>
            <h2 className="font-display text-[34px] font-bold sm:text-[44px] md:text-[60px]">
              {copy.train.title}
            </h2>
            <p className="mt-4 text-lg text-[#8d9bb5] md:text-[19px]">
              {copy.train.description}
            </p>
          </div>
          <div className="flex items-baseline gap-3.5">
            <span className="font-display text-[72px] leading-none tracking-[-0.04em] text-neon-grad md:text-[96px]">
              {copy.train.stat}
            </span>
            <span className="font-mono text-sm text-[#8d9bb5]">
              {copy.train.statLabel}
            </span>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {copy.train.chapters.map((chapter, index) => (
            <article
              key={chapter.title}
              className="relative flex min-h-[280px] flex-col overflow-hidden rounded-[28px] border border-white/12 bg-[#0c1120] px-7 pt-8 pb-8 md:min-h-[340px]"
              style={{ ["--c" as string]: PRACTICE_GLOWS[index] }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.28]"
                style={{
                  background: `radial-gradient(circle at 100% 0, ${PRACTICE_GLOWS[index]} 0, transparent 55%)`,
                }}
                aria-hidden
              />
              <img
                src={chapter.icon}
                alt=""
                className="absolute top-7 right-7 z-10 w-9"
              />
              <div className="relative z-10 mb-auto pb-8 font-proof text-[70px] leading-none text-neon-grad italic md:text-[92px]">
                {copy.train.chapterMotifs[index]}
              </div>
              <h3 className="relative z-10 mb-2.5 font-display text-[34px]">
                {chapter.title}
              </h3>
              <p className="relative z-10 text-[#8d9bb5]">{chapter.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function CoqSection({ copy }: { copy: SiteContent }) {
  return (
    <section className="relative px-4 pt-10 md:px-8 md:pt-14">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-center gap-3.5 rounded-3xl border border-white/12 bg-white/[0.055] px-6 py-6 text-center text-[15px] text-[#8d9bb5] sm:flex-row sm:flex-wrap sm:gap-7 sm:text-left">
        <span>
          {copy.coq.prefix}{" "}
          <a
            href={rocqUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#35d0ff] hover:underline focus-neon"
          >
            {copy.coq.link}
          </a>
        </span>
        <a
          href={rocqUrl}
          target="_blank"
          rel="noreferrer"
          className="flex rounded-xl bg-white/93 px-3.5 py-2 focus-neon"
        >
          <img
            src="/img/logo-rocq.svg"
            alt="Rocq proof assistant"
            className="h-7 w-auto"
          />
        </a>
        <span>{copy.coq.developedBy}</span>
        <a
          href="https://www.inria.fr/"
          target="_blank"
          rel="noreferrer"
          className="flex rounded-xl bg-white/93 px-3.5 py-2 focus-neon"
        >
          <img
            src="/img/logo-inria-institutionnel-couleur.jpg"
            alt="Inria"
            className="h-7 w-auto"
          />
        </a>
      </div>
    </section>
  )
}

function FinalCtaSection({ copy }: { copy: SiteContent }) {
  return (
    <section className="relative mt-24 overflow-hidden border-t border-white/12 px-4 py-16 text-center md:mt-[120px] md:px-8 md:py-[100px]">
      <div
        className="pointer-events-none absolute top-[-200px] left-1/2 size-[700px] max-w-none -translate-x-1/2 rounded-full opacity-35 blur-[110px]"
        style={{ background: "#7C5CFF" }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-[1200px]">
        <h2 className="mx-auto mb-5 max-w-[850px] font-display text-[34px] font-bold text-balance sm:text-[44px] md:text-[64px]">
          {highlightText(copy.finalCta.title, copy.finalCta.highlighted)}
        </h2>
        <p className="mb-9 text-lg text-[#8d9bb5] md:text-[19px]">
          {copy.finalCta.description}
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <NeonButton href={appUrl} external>
            {copy.hero.launchApp}
            <ExternalLinkIcon data-icon="inline-end" />
          </NeonButton>
          <NeonButton href={appUrl} external variant="glass">
            {copy.teachers.button}
          </NeonButton>
        </div>
      </div>
    </section>
  )
}

function LegalPage({ copy }: { copy: SiteContent }) {
  return (
    <main className="relative z-10 px-4 pt-[calc(var(--site-header-height)+3rem)] pb-16 md:px-8">
      <article className="mx-auto flex max-w-3xl flex-col gap-8">
        <PageTitle title={copy.legal.title} />
        <LegalBlock title={copy.legal.editor} lines={copy.legal.company} />
        <LegalBlock
          title={copy.legal.headquarters}
          lines={copy.legal.address}
        />
        <LegalBlock
          title={copy.legal.hosting}
          lines={copy.legal.hostingDetails}
        />
      </article>
    </main>
  )
}

function LegalBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <section className="glass-card rounded-[26px] p-6">
      <h2 className="mb-3 font-display text-xl">{title}</h2>
      <div className="flex flex-col gap-2 text-[#8d9bb5]">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </section>
  )
}

function TermsPage({ copy }: { copy: SiteContent }) {
  return (
    <main className="relative z-10 px-4 pt-[calc(var(--site-header-height)+3rem)] pb-16 md:px-8">
      <article className="mx-auto flex max-w-3xl flex-col gap-8">
        <PageTitle title={copy.terms.title} />
        <section className="glass-card rounded-[26px] p-6">
          <div className="flex flex-col gap-4 text-[#8d9bb5]">
            {copy.terms.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
        {copy.terms.sections.map((section) => (
          <section key={section.title} className="glass-card rounded-[26px] p-6">
            <h2 className="mb-3 font-display text-xl">{section.title}</h2>
            <div className="flex flex-col gap-4 text-[#8d9bb5]">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </article>
    </main>
  )
}

function PageTitle({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-4">
      <a href="/" className="w-fit text-[#35d0ff] hover:underline focus-neon">
        Edukera
      </a>
      <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
        {title}
      </h1>
    </div>
  )
}

function SiteFooter({ copy }: { copy: SiteContent }) {
  return (
    <footer
      id="contact"
      className="relative z-10 border-t border-white/12 px-4 pt-12 pb-8 text-[14.5px] text-[#8d9bb5] md:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-[380px]">
            <img
              src="/img/logo.png"
              alt="Edukera"
              className="mb-3.5 h-7 w-auto"
            />
            <p>{copy.hero.description}</p>
          </div>
          <div className="flex flex-col gap-2">
            <b className="font-display text-white">{copy.footer.social}</b>
            <a
              href="https://twitter.com/edukera"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white focus-neon"
            >
              X
            </a>
            <a
              href="https://www.linkedin.com/company/edukera"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white focus-neon"
            >
              LinkedIn
            </a>
            <a href={contactHref} className="inline-flex items-center gap-2 hover:text-white focus-neon">
              <MailIcon className="size-4" />
              {copy.footer.contact}
            </a>
          </div>
          <a
            href="http://utop.fr/blog/le-projet-sonate"
            target="_blank"
            rel="noreferrer"
            className="self-start rounded-[14px] bg-white/93 p-2 focus-neon"
          >
            <img src="/img/anr.svg" alt="ANR Sonate" className="h-9 w-auto" />
          </a>
        </div>
        <div className="mt-9 flex flex-col justify-between gap-4 border-t border-white/12 pt-5 md:flex-row">
          <p>{copy.footer.copyright}</p>
          <div className="flex gap-5">
            <a href="/legal" className="hover:text-white focus-neon">
              {copy.footer.legal}
            </a>
            <a href="/tac" className="hover:text-white focus-neon">
              {copy.footer.terms}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
