import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

/**
 * Registers ScrollTrigger once. Safe to call from any client component.
 */
export function registerGsap() {
  if (typeof window === "undefined" || registered) return;
  gsap.registerPlugin(ScrollTrigger);
  // Mobile browsers resize the viewport when the address bar shows/hides; refreshing on that
  // would recalculate pins mid-scroll and cause jumps.
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isDesktopFine(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 1024px) and (hover: hover)").matches;
}

/** Shared sticker-motion presets so every section uses the same timing language. */
export const STICKER = {
  slap: { duration: 0.6, ease: "power3.out" },
  hover: { duration: 0.22, ease: "power2.out" },
  peel: { duration: 0.8, ease: "power2.inOut" },
  stagger: 0.09,
} as const;

/** Which edge of a sticker touches the surface first (it is hinged there while the rest flattens). */
export type StickerEdge = "left" | "right" | "bottom";
const HINGE: Record<StickerEdge, { origin: string; axis: "rotationX" | "rotationY"; tilt: number }> = {
  // Negative/positive so the free side is lifted towards the viewer (off the surface), not into it.
  left: { origin: "0% 50%", axis: "rotationY", tilt: -30 },
  right: { origin: "100% 50%", axis: "rotationY", tilt: 30 },
  bottom: { origin: "50% 100%", axis: "rotationX", tilt: -30 },
};

/**
 * A physical sticker slap: APPROACH → EDGE CONTACT → FLATTEN → IMPACT → SETTLE (about 0.45 s, never
 * scrubbed). The sticker comes in from a slight offset, tipped up in perspective and hinged on one
 * edge; that edge meets the surface first, the rest flaps down flat, a very small squash marks the
 * impact and it settles at its exact resting transform. Offsets are percentages of the element.
 * `shadow` (optional) is an in-air shadow on the surface that shrinks into the sticker as it lands.
 * Nothing is applied until the slap plays (immediateRender: false).
 */
export function stickerSlap(
  el: Element,
  { from, edge = "bottom", shadow }: { from: { x: number; y: number; r: number }; edge?: StickerEdge; shadow?: Element | null },
): gsap.core.Timeline {
  const h = HINGE[edge];
  const tl = gsap.timeline({ paused: true });
  tl.set(el, { autoAlpha: 1, transformOrigin: h.origin, transformPerspective: 700 }, 0)
    // Approach (0.18 s): in from the offset, still tipped up; the hinge edge arrives at its spot.
    .fromTo(
      el,
      { xPercent: from.x, yPercent: from.y, rotation: from.r, scale: 1.1, [h.axis]: h.tilt * 1.4 },
      { xPercent: 0, yPercent: 0, rotation: from.r * 0.3, scale: 1.02, [h.axis]: h.tilt, duration: 0.18, ease: "power2.in", immediateRender: false },
      0,
    )
    // Edge contact → flatten (0.09 s): the lifted side comes down onto the surface.
    .to(el, { [h.axis]: 0, rotation: 0, scale: 1, duration: 0.09, ease: "power2.in" }, 0.18)
    // Flat now (no rotation, scale 1), so the pivot can move to the centre without a visible jump.
    .set(el, { transformOrigin: "50% 50%" }, 0.27)
    // Impact (0.05 s): a very small squash…
    .to(el, { scaleX: 1.03, scaleY: 0.965, duration: 0.05, ease: "power1.out" }, 0.27)
    // …settle (0.13 s): back to its exact resting shape.
    .to(el, { scaleX: 1, scaleY: 1, duration: 0.13, ease: "power2.out" }, 0.32)
    // Stuck: drop the leftover transform (and its 3D layer) so it rests exactly as laid out.
    .set(el, { clearProps: "transform,transformOrigin" }, 0.45);
  if (shadow) {
    tl.fromTo(shadow, { autoAlpha: 0.5, scale: 1.25, yPercent: 16 }, { autoAlpha: 0, scale: 0.92, yPercent: 0, duration: 0.27, ease: "power2.in", immediateRender: false }, 0);
  }
  return tl;
}

export { gsap, ScrollTrigger };
