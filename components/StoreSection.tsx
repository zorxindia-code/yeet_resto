"use client";

import { useEffect, useRef } from "react";
import { gsap, registerGsap, prefersReducedMotion } from "@/lib/motion";
import { Photo } from "@/components/Photo";
import { PHOTOS } from "@/lib/assets";

// The three existing store photographs (temporary stand-ins until YEET's own store photos arrive).
// Left and right sit straight; the middle print has a small clockwise turn, as in the reference.
const PRINTS = [
  { key: "room", label: "Restaurant interior, casual dining room", caption: "The room", rot: 0 },
  { key: "crew", label: "Friends sharing food at a table", caption: "The crew", rot: 2.5 },
  { key: "kitchen", label: "Close-up of food preparation in the kitchen", caption: "The kitchen", rot: 0 },
] as const;

/**
 * STORE: three Polaroid-style prints (the previous brand-story prints, reused) on a faint grid. On
 * entering the viewport they drop into place one after another, settling at their own tilt, like
 * printed photos laid onto a table. Phones get a swipeable row instead of three tiny prints.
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

  return (
    <section ref={ref} id="store" data-surface="white" aria-labelledby="store-title" className="grid-paper relative overflow-hidden py-[clamp(4rem,8vw,10rem)]">
      <div className="fluid-container">
        <h2 id="store-title" className="text-center font-display text-[clamp(2.6rem,5.5cqi,7.5rem)] uppercase leading-none text-brand">
          Store
        </h2>

        <div className="mt-[clamp(2.5rem,4.5cqi,6rem)] flex snap-x snap-mandatory gap-[5cqi] overflow-x-auto py-6 [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-[4.5cqi] md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden">
          {PRINTS.map((print) => (
            <figure
              key={print.caption}
              data-print
              className="w-[76%] shrink-0 snap-center bg-white p-[3%] pb-0 shadow-[0_14px_18px_-16px_rgba(0,0,0,0.35)] ring-1 ring-ink/25 md:w-auto"
              style={{ transform: `rotate(${print.rot}deg)` }}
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
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
