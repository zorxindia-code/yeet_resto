"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_LINKS } from "@/lib/site";

export type NavLabel = (typeof NAV_LINKS)[number]["label"];
export type ActiveNav = { label: NavLabel | null; kind: "page" | "section" };

// Homepage sections that make a link active while in view (see `spy` in lib/site.ts).
const SECTIONS = NAV_LINKS.filter((l) => l.spy).map((l) => ({ label: l.label, id: l.spy! }));
// A section counts as current once its top passes this share of the viewport. Below the fixed
// header and above the middle, so short sections still register and nothing flickers at edges.
const LINE = 0.4;

// Scrolling must have stopped this long before the URL follows (skips sections a smooth scroll passes).
const SETTLE_MS = 160;

/**
 * Keeps the address bar in step with the section in view, without a history entry, reload or scroll:
 * "/" at the hero, "/#about", "/#categories" (WE SERVE, MENU in the nav), "/#store", "/#contact".
 * Not while the homepage loader runs: it reads the incoming hash to decide where the page opens.
 */
function syncUrl(label: NavLabel) {
  if (document.documentElement.dataset.intro !== "done") return;
  const id = SECTIONS.find((s) => s.label === label)?.id;
  const hash = id ? `#${id}` : "";
  if (location.hash === hash) return;
  // Next.js App Router keeps native history calls in sync with its router (state passed through).
  window.history.replaceState(window.history.state, "", `${location.pathname}${location.search}${hash}`);
}

/**
 * Which nav item is current. Routes win (/menu → "Menu"); on the homepage a scroll spy picks the
 * link whose section is in view (MENU ↔ WE SERVE), falling back to "Home". Never scrolls or navigates.
 * Re-evaluates on route changes, back/forward and resize; once scrolling settles, the URL hash follows.
 */
export function useActiveNav(): ActiveNav {
  const pathname = usePathname();
  const router = useRouter();
  const [section, setSection] = useState<NavLabel>("Home");

  useEffect(() => {
    if (pathname !== "/") return;
    let frame = 0;
    let settle = 0;
    let latest: NavLabel = "Home";
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * LINE;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      // The section whose top most recently passed the line (by page position, not list order).
      let current: NavLabel = "Home";
      let best = -Infinity;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if ((top <= line || atBottom) && top > best) {
          best = top;
          current = s.label;
        }
      }
      latest = current;
      setSection(current); // React skips the render when the value is unchanged
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    // Only scrolling moves the URL (never the first measurement), so an incoming hash is kept until
    // the page has actually moved, e.g. by the loader's jump to that section.
    const onScroll = () => {
      schedule();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        measure();
        syncUrl(latest);
      }, SETTLE_MS);
    };
    schedule(); // first measurement on the next frame (no synchronous setState in the effect)
    // Scroll restoration (back/forward) and late pin spacing can land after the first paint.
    const late = window.setTimeout(measure, 400);
    // A hash typed into the address bar (or a plain #link) makes a history entry the Next.js router
    // does not know, so Back from another page could not restore the homepage. Re-register it with
    // the router in place (no scroll: the browser has already moved to the section).
    const onHashChange = () => {
      const state = window.history.state as { __NA?: boolean } | null;
      if (!state?.__NA) router.replace(`${location.pathname}${location.search}${location.hash}`, { scroll: false });
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(late);
      window.clearTimeout(settle);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname, router]);

  if (pathname === "/") return { label: section, kind: section === "Home" ? "page" : "section" };
  const route = NAV_LINKS.find((l) => !l.href.includes("#") && l.href !== "/" && (pathname === l.href || pathname.startsWith(`${l.href}/`)));
  return { label: route?.label ?? null, kind: "page" };
}
