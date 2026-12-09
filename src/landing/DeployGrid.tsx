import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Users, Video, Cpu, Sparkles, Check, ArrowRight } from "lucide-react";
import { button } from "./ui";
import t from "./content.json";

const MODE_ICONS = {
  onsite: Users,
  zoom: Video,
  tech: Cpu,
  "ai-courses": Sparkles,
} as const;

export function DeployGrid() {
  const prefersReducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(t.deploy.modes[0]?.id ?? "onsite");

  const activeMode = t.deploy.modes.find((m) => m.id === activeId) ?? t.deploy.modes[0];

  return (
    <section id="services" className="scroll-mt-18 bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember-deep">
            {t.deploy.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            {t.deploy.heading}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t.deploy.intro}
          </p>
        </div>

        <div
          className="mt-10 flex flex-wrap gap-2"
          role="tablist"
          aria-label={t.deploy.eyebrow}
        >
          {t.deploy.modes.map((mode) => {
            const Icon = MODE_ICONS[mode.id as keyof typeof MODE_ICONS] ?? Sparkles;
            const selected = mode.id === activeMode?.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(mode.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                  selected
                    ? "border-ink bg-ink text-ink-foreground shadow-soft"
                    : "border-border bg-card text-foreground hover:border-ember/60"
                }`}
              >
                <Icon className="size-4 text-ember" aria-hidden="true" />
                {mode.shortTitle}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-12">
          {activeMode && (
            <motion.div
              key={activeMode.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              role="tabpanel"
              className="flex flex-col justify-between rounded-2xl border border-ink/15 bg-ink p-8 text-ink-foreground shadow-soft lg:col-span-5"
            >
              <div>
                <div className="inline-flex size-12 items-center justify-center rounded-xl bg-ember-gradient text-ink-deep shadow-ember">
                  {(() => {
                    const ActiveIcon =
                      MODE_ICONS[activeMode.id as keyof typeof MODE_ICONS] ?? Sparkles;
                    return <ActiveIcon className="size-6" aria-hidden="true" />;
                  })()}
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink-foreground sm:text-3xl">
                  {activeMode.title}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-ink-foreground/80">
                  {activeMode.summary}
                </p>
                <ul className="mt-6 space-y-3">
                  {activeMode.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-ink-foreground/90"
                    >
                      <Check className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 pt-4">
                <a href="#contact" className={button("ember")}>
                  {t.deploy.cta}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {t.deploy.modes.map((mode) => {
              const Icon = MODE_ICONS[mode.id as keyof typeof MODE_ICONS] ?? Sparkles;
              const selected = mode.id === activeMode?.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setActiveId(mode.id)}
                  className={`group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 cursor-pointer hover:-translate-y-1 hover:shadow-soft focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? "border-ember bg-surface-warm"
                      : "border-border bg-card hover:border-ember/50"
                  }`}
                >
                  <div>
                    <div className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-ember-deep transition-transform duration-200 group-hover:scale-105">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-foreground">
                      {mode.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {mode.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}