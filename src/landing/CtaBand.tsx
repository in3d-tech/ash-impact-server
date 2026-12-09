import { ArrowRight } from "lucide-react";
import { button } from "./ui";
import t from "./content.json";
import { CONTACT_HREF } from "./data";

export function CtaBand() {

  return (
    <section
      id="contact"
      aria-label={t.ctaBand.heading}
      className="relative overflow-hidden bg-ink py-20 text-ink-foreground sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 storm-atmosphere opacity-90"
      />
      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <p className="font-display text-sm font-bold uppercase tracking-[0.22em] text-amber">
          {t.brand.tagline}
        </p>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-foreground sm:text-5xl">
          {t.ctaBand.heading}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-foreground/80 sm:text-lg">
          {t.ctaBand.body}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <a href={CONTACT_HREF} className={button("ember", "lg", "w-full sm:w-auto")}>
            {t.ctaBand.primary}
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
          <a href="#courses" className={button("secondary", "lg", "w-full sm:w-auto")}>
            {t.ctaBand.secondary}
          </a>
        </div>
      </div>
    </section>
  );
}