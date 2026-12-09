import { ArrowRight, ShieldCheck } from "lucide-react";
import t from "./content.json";
import { button } from "./ui";

export function Audiences() {
  return (
    <section className="border-y border-border bg-surface-warm py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.audiences.heading}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {t.audiences.intro}
            </p>
            <div className="mt-6">
              <a href="#services" className={button("ember")}>
                {t.nav.services}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {t.audiences.items.map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-sm font-semibold text-foreground shadow-soft"
              >
                <ShieldCheck className="size-4 shrink-0 text-ember-deep" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
