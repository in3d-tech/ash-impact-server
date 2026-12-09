import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDictionary, localizePath, type Locale } from "@/i18n";

interface CtaBandProps {
  locale: Locale;
  heading?: string;
  body?: string;
  showTagline?: boolean;
  compact?: boolean;
}

export function CtaBand({
  locale,
  heading,
  body,
  showTagline = false,
  compact = false,
}: CtaBandProps) {
  const t = getDictionary(locale);

  return (
    <section
      aria-label={heading ?? t.ctaBand.heading}
      className={`relative overflow-hidden bg-ink text-ink-foreground ${
        compact ? "py-14 sm:py-16" : "py-20 sm:py-24"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 storm-atmosphere opacity-90"
      />
      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        {showTagline && (
          <p className="font-display text-sm font-bold uppercase tracking-[0.22em] text-amber">
            {t.brand.tagline}
          </p>
        )}
        <h2
          className={`mt-3 font-display font-extrabold tracking-tight text-ink-foreground ${
            compact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-5xl"
          }`}
        >
          {heading ?? t.ctaBand.heading}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-foreground/80 sm:text-lg">
          {body ?? t.ctaBand.body}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Button asChild variant="ember" size="lg" className="w-full sm:w-auto">
            <Link to={localizePath("/contact", locale)}>
              {t.ctaBand.primary}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="heroSecondary" size="lg" className="w-full sm:w-auto">
            <Link to={localizePath("/courses", locale)}>{t.ctaBand.secondary}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}