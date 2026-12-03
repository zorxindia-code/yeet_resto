"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { createStickerCurl } from "@/lib/stickerCurl";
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

/** A finger that moves further than this (px) is scrolling, not tapping. */
const TAP_SLOP = 10;

/**
 * THANKS: the white word under the supplied YEET stickers. Hover a sticker (mouse), tap it (touch) or
 * press Enter/Space on it (keyboard) and it peels off like paper (lib/stickerCurl.ts, as in WE SERVE):
 * LIFT → CURL → PEEL → FALL, with a brand-yellow backing, and drops off the bottom of the screen. One
 * time per sticker, never reversed; the page load resets them. Hit testing uses each sticker's real
 * silhouette (the PNG's alpha), so only the uppermost visible sticker under the pointer reacts, and the
 * next one needs a new pointer movement. A peeling sticker stays in its own layer, so it slides out from
 * under the ones above it. No loops: GSAP runs only while a sticker is peeling.
 */
export function ThanksGame() {
  const areaRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const clip = clipRef.current;
    if (!area || !clip) return;
    const backing = getComputedStyle(area).getPropertyValue("--color-sun").trim();
    const reduced = prefersReducedMotion();
    const live: Live[] = [...area.querySelectorAll<HTMLButtonElement>("[data-thanks-sticker]")].map((el, i) => ({ el, s: STICKERS[i], alpha: null, aw: 0, ah: 0, peeled: el.style.display === "none" }));
    const byZ = [...live].sort((a, b) => b.s.z - a.s.z);
    const tweens: gsap.core.Timeline[] = [];

    // Stickers may fall past the game, over the footer strip, but are cut off at the page's end (no extra scrolling).
    const footer = area.closest("footer");
    const sizeClip = () => {
      if (footer) clip.style.setProperty("--strip", `${Math.max(0, footer.getBoundingClientRect().bottom - area.getBoundingClientRect().bottom)}px`);
    };
    sizeClip();
    const resized = new ResizeObserver(sizeClip);
    resized.observe(footer ?? area);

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
        // Safari can draw nothing for a picture it has loaded but not decoded: keep using the box then.
        if (!a.some((v) => v > 40)) return;
        Object.assign(l, { alpha: a, aw: c.width, ah: c.height });
      };
      const ready = () => void img.decode().then(run, run);
      if (img.complete && img.naturalWidth) ready();
      else img.addEventListener("load", ready, { once: true });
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
      const fall = el.querySelector<HTMLElement>("[data-fall]");
      const canvas = el.querySelector("canvas");
      const img = el.querySelector("img");
      if (!fall || !canvas || !img) return void (el.style.display = "none");
      const r = el.getBoundingClientRect();
      // The top corner nearest the pointer lifts first; the sticker then drifts away from it.
      const side = at ? (at.x > r.left + r.width / 2 ? 1 : -1) : l.s.z % 2 ? 1 : -1;
      const curl = createStickerCurl(canvas, img, (side * 36 * Math.PI) / 180, backing);
      const bend = { fold: 1, radius: 0.1, shadow: 0 };
      const drop = clip.getBoundingClientRect().bottom - r.top + r.height * 0.6;
      const tl = gsap.timeline({ defaults: { ease: "none" }, onUpdate: () => curl.draw(bend), onComplete: () => void (el.style.display = "none") });
      tl.to(bend, { fold: 0.78, shadow: 1, duration: 0.1, ease: "power2.out" }, 0) // a corner lifts and curls
        .to(bend, { fold: 0, radius: 0.38, duration: 0.32, ease: "power1.in" }, 0.1) // peels across, edge to edge
        .to(bend, { shadow: 0, duration: 0.14 }, 0.3)
        .to(fall, { y: drop, duration: 0.85, ease: (t: number) => t ** 1.8 }, 0.28) // lets go while the last part peels
        .to(fall, { x: -side * r.width * 0.3, rotation: -side * 9, duration: 0.85, ease: "sine.inOut" }, 0.28)
        .to(bend, { radius: 0.8, duration: 0.28, ease: "sine.inOut" }, 0.44) // opens up, face to the viewer
        .to(bend, { radius: 0.62, duration: 0.38, ease: "sine.inOut" }, 0.74);
      tweens.push(tl);
    };

    let last: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch and pen tap instead (never while scrolling)
      // Stationary pointer after a peel: the sticker underneath waits for a new, intentional movement.
      if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 8) return;
      const l = hit(e.clientX, e.clientY);
      area.style.cursor = l ? "pointer" : "";
      if (!l) return;
      last = { x: e.clientX, y: e.clientY };
      peel(l, last);
    };
    // Taps come from pointer events: Safari on iPhone does not turn every tap here into a click.
    let down: { id: number; x: number; y: number; t: number } | null = null;
    let handled = -Infinity; // when a pointer last pressed and released here: the click that follows is the same tap
    const onDown = (e: PointerEvent) => {
      down = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    };
    const onCancel = () => void (down = null); // the browser took the touch for scrolling
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || d.id !== e.pointerId) return;
      handled = e.timeStamp;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_SLOP || e.timeStamp - d.t > 700) return;
      const l = hit(d.x, d.y) ?? (e.pointerType === "mouse" ? null : hitNear(d.x, d.y));
      if (!l) return;
      last = { x: d.x, y: d.y };
      peel(l, last);
    };
    /** A fingertip is not exact: the nearest sticker within a few pixels counts too. */
    const hitNear = (x: number, y: number) => {
      for (let i = 0; i < 8; i++) {
        const l = hit(x + Math.cos((i * Math.PI) / 4) * TAP_SLOP, y + Math.sin((i * Math.PI) / 4) * TAP_SLOP);
        if (l) return l;
      }
      return null;
    };
    const onClick = (e: MouseEvent) => {
      if (e.timeStamp - handled < 800) return;
      // Keyboard (Enter/Space) or a screen reader on a sticker's button
      const own = (e.target as Element).closest("[data-thanks-sticker]");
      const l = live.find((o) => o.el === own) ?? (e.detail ? hit(e.clientX, e.clientY) : null);
      if (l) peel(l, null);
    };
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerdown", onDown);
    area.addEventListener("pointerup", onUp);
    area.addEventListener("pointercancel", onCancel);
    area.addEventListener("click", onClick);
    return () => {
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onDown);
      area.removeEventListener("pointerup", onUp);
      area.removeEventListener("pointercancel", onCancel);
      area.removeEventListener("click", onClick);
      resized.disconnect();
      // A sticker caught mid-peel is finished, not frozen in the air.
      tweens.forEach((t) => t.progress(1).kill());
    };
  }, []);

  return (
    <div ref={areaRef} tabIndex={-1} className="relative min-h-0 flex-1 touch-manipulation select-none outline-none [-webkit-tap-highlight-color:transparent]">
      {/* Reaches down over the footer strip (--strip, see above) so falling stickers are not cut off at the game's edge */}
      <div ref={clipRef} className="pointer-events-none absolute inset-x-0 top-0 bottom-[calc(var(--strip,0px)*-1)] overflow-hidden">
        <div className="absolute inset-x-0 top-0 bottom-[var(--strip,0px)] flex items-center justify-center">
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
                style={{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.width}%`, zIndex: s.z, transform: `rotate(${s.rot}deg)` }}
              >
                <span data-fall className="relative block">
                  <Image src={s.art.src} alt="" width={s.art.width} height={s.art.height} unoptimized draggable={false} className="h-auto w-full" />
                  {/* Shows the sticker only while it is bent (lib/stickerCurl.ts), with room around it for the curl */}
                  <canvas aria-hidden="true" className="invisible absolute -left-1/2 -top-1/2 h-[200%] w-[200%] max-w-none" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
