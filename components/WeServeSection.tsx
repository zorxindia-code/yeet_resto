"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { SmartLink } from "@/components/SmartLink";
import { StickerButton } from "@/components/StickerButton";
import { gsap, ScrollTrigger, registerGsap, prefersReducedMotion } from "@/lib/motion";
import { createStickerCurl } from "@/lib/stickerCurl";
import type { CategoryId } from "@/lib/menu";
import { WE_SERVE_ART } from "@/lib/assets";

type Asset = { src: string; width: number; height: number };
/** One sticker placed in the composition: position and width in % of the composition box. */
type Placed = { asset: Asset | null; mobile: string; desktop: string; from: { x: number; y: number; r: number } };
type Group = { label: string; category: CategoryId; art: Placed; text: Placed };

// Positions measured from the approved reference (as % of the composition box). Desktop follows the
// reference exactly; phones use a taller box with the same pairs, so nothing becomes too small to read.
// Full class names (not built at runtime) so Tailwind generates them.
const GROUPS: Group[] = [
  {
    label: "Burger",
    category: "smash-burgers",
    art: { asset: WE_SERVE_ART.burger.art, mobile: "left-[3%] top-[3%] w-[31%]", desktop: "md:left-[11.8%] md:top-[9%] md:w-[17.1%]", from: { x: -18, y: -14, r: -8 } },
    text: { asset: WE_SERVE_ART.burger.text, mobile: "left-[24%] top-[27%] w-[38%]", desktop: "md:left-[21.5%] md:top-[35.5%] md:w-[20.9%]", from: { x: -10, y: -20, r: -6 } },
  },
  {
    label: "Fries",
    category: "fries-sides",
    art: { asset: WE_SERVE_ART.fries.art, mobile: "left-[63%] top-[22%] w-[24%]", desktop: "md:left-[54.4%] md:top-[36.7%] md:w-[13.3%]", from: { x: 6, y: -22, r: 6 } },
    text: { asset: WE_SERVE_ART.fries.text, mobile: "left-[62%] top-[5%] w-[32%]", desktop: "md:left-[46.8%] md:top-[14.2%] md:w-[14.6%]", from: { x: 8, y: -20, r: 6 } },
  },
  {
    label: "Wings",
    category: "wings",
    art: { asset: WE_SERVE_ART.wings.art, mobile: "left-[22%] top-[66%] w-[36%]", desktop: "md:left-[30.8%] md:top-[72.4%] md:w-[19.6%]", from: { x: -8, y: -22, r: -6 } },
    text: { asset: WE_SERVE_ART.wings.text, mobile: "left-[3%] top-[56%] w-[30%]", desktop: "md:left-[12.7%] md:top-[71%] md:w-[13.9%]", from: { x: -12, y: -18, r: -6 } },
  },
  {
    label: "Juice",
    category: "refreshments",
    art: { asset: WE_SERVE_ART.juice.art, mobile: "left-[64%] top-[60%] w-[25%]", desktop: "md:left-[73.2%] md:top-[58.8%] md:w-[13.5%]", from: { x: 18, y: -14, r: 8 } },
    text: { asset: WE_SERVE_ART.juice.text, mobile: "left-[63%] top-[45%] w-[32%]", desktop: "md:left-[83.9%] md:top-[44.9%] md:w-[14.6%]", from: { x: 12, y: -20, r: 6 } },
  },
];

/** Scrolling (in viewport heights) while WE SERVE is pinned, and where in that range each pair slaps on. */
const PIN_LENGTH = 1.5;
const STEP_AT = [0.1, 0.3, 0.5, 0.7];
/**
 * How each sticker bends, in the same order as GROUPS ([art, text]). `lean`: the peel direction in degrees
 * from straight up, i.e. which top corner is loose (it sticks last and peels first). `spin`: the small
 * turn while falling. It drifts away from its loose corner.
 */
const BEND: { lean: number; spin: number }[][] = [
  [{ lean: 34, spin: -9 }, { lean: 24, spin: 6 }],
  [{ lean: -28, spin: 8 }, { lean: -22, spin: -5 }],
  [{ lean: 30, spin: -7 }, { lean: 26, spin: 5 }],
  [{ lean: -36, spin: 10 }, { lean: -24, spin: -6 }],
];

/**
 * WE SERVE: the approved reference translated into one responsive composition. Outlined WE / SERVE
 * (centred, SERVE much wider) sits behind eight independently placed brand stickers (four
 * illustrations, four text graphics), on the brand red; the MENU button sits below.
 *
 * Every sticker bends like paper (lib/stickerCurl.ts) and never turns over; its backing is brand yellow.
 * 1. Enter: CURVE → TOUCH → UNFOLD → STICK. The section pins once it fills the screen. Scrolling sticks the
 *    pairs on one at a time (BURGER → FRIES → WINGS → JUICE; the illustration first, its text a beat
 *    later), then the finished composition holds for the last 30% of the pin. Scrolling back undoes it.
 * 2. Exit: LIFT → CURL → PEEL → FALL. After the pin the section scrolls away normally. Progress runs from
 *    the next section entering the screen (0) to it reaching the top (1). A corner lifts just before the
 *    50/50 point, the peel runs across from 0.5, and the loose sticker falls, gently bent and face up,
 *    through the next section and off the bottom of the screen. Stickers that had already scrolled above
 *    the screen fall back into view. Scrubbed: it stops with the scroll and plays back when scrolling up.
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
    const backing = getComputedStyle(root).getPropertyValue("--color-sun").trim();
    const curls: ReturnType<typeof createStickerCurl>[] = [];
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
      const redraw: (() => void)[] = [];
      GROUPS.forEach((g, i) => {
        const parts = [g.art, g.text]
          .map((placed, k) => {
            const id = `${i}-${k}`;
            const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(`[data-serve-link="${id}"] ${sel}`);
            const link = root.querySelector<HTMLElement>(`[data-serve-link="${id}"]`);
            const el = q("[data-serve-sticker]");
            const fall = q("[data-serve-fall]");
            const canvas = q<HTMLCanvasElement>("canvas");
            const img = q<HTMLImageElement>("img");
            if (!link || !el || !fall || !canvas || !img) return null;
            gsap.set(el, { autoAlpha: 0 });

            const b = BEND[i][k];
            const curl = createStickerCurl(canvas, img, (b.lean * Math.PI) / 180, backing);
            curls.push(curl);

            // 1. Enter (about 0.75 s): arrives curved, its low edge touches, the rest unrolls flat.
            const enter = { fold: 0, radius: 0.42, shadow: 0 };
            const stick = gsap.timeline({ paused: true, onUpdate: () => curl.draw(enter) });
            stick
              .set(el, { autoAlpha: 1 }, 0)
              .fromTo(
                el,
                { xPercent: placed.from.x, yPercent: placed.from.y * 1.4, rotation: placed.from.r },
                { xPercent: 0, yPercent: 0, rotation: 0, duration: 0.26, ease: "power2.out", immediateRender: false },
                0,
              )
              .to(enter, { fold: 0.12, shadow: 1, duration: 0.14, ease: "power1.out" }, 0.16)
              .to(enter, { fold: 1, radius: 0.3, duration: 0.45, ease: "sine.inOut" }, 0.3)
              .set(el, { clearProps: "transform" }, 0.75);

            // 2. Exit (positions are progress 0–1; a short stagger per pair and part).
            const at = 0.48 + i * 0.016 + k * 0.008; // the main peel: from the 50/50 point
            const leave = { fold: 1, radius: 0.12, shadow: 0 };
            exit
              .to(leave, { fold: 0.74, shadow: 1, duration: 0.1, ease: "sine.inOut" }, at - 0.1) // a corner lifts and curls
              .to(leave, { fold: 0, radius: 0.38, duration: 0.15, ease: "sine.inOut" }, at) // peels across, opening up
              .to(leave, { shadow: 0, duration: 0.08 }, at + 0.1)
              .to(
                fall,
                {
                  // From its spot to just below the screen at the end (the section's bottom is then at the
                  // screen's top), each a little further than the next so they never fall in a row: it falls through the whole next-section view.
                  y: () => root.getBoundingClientRect().bottom - link.getBoundingClientRect().top + vh() * (1.08 + ((i * 3 + k * 5) % 8) * 0.06),
                  x: () => -Math.sign(b.lean) * window.innerWidth * (k ? 0.04 : 0.06),
                  rotation: b.spin,
                  duration: 1 - (at + 0.08),
                  ease: (t: number) => t ** 1.3, // light paper: accelerates gently, never drops like a weight
                },
                at + 0.08,
              )
              .to(leave, { radius: 0.6, duration: 0.14, ease: "sine.inOut" }, at + 0.15) // the bend breathes as it falls
              .to(leave, { radius: 0.5, duration: 1 - (at + 0.29), ease: "sine.inOut" }, at + 0.29)
              .set(fall, { autoAlpha: 0 }, 0.995);
            return { stick, draw: () => curl.draw(exit.time() > at - 0.1 ? leave : stick.progress() > 0 ? enter : leave) };
          })
          .filter((t) => t !== null);

        redraw.push(...parts.map((part) => part.draw));
        let calls: gsap.core.Tween[] = [];
        ScrollTrigger.create({
          start: () => pin.start + (pin.end - pin.start) * STEP_AT[i],
          end: "max",
          onEnter: () => {
            calls = parts.map((part, k) => gsap.delayedCall(k * 0.1, () => part.stick.play()));
          },
          onLeaveBack: () => {
            calls.forEach((c) => c.kill());
            parts.forEach((part) => part.stick.reverse());
          },
        });
      });
      exit.eventCallback("onUpdate", () => redraw.forEach((draw) => draw()));
      exit.set({}, {}, 1); // exactly 1 long, so timeline time = exit progress

      const exitStart = () => pin.end + Math.max(0, root.offsetHeight - vh()); // the next section starts to show
      let peeling = false;
      ScrollTrigger.create({
        start: exitStart,
        end: () => exitStart() + vh(), // the next section reaches the top
        animation: exit,
        scrub: 0.35,
        invalidateOnRefresh: true,
        onRefresh: () => {
          curls.forEach((c) => c.invalidate());
          redraw.forEach((draw) => draw());
        },
        onUpdate: (self) => {
          // Lifted and falling stickers are decoration: never let them catch clicks meant for the next section.
          if (self.progress > 0.3 !== peeling) {
            peeling = !peeling;
            root.toggleAttribute("data-peeling", peeling);
          }
        },
      });
    }, root);
    return () => {
      ctx.revert();
      curls.forEach((c) => c.reset());
      root.removeAttribute("data-peeling");
    };
  }, []);

  const sticker = (g: Group, placed: Placed, id: string, isText: boolean) => {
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
        <span data-serve-fall className="relative block">
          <span data-serve-sticker={id} className="relative block">
            <span className="block transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:-translate-y-[4%] [@media(hover:hover)]:group-hover:rotate-2 [@media(hover:hover)]:group-hover:scale-[1.05] group-focus-visible:scale-[1.05]">
              {/* unoptimized: the same small file is drawn on the canvas, so it is requested once */}
              <Image src={placed.asset.src} alt="" width={placed.asset.width} height={placed.asset.height} unoptimized className="h-auto w-full" />
            </span>
            {/* Shows the sticker only while it is bent (lib/stickerCurl.ts), with room around it for the curl */}
            <canvas aria-hidden="true" className="pointer-events-none invisible absolute -left-1/2 -top-1/2 h-[200%] w-[200%] max-w-none" />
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

            {GROUPS.map((g, i) => [sticker(g, g.art, `${i}-0`, false), sticker(g, g.text, `${i}-1`, true)])}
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
