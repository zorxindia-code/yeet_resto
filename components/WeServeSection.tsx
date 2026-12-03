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
/** Shortest time (s) between two pairs, however fast the visitor scrolls. */
const PAIR_GAP = 0.2;
/** Scrolling back takes a sticker off slower (about 0.75 s) than it slaps on. */
const UNDO_SPEED = 0.35 / 0.75;
/** A sticker must overlap the navigation capsule by this share of its width to hit it. */
const GRAZE = 0.15;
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
 * 1. Enter: QUICK ENTRY → EDGE CONTACT → SNAP → STICK. The section pins once it fills the screen. Scrolling sticks the
 *    pairs on one at a time (BURGER → FRIES → WINGS → JUICE; the illustration first, its text a beat
 *    later), then the finished composition holds for the last 30% of the pin. Scrolling back undoes it.
 * 2. Exit: TOUCH → LIFT → CURL → PEEL → FALL. After the pin the section scrolls away normally. Each sticker
 *    stays stuck until its own top edge reaches the navigation capsule, or the top of the screen if the
 *    capsule is not in its way. There it is held, peels off and falls down the screen, in real time, on a
 *    fixed layer (below the header, above the sections). Scrolling back up flies it back to its spot.
 * Each sticker links to its menu category. `categoryNames` comes from the server page, so the menu
 * dataset never ships in the homepage's client JavaScript.
 */
export function WeServeSection({ categoryNames }: { categoryNames: Partial<Record<CategoryId, string>> }) {
  const ref = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const layer = layerRef.current;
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

      // Size the canvases before the pin, one per beat, so no slap starts with a slow frame.
      const prepare = () => curls.forEach((c, n) => gsap.delayedCall(n * 0.03, c.prepare));
      ScrollTrigger.create({ trigger: root, start: "top 90%", end: "max", onEnter: prepare });

      const exits: ReturnType<typeof createExit>[] = [];
      const redraw: (() => void)[] = [];

      // Where things are. The section and the capsule are measured once per scroll update during the exit;
      // each sticker's place inside the section only on refresh.
      let capsule: DOMRect | undefined;
      let rootTop = 0;
      let safeTop = 0;
      const look = () => {
        rootTop = root.getBoundingClientRect().top;
        capsule = [...document.querySelectorAll("[data-nav-capsule]")].map((n) => n.getBoundingClientRect()).find((r) => r.height > 0);
      };

      const createExit = (link: HTMLElement, img: HTMLImageElement, holder: HTMLElement, stick: gsap.core.Timeline, lean: number, spin: number) => {
        const canvas = holder.querySelector("canvas")!;
        const curl = createStickerCurl(canvas, img, (lean * Math.PI) / 180, backing);
        curls.push(curl);
        const box = { x: 0, y: 0, w: 0, h: 0 }; // attached place (y from the section's top)
        const s = { fold: 1, radius: 0.1, shadow: 0, x: 0, y: 0, r: 0 };
        let tl: gsap.core.Timeline | null = null;
        let state: "stuck" | "off" | "back" = "stuck";
        let base = 0; // screen y the sticker peels from
        let from = { base: 0, p: 1 }; // where the way back started
        let heldAt = 0;

        const restore = () => {
          tl?.kill();
          tl = null;
          state = "stuck";
          holder.style.display = "none";
          curl.reset();
          link.removeAttribute("data-peeled");
        };
        const render = () => {
          if (!tl) return;
          if (state === "back") {
            // The peel plays backwards while its starting point slides to the sticker's place, which moves with the page.
            rootTop = root.getBoundingClientRect().top;
            const k = from.p ? tl.progress() / from.p : 0;
            const place = rootTop + box.y;
            base = place + (from.base - place) * k;
          }
          holder.style.transform = `translate3d(${box.x + s.x}px, ${base + s.y}px, 0) rotate(${s.r}deg)`;
          // Never quite flat here: the flat sticker is the original in the section.
          curl.draw({ fold: Math.min(s.fold, 0.998), radius: s.radius, shadow: s.shadow });
        };
        const peel = (y: number) => {
          heldAt = y;
          base = y;
          state = "off";
          link.setAttribute("data-peeled", "");
          holder.style.display = "block";
          if (tl) {
            tl.timeScale(1).play(); // it was on its way back
            return;
          }
          Object.assign(s, { fold: 1, radius: 0.1, shadow: 0, x: 0, y: 0, r: 0 });
          const drop = window.innerHeight - y + box.h * 1.5;
          const away = -Math.sign(lean);
          tl = gsap.timeline({
            defaults: { ease: "none" },
            onUpdate: render,
            onComplete: () => void (holder.style.display = "none"),
            onReverseComplete: restore,
          });
          tl.to(s, { fold: 0.8, shadow: 1, duration: 0.11, ease: "power2.out" }, 0) // the blocked edge lifts and curls
            .to(s, { fold: 0, radius: 0.38, duration: 0.34, ease: "power1.in" }, 0.11) // scraped off, edge to edge
            .to(s, { shadow: 0, duration: 0.16 }, 0.32)
            .to(s, { y: drop, duration: 1, ease: (t: number) => t ** 1.8 }, 0.28) // lets go while the last part peels
            .to(s, { x: away * box.w * 0.35, r: spin, duration: 1, ease: "sine.inOut" }, 0.28)
            .to(s, { radius: 0.8, duration: 0.3, ease: "sine.inOut" }, 0.47) // opens up, face to the viewer
            .to(s, { radius: 0.62, duration: 0.5, ease: "sine.inOut" }, 0.78);
          render();
        };
        return {
          restore,
          measure: () => {
            const r = link.getBoundingClientRect(); // the art fills it edge to edge (its tilt is part of the image)
            const a = root.getBoundingClientRect();
            Object.assign(box, { x: r.left, y: r.top - a.top, w: r.width, h: r.height });
            holder.style.width = `${box.w}px`;
            holder.style.height = `${box.h}px`;
          },
          /** `moved`: how far the section moved up since the last check (negative: down). */
          check: (moved: number, pinned: boolean) => {
            const top = rootTop + box.y;
            if (state === "off") {
              if (moved < 0 && (pinned || top > heldAt + 8)) {
                if (!tl?.progress()) return restore(); // not moved yet
                state = "back";
                from = { base, p: tl.progress() };
                holder.style.display = "block";
                tl.timeScale(2.2).reverse();
              }
              return;
            }
            if (pinned || moved <= 0 || stick.progress() < 1) return;
            // Grazing the capsule's round end is not a hit.
            const overlap = capsule ? Math.min(box.x + box.w, capsule.right) - Math.max(box.x, capsule.left) : 0;
            const edge = capsule && overlap > box.w * GRAZE ? capsule.bottom : safeTop;
            if (top > edge) return;
            if (top + moved >= edge) {
              // Reached it now: held at the edge, even if this scroll step went past it.
              if (edge - top < window.innerHeight * 0.6) peel(state === "back" ? Math.max(base, edge) : edge);
            } else {
              // Already past the edge when the exit began (short screens): goes when its middle gets there.
              const mid = top + box.h / 2;
              if (mid <= edge && mid + moved > edge) peel(top);
            }
          },
        };
      };
      let nextPair = 0; // earliest time the next pair may start
      GROUPS.forEach((g, i) => {
        const parts = [g.art, g.text]
          .map((placed, k) => {
            const id = `${i}-${k}`;
            const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(`[data-serve-link="${id}"] ${sel}`);
            const link = root.querySelector<HTMLElement>(`[data-serve-link="${id}"]`);
            const el = q("[data-serve-sticker]");
            const canvas = q<HTMLCanvasElement>("canvas");
            const img = q<HTMLImageElement>("img");
            if (!link || !el || !canvas || !img) return null;
            gsap.set(el, { autoAlpha: 0 });

            const b = BEND[i][k];
            const curl = createStickerCurl(canvas, img, (b.lean * Math.PI) / 180, backing);
            curls.push(curl);

            // 1. Enter (0.35 s, always in real time): flies in gently curved and speeding up, its low edge hits
            // and stops dead (the loose rest whips back, backing showing), that rest slaps down
            // ever faster, then one tiny press and it is stuck.
            const enter = { fold: 0, radius: 0.85, shadow: 0 };
            const stick = gsap.timeline({ paused: true, onUpdate: () => curl.draw(enter) });
            stick
              .set(el, { autoAlpha: 1 }, 0)
              .fromTo(
                el,
                { xPercent: placed.from.x * 1.8, yPercent: placed.from.y * 2.4, rotation: placed.from.r * 1.4, scale: 1.16 },
                { xPercent: 0, yPercent: 0, rotation: 0, scale: 1, duration: 0.13, ease: "power1.in", immediateRender: false },
                0,
              )
              .to(enter, { fold: 0.16, radius: 0.25, shadow: 1, duration: 0.05, ease: "power2.out" }, 0.13) // edge contact
              .to(enter, { fold: 1, radius: 0.2, duration: 0.13, ease: "power2.in" }, 0.18) // slaps flat
              .to(el, { scale: 0.975, duration: 0.02, ease: "none" }, 0.29) // pressed on
              .to(el, { scale: 1, duration: 0.04, ease: "power2.out" }, 0.31)
              .set(el, { clearProps: "transform" }, 0.35);

            // 2. Exit (only the visible copy on the layer bends; the original hides meanwhile).
            const holder = layer?.querySelector<HTMLElement>(`[data-serve-loose="${id}"]`);
            if (holder) exits.push(createExit(link, img, holder, stick, b.lean, b.spin));
            return { stick, draw: () => (link.hasAttribute("data-peeled") ? undefined : stick.progress() > 0 ? curl.draw(enter) : curl.reset()) };
          })
          .filter((t) => t !== null);

        redraw.push(...parts.map((part) => part.draw));
        let calls: gsap.core.Tween[] = [];
        ScrollTrigger.create({
          start: () => pin.start + (pin.end - pin.start) * STEP_AT[i],
          end: "max",
          onEnter: () => {
            // A hard flick passes several points at once: still one pair after the other.
            const now = gsap.ticker.time;
            const wait = Math.max(0, nextPair - now);
            nextPair = now + wait + PAIR_GAP;
            calls = parts.map((part, k) => gsap.delayedCall(wait + k * 0.1, () => part.stick.timeScale(1).play()));
          },
          onLeaveBack: () => {
            nextPair = 0;
            calls.forEach((c) => c.kill());
            parts.forEach((part) => part.stick.timeScale(UNDO_SPEED).reverse());
          },
        });
      });
      let lastY = 0;
      const check = () => {
        const y = window.scrollY;
        // While pinned the section does not move, so only count movement after the pin.
        const moved = Math.max(y, pin.end) - Math.max(lastY, pin.end);
        const back = y < lastY;
        lastY = y;
        look();
        exits.forEach((e) => e.check(moved || (back ? -1 : 0), y <= pin.end));
      };
      ScrollTrigger.create({
        start: () => pin.end,
        end: () => pin.end + root.offsetHeight + vh(), // the section is gone
        onUpdate: check,
        onRefresh: () => {
          lastY = window.scrollY;
          safeTop = layer ? parseFloat(getComputedStyle(layer).paddingTop) || 0 : 0;
          curls.forEach((c) => c.invalidate());
          exits.forEach((e) => e.measure());
          redraw.forEach((draw) => draw());
        },
      });
      // Back in the reveal: the entrance owns the stickers again.
      ScrollTrigger.create({
        start: () => pin.start + (pin.end - pin.start) * STEP_AT[GROUPS.length - 1],
        end: "max",
        onLeaveBack: () => exits.forEach((e) => e.restore()),
      });
    }, root);
    return () => {
      ctx.revert();
      curls.forEach((c) => c.reset());
      layer?.querySelectorAll<HTMLElement>("[data-serve-loose]").forEach((h) => (h.style.display = "none"));
      root.querySelectorAll("[data-peeled]").forEach((l) => l.removeAttribute("data-peeled"));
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
        className={`group absolute block outline-none data-peeled:pointer-events-none ${placed.mobile} ${placed.desktop}`}
      >
        <span data-serve-sticker={id} className="relative block">
          <span className="block transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:-translate-y-[4%] [@media(hover:hover)]:group-hover:rotate-2 [@media(hover:hover)]:group-hover:scale-[1.05] group-focus-visible:scale-[1.05]">
            {/* unoptimized: the same small file is drawn on the canvas, so it is requested once */}
            <Image src={placed.asset.src} alt="" width={placed.asset.width} height={placed.asset.height} unoptimized className="h-auto w-full" />
          </span>
          {/* Shows the sticker only while it is bent (lib/stickerCurl.ts), with room around it for the curl */}
          <canvas aria-hidden="true" className="pointer-events-none invisible absolute -left-1/2 -top-1/2 h-[200%] w-[200%] max-w-none" />
        </span>
      </SmartLink>
    );
  };

  return (
    <>
    {/* Red, so the room the pin reserves below the section on tall phones is not a gap. Always a full-width
    // block: GSAP copies the section's flex display and width onto it, which collapsed the section to 0. */}
    <div ref={spacerRef} className="pin-spacer block! w-full! bg-brand">
      <section ref={ref} id="categories" data-surface="red" aria-labelledby="serve-title" className="surface-red relative z-[5] flex w-full min-h-[100svh] flex-col justify-center overflow-x-clip py-[clamp(4rem,7vw,9rem)]">
        <h2 id="serve-title" className="sr-only">
          We serve burgers, fries, wings and juice
        </h2>
        <div className="fluid-container">
          {/* One composition box for everything; on short or very wide screens it is also capped by the
              viewport height (minus the padding and button, which scale with the viewport width). */}
          <div data-serve-art className="relative mx-auto aspect-[0.78/1] w-full @container md:aspect-[1.61/1] md:w-[min(100%,calc((100svh_-_20vw)*1.61))]">
            {/* Outlined WE / SERVE, centred, behind the stickers */}
            <div data-serve-type aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[22%] text-center md:top-[1%]">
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
    {/* Loose stickers peel and fall here: fixed to the screen, under the header, never clickable. Nothing
        shows until a sticker peels, and then its original is hidden. */}
    <div ref={layerRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden pt-[env(safe-area-inset-top)]">
      {GROUPS.flatMap((_, i) =>
        [0, 1].map((k) => (
          <span key={`${i}-${k}`} data-serve-loose={`${i}-${k}`} className="absolute left-0 top-0 hidden will-change-transform">
            <canvas className="invisible absolute -left-1/2 -top-1/2 h-[200%] w-[200%] max-w-none" />
          </span>
        )),
      )}
    </div>
    </>
  );
}
