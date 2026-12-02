"use client";

import { useState, type ReactNode } from "react";
import { BRANCHES, SITE } from "@/lib/site";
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
 * The branch buttons switch the address, opening hours and map (BRANCHES in lib/site.ts). Every other detail comes
 * from SITE; unconfirmed ones show as "TBC" or a pending link, never as invented information.
 */
export function ContactSection() {
  const [branch, setBranch] = useState(BRANCHES[0]);
  const query = encodeURIComponent(branch.mapQuery);
  return (
    <section id="contact" data-surface="white" aria-labelledby="contact-title" className="grid-paper pb-[clamp(4.5rem,8vw,10rem)] pt-[clamp(3rem,5vw,6rem)]">
      <div className="fluid-container grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start md:gap-[5cqi]">
        <div>
          <h2 id="contact-title" className="font-display text-[clamp(2.6rem,5.5cqi,7.5rem)] uppercase leading-none text-brand">
            Contact
          </h2>
          <div role="group" aria-label="Choose a branch" className="mt-[clamp(1.25rem,2cqi,2.5rem)] flex flex-wrap gap-3">
            {BRANCHES.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={b.id === branch.id}
                onClick={() => setBranch(b)}
                className="sticker-cta min-h-11 px-[1.3em] py-[0.6em] font-display text-[clamp(0.9rem,1.1cqi,1.4rem)] uppercase leading-tight tracking-wide"
              >
                {b.name}
              </button>
            ))}
          </div>
          <ul className="mt-[clamp(1.5rem,2.5cqi,3.5rem)] space-y-[clamp(1rem,1.6cqi,2rem)]">
            <Row icon={ICONS.pin} label="Address"><span aria-live="polite">{branch.address}</span></Row>
            <Row icon={ICONS.clock} label="Opening hours"><span aria-live="polite">{branch.hours}</span></Row>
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
        </div>

        <div>
          {/* Area-level map until the exact pins arrive. A new key per branch swaps the frame instead of
              navigating it, so switching never adds a step to the browser's Back button. */}
          <div className="relative aspect-[16/10] w-full border border-ink/40 bg-white">
            <iframe
              key={branch.id}
              title={`Map of ${branch.mapQuery}`}
              src={`https://www.google.com/maps?q=${query}&z=14&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-3 max-md:grid max-md:grid-cols-2">
            <StickerButton
              href={branch.directionsUrl ?? `https://www.google.com/maps/search/?api=1&query=${query}`}
              ariaLabel={`${branch.directionsUrl ? "Get directions to" : "View area:"} ${branch.name} (opens in a new tab)`}
              variant="secondary"
              surface="white"
              cursor="EXPLORE"
              className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]! max-md:px-2!"
            >
              {branch.directionsUrl ? "Get Directions" : "View Area"}
            </StickerButton>
            <StickerButton href={SITE.orderUrl} surface="white" className="text-[clamp(1.05rem,1.5cqi,1.9rem)]! px-[1.6em]! py-[0.8em]! max-md:px-2!">
              Order now
            </StickerButton>
          </div>
        </div>
      </div>
    </section>
  );
}
