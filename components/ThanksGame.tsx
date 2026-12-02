"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { THANKS_ART } from "@/lib/assets";

type Sticker = { name: string; art: { src: string; width: number; height: number }; left: number; top: number; width: number; rot: number; z: number };

// Measured from the approved reference, in % of the THANKS box (the word's width × 2.5:1).
// `z` follows the overlaps in the reference (the fork sits on top, the heart underneath).
const STICKERS: Sticker[] = [
  { name: "smiling flower", art: THANKS_ART.smileFlower, left: 6.4, top: 26, width: 21, rot: -4, z: 2 },
  { name: "heart", art: THANKS_ART.heart, left: 23.5, top: 17, width: 22, rot: -8, z: 1 },
  { name: "sunburst", art: THANKS_ART.sun, left: 37.5, top: 34.5, width: 20.5, rot: -6, z: 3 },
  { name: "fork", art: THANKS_ART.fork, left: 51.8, top: 21, width: 32, rot: -6, z: 5 },
  { name: "happy flower", art: THANKS_ART.happyFlower, left: 78, top: 22, width: 22.7, rot: 0, z: 4 },
];

type Live = { el: HTMLButtonElement; s: Sticker; alpha: Uint8ClampedArray | null; aw: number; ah: number; peeled: boolean };

/**
 * THANKS: the white word under the supplied YEET stickers. Hover a sticker (mouse), tap it (touch) or
 * press Enter/Space on it (keyboard) and it peels off: a corner lifts, it folds over with its light
 * backing showing, then drops out of the game area. One time per sticker, never reversed; the page
 * load resets them. Hit testing uses each sticker's real silhouette (the PNG's alpha), so only the
 * uppermost visible sticker under the pointer reacts, and the next one needs a new pointer movement.
 * No scroll animation and no loops: GSAP runs only while a sticker is peeling.
 */
export function ThanksGame() {
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const reduced = prefersReducedMotion();
    const live: Live[] = [...area.querySelectorAll<HTMLButtonElement>("[data-thanks-sticker]")].map((el, i) => ({ el, s: STICKERS[i], alpha: null, aw: 0, ah: 0, peeled: false }));
    const byZ = [...live].sort((a, b) => b.s.z - a.s.z);
    const tweens: gsap.core.Timeline[] = [];

    // Silhouettes for hit testing, read from the already loaded images (same origin, tiny files).
    const readAlpha = (l: Live) => {
      const img = l.el.querySelector("img");
      if (!img) return;
      const run = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx || !c.width) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        const a = new Uint8ClampedArray(c.width * c.height);
        for (let p = 0; p < a.length; p++) a[p] = data[p * 4 + 3];
        Object.assign(l, { alpha: a, aw: c.width, ah: c.height });
      };
      if (img.complete && img.naturalWidth) run();
      else img.addEventListener("load", run, { once: true });
    };
    live.forEach(readAlpha);

    /** Uppermost un-peeled sticker whose visible (opaque) pixels are under the point. */
    const hit = (x: number, y: number) => {
      for (const l of byZ) {
        if (l.peeled) continue;
        const r = l.el.getBoundingClientRect();
        const w = l.el.offsetWidth;
        const h = l.el.offsetHeight;
        const a = (-l.s.rot * Math.PI) / 180;
        const dx = x - (r.left + r.width / 2);
        const dy = y - (r.top + r.height / 2);
        const u = (dx * Math.cos(a) - dy * Math.sin(a)) / w + 0.5;
        const v = (dx * Math.sin(a) + dy * Math.cos(a)) / h + 0.5;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        if (!l.alpha) return l; // silhouette not read yet: its box will do
        if (l.alpha[Math.floor(v * l.ah) * l.aw + Math.floor(u * l.aw)] > 40) return l;
      }
      return null;
    };

    const peel = (l: Live, at: { x: number; y: number } | null) => {
      if (l.peeled) return;
      l.peeled = true;
      const { el } = l;
      el.tabIndex = -1;
      el.setAttribute("aria-hidden", "true");
      if (document.activeElement === el) {
        (live.find((o) => !o.peeled)?.el ?? area).focus({ preventScroll: true });
      }
      if (reduced) {
        el.style.display = "none";
        return;
      }
      const flap = el.querySelector<HTMLElement>("[data-flap]");
      const fall = el.querySelector<HTMLElement>("[data-fall]");
      const shadow = el.querySelector<HTMLElement>("[data-shadow]");
      if (!flap || !fall || !shadow) return;
      const r = el.getBoundingClientRect();
      // Lift the corner nearest the pointer: it stays hinged at the opposite bottom corner and falls that way.
      const dir = at ? (at.x > r.left + r.width / 2 ? -1 : 1) : l.s.z % 2 ? -1 : 1;
      flap.style.transformOrigin = dir < 0 ? "0% 100%" : "100% 100%";
      flap.style.setProperty("--peel-y", String(dir < 0 ? -1 : 1));
      // Fall to below the game area's bottom edge (it clips there), as a % of the sticker's own height.
      const drop = ((area.getBoundingClientRect().bottom - r.top) / Math.max(1, fall.offsetHeight)) * 100 + 15;
      const tl = gsap.timeline({ onComplete: () => void (el.style.display = "none") });
      tl.to(flap, { "--peel": 16, duration: 0.14, ease: "power1.out" }, 0) // a corner lifts
        .to(shadow, { autoAlpha: 0.3, xPercent: -dir * 2, yPercent: 3, duration: 0.14, ease: "power1.out" }, 0)
        .to(flap, { "--peel": 112, duration: 0.32, ease: "power1.in" }, 0.14) // peels over, backing showing
        .to(shadow, { autoAlpha: 0, duration: 0.14 }, 0.3)
        .to(fall, { yPercent: drop, xPercent: dir * 22, rotation: dir * 16, duration: 0.62, ease: "power2.in" }, 0.36) // free: drops like paper
        .to(flap, { "--peel": 40, duration: 0.46, ease: "sine.inOut" }, 0.46);
      tweens.push(tl);
    };

    let last: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // touch: tap instead (never while scrolling)
      // Stationary pointer after a peel: the sticker underneath waits for a new, intentional movement.
      if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 8) return;
      const l = hit(e.clientX, e.clientY);
      area.style.cursor = l ? "pointer" : "";
      if (!l) return;
      last = { x: e.clientX, y: e.clientY };
      peel(l, last);
    };
    const onClick = (e: MouseEvent) => {
      const own = (e.target as Element).closest<HTMLButtonElement>("[data-thanks-sticker]");
      if (own) {
        // Keyboard (Enter/Space) on a focused sticker
        const l = live.find((o) => o.el === own);
        if (l) peel(l, null);
        return;
      }
      const l = hit(e.clientX, e.clientY);
      if (l) {
        last = { x: e.clientX, y: e.clientY };
        peel(l, last);
      }
    };
    area.addEventListener("pointermove", onMove);
    area.addEventListener("click", onClick);
    return () => {
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("click", onClick);
      tweens.forEach((t) => t.kill());
    };
  }, []);

  return (
    <div ref={areaRef} tabIndex={-1} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden outline-none">
      <div className="relative aspect-[5/2] w-[90%] @container md:w-[47.5%] md:max-lg:portrait:w-[76%]">
        <h2 className="absolute inset-0 flex items-center justify-center font-display text-[28cqw] uppercase leading-none text-white">
          Thanks
        </h2>
        {STICKERS.map((s) => (
          <button
            key={s.name}
            type="button"
            data-thanks-sticker
            aria-label={`Peel off the ${s.name} sticker`}
            // Pointer input is hit-tested on the sticker's silhouette (see above), not on this box.
            className="pointer-events-none absolute block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.width}%`, zIndex: s.z, transform: `rotate(${s.rot}deg)`, "--peel-src": `url("${s.art.src}")` } as CSSProperties}
          >
            <span data-shadow aria-hidden="true" className="peel-shadow" />
            <span data-fall className="relative block [perspective:clamp(380px,60vw,1000px)]">
              <span data-flap className="peel-flap relative block">
                <span className="peel-face relative block">
                  <Image src={s.art.src} alt="" width={s.art.width} height={s.art.height} unoptimized draggable={false} className="h-auto w-full select-none" />
                </span>
                <span aria-hidden="true" className="peel-back" />
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
