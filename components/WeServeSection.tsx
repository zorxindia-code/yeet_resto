"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { SmartLink } from "@/components/SmartLink";
import { StickerButton } from "@/components/StickerButton";
import { gsap, registerGsap, prefersReducedMotion } from "@/lib/motion";
import type { CategoryId } from "@/lib/menu";
import { STICKERS } from "@/lib/assets";

type Item = {
  label: string;
  /** Finished sticker artwork (die-cut border and outline included), from lib/assets. */
  sticker: { src: string; width: number; height: number };
  /** Lettering artwork, its width as a share of the sticker's width, and whether it is centred over it. */
  lettering: { src: string; width: number; height: number; size: number; center?: boolean };
  category: CategoryId;
  /** ≥768px: position and width as percentages of the composition box (full class names, so Tailwind sees them). */
  place: string;
  /** Resting tilt (deg) and where the sticker is slapped in from (percent of its own size, deg). */
  tilt: number;
  from: { x: number; y: number; r: number };
  /** Phones: small vertical stagger in the 2×2 grid. */
  phone: string;
};

// The four featured categories, as the supplied sticker artwork, each linked to its menu category.
const ITEMS: Item[] = [
  {
    label: "Burger",
    sticker: STICKERS.burger.art,
    lettering: { ...STICKERS.burger.lettering, size: 84 },
    category: "smash-burgers",
    place: "md:left-[1%] md:top-[30%] md:w-[21%]",
    tilt: -5,
    from: { x: -40, y: 25, r: -28 },
    phone: "mt-6",
  },
  {
    label: "Wings",
    sticker: STICKERS.wings.art,
    lettering: { ...STICKERS.wings.lettering, size: 66 },
    category: "wings",
    place: "md:left-[27%] md:top-[14%] md:w-[20%]",
    tilt: 4,
    from: { x: 0, y: -45, r: 24 },
    phone: "",
  },
  {
    label: "Wrap",
    sticker: STICKERS.wrap.art,
    lettering: { ...STICKERS.wrap.lettering, size: 58 },
    category: "zinger-wraps",
    place: "md:left-[51%] md:top-[40%] md:w-[25%]",
    tilt: -3,
    from: { x: 30, y: 40, r: -22 },
    phone: "mt-6",
  },
  {
    label: "Shake",
    sticker: STICKERS.shake.art,
    lettering: { ...STICKERS.shake.lettering, size: 104, center: true },
    category: "refreshments",
    place: "md:right-[6%] md:top-[0%] md:w-[14%]",
    tilt: 5,
    from: { x: 40, y: -30, r: 26 },
    phone: "mx-auto w-[64%] md:mx-0",
  },
];

/**
 * WE SERVE (a full-screen section): the four supplied food stickers with their category lettering over oversized outlined lettering, on the brand red. On entering the viewport the lettering
 * appears, then the stickers slap on one after another and stay put. Each sticker opens its menu
 * category; hover gives a small lift and turn on devices with a pointer.
 */
/**
 * `categoryNames` comes from the server page (app/page.tsx), so the full menu dataset never ships in the
 * homepage's client JavaScript just to look up four names.
 */
export function WeServeSection({ categoryNames }: { categoryNames: Partial<Record<CategoryId, string>> }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const type = root.querySelector("[data-serve-type]");
      const stickers = gsap.utils.toArray<HTMLElement>("[data-serve-enter]", root);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: "top 70%", once: true } });
      if (type) tl.fromTo(type, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "power2.out" }, 0);
      stickers.forEach((el, i) => {
        const { from } = ITEMS[i];
        tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.25 + i * 0.16).fromTo(
          el,
          { xPercent: from.x, yPercent: from.y, rotation: from.r, scale: 1.45 },
          { xPercent: 0, yPercent: 0, rotation: 0, scale: 1, duration: 0.6, ease: "back.out(1.4)" },
          0.25 + i * 0.16,
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="categories" data-surface="red" aria-labelledby="serve-title" className="surface-red relative flex min-h-[100svh] flex-col justify-center overflow-hidden py-[clamp(4rem,7vw,9rem)]">
      <h2 id="serve-title" className="sr-only">
        We serve burgers, wings, wraps and shakes
      </h2>
      <div className="fluid-container">
        {/* The artwork fills the container; on short or very wide screens it is also capped by the viewport
            height (minus the padding and button, which scale with the viewport width), so it always fits. */}
        <div className="relative mx-auto w-full @container md:w-[min(100%,calc((100svh_-_20vw)*2.3))]">
          {/* Oversized outlined lettering behind the stickers */}
          {/* Left-aligned, as in the reference: WE upper left, SERVE (much wider) directly below, same start. */}
          <div data-serve-type aria-hidden="true" className="pointer-events-none absolute left-[4%] top-[2%] md:left-[7%] md:top-[-2%]">
            <p className="text-left font-display text-[23cqw] uppercase leading-[0.84] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.4)] md:text-[20cqw]">
              We
              <br />
              Serve
            </p>
          </div>

          {/* Phones: a staggered 2×2 grid. ≥768px: an art-directed arrangement inside one box. */}
          <ul className="relative grid grid-cols-2 gap-x-5 gap-y-8 py-6 md:block md:aspect-[2.3/1] md:py-0">
            {ITEMS.map((item) => {
              const name = categoryNames[item.category] ?? item.label;
              return (
                <li key={item.label} className={`${item.phone} md:absolute md:mt-0 ${item.place}`}>
                  <div data-serve-enter>
                    <SmartLink
                      href={`/menu?cat=${item.category}`}
                      data-cursor="EXPLORE"
                      aria-label={`${item.label}: see ${name} on the menu`}
                      className="group relative block outline-none"
                      // Room above the sticker for the lettering, which overlaps the sticker's top edge.
                      style={{ rotate: `${item.tilt}deg`, paddingTop: `${((item.lettering.size * item.lettering.height) / item.lettering.width) * 0.45}%` }}
                    >
                      <span className="block transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:-translate-y-[4%] [@media(hover:hover)]:group-hover:rotate-2 [@media(hover:hover)]:group-hover:scale-[1.05] group-focus-visible:scale-[1.05]">
                        <Image
                          src={item.sticker.src}
                          alt=""
                          width={item.sticker.width}
                          height={item.sticker.height}
                          sizes="(min-width: 768px) 24vw, 45vw"
                          className="food-sticker h-auto w-full"
                        />
                        {/* The category lettering: a second sticker overlapping the photo's top edge */}
                        <Image
                          src={item.lettering.src}
                          alt=""
                          width={item.lettering.width}
                          height={item.lettering.height}
                          sizes={`(min-width: 768px) ${Math.round(item.lettering.size * 0.28)}vw, ${Math.round(item.lettering.size * 0.45)}vw`}
                          className="absolute top-0 h-auto -rotate-3 drop-shadow-[0_3px_3px_rgba(60,0,0,0.3)]"
                          style={{ width: `${item.lettering.size}%`, left: item.lettering.center ? `${(100 - item.lettering.size) / 2}%` : "-2%" }}
                        />
                      </span>
                    </SmartLink>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-[clamp(2rem,3.5cqi,4.5rem)] flex justify-center">
          <StickerButton href="/menu" surface="red" className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]!">
            Menu
          </StickerButton>
        </div>
      </div>
    </section>
  );
}
