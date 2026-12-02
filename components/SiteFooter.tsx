"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { SITE } from "@/lib/site";
import { FOOTER_ICONS } from "@/lib/assets";
import { useLenis } from "@/components/SmoothScrollProvider";
import { PendingLink } from "@/components/PendingLink";

// The game's interaction code loads with the footer chunk only; its markup still renders on the server.
const ThanksGame = dynamic(() => import("@/components/ThanksGame").then((m) => m.ThanksGame));

const SOCIAL = [
  { label: "WhatsApp", href: SITE.whatsappUrl, icon: FOOTER_ICONS.whatsapp },
  { label: "Instagram", href: SITE.instagramUrl, icon: FOOTER_ICONS.instagram },
  { label: "Facebook", href: SITE.facebookUrl, icon: FOOTER_ICONS.facebook },
];

/**
 * The last screen: the THANKS sticker game and the footer strip in one red section of about one
 * viewport (game area about 80%, footer strip about 20%), with a static zigzag paper-cut top edge.
 * Short screens or zoom let it grow instead of clipping (min-height, not height).
 */
export function SiteFooter() {
  const lenis = useLenis();

  return (
    <footer data-surface="red" className="surface-red relative flex min-h-[100svh] flex-col pb-[env(safe-area-inset-bottom)]">
      {/* Zigzag paper-cut edge, drawn over the bottom of the previous section */}
      <div aria-hidden="true" className="zigzag-edge pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)]" />

      <div className="relative flex min-h-[18rem] flex-1 flex-col">
        <ThanksGame />
        <button
          type="button"
          onClick={() => (lenis?.current ? lenis.current.scrollTo(0, { duration: 1.4 }) : window.scrollTo({ top: 0, behavior: "smooth" }))}
          aria-label="Back to top"
          className="absolute bottom-[3%] right-[1.2%] z-10 w-[clamp(64px,7vw,124px)] rounded-full transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Image src={FOOTER_ICONS.backToTop.src} alt="" width={FOOTER_ICONS.backToTop.width} height={FOOTER_ICONS.backToTop.height} unoptimized className="h-auto w-full" />
        </button>
      </div>

      <div className="border-t border-white/40">
        <ul className="fluid-container flex justify-center gap-[clamp(1.25rem,3.7vw,4.5rem)] py-[clamp(1rem,4.7svh,3rem)] md:justify-end md:pr-[3%]">
          {SOCIAL.map((s) => (
            <li key={s.label}>
              <PendingLink href={s.href} className="block w-[clamp(46px,4.6vw,84px)] rounded-full transition-transform duration-300 hover:-translate-y-0.5">
                <Image src={s.icon.src} alt="" width={s.icon.width} height={s.icon.height} unoptimized className="h-auto w-full" />
                <span className="sr-only">{s.label}</span>
              </PendingLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
