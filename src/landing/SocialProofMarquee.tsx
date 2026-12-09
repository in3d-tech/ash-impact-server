import { Quote } from "lucide-react";
import t from "./content.json";

const PLACEHOLDER_TESTIMONIALS = [1, 2, 3, 4];

export function SocialProofMarquee() {

  return (
    <section className="overflow-hidden border-y border-border bg-surface-warm py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember-deep">
            {t.socialProof.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {t.socialProof.heading}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">{t.socialProof.note}</p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PLACEHOLDER_TESTIMONIALS.map((slot) => (
            <article
              key={slot}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-border bg-card/80 p-6"
            >
              <div>
                <Quote className="size-5 text-ember/60" aria-hidden="true" />
                <p className="mt-4 font-display text-base font-semibold text-foreground">
                  {t.socialProof.testimonialPlaceholder}
                </p>
              </div>
              <p className="mt-6 text-xs text-muted-foreground">
                {t.socialProof.testimonialRolePlaceholder}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}