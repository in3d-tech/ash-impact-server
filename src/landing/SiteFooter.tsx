import { ArrowUpRight } from "lucide-react";
import t from "./content.json";
import { SOCIAL_LINKS } from "./data";
import { button } from "./ui";

const NAV = [
  { label: t.nav.services, href: "#services" },
  { label: t.nav.courses, href: "#courses" },
  { label: t.nav.collaborations, href: "#collaborations" },
];

export function SiteFooter({ appName }: { appName: string }) {
  return (
    <footer className="border-t border-ink-foreground/10 bg-ink-deep text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div>
              <p className="font-display text-xl font-extrabold tracking-[0.16em]">
                {t.brand.wordmark}
              </p>
              <p className="mt-1 text-xs font-medium tracking-wide text-storm-muted">
                {t.brand.descriptor}
              </p>
            </div>
            <p className="font-display text-2xl font-bold tracking-tight">{t.brand.tagline}</p>
            <div className="pt-2">
              <a href="#contact" className={button("ember")}>
                {t.footer.cta}
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-storm-muted">
              {t.footer.navigation}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-sm text-ink-foreground/80 transition-colors hover:text-amber"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-storm-muted">
              {t.footer.connect}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label} className="text-sm">
                  {social.href ? (
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-ink-foreground/80 transition-colors hover:text-amber"
                    >
                      {social.label}
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-ink-foreground/60">
                      {social.label}{" "}
                      <span className="text-xs text-storm-muted">
                        ({t.footer.socialPlaceholder})
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ink-foreground/10 pt-6 text-xs text-storm-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footer.copyright}</p>
          <p>{appName}</p>
        </div>
      </div>
    </footer>
  );
}
