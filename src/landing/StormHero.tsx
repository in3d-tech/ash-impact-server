import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen } from "lucide-react";
import { button } from "./ui";
import { HERO_VIDEO_URL } from "./data";
import t from "./content.json";

export function StormHero() {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || HERO_VIDEO_URL) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const dropCount = Math.min(90, Math.max(40, Math.floor(width / 16)));
    const drops = Array.from({ length: dropCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 26,
      speed: 1.6 + Math.random() * 2.8,
      opacity: 0.08 + Math.random() * 0.18,
      warm: Math.random() > 0.86,
    }));

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const drop of drops) {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.28, drop.y + drop.len);
        ctx.strokeStyle = drop.warm
          ? `rgba(255, 168, 92, ${drop.opacity * 0.9})`
          : `rgba(196, 212, 236, ${drop.opacity})`;
        ctx.lineWidth = drop.warm ? 1.4 : 1;
        ctx.stroke();

        drop.x -= drop.speed * 0.35;
        drop.y += drop.speed;

        if (drop.y > height + 30 || drop.x < -30) {
          drop.x = Math.random() * (width + 120);
          drop.y = -20 - Math.random() * 80;
        }
      }
      animationId = window.requestAnimationFrame(draw);
    };

    animationId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [prefersReducedMotion]);

  const words = t.brand.tagline.split(" ");
  const highlightWord = t.brand.taglineHighlight.toLowerCase();

  return (
    <section className="relative flex min-h-[82vh] items-center overflow-hidden bg-ink-deep text-ink-foreground">
      {HERO_VIDEO_URL ? (
        <video
          src={HERO_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 storm-atmosphere"
          />
          <canvas
            ref={canvasRef}
            aria-label={t.hero.videoFallbackLabel}
            role="img"
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
        </>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink-deep to-transparent"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <div className="max-w-5xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-ember/35 bg-ink-elevated/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber backdrop-blur-sm">
            {t.hero.eyebrow}
          </p>

          <h1
            className="mt-7 font-display font-extrabold leading-[0.98] tracking-[-0.03em] text-ink-foreground"
            style={{ fontSize: "clamp(3rem, 8.5vw, 7.25rem)" }}
          >
            {words.map((word, index) => {
              const isHighlighted = word.toLowerCase() === highlightWord;
              return (
                <span key={`${word}-${index}`}>
                  <motion.span
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : index * 0.11,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`inline-block ${isHighlighted ? "ember-text" : ""}`}
                  >
                    {word}
                  </motion.span>
                  {index < words.length - 1 ? " " : ""}
                </span>
              );
            })}
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: prefersReducedMotion ? 0 : 0.45 }}
            className="mt-8 max-w-2xl text-lg leading-relaxed text-ink-foreground/85 sm:text-xl"
          >
            {t.hero.subheadline}
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: prefersReducedMotion ? 0 : 0.6 }}
            className="mt-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-4"
          >
            <a href="#contact" className={button("ember", "lg", "min-h-13 w-full sm:w-auto")}>
              {t.hero.primaryCta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a href="#courses" className={button("secondary", "lg", "min-h-13 w-full sm:w-auto")}>
              <BookOpen className="size-4" aria-hidden="true" />
              {t.hero.secondaryCta}
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}