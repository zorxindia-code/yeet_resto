"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { gsap, registerGsap, prefersReducedMotion, isDesktopFine } from "@/lib/motion";
import { StickerButton } from "@/components/StickerButton";
import { SITE } from "@/lib/site";
import { PHOTOS } from "@/lib/assets";

const food = PHOTOS.hero;

/**
 * Hero: oversized type on the left; on the right one composition: the hand holding a chicken wing (a tall
 * picture, as high as the box and centred in it) with the outlined YEET straight and centred behind the wing.
 *
 * Layout
 * - The first screen is entirely the hero: it is one viewport tall; the tilted yellow marquee below it
 *   (red above its middle) is the hand-off to the white About section.
 * - ≥1024px: a fluid two-column grid (about 45/55). The composition is one box, sized by its column
 *   and by the viewport height, and every layer is placed in percentages of that box (the outlined
 *   type is sized in container units), so it scales as one artwork on every screen.
 * - Below 1024px: the headline and buttons first, then the same composition in a taller box that takes
 *   the height the copy leaves free and rests on the hero's bottom edge (the whole picture shows, its
 *   wrist meets the strip), so everything fits one screen. Held sideways (hero-wide in
 *   app/globals.css), the copy and composition sit side by side, as on desktop.
 *
 * The food has up to three wrapper layers so motions never fight:
 *   [data-depth]  → mouse parallax (x/y) and scroll exit (xPercent/yPercent)
 *   hover layer   → CSS-only hover transforms
 *   [data-enter]  → GSAP entrance, in percentages of the element itself, ending at its CSS position
 * With motion disabled the composition renders in its final, static state.
 */
export function HeroSection() {
  const ref = useRef<HTMLElement>(null);

  // Touch version of the desktop BITE ME cursor: a tap on the chicken shows the badge there and nudges the food.
  const [bite, setBite] = useState<{ x: number; y: number } | null>(null);
  const biteTimer = useRef(0);
  const onBite = (e: MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    setBite({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
    window.clearTimeout(biteTimer.current);
    biteTimer.current = window.setTimeout(() => setBite(null), 900);
  };
  useEffect(() => () => window.clearTimeout(biteTimer.current), []);

  useEffect(() => {
    registerGsap();
    const root = ref.current;
    if (!root) return;
    const reduce = prefersReducedMotion();
    const q = <T extends Element = HTMLElement>(sel: string) => gsap.utils.toArray<T>(sel, root);

    const ctx = gsap.context(() => {
      if (reduce) return;
      const intro = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
      intro
        .fromTo(q("[data-word]"), { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.9, stagger: 0.08 })
        .fromTo(q("[data-enter='type']"), { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1.2 }, 0)
        // Transform only: the food is the LCP image, so it is never hidden with opacity.
        .fromTo(
          q("[data-enter='food']"),
          { yPercent: 30, rotation: -5, scale: 0.88 },
          { yPercent: 0, rotation: 0, scale: 1, duration: 1.15, ease: "power4.out" },
          0.1,
        )
        .fromTo(q("[data-hero-cta]"), { y: 24, scale: 0.94 }, { y: 0, scale: 1, duration: 0.5, stagger: 0.08, ease: "back.out(1.6)" }, 0.85);

      // Wait for the homepage loader if it is covering the page.
      const loader = document.documentElement.dataset.intro;
      if (loader === "play" || loader === "refresh") {
        window.addEventListener("yeet:intro-done", () => intro.play(), { once: true });
      } else {
        intro.play();
      }

      // Scroll exit: the food lifts away as the next section slides over.
      const exit = { trigger: root, start: "top top", end: "bottom top", scrub: true } as const;
      // Sinks a little (it is cut off at the hero's bottom edge), so no gap opens under the wrist.
      gsap.to(q("[data-exit='food']"), { yPercent: 8, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-exit='type']"), { yPercent: 24, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-hero-copy]"), { yPercent: -10, opacity: 0.25, ease: "none", scrollTrigger: exit });
    }, root);

    // Desktop-only, minimal mouse parallax on the composition layers.
    let onMove: ((e: PointerEvent) => void) | null = null;
    if (!reduce && isDesktopFine()) {
      const layers = q<HTMLElement>("[data-depth]");
      const setters = layers.map((el) => ({
        depth: Number(el.dataset.depth),
        x: gsap.quickTo(el, "x", { duration: 1, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 1, ease: "power3.out" }),
      }));
      onMove = (e: PointerEvent) => {
        const r = root.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        setters.forEach((s) => {
          s.x(nx * s.depth);
          s.y(ny * s.depth);
        });
      };
      root.addEventListener("pointermove", onMove, { passive: true });
    }

    return () => {
      if (onMove) root.removeEventListener("pointermove", onMove);
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={ref}
      data-surface="red"
      aria-labelledby="hero-title"
      className="surface-red paper-texture relative isolate flex min-h-[100svh] flex-col overflow-hidden pb-[calc(max(0px,env(safe-area-inset-bottom))+clamp(1rem,3.5svh,2.5rem))] pt-[calc(max(10px,env(safe-area-inset-top))+clamp(4rem,9svh,5.5rem))] lg:justify-center lg:pb-[clamp(2rem,6svh,4.5rem)] lg:pt-[clamp(7rem,15svh,9rem)]"
    >
      <div className="mx-auto grid w-full max-w-[1440px] items-center gap-6 px-5 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:items-stretch max-lg:gap-[clamp(0.5rem,2.5svh,2rem)] hero-wide:flex-row! hero-wide:items-center! md:px-10 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:gap-[clamp(1.5rem,3vw,3.5rem)]">
        <div data-hero-copy className="relative z-10 @container max-lg:order-1 hero-wide:order-none! hero-wide:w-[44%]">
          {/* Sized by its own column (and capped by the viewport height), so it fits at every desktop width. */}
          <h1
            id="hero-title"
            className="font-display font-semibold uppercase leading-[0.84] text-white text-[clamp(2.6rem,min(18.5cqi,10.5svh),8rem)] lg:text-[clamp(3.4rem,min(16cqi,12svh),8rem)]"
          >
            <span className="block overflow-hidden pb-1">
              <span data-word className="inline-block whitespace-nowrap">Cravings?</span>
            </span>
            <span className="block overflow-hidden pb-2">
              <span data-word className="inline-block -rotate-2 whitespace-nowrap">YEET it.</span>
            </span>
          </h1>

          <div className="mt-[clamp(0.75rem,2.5svh,2rem)] flex flex-row items-center gap-3 sm:gap-4 lg:mt-9 lg:flex-wrap">
            <span data-hero-cta className="max-lg:flex-1 lg:inline-block">
              <StickerButton href="/menu" surface="red" className="w-full whitespace-nowrap max-lg:min-h-11 max-lg:px-3! max-lg:py-[clamp(0.6rem,1.9svh,1.1rem)]! lg:w-auto">
                Menu
              </StickerButton>
            </span>
            <span data-hero-cta className="max-lg:flex-1 lg:inline-block">
              <StickerButton href={SITE.orderUrl} surface="red" className="w-full whitespace-nowrap max-lg:min-h-11 max-lg:px-3! max-lg:py-[clamp(0.6rem,1.9svh,1.1rem)]! lg:w-auto">
                Order now
              </StickerButton>
            </span>
          </div>
        </div>

        {/* Product composition: one box, sized by its column and the viewport height. The outlined type and the
            food share it and are sized in its width, so they always scale as one artwork. */}
        <div className="relative max-lg:order-2 max-lg:min-h-64 max-lg:flex-1 max-lg:-mb-[calc(max(0px,env(safe-area-inset-bottom))+clamp(1rem,3.5svh,2.5rem))] hero-wide:order-none! hero-wide:mb-0! hero-wide:min-h-56! hero-wide:self-stretch! lg:mb-[calc(-1*clamp(2rem,6svh,4.5rem)_-_1.5rem)] lg:self-end">
          {/* Below lg this fills the free height and is what the box measures itself against. On phones the box
              runs a little past the side padding (the picture has clear margins there, so nothing is cut). */}
          <div className="max-lg:absolute max-lg:inset-x-[-1rem] max-lg:inset-y-0 max-lg:flex max-lg:items-end max-lg:justify-center max-lg:[container-type:size] hero-wide:inset-x-0! hero-wide:items-center!">
          <div className="@container relative mx-auto max-lg:aspect-[1024/1535] max-lg:w-[min(100cqw,calc(100cqh*1024/1535))] max-lg:shrink-0 lg:h-[calc(100svh_-_clamp(7rem,15svh,9rem)_+_1.5rem)] lg:w-full">
            {/* Outlined type, behind the picture: straight, centred, across the wing */}
            <div data-depth="8" className="absolute inset-x-0 top-[12%] z-0 flex justify-center" aria-hidden="true">
              <div data-exit="type">
                <span
                  data-enter="type"
                  className="block whitespace-nowrap text-center font-display text-[min(52cqw,29vw)] font-bold lg:text-[38cqw] uppercase leading-none text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.55)]"
                >
                  Yeet
                </span>
              </div>
            </div>

            {/* The picture: as tall as the box and centred, the focal point and LCP image. On desktop the box runs
                to the hero's bottom edge (and a little past it, hidden), so the wrist always meets the strip.
                Hovering it (the bite cursor) or tapping the chicken nudges it. */}
            <div data-depth="12" className="absolute inset-y-0 left-1/2 z-[2] aspect-[1024/1535] -translate-x-1/2">
              <div data-exit="food" className="h-full">
                <div
                  data-bite={bite ? "" : undefined}
                  className="h-full transition-[rotate,scale] duration-500 ease-out data-bite:-rotate-1 data-bite:scale-[1.02] [@media(hover:hover)]:hover:-rotate-1 [@media(hover:hover)]:hover:scale-[1.02]"
                >
                  <div data-enter="food" className="bite-cursor relative h-full">
                    <Image
                      data-lcp
                      src={food.src}
                      alt={food.alt}
                      width={food.width}
                      height={food.height}
                      loading="eager"
                      fetchPriority="high"
                      sizes="(min-width: 1024px) 520px, 70vw"
                      className="h-full w-full object-contain"
                    />
                    {/* The chicken's area of the picture */}
                    <div onClick={onBite} data-bite-zone className="absolute left-[32%] top-[1%] h-[60%] w-[50%] rounded-[42%]">
                      {bite ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white font-display text-[11px] uppercase tracking-wider text-brand shadow-[0_4px_12px_-4px_rgba(0,0,0,0.4)]"
                          style={{ left: `${bite.x}%`, top: `${bite.y}%` }}
                        >
                          Bite me
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
