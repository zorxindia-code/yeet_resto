"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { gsap, registerGsap, prefersReducedMotion } from "@/lib/motion";
import { Photo } from "@/components/Photo";
import { PHOTOS } from "@/lib/assets";

// The three existing store photographs (temporary stand-ins until YEET's own store photos arrive).
// Left and right sit straight; the middle print has a small clockwise turn, as in the reference.
// `tilt` is the small extra turn (degrees) while a print is lifted.
const PRINTS = [
  { key: "room", label: "Restaurant interior, casual dining room", caption: "The room", rot: 0, tilt: -1.5 },
  { key: "crew", label: "Friends sharing food at a table", caption: "The crew", rot: 2.5, tilt: -1.5 },
  { key: "kitchen", label: "Close-up of food preparation in the kitchen", caption: "The kitchen", rot: 0, tilt: 1.5 },
] as const;

/**
 * STORE: three Polaroid-style prints (the previous brand-story prints, reused) on a faint grid. On
 * entering the viewport they drop into place one after another, settling at their own tilt, like
 * printed photos laid onto a table. Phones get a swipeable row instead of three tiny prints.
 * Sticker Lift & Tilt (.store-print in globals.css): hovering with a mouse, keyboard focus or a tap lifts
 * a print a little and turns up a brand-yellow corner. A second tap, or a tap elsewhere, lays it back down.
 */
export function StoreSection() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const prints = gsap.utils.toArray<HTMLElement>("[data-print]", root);
      gsap.fromTo(
        prints,
        { yPercent: 18, opacity: 0, rotation: (i: number) => PRINTS[i].rot + (i - 1) * 6 },
        {
          yPercent: 0,
          opacity: 1,
          rotation: (i: number) => PRINTS[i].rot,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.14,
          scrollTrigger: { trigger: root, start: "top 72%", once: true },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  // Lift state as a DOM attribute (no re-renders). Hover counts for a mouse only, so a tap never leaves a
  // print stuck in a hover state; a finger that moves is scrolling, not tapping.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const prints = [...root.querySelectorAll<HTMLElement>("[data-print]")];
    const lift = (print: HTMLElement | null) => prints.forEach((p) => p.toggleAttribute("data-lifted", p === print));
    const stop = new AbortController();
    const { signal } = stop;
    prints.forEach((p) => {
      p.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && lift(p), { signal });
      p.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && lift(null), { signal });
    });
    let down: { id: number; x: number; y: number; t: number } | null = null;
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "mouse") return;
        down = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
      },
      { signal, passive: true },
    );
    document.addEventListener("pointercancel", () => void (down = null), { signal });
    document.addEventListener(
      "pointerup",
      (e) => {
        const tap = down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.t < 500;
        if (e.pointerType !== "mouse") down = null;
        if (!tap) return;
        const print = prints.find((p) => p.contains(e.target as Node)) ?? null;
        lift(print?.hasAttribute("data-lifted") ? null : print);
      },
      { signal, passive: true },
    );
    return () => {
      stop.abort();
      lift(null);
    };
  }, []);

  return (
    <section ref={ref} id="store" data-surface="white" aria-labelledby="store-title" className="grid-paper relative overflow-hidden py-[clamp(4rem,8vw,10rem)]">
      <div className="fluid-container">
        <h2 id="store-title" className="text-center font-display text-[clamp(2.6rem,5.5cqi,7.5rem)] uppercase leading-none text-brand">
          Store
        </h2>

        <div className="mt-[clamp(2.5rem,4.5cqi,6rem)] flex snap-x snap-mandatory gap-[5cqi] overflow-x-auto py-6 [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-[4.5cqi] md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden">
          {PRINTS.map((print, i) => (
            <div
              key={print.caption}
              data-print
              tabIndex={0}
              role="group"
              aria-label={print.caption}
              className="w-[76%] shrink-0 snap-center focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-brand md:w-auto"
              style={{ transform: `rotate(${print.rot}deg)` }}
            >
              {/* Phone padding: 3.947% of the print is 3% of the row (the print is 76% of it) */}
              <figure
                className="store-print relative h-full bg-white p-[3.947%] pb-0 ring-1 ring-ink/25 md:p-[3%] md:pb-0"
                style={{ "--tilt": `${print.tilt}deg`, "--inward": `${(1 - i) * 10}px` } as CSSProperties}
              >
                <Photo
                  src={PHOTOS.lifestyle[print.key]}
                  alt={`${print.caption} at YEET`}
                  label={print.label}
                  ratio="9 / 10"
                  className="w-full"
                  sizes="(min-width: 768px) 28vw, 70vw"
                />
                {/* The deeper white strip under the photo, with the caption in it */}
                <figcaption className="flex items-center justify-between px-[2%] py-[clamp(1rem,2cqi,2.6rem)]">
                  <span className="font-display text-[clamp(1.2rem,1.9cqi,2.4rem)] uppercase text-brand">{print.caption}</span>
                  <span className="font-body text-[clamp(0.7rem,0.75cqi,0.95rem)] text-ink/60">Photo TBC</span>
                </figcaption>
                <span aria-hidden="true" className="store-print-corner" />
              </figure>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
