import { SUPPORTED_CURRENCIES, type Currency } from "@/config/currency";
import { getDictionary, type Locale } from "@/i18n";

interface CurrencyToggleProps {
  currency: Currency;
  onChange: (next: Currency) => void;
  locale: Locale;
  tone?: "light" | "dark";
}

export function CurrencyToggle({
  currency,
  onChange,
  locale,
  tone = "light",
}: CurrencyToggleProps) {
  const t = getDictionary(locale);

  return (
    <div
      role="group"
      aria-label={t.coursesSection.currencyLabel}
      className={`inline-flex items-center rounded-lg border p-0.5 ${
        tone === "dark"
          ? "border-ink-foreground/20 bg-ink-deep/70"
          : "border-border bg-surface-warm"
      }`}
    >
      {SUPPORTED_CURRENCIES.map((code) => {
        const active = code === currency;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(code)}
            className={`min-h-7 rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? "bg-ember-gradient text-ink-deep"
                : tone === "dark"
                  ? "text-ink-foreground/75 hover:text-ink-foreground"
                  : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}