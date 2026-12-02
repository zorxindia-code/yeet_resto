"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { SmartLink } from "@/components/SmartLink";
import { StickerButton } from "@/components/StickerButton";
import { gsap, ScrollTrigger, registerGsap, prefersReducedMotion, stickerSlap, type StickerEdge } from "@/lib/motion";
import type { CategoryId } from "@/lib/menu";
import { WE_SERVE_ART } from "@/lib/assets";

type Asset = { src: string; width: number; height: number };
/** One sticker placed in the composition: position and width in % of the composition box. */
type Placed = { asset: Asset | null; mobile: string; desktop: string; edge: StickerEdge; from: { x: number; y: number; r: number } };
type Group = { label: string; category: CategoryId; art: Placed; text: Placed };

// Positions measured from the approved reference (as % of the composition box). Desktop follows the
// reference exactly; phones use a taller box with the same pairs, so nothing becomes too small to read.
// Full class names (not built at runtime) so Tailwind generates them.
const GROUPS: Group[] = [
  {
    label: "Burger",
    category: "smash-burgers",
    art: { asset: WE_SERVE_ART.burger.art, mobile: "left-[3%] top-[3%] w-[31%]", desktop: "md:left-[11.8%] md:top-[9%] md:w-[17.1%]", edge: "left", from: { x: -18, y: -14, r: -8 } },
    text: { asset: WE_SERVE_ART.burger.text, mobile: "left-[24%] top-[27%] w-[38%]", desktop: "md:left-[21.5%] md:top-[35.5%] md:w-[20.9%]", edge: "bottom", from: { x: -10, y: -20, r: -6 } },
  },
  {
    label: "Fries",
    category: "fries-sides",
    art: { asset: WE_SERVE_ART.fries.art, mobile: "left-[63%] top-[22%] w-[24%]", desktop: "md:left-[54.4%] md:top-[36.7%] md:w-[13.3%]", edge: "bottom", from: { x: 6, y: -22, r: 6 } },
    text: { asset: WE_SERVE_ART.fries.text, mobile: "left-[62%] top-[5%] w-[32%]", desktop: "md:left-[46.8%] md:top-[14.2%] md:w-[14.6%]", edge: "bottom", from: { x: 8, y: -20, r: 6 } },
  },
  {
    label: "Wings",
    category: "wings",
    art: { asset: WE_SERVE_ART.wings.art, mobile: "left-[22%] top-[66%] w-[36%]", desktop: "md:left-[30.8%] md:top-[72.4%] md:w-[19.6%]", edge: "bottom", from: { x: -8, y: -22, r: -6 } },
    text: { asset: WE_SERVE_ART.wings.text, mobile: "left-[3%] top-[56%] w-[30%]", desktop: "md:left-[12.7%] md:top-[71%] md:w-[13.9%]", edge: "bottom", from: { x: -12, y: -18, r: -6 } },
  },
  {
    label: "Juice",
    category: "refreshments",
    art: { asset: WE_SERVE_ART.juice.art, mobile: "left-[64%] top-[60%] w-[25%]", desktop: "md:left-[73.2%] md:top-[58.8%] md:w-[13.5%]", edge: "right", from: { x: 18, y: -14, r: 8 } },
    text: { asset: WE_SERVE_ART.juice.text, mobile: "left-[63%] top-[45%] w-[32%]", desktop: "md:left-[83.9%] md:top-[44.9%] md:w-[14.6%]", edge: "bottom", from: { x: 12, y: -20, r: 6 } },
  },
];

/** Scrolling (in viewport heights) while WE SERVE is pinned, and where in that range each pair slaps on. */
const PIN_LENGTH = 1.5;
const STEP_AT = [0.1, 0.3, 0.5, 0.7];
/**
 * Peel-off per sticker, in the same order as GROUPS ([art, text]). `dir`: which way it peels and drifts
 * as it falls (-1 left, 1 right). It lifts from the opposite top corner, stays hinged at the bottom
 * corner on its `dir` side and folds over it, so it always falls downwards. `peel` = how far it folds
 * over (past 90° the light backing shows), `flip` = the angle it turns back to while falling (face up
 * again, so the food stays recognisable), `spin` = rotation while falling.
 */
const PEEL: { dir: -1 | 1; peel: number; flip: number; spin: number }[][] = [
  [{ dir: -1, peel: 112, flip: 38, spin: -16 }, { dir: -1, peel: 104, flip: 30, spin: 10 }],
  [{ dir: 1, peel: 108, flip: 34, spin: 14 }, { dir: 1, peel: 100, flip: 26, spin: -9 }],
  [{ dir: -1, peel: 110, flip: 40, spin: -12 }, { dir: -1, peel: 102, flip: 28, spin: 8 }],
  [{ dir: 1, peel: 114, flip: 36, spin: 18 }, { dir: 1, peel: 100, flip: 30, spin: -10 }],
];
const hinge = (dir: -1 | 1) => (dir < 0 ? { transformOrigin: "0% 100%", "--peel-x": -1, "--peel-y": -1 } : { transformOrigin: "100% 100%", "--peel-x": -1, "--peel-y": 1 });

