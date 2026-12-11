"use client";

import Image from "next/image";
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { TESTIMONIALS, type Testimonial } from "@/lib/testimonials";

// Irregular die-cut portrait frame (percent of the frame box): pointed left and right, gently dipped
// top and bottom. Used as the photo's clip-path and, as SVG points, for the double white outline.
const FRAME: [number, number][] = [
  [50, 7], [66, 2], [80, 10], [92, 25], [99, 50], [92, 75], [80, 90], [66, 98],
  [50, 93], [34, 98], [20, 90], [8, 75], [1, 50], [8, 25], [20, 10], [34, 2],
];
const CLIP = `polygon(${FRAME.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
const POINTS = FRAME.map(([x, y]) => `${x},${y}`).join(" ");

function Portrait({ t }: { t: Testimonial }) {
  if (t.photo?.framed) {
    // Its own die-cut frame is part of the picture: shown whole, in the same box as the others.
    return (
      <div className="relative mx-auto aspect-[10/8] w-[78%] md:w-[82%]">
        <Image src={t.photo.src} alt={`Portrait of ${t.name}`} fill sizes="(min-width: 768px) 32vw, 72vw" className="object-contain" />
      </div>
    );
  }
  return (
    <div className="relative mx-auto aspect-[10/8] w-[78%] md:w-[82%]">
      <div className="absolute inset-0 bg-brand-deep" style={{ clipPath: CLIP }}>
        {t.photo ? (
          <Image src={t.photo.src} alt={`Portrait of ${t.name}`} fill sizes="(min-width: 768px) 32vw, 72vw" className="object-cover" />
        ) : (
          // Placeholder avatar in the YEET sticker style: a white rounded figure with a red inner outline
          // (like the double-outlined stickers) on deep brand red, so the frame's white outline stays
          // visible. Not a person: replaced by the customer's photo.
          <svg viewBox="0 0 100 80" className="h-full w-full" role="img" aria-label="Customer photo to come">
            <g fill="#fff">
              <circle cx="50" cy="31" r="13.5" />
              <path d="M25 80 C25 61 36 51 50 51 C64 51 75 61 75 80 Z" />
            </g>
            <g fill="none" stroke="#dd0303" strokeWidth="1.3" strokeLinecap="round">
              <circle cx="50" cy="31" r="10.8" />
              <path d="M28.6 80 C29.2 63.5 38.6 54.4 50 54.4 C61.4 54.4 70.8 63.5 71.4 80" />
            </g>
            <text x="50" y="75" textAnchor="middle" fontSize="4.6" fill="#dd0303" fontFamily="var(--font-primary)" letterSpacing="0.3">PHOTO TBC</text>
          </svg>
        )}
      </div>
      {/* Double white outline, as on a die-cut sticker */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <polygon points={POINTS} fill="none" stroke="#fff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        <polygon points={POINTS} fill="none" stroke="#fff" strokeWidth="1.2" vectorEffect="non-scaling-stroke" transform="translate(6 6) scale(0.88)" />
      </svg>
    </div>
  );
}

/**
 * Testimonials: a red card (with an offset paper outline behind it) holding one review at a time;
 * text on the left, an irregular die-cut portrait on the right (stacked on phones). Dots below,
 * swipe on touch, arrow keys when focused. No autoplay, so nothing moves unless the visitor asks.
 * Slides move with one CSS transform; React only re-renders when the slide changes.
 */
export function TestimonialsSection() {
  const [index, setIndex] = useState(0);
  const count = TESTIMONIALS.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);
  const swipe = useRef<{ x: number; id: number } | null>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(index + (e.key === "ArrowRight" ? 1 : -1));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, id: e.pointerId };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section id="testimonials" data-surface="white" aria-labelledby="testimonials-title" className="grid-paper py-[clamp(4rem,7vw,9rem)]">
      <h2 id="testimonials-title" className="sr-only">
        What customers say
      </h2>
      <div className="fluid-container">
        <div className="relative">
          {/* Offset paper outline behind the card */}
          <div aria-hidden="true" className="absolute inset-0 -translate-x-[0.6%] -translate-y-[2.5%] -rotate-[0.8deg] border-2 border-brand" />
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Customer testimonials"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipe.current = null)}
            className="relative touch-pan-y overflow-hidden bg-brand text-white outline-none focus-visible:ring-4 focus-visible:ring-sun"
          >
            <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
              {TESTIMONIALS.map((t, i) => (
                <article
                  key={t.id}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}`}
                  aria-hidden={i !== index}
                  className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)] items-center gap-[6cqi] px-[6cqi] pb-[clamp(4rem,7cqi,8rem)] pt-[clamp(2.5rem,5cqi,6rem)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-[5cqi]"
                >
                  <div className="order-2 text-center md:order-1">
                    <p className="font-display text-[clamp(1.8rem,3.4cqi,4.4rem)] uppercase leading-none text-sun">{t.name}</p>
                    {t.rating ? (
                      <p className="mt-[0.6em] text-[clamp(1.1rem,1.6cqi,2rem)] leading-none tracking-[0.15em] text-sun" role="img" aria-label={`${t.rating} out of 5 stars`}>
                        {"★".repeat(t.rating)}
                        <span className="text-white/35">{"★".repeat(5 - t.rating)}</span>
                      </p>
                    ) : null}
                    {t.title ? <p className="mx-auto mt-[1em] max-w-[38ch] font-body text-[clamp(1.05rem,1.45cqi,1.9rem)] font-semibold leading-snug">{t.title}</p> : null}
                    <blockquote className={`mx-auto max-w-[38ch] font-body leading-relaxed ${t.text.length > 400 ? "text-[clamp(0.95rem,1.15cqi,1.5rem)]" : "text-[clamp(1rem,1.35cqi,1.75rem)]"} ${t.title ? "mt-[0.6em]" : "mt-[1.2em]"}`}>{t.text}</blockquote>
                    {t.designation ? <p className="mt-[1em] font-body text-[clamp(0.85rem,1cqi,1.3rem)] font-medium text-white/80">{t.designation}</p> : null}
                  </div>
                  <div className="order-1 md:order-2">
                    <Portrait t={t} />
                  </div>
                </article>
              ))}
            </div>

            {count > 1 ? (
              <div className="absolute inset-x-0 bottom-[clamp(1.25rem,2.4cqi,3rem)] flex justify-center gap-[clamp(0.75rem,1cqi,1.25rem)]">
                {TESTIMONIALS.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Show testimonial ${i + 1} of ${count}`}
                    aria-current={i === index ? "true" : undefined}
                    className={`relative h-3 w-3 rounded-full before:absolute before:-inset-x-1.5 before:-inset-y-4 border-2 border-white transition-colors ${i === index ? "bg-white" : "bg-transparent hover:bg-white/40"}`}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
