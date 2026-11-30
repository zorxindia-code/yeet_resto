import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import { StickerButton } from "@/components/StickerButton";
import { PendingLink } from "@/components/PendingLink";

const iconProps = { viewBox: "0 0 24 24", "aria-hidden": true, className: "mt-1 h-5 w-5 shrink-0 text-brand", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONS = {
  pin: (
    <svg {...iconProps}>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  ),
  clock: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  phone: (
    <svg {...iconProps}>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  ),
  chat: (
    <svg {...iconProps}>
      <path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z" />
    </svg>
  ),
  mail: (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  ),
};

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      {icon}
      <div>
        <span className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">{label}</span>
        <span className="font-body text-[clamp(1rem,1.25cqi,1.6rem)] text-ink">{children}</span>
      </div>
    </li>
  );
}

/**
 * CONTACT: details on the left (about 40%), the map on the right (about 60%); stacked on phones.
 * Every business detail comes from lib/site.ts. Unconfirmed ones show as "TBC" or a pending link,
 * never as invented information, and the map stays a labelled placeholder until the location is set.
 */
export function ContactSection() {
  return (
    <section id="contact" data-surface="white" aria-labelledby="contact-title" className="grid-paper pb-[clamp(4.5rem,8vw,10rem)] pt-[clamp(3rem,5vw,6rem)]">
      <div className="fluid-container grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start md:gap-[5cqi]">
        <div>
          <h2 id="contact-title" className="font-display text-[clamp(2.6rem,5.5cqi,7.5rem)] uppercase leading-none text-brand">
            Contact
          </h2>
          <ul className="mt-[clamp(1.5rem,2.5cqi,3.5rem)] space-y-[clamp(1rem,1.6cqi,2rem)]">
            <Row icon={ICONS.pin} label="Address">{SITE.address}</Row>
            <Row icon={ICONS.clock} label="Opening hours">{SITE.hours}</Row>
            <Row icon={ICONS.phone} label="Phone">
              {SITE.phone ? <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="underline underline-offset-4">{SITE.phone}</a> : "TBC"}
            </Row>
            <Row icon={ICONS.chat} label="WhatsApp">
              <PendingLink href={SITE.whatsappUrl} className="underline underline-offset-4">Message us on WhatsApp</PendingLink>
            </Row>
            <Row icon={ICONS.mail} label="Email">
              {SITE.email ? <a href={`mailto:${SITE.email}`} className="underline underline-offset-4">{SITE.email}</a> : "TBC"}
            </Row>
          </ul>
          <p className="mt-6 font-body text-xs text-ink/55">Placeholder details: add the confirmed address, hours and links in lib/site.ts (or the NEXT_PUBLIC_* variables).</p>
        </div>

        <div>
          {/* Map area. No confirmed location yet: a clearly labelled placeholder, never a wrong pin. */}
          <div
            role="img"
            aria-label="Map placeholder. The map appears here once the location is confirmed."
            className="relative flex aspect-[16/10] w-full flex-col items-center justify-center border border-ink/40 bg-white p-6 text-center"
          >
            {ICONS.pin}
            <p className="mt-3 font-display text-xl uppercase text-brand">Map coming soon</p>
            <p className="mt-1 max-w-xs font-body text-sm text-ink/60">The Google Map goes here once the address is confirmed.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <StickerButton href={SITE.directionsUrl} variant="secondary" surface="white" cursor="EXPLORE" className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]!">
              Directions
            </StickerButton>
            <StickerButton href={SITE.mapsUrl} variant="secondary" surface="white" cursor="EXPLORE" className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]!">
              Google Maps
            </StickerButton>
            <StickerButton href={SITE.orderUrl} surface="white" className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]!">
              Order now
            </StickerButton>
          </div>
        </div>
      </div>
    </section>
  );
}