/**
 * WE SERVE: the approved reference translated into one responsive composition. Outlined WE / SERVE
 * (centred, SERVE much wider) sits behind eight independently placed brand stickers (four
 * illustrations, four text graphics), on the brand red; the MENU button sits below.
 *
 * STICK → STAY → PEEL → FALL:
 * 1. The section pins once it fills the screen. While pinned, scrolling slaps the pairs on one at a
 *    time (BURGER → FRIES → WINGS → JUICE; the illustration first, its text a beat later), then the
 *    finished composition holds for the last 30% of the pin. Scrolling back peels each pair off again.
 * 2. After the pin, the section scrolls away normally. Progress runs from the next section's top
 *    entering the screen (0) to it reaching the top (1), so 0.5 is the 50/50 split. Stickers stay put
 *    until 0.35, lift a corner (0.35 to 0.47), peel over with their light backing showing (around 0.5),
 *    then drop across the boundary through the next section with gravity-like easing, turning face up
 *    again as they fall, and leave past the bottom of the screen by 1. Stickers that had already scrolled
 *    above the screen fall back into view, so every one of them visibly crosses into the next section.
 *    It is scrubbed, so it stops when scrolling stops and plays back when scrolling up.
 * Each sticker links to its menu category. `categoryNames` comes from the server page, so the menu
 * dataset never ships in the homepage's client JavaScript.
 */
export function WeServeSection({ categoryNames }: { categoryNames: Partial<Record<CategoryId, string>> }) {
  const ref = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const vh = () => window.innerHeight;
      const type = root.querySelector("[data-serve-type]");
      if (type) {
        gsap.fromTo(type, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "power2.out", scrollTrigger: { trigger: root, start: "top 85%", once: true } });
      }

      // 1. Pin (no scroll locking: the pin just holds the section while the page scrolls on).
      const pin = ScrollTrigger.create({
        trigger: root,
        start: () => (root.offsetHeight <= vh() + 1 ? "top top" : "bottom bottom"),
        end: () => `+=${Math.round(vh() * PIN_LENGTH)}`,
        pin: true,
        // Our own (React-rendered) spacer: GSAP otherwise wraps the section in a new element itself,
        // outside React, and when Next.js hides the homepage (on /menu) and shows it again on Back,
        // that wrapper ended up at the top of the page with WE SERVE inside it.
        pinSpacer: spacerRef.current,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      });

      const exit = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      GROUPS.forEach((g, i) => {
        const parts = [g.art, g.text]
          .map((placed, k) => {
            const id = `${i}-${k}`;
            const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(`[data-serve-link="${id}"] ${sel}`);
            const link = root.querySelector<HTMLElement>(`[data-serve-link="${id}"]`);
            const el = q("[data-serve-sticker]");
            const fall = q("[data-serve-fall]");
            const flap = q("[data-serve-flap]");
            const shadow = q("[data-serve-shadow]");
            if (!link || !el || !fall || !flap || !shadow) return null;
            gsap.set(el, { autoAlpha: 0 });

            // 2. Peel-off (positions are progress 0–1 of the exit; a short stagger per pair and part).
            const p = PEEL[i][k];
            const at = 0.35 + i * 0.04 + k * 0.018;
            gsap.set(flap, { "--peel": 0 });
            exit
              .to(flap, { "--peel": 9, duration: 0.12, ease: "sine.inOut" }, at) // a corner lifts
              .to(shadow, { autoAlpha: 0.3, xPercent: p.dir * -2, yPercent: 3, duration: 0.12, ease: "sine.inOut" }, at)
              .to(flap, { "--peel": p.peel, duration: 0.16, ease: "power1.in" }, at + 0.12) // peels over: the backing shows
              .to(shadow, { autoAlpha: 0, duration: 0.1 }, at + 0.2) // free of the surface
              .to(
                fall,
                {
                  // From its spot to just below the screen at the end (the section's bottom is then at the
                  // screen's top), drifting outwards: it falls through the whole next-section view.
                  y: () => root.getBoundingClientRect().bottom - link.getBoundingClientRect().top + vh() * 1.08,
                  x: () => p.dir * window.innerWidth * (k ? 0.08 : 0.12),
                  rotation: p.spin,
                  duration: 1 - (at + 0.2),
                  ease: "sine.in", // light paper: accelerates gently, never drops like a weight
                },
                at + 0.2,
              )
              .to(flap, { "--peel": p.flip, duration: 0.3, ease: "sine.inOut" }, at + 0.28) // turns face up as it drops
              .to(fall, { autoAlpha: 0, duration: 0.05 }, 0.95); // gone by the time the next section fills the screen
            return { link, slap: stickerSlap(el, { from: placed.from, edge: placed.edge }), src: placed.asset?.src };
          })
          .filter((t) => t !== null);

        let calls: gsap.core.Tween[] = [];
        ScrollTrigger.create({
          start: () => pin.start + (pin.end - pin.start) * STEP_AT[i],
          end: "max",
          onEnter: () => {
            calls = parts.map((part, k) =>
              gsap.delayedCall(k * 0.07, () => {
                // The peel's backing and contact shadow are cut from the same (already loaded) file.
                if (part.src) part.link.style.setProperty("--peel-src", `url("${part.src}")`);
                part.slap.play();
              }),
            );
          },
          onLeaveBack: () => {
            calls.forEach((c) => c.kill());
            parts.forEach((part) => part.slap.reverse());
          },
        });
      });
      exit.set({}, {}, 1); // exactly 1 long, so timeline time = exit progress

      const exitStart = () => pin.end + Math.max(0, root.offsetHeight - vh()); // the next section starts to show
      let peeling = false;
      ScrollTrigger.create({
        start: exitStart,
        end: () => exitStart() + vh(), // the next section reaches the top
        animation: exit,
        scrub: 0.35,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          // Lifted and falling stickers are decoration: never let them catch clicks meant for the next section.
          if (self.progress > 0.3 !== peeling) {
            peeling = !peeling;
            root.toggleAttribute("data-peeling", peeling);
          }
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const sticker = (g: Group, gi: number, placed: Placed, id: string, isText: boolean) => {
    if (!placed.asset) return null;
    // The illustration is the focusable link; its text graphic repeats it for pointer users only.
    // If a group has no illustration yet, its text is the link instead (so every category is reachable).
    const secondary = isText && g.art.asset !== null;
    const name = categoryNames[g.category] ?? g.label;
    return (
      <SmartLink
        key={id}
        href={`/menu?cat=${g.category}`}
        data-cursor="EXPLORE"
        data-serve-link={id}
        {...(secondary ? { tabIndex: -1, "aria-hidden": true } : { "aria-label": `${g.label}: see ${name} on the menu` })}
        className={`group absolute block outline-none [[data-peeling]_&]:pointer-events-none ${placed.mobile} ${placed.desktop}`}
      >
        {/* Contact shadow on the surface while a corner is lifted */}
        <span data-serve-shadow aria-hidden="true" className="peel-shadow" />
        <span data-serve-fall className="relative block [perspective:clamp(380px,70vw,1100px)]">
          <span data-serve-flap className="peel-flap relative block" style={hinge(PEEL[gi][isText ? 1 : 0].dir) as CSSProperties}>
            <span data-serve-sticker={id} className="peel-face relative block">
              <span className="block transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:-translate-y-[4%] [@media(hover:hover)]:group-hover:rotate-2 [@media(hover:hover)]:group-hover:scale-[1.05] group-focus-visible:scale-[1.05]">
                {/* unoptimized: the same small file is reused for the peel backing, so it is requested once */}
                <Image src={placed.asset.src} alt="" width={placed.asset.width} height={placed.asset.height} unoptimized className="h-auto w-full" />
              </span>
            </span>
            {/* The sticker's adhesive backing, seen once it peels over */}
            <span aria-hidden="true" className="peel-back" />
          </span>
        </span>
      </SmartLink>
    );
  };

  return (
    // Red, so the room the pin reserves below the section on tall phones is not a gap. Always a full-width
    // block: GSAP copies the section's flex display and width onto it, which collapsed the section to 0.
    <div ref={spacerRef} className="pin-spacer block! w-full! bg-brand">
      <section ref={ref} id="categories" data-surface="red" aria-labelledby="serve-title" className="surface-red relative z-[5] flex w-full min-h-[100svh] flex-col justify-center overflow-x-clip py-[clamp(4rem,7vw,9rem)]">
        <h2 id="serve-title" className="sr-only">
          We serve burgers, fries, wings and juice
        </h2>
        <div className="fluid-container">
          {/* One composition box for everything; on short or very wide screens it is also capped by the
              viewport height (minus the padding and button, which scale with the viewport width). */}
          <div data-serve-art className="relative mx-auto aspect-[0.95/1] w-full @container md:aspect-[1.61/1] md:w-[min(100%,calc((100svh_-_20vw)*1.61))]">
            {/* Outlined WE / SERVE, centred, behind the stickers */}
            <div data-serve-type aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[18%] text-center md:top-[1%]">
              <p className="font-display text-[33cqw] uppercase leading-[0.86] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.9)] md:text-[34cqw] md:leading-[0.8]">
                We
                <br />
                Serve
              </p>
            </div>

            {GROUPS.map((g, i) => [sticker(g, i, g.art, `${i}-0`, false), sticker(g, i, g.text, `${i}-1`, true)])}
          </div>

          <div className="mt-[clamp(1.5rem,3cqi,3.5rem)] flex justify-center">
            <StickerButton href="/menu" surface="red" ariaLabel="See the full menu" className="min-h-11 text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.65em]!">
              Menu
            </StickerButton>
          </div>
        </div>
      </section>
    </div>
  );
}
