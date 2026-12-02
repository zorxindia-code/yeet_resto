"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { gsap, ScrollTrigger, registerGsap, prefersReducedMotion, isDesktopFine } from "@/lib/motion";
import { FoodIcon } from "@/components/icons/FoodIcons";
import { FoodIconPattern } from "@/components/FoodIconPattern";
import { StickerButton } from "@/components/StickerButton";
import { SITE } from "@/lib/site";
import { PHOTOS } from "@/lib/assets";

const { burger, drumstick, fries } = PHOTOS.hero;

/**
 * Hero: oversized type on the left; on the right an open, art-directed product composition
 * (transparent burger, drumstick and fries photography, outlined YEET type, the logo sticker and two
 * packaging icons) over a faint packaging-icon pattern.
 *
 * Layout
 * - The first screen is entirely the hero: it is one viewport tall; the tilted yellow marquee below it
 *   (red above its middle) is the hand-off to the white About section.
 * - ≥1024px: a fluid two-column grid (about 45/55). The composition is one box, sized by its column
 *   and by the viewport height, and every layer is placed in percentages of that box (the outlined
 *   type is sized in container units), so it scales as one artwork on every screen.
 * - Below 1024px: the same composition in a taller box above the headline and buttons. The box
 *   takes the height the copy leaves free, so everything fits one screen. Held sideways (hero-wide in
 *   app/globals.css), the copy and composition sit side by side, as on desktop.
 *
 * Each product has up to three wrapper layers so motions never fight:
 *   [data-depth]  → mouse parallax (x/y) and scroll exit (xPercent/yPercent)
 *   hover layer   → CSS-only hover transforms
 *   [data-enter]  → GSAP entrance, in percentages of the element itself, ending at its CSS position
 * With motion disabled the composition renders in its final, static state.
 */
export function HeroSection() {
  const ref = useRef<HTMLElement>(null);

  // Touch version of the desktop BITE ME cursor: a tap shows the badge there and nudges the burger.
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
        .fromTo(q("[data-enter='shadow']"), { opacity: 0, scaleX: 0.5 }, { opacity: 1, scaleX: 1, duration: 1 }, 0.15)
        // Transform only: the burger is the LCP image, so it is never hidden with opacity.
        .fromTo(
          q("[data-enter='burger']"),
          { yPercent: 45, rotation: -12, scale: 0.86 },
          { yPercent: 0, rotation: 0, scale: 1, duration: 1.15, ease: "power4.out" },
          0.1,
        )
        .fromTo(
          q("[data-enter='fries']"),
          { xPercent: 50, yPercent: 35, rotation: 24, opacity: 0 },
          { xPercent: 0, yPercent: 0, rotation: 0, opacity: 1, duration: 1 },
          0.3,
        )
        .fromTo(
          q("[data-enter='chicken']"),
          { xPercent: -50, yPercent: 60, rotation: -40, opacity: 0 },
          { xPercent: 0, yPercent: 0, rotation: 0, opacity: 1, duration: 1 },
          0.38,
        )
        // The logo sticker switches on instantly (never half-transparent), then slaps down.
        .fromTo(q("[data-enter='sticker']"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.75)
        .fromTo(q("[data-enter='sticker']"), { scale: 1.8, rotation: -28 }, { scale: 1, rotation: 0, duration: 0.5, ease: "power4.out" }, 0.75)
        .fromTo(q("[data-hero-cta]"), { y: 24, scale: 0.94 }, { y: 0, scale: 1, duration: 0.5, stagger: 0.08, ease: "back.out(1.6)" }, 0.85);

      // Wait for the homepage loader if it is covering the page.
      const loader = document.documentElement.dataset.intro;
      if (loader === "play" || loader === "refresh") {
        window.addEventListener("yeet:intro-done", () => intro.play(), { once: true });
      } else {
        intro.play();
      }

      // The two packaging icons drift gently, only while the hero is on screen.
      const float = gsap.to(q("[data-float]"), {
        yPercent: -12,
        rotation: "+=4",
        duration: 2.6,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        stagger: 0.7,
        paused: true,
      });
      ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top", onToggle: (self) => (self.isActive ? float.play() : float.pause()) });

      // Scroll exit: products part ways as the next section slides over.
      const exit = { trigger: root, start: "top top", end: "bottom top", scrub: true } as const;
      gsap.to(q("[data-exit='burger']"), { yPercent: -16, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-exit='fries']"), { xPercent: 22, yPercent: -10, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-exit='chicken']"), { xPercent: -24, yPercent: -4, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-exit='type']"), { yPercent: 24, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-hero-copy]"), { yPercent: -10, opacity: 0.25, ease: "none", scrollTrigger: exit });
      gsap.to(q("[data-hero-pattern]"), { yPercent: -10, ease: "none", scrollTrigger: exit });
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
      <div data-hero-pattern className="absolute inset-0 -z-10">
        <FoodIconPattern tone="red" density="low" />
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] items-center gap-6 px-5 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:items-stretch max-lg:gap-[clamp(0.5rem,2.5svh,2rem)] hero-wide:flex-row! hero-wide:items-center! md:px-10 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:gap-[clamp(1.5rem,3vw,3.5rem)]">
        <div data-hero-copy className="relative z-10 @container max-lg:order-2 hero-wide:order-none! hero-wide:w-[44%]">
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

        {/* Product composition: one box, sized by its column and the viewport height; every layer is
            placed in percentages of it. */}
        <div className="relative max-lg:min-h-56 max-lg:flex-1 hero-wide:self-stretch!">
          {/* Below lg this fills the free height and is what the box measures itself against. */}
          <div className="max-lg:absolute max-lg:inset-0 max-lg:flex max-lg:items-center max-lg:justify-center max-lg:[container-type:size]">
          <div className="@container relative mx-auto max-lg:h-[min(100cqh,130cqw)] max-lg:shrink-0 max-lg:w-[min(100cqw,calc(100cqh/1.1))] lg:aspect-[1/0.9] lg:ml-auto lg:mr-0 lg:w-[clamp(18rem,calc((100svh_-_11.5rem)/0.9),100%)] lg:max-w-none">
            {/* Outlined type, behind the food (its 6° tilt lifts one corner, so it starts a little below the top) */}
            <div data-depth="8" className="absolute left-[2%] top-[11%] z-0 lg:left-[-2%] lg:top-[4%]" aria-hidden="true">
              <div data-exit="type">
                <span
                  data-enter="type"
                  className="block -rotate-6 font-display text-[43cqw] font-bold lg:text-[34cqw] uppercase leading-none text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.55)]"
                >
                  Yeet
                </span>
              </div>
            </div>

            {/* Fries, tucked behind the burger */}
            <div data-depth="16" className="absolute bottom-[21%] right-0 z-[1] w-[39%] lg:bottom-[17%] lg:right-[1%] lg:w-[37%]">
              <div data-exit="fries">
                <div data-enter="fries">
                  <Image
                    src={fries.src}
                    alt={fries.alt}
                    width={fries.width}
                    height={fries.height}
                    sizes="(min-width: 1024px) 270px, 39vw"
                    className="h-auto w-full rotate-[8deg]"
                  />
                </div>
              </div>
            </div>

            {/* Contact shadow */}
            <div
              aria-hidden="true"
              data-enter="shadow"
              className="absolute bottom-[9%] left-[10%] z-[1] h-[10%] w-[72%]"
              style={{ background: "radial-gradient(closest-side, rgba(70,0,0,0.55), rgba(70,0,0,0))" }}
            />

            {/* Signature burger: the focal point and LCP image */}
            <div data-depth="10" className="absolute bottom-[13%] left-[2%] z-[2] w-[88%] lg:bottom-[11%] lg:left-[5%] lg:w-[80%]">
              <div data-exit="burger">
                <div onClick={onBite} data-bite={bite ? "" : undefined} className="relative transition-[rotate,scale] duration-500 ease-out hover:rotate-2 hover:scale-[1.03] data-bite:rotate-2 data-bite:scale-[1.03]" data-cursor="BITE ME">
                  <div data-enter="burger">
                    {/* LCP image on every screen. */}
                    <Image
                      data-lcp
                      src={burger.src}
                      alt={burger.alt}
                      width={burger.width}
                      height={burger.height}
                      loading="eager"
                      fetchPriority="high"
                      sizes="(min-width: 1024px) 580px, 88vw"
                      className="h-auto w-full -rotate-3"
                    />
                  </div>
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

            {/* Crispy chicken in front; its small overhang stays within the column gap */}
            <div data-depth="22" className="absolute bottom-[2%] left-[1%] z-[3] w-[48%] lg:bottom-[1%] lg:left-[-3%] lg:w-[46%]">
              <div data-exit="chicken">
                <div data-enter="chicken">
                  <Image
                    src={drumstick.src}
                    alt={drumstick.alt}
                    width={drumstick.width}
                    height={drumstick.height}
                    sizes="(min-width: 1024px) 330px, 48vw"
                    className="h-auto w-full -rotate-[14deg]"
                  />
                </div>
              </div>
            </div>

            {/* The YEET logo sticker, upper right (desktop layout only: the mobile nav capsule already shows the logo) */}
            <div data-depth="18" className="absolute right-0 top-[4%] z-[4] w-[32%] max-lg:hidden">
              <div data-enter="sticker">
                <Image src="/brand/yeet-logo.png" alt="" width={1080} height={579} sizes="(min-width: 1024px) 230px, 32vw" className="logo-die-cut h-auto w-full rotate-[8deg]" />
              </div>
            </div>

            {/* Packaging-icon accents */}
            <div data-float className="absolute left-0 top-[33%] z-[1] w-[12%] lg:left-[2%] lg:top-[38%] lg:w-[11%]" aria-hidden="true">
              <FoodIcon name="juice" className="sticker-edge h-auto w-full -rotate-12" />
            </div>
            <div data-float className="absolute right-[44%] top-[1%] z-[1] w-[11%] lg:right-[34%] lg:top-0 lg:w-[9%]" aria-hidden="true">
              <FoodIcon name="popcorn" className="sticker-edge h-auto w-full rotate-12" />
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
