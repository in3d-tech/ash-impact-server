import { useState } from "react";
import { Menu, User, X } from "lucide-react";
import t from "./content.json";
import { button } from "./ui";

const NAV = [
  { label: t.nav.services, href: "#services" },
  { label: t.nav.courses, href: "#courses" },
  { label: t.nav.collaborations, href: "#collaborations" },
];

export function SiteHeader({ onLoginClick }: { onLoginClick: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-ink-foreground/10 bg-ink-deep/90 text-ink-foreground backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex flex-col rounded-md">
          <span className="font-display text-lg font-extrabold tracking-[0.16em]">
            {t.brand.wordmark}
          </span>
          <span className="hidden text-[11px] font-medium tracking-wide text-storm-muted sm:block">
            {t.brand.descriptor}
          </span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-foreground/85 transition-colors hover:bg-ink-elevated/60 hover:text-ink-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button type="button" onClick={onLoginClick} className={button("secondary", "sm")}>
            <User className="size-4" aria-hidden="true" />
            {t.nav.signIn}
          </button>
          <a href="#contact" className={button("ember", "sm")}>
            {t.nav.cta}
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={t.nav.menuOpen}
          aria-expanded={open}
          className={button("secondary", "default", "min-h-11 min-w-11 px-0! lg:hidden")}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-2 border-t border-ink-foreground/10 px-4 py-4 lg:hidden">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center rounded-xl px-4 text-base font-medium hover:bg-ink-elevated"
            >
              {item.label}
            </a>
          ))}
          <button type="button" onClick={onLoginClick} className={button("secondary", "lg")}>
            <User className="size-4" aria-hidden="true" />
            {t.nav.signIn}
          </button>
          <a href="#contact" onClick={() => setOpen(false)} className={button("ember", "lg")}>
            {t.nav.cta}
          </a>
        </div>
      )}
    </header>
  );
}
