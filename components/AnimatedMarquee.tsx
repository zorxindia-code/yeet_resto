"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, registerGsap, prefersReducedMotion } from "@/lib/motion";
import { LOADING_ICONS } from "@/lib/assets";

const WORDS = ["EAT IT.", "LOVE IT.", "BITE IT.", "CRUNCH IT."];

function Group({ idx }: { idx: number }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={idx > 0 ? true : undefined}>
      {Array.from({ length: 2 }).flatMap((_, rep) =>
        WORDS.map((w, i) => (
          <span key={`${rep}-${w}`} className="flex shrink-0 items-center">
            <span className="whitespace-nowrap px-[0.45em] font-display text-[clamp(2rem,5.2vw,4.75rem)] uppercase leading-none text-brand">{w}</span>
            {/* The two loading icons take turns. An even number of words keeps the turns in step across repeats. */}
            <Image src={LOADING_ICONS[i % 2]} alt="" width={440} height={i % 2 ? 487 : 501} unoptimized loading="eager" draggable={false} className="h-[clamp(1.9rem,4.7vw,4.3rem)] w-auto max-w-none shrink-0" />
          </span>
        )),
      )}
    </div>
  );
}

/**
 * The tilted yellow marquee strip: the boundary between the red hero and the white About section
 * (the section's background is red above the middle and white below, so the strip sits across the
 * seam with clean straight edges; no wave). Movement is unchanged: the text runs continuously while
 * the strip is on screen, speeds up with scroll velocity and reverses when scrolling up.
 */
export function AnimatedMarquee() {
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const track = trackRef.current;
    const section = sectionRef.current;
    if (!track || !section || prefersReducedMotion()) return;

    // Starts paused; only runs while the strip is on screen.
    const tween = gsap.to(track, { xPercent: -50, ease: "none", duration: 24, repeat: -1, paused: true });
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (self.isActive ? tween.play() : tween.pause()),
      onUpdate: (self) => {
        const v = Math.abs(self.getVelocity());
        const dir = self.direction === -1 ? -1 : 1;
        gsap.to(tween, { timeScale: dir * (1 + Math.min(v / 1200, 4)), duration: 0.5, overwrite: true });
      },
    });

    return () => {
      st.kill();
      tween.kill();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Brand slogans"
      data-surface="red-white"
      className="relative z-10 overflow-x-clip bg-[linear-gradient(var(--color-brand)_50%,#fff_50%)] py-[clamp(1.25rem,3.2vw,3rem)]"
    >
      {/* Wider than the viewport so the -2° tilt never shows a gap at either edge (clipped, no overflow). */}
      <div className="-mx-[5%] w-[110%] -rotate-2 bg-sun py-[clamp(0.8rem,1.7vw,1.5rem)]">
        <div ref={trackRef} className="marquee-track">
          <Group idx={0} />
          <Group idx={1} />
        </div>
      </div>
      <p className="sr-only">Eat it, love it, bite it, crunch it.</p>
    </section>
  );
}
