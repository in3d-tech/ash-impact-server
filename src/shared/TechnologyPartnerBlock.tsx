import { Cpu } from "lucide-react";
import { getDictionary, type Locale } from "@/i18n";

export function TechnologyPartnerBlock({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);

  return (
    <section className="border-y border-border bg-surface-warm py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-ember-deep">
              <Cpu className="size-3.5" aria-hidden="true" />
              {t.partnerIn3d.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground">
              {t.partnerIn3d.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-foreground/85">
              {t.partnerIn3d.leader}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t.partnerIn3d.description}
            </p>
          </div>

          <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-xl border border-dashed border-border bg-surface-warm px-6 text-center sm:w-52">
            <div>
              <p className="font-display text-lg font-extrabold tracking-wide text-foreground">
                in3D
              </p>
              <p className="text-[11px] text-muted-foreground">{t.partnerIn3d.logoPlaceholder}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}