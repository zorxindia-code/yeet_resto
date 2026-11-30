"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, registerGsap, prefersReducedMotion, isDesktopFine } from "@/lib/motion";
import { FoodIcon } from "@/components/icons/FoodIcons";
import { FoodIconPattern } from "@/components/FoodIconPattern";
import { StickerButton } from "@/components/StickerButton";
import { SITE } from "@/lib/site";
import { PHOTOS } from "@/lib/assets";
import { MediaImage } from "@/components/MediaImage";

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
 * - 768–1023px: copy above the composition, which is sized to fit the remaining height.
 * - Phones: full-bleed photo with the copy on its lower third.
 *
 * Each product has up to three wrapper layers so motions never fight:
 *   [data-depth]  → mouse parallax (x/y) and scroll exit (xPercent/yPercent)
 *   hover layer   → CSS-only hover transforms
 *   [data-enter]  → GSAP entrance, in percentages of the element itself, ending at its CSS position
 * With motion disabled the composition renders in its final, static state.
 */
export function HeroSection() {
  const ref = useRef<HTMLElement>(null);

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
      className="surface-red paper-texture relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden pb-24 pt-28 md:block md:pb-12 md:pt-32 lg:flex lg:justify-center lg:pb-[clamp(2rem,6svh,4.5rem)] lg:pt-[clamp(7rem,15svh,9rem)]"
    >
      <div data-hero-pattern className="absolute inset-0 -z-10">
        <FoodIconPattern tone="red" density="low" />
      </div>

      {/* Phones: full-bleed photo with the copy on its lower third. Desktop keeps the cutout composition. */}
      <div className="absolute inset-0 -z-[5] md:hidden" aria-hidden="true">
        {/* Phone LCP image; never downloaded on wider screens. */}
        <MediaImage
          skip="(min-width: 768px)"
          data-lcp
          src={PHOTOS.mobile.hero.src}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: PHOTOS.mobile.hero.position }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[68%] bg-gradient-to-t from-black/80 via-black/45 to-transparent" />
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 md:px-10 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:gap-[clamp(1.5rem,3vw,3.5rem)]">
        <div data-hero-copy className="relative z-10 @container">
          {/* Sized by its own column (and capped by the viewport height), so it fits at every desktop width. */}
          <h1
            id="hero-title"
            className="font-display font-semibold uppercase leading-[0.84] text-white text-[clamp(3.4rem,7vw,6.4rem)] lg:text-[clamp(3.4rem,min(16cqi,12svh),8rem)]"
          >
            <span className="block overflow-hidden pb-1">
              <span data-word className="inline-block whitespace-nowrap">Cravings?</span>
            </span>
            <span className="block overflow-hidden pb-2">
              <span data-word className="inline-block -rotate-2 whitespace-nowrap">YEET it.</span>
            </span>
          </h1>

          <div className="mt-9 flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            <span data-hero-cta className="block sm:inline-block">
              <StickerButton href="/menu" surface="red" className="w-full whitespace-nowrap sm:w-auto">
                Menu
              </StickerButton>
            </span>
            <span data-hero-cta className="hidden md:inline-block">
              <StickerButton href={SITE.orderUrl} surface="red" className="w-full whitespace-nowrap sm:w-auto">
                Order now
              </StickerButton>
            </span>
          </div>
        </div>

        {/* Product composition: one box, sized by its column and the viewport height; every layer is
            placed in percentages of it. */}
        <div className="relative hidden md:block">
          <div className="@container relative mx-auto aspect-[1/0.9] w-[clamp(16rem,calc((100svh_-_33rem)/0.9),100%)] max-w-[640px] lg:ml-auto lg:mr-0 lg:w-[clamp(18rem,calc((100svh_-_11.5rem)/0.9),100%)] lg:max-w-none">
            {/* Outlined type, behind the food (its 6° tilt lifts one corner, so it starts a little below the top) */}
            <div data-depth="8" className="absolute left-[-2%] top-[4%] z-0" aria-hidden="true">
              <div data-exit="type">
                <span
                  data-enter="type"
                  className="block -rotate-6 font-display text-[34cqw] font-bold uppercase leading-none text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.55)]"
                >
                  Yeet
                </span>
              </div>
            </div>

            {/* Fries, tucked behind the burger */}
            <div data-depth="16" className="absolute bottom-[17%] right-[1%] z-[1] w-[37%]">
              <div data-exit="fries">
                <div data-enter="fries">
                  <Image
                    src={fries.src}
                    alt={fries.alt}
                    width={fries.width}
                    height={fries.height}
                    sizes="(min-width: 1024px) 270px, 37vw"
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
            <div data-depth="10" className="absolute bottom-[11%] left-[5%] z-[2] w-[80%]">
              <div data-exit="burger">
                <div className="transition-[rotate,scale] duration-500 ease-out hover:rotate-2 hover:scale-[1.03]" data-cursor="BITE ME">
                  <div data-enter="burger">
                    {/* Desktop LCP image; phones (photo hero) never download it. */}
                    <MediaImage
                      skip="(max-width: 767px)"
                      data-lcp
                      src={burger.src}
                      alt={burger.alt}
                      width={burger.width}
                      height={burger.height}
                      loading="eager"
                      fetchPriority="high"
                      sizes="(min-width: 1024px) 580px, 80vw"
                      className="h-auto w-full -rotate-3"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Crispy chicken in front; its small overhang stays within the column gap */}
            <div data-depth="22" className="absolute bottom-[1%] left-[-3%] z-[3] w-[46%]">
              <div data-exit="chicken">
                <div data-enter="chicken">
                  <Image
                    src={drumstick.src}
                    alt={drumstick.alt}
                    width={drumstick.width}
                    height={drumstick.height}
                    sizes="(min-width: 1024px) 330px, 46vw"
                    className="h-auto w-full -rotate-[14deg]"
                  />
                </div>
              </div>
            </div>

            {/* The YEET logo sticker, upper right */}
            <div data-depth="18" className="absolute right-[0%] top-[4%] z-[4] w-[32%]">
              <div data-enter="sticker">
                <Image src="/brand/yeet-logo.png" alt="" width={1080} height={579} sizes="(min-width: 1024px) 230px, 32vw" className="logo-die-cut h-auto w-full rotate-[8deg]" />
              </div>
            </div>

            {/* Packaging-icon accents */}
            <div data-float className="absolute left-[2%] top-[38%] z-[1] w-[11%]" aria-hidden="true">
              <FoodIcon name="juice" className="sticker-edge h-auto w-full -rotate-12" />
            </div>
            <div data-float className="absolute right-[34%] top-[0%] z-[1] w-[9%]" aria-hidden="true">
              <FoodIcon name="popcorn" className="sticker-edge h-auto w-full rotate-12" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
