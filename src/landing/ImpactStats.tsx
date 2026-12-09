import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { IMPACT_STATS } from "./data";
import t from "./content.json";

function CountUpValue({
  target,
  suffix,
  active,
}: {
  target: number;
  suffix: string;
  active: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(target === 0 ? 0 : prefersReducedMotion ? target : 0);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion || target === 0) {
      setDisplay(target);
      return;
    }

    const duration = 900;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target, prefersReducedMotion]);

  if (target === 0) {
    return <span>—</span>;
  }

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

export function ImpactStats() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const isDev = import.meta.env.DEV;

  const labelMap: Record<string, string> = {
    "stats.communities": t.stats.communities,
    "stats.professionals": t.stats.professionals,
    "stats.countries": t.stats.countries,
    "stats.window": t.stats.window,
  };

  return (
    <section className="border-b border-border bg-surface-warm py-14 sm:py-16">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t.stats.heading}
          </h2>
          <p className="text-xs text-muted-foreground">{t.stats.placeholderNote}</p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {IMPACT_STATS.map((stat) => (
            <div
              key={stat.id}
              className="rounded-2xl border border-border bg-card p-6 shadow-soft transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  <CountUpValue target={stat.value} suffix={stat.suffix} active={inView} />
                </p>
                {isDev && stat.isPlaceholder && (
                  <span className="rounded-md border border-ember/40 bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ember-deep">
                    {t.stats.placeholderBadge}
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm leading-snug text-muted-foreground">
                {labelMap[stat.labelKey] ?? stat.labelKey}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}