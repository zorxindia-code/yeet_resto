"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";
import { HEADER_OFFSET, useLenis } from "@/components/SmoothScrollProvider";
import { HOME_SCROLL_KEY, INTRO_SEEN_KEY, brandFontsReady, heroImagesReady } from "@/lib/ready";
import { LOADING_ICONS } from "@/lib/assets";

/**
 * Homepage loader: the YEET loading sticker on the brand red. It only mounts on "/", and runs when
 * html[data-intro] is "play" (first homepage visit of a session) or "refresh" (later full loads); the
 * inline script in app/layout.tsx sets that before first paint. Both icons are plain high-priority
 * <img> tags in the server HTML, so the browser fetches them immediately (they double as a preload).
 *
 * 1. Stick: the Biting icon slaps onto the red (CSS keyframes, so it plays from the first paint).
 * 2. Load: exactly three Bite → Love cycles at 130 ms per icon: instant frame swaps (one GSAP
 *    timeline, no easing, no fade, no scaling, never both visible). It then holds on Love until the
 *    entrance has landed, SILICONE is loaded and the hero's
 *    first-screen image is decoded, or a 4 s fallback fires. Nothing waits for the rest of the page.
 * 3. Peel: the loop stops on whichever icon is showing and that sticker peels downward from its top
 *    edge: the lifted part curls over (its backing, in the icon's exact silhouette via a mask) and comes
 *    away, while the red sheet slides down to uncover the landing page.
 */

const FALLBACK_MS = 4000;
// After it has stuck, exactly this many Bite → Love cycles play (same on every screen size); then the
// sticker peels as soon as the page is ready, holding on the last icon if it is not ready yet.
const CYCLES = 3;
const CURL = 0.5; // the lifted part is foreshortened as it curls up off the surface
const SWAP = 0.13; // seconds each icon shows: a sharp, frame-by-frame rhythm

const ICON_ASPECT = "440 / 501"; // the Biting icon's proportions; Love (440×487) is contained in the same box

export function StickerLoader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  // Remember where the homepage was when it is hidden (reload, leaving), so the next full load of it
  // can return there once the pinned sections exist (see restoreScroll).
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(HOME_SCROLL_KEY, String(Math.round(window.scrollY)));
      } catch {}
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    const mode = html.dataset.intro;

    // Instant jump that native scrolling and Lenis agree on. Lenis clamps to the page height it last
    // measured, which is stale right after the pins add their spacing, so it re-measures first.
    const jumpTo = (y: number) => {
      const top = Math.max(0, Math.round(y));
      window.scrollTo(0, top);
      const instance = lenis?.current;
      if (instance) {
        instance.resize();
        instance.scrollTo(top, { immediate: true, force: true });
      }
    };

    if (!root || (mode !== "play" && mode !== "refresh")) {
      // No loader: an in-app arrival on the homepage. With a hash (e.g. "About" from /menu), Next.js
      // jumps to the section before the pinned sections above it exist; jump again once they do.
      if (!location.hash) return;
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
          if (!target) return;
          ScrollTrigger.refresh();
          jumpTo(target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET);
        });
      });
      return () => cancelAnimationFrame(frame);
    }

    const reduce = prefersReducedMotion();
    html.dataset.introJs = "1"; // JavaScript is running: cancel the CSS failsafe

    const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const sheet = $("[data-sheet]");
    const sticker = $("[data-sticker]");
    const contact = $("[data-contact]");
    const [iconA, iconB] = [$("[data-icon='0']"), $("[data-icon='1']")];
    const flapGroup = $("[data-flap]");
    const flapFace = $("[data-flap-face]");
    const flapShadow = $("[data-flap-shadow]");
    let loop: gsap.core.Timeline | null = null;

    let active = true;
    let completing = false;
    let revealed = false;
    let fallback = 0;
    let timeline: gsap.core.Timeline | null = null;
    const peelState = { p: 0 };

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      window.dispatchEvent(new Event("yeet:intro-done")); // the hero's entrance starts as the page is uncovered
    };

    const finish = () => {
      if (!active) return;
      active = false;
      reveal();
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {}
      window.clearTimeout(fallback);
      timeline?.kill();
      root.style.display = "none";
      html.dataset.intro = "done";
      html.classList.remove("intro-lock");
      lenis?.current?.start();
    };

    // One peel frame: the fold runs across the sticker from its top edge down to its bottom edge.
    // The flap is the part above the fold, reflected below it and foreshortened (scaleY −CURL about the
    // fold), drawn as the icon's own silhouette (mask) filled with the backing.
    const renderPeel = (p: number) => {
      const f = 100 * p;
      sticker.style.clipPath = `inset(${f.toFixed(2)}% -12% -12% -12%)`;
      for (const el of [flapFace, flapShadow]) {
        el.style.clipPath = `inset(0 0 ${(100 - f).toFixed(2)}% 0)`;
        el.style.transformOrigin = `50% ${f.toFixed(2)}%`;
      }
      flapFace.style.transform = `scaleY(${-CURL})`;
      flapShadow.style.transform = `translateY(2.5%) scaleY(${-CURL})`;
      flapFace.style.setProperty("--fold", `${f.toFixed(2)}%`);
      contact.style.opacity = String(0.35 * (1 - p));
    };

    // Scroll position, restored here rather than by the browser: the browser restores before the
    // pinned sections add their scroll length, so desktop reloads came back in an earlier section.
    // The red sheet still covers the page, so the jump is never seen.
    const restoreScroll = () => {
      try {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        const returning = nav?.type === "reload" || nav?.type === "back_forward";
        let y: number | null = null;
        if (returning) {
          const saved = Number(sessionStorage.getItem(HOME_SCROLL_KEY));
          if (Number.isFinite(saved) && saved > 0) y = saved;
        } else if (location.hash) {
          const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
          if (target) {
            ScrollTrigger.refresh(); // pin spacing in place first: it moves everything below the pins
            y = target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET;
          }
        }
        if (y !== null) {
          if (returning) ScrollTrigger.refresh();
          jumpTo(y);
        }
      } catch {}
      try {
        history.scrollRestoration = "auto"; // later back/forward traversals use the browser's own restoration
      } catch {}
    };

    // Ready (or the fallback fired): peel the sticker off, sliding the red sheet away beneath it.
    const complete = () => {
      if (!active || completing) return;
      completing = true;
      window.clearTimeout(fallback);
      restoreScroll();
      if (reduce) return finish(); // reduced motion: no peel, the page simply appears
      root.classList.add("is-peeling"); // state marker (tests, styling hooks)
      // Stop alternating on the icon that is showing; the flap takes that icon's silhouette.
      loop?.kill(); // freezes on the icon that is showing
      const showing = Number(getComputedStyle(iconB).visibility === "visible" && Number(getComputedStyle(iconB).opacity) > 0.5);
      const mask = `url(${LOADING_ICONS[showing]})`;
      for (const el of [flapFace, flapShadow]) {
        el.style.maskImage = mask;
        el.style.setProperty("-webkit-mask-image", mask);
      }
      timeline = gsap
        .timeline({ onComplete: finish })
        .to(peelState, { p: 1, duration: 0.55, ease: "power1.inOut", onUpdate: () => renderPeel(peelState.p) }, 0)
        // As the last of it lifts, the sticker comes away, downward (never lingers as a loose backing).
        .to(flapGroup, { y: 14, opacity: 0, duration: 0.2, ease: "power1.in" }, 0.42)
        // The surface follows the same downward motion and uncovers the landing page from the top.
        .add(reveal, 0.32)
        .to(sheet, { yPercent: 100, duration: 0.7, ease: "power3.inOut" }, 0.32);
    };

    let cancelRaf = 0;
    let heldLenis: { start: () => void; stop: () => void } | null = null;
    let cleanupListeners = () => {};
    try {
      html.classList.add("intro-lock");
      // Lenis is created by its provider after this effect, so it is read one frame later.
      cancelRaf = requestAnimationFrame(() => {
        heldLenis = lenis?.current ?? null;
        heldLenis?.stop();
      });
      // The loader covers the page, so wheel and touch must not scroll what is underneath.
      const block = (e: Event) => {
        if (active) e.preventDefault();
      };
      root.addEventListener("wheel", block, { passive: false });
      root.addEventListener("touchmove", block, { passive: false });
      cleanupListeners = () => {
        root.removeEventListener("wheel", block);
        root.removeEventListener("touchmove", block);
      };

      // Readiness: the stick-on has landed (so it is never cut short), SILICONE, and the hero image.
      const stuck = Promise.all((sticker.getAnimations?.() ?? []).map((a) => a.finished.catch(() => undefined)));
      // Once stuck: Bite → Love, three times, as one GSAP timeline of instant swaps (hide one, show the
      // other in the same frame: no fade, no easing, no blank frame). Ends on Love and stays there.
      const cyclesDone = reduce
        ? Promise.resolve()
        : stuck.then(
            () =>
              new Promise<void>((resolve) => {
                if (!active || completing) return resolve();
                loop = gsap.timeline({ onComplete: () => resolve() });
                for (let c = 0; c < CYCLES; c++) {
                  const t = c * 2 * SWAP;
                  if (c > 0) loop.set(iconB, { autoAlpha: 0 }, t).set(iconA, { autoAlpha: 1 }, t); // Bite
                  loop.set(iconA, { autoAlpha: 0 }, t + SWAP).set(iconB, { autoAlpha: 1 }, t + SWAP); // Love
                }
                loop.to({}, { duration: SWAP }, (CYCLES * 2 - 1) * SWAP); // the last Love frame gets its full beat
              }),
          );
      const landed = cyclesDone;
      fallback = window.setTimeout(complete, FALLBACK_MS);
      Promise.all([landed, brandFontsReady(), heroImagesReady()]).then(complete, complete);
    } catch {
      finish(); // anything throws: open the site instead of trapping the visitor
    }

    return () => {
      active = false;
      window.clearTimeout(fallback);
      cancelAnimationFrame(cancelRaf);
      timeline?.kill();
      loop?.kill();
      cleanupListeners();
      html.classList.remove("intro-lock");
      heldLenis?.start();
    };
  }, [lenis]);

  return (
    <div ref={rootRef} className="site-loader fixed inset-0 z-[100] overflow-hidden">
      <div data-sheet className="absolute inset-0 flex items-center justify-center bg-brand pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
        <div className="relative w-[clamp(96px,26vw,124px)] md:w-[140px]" style={{ aspectRatio: ICON_ASPECT }}>
          {/* Contact shadow on the red, under the sticker */}
          <div
            data-contact
            aria-hidden="true"
            className="loader-contact absolute inset-x-[10%] bottom-[-6%] h-[14%] rounded-[50%]"
            style={{ background: "radial-gradient(closest-side, rgba(60,0,0,0.55), rgba(60,0,0,0))" }}
          />

          {/* The sticker: the supplied Biting and Love icons, one container, one visible at a time */}
          <div data-sticker className="loader-sticker absolute inset-0">
            <div data-swap className="absolute inset-0">
              {LOADING_ICONS.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- preloaded plain URL, also reused as the peel's mask
                <img
                  key={src}
                  data-icon={i}
                  src={src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  fetchPriority="high"
                  className="absolute inset-0 h-full w-full object-contain"
                  style={i === 0 ? undefined : { visibility: "hidden", opacity: 0 }}
                />
              ))}
            </div>
          </div>

          {/* The curled-back part while peeling: the backing in the icon's silhouette, and its shadow */}
          <div data-flap aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div data-flap-shadow className="loader-flap absolute inset-0 bg-black/15" />
            <div data-flap-face className="loader-flap loader-flap-face absolute inset-0" />
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        Loading the YEET website.
      </p>
    </div>
  );
}
