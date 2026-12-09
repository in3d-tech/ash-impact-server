import { MapPin, Sparkles } from "lucide-react";
import { COLLABORATIONS, FEATURED_COLLABORATION } from "./data";
import t from "./content.json";

export function WorkCollaborationsSection() {

  return (
    <section id="collaborations" className="scroll-mt-18 border-t border-border bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember-deep">
            {t.collaborations.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            {t.collaborations.heading}
          </h2>
          <p className="mt-3 text-base text-muted-foreground">{t.collaborations.subtitle}</p>
        </div>

        {/* Featured collaboration */}
        <article className="mt-10 rounded-2xl border border-ink/15 bg-ink p-7 text-ink-foreground shadow-soft sm:p-10">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-ember/40 bg-ink-elevated px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-amber">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t.collaborations.featuredBadge}
          </p>
          <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-foreground sm:text-3xl">
            {FEATURED_COLLABORATION.name}
          </h3>
          {FEATURED_COLLABORATION.note && (
            <p className="mt-2 inline-flex items-center gap-2 text-sm text-ink-foreground/80">
              <MapPin className="size-4 text-amber" aria-hidden="true" />
              <span>{FEATURED_COLLABORATION.note}</span>
            </p>
          )}
        </article>

        {/* Text chips grid */}
        <ul className="mt-8 flex flex-wrap gap-3">
          {COLLABORATIONS.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-soft transition-colors hover:border-ember/60"
            >
              {item.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}