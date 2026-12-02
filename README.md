# YEET RESTO CAFÉ — The YEET Stickerverse

Frontend for the YEET RESTO CAFÉ website. **Stick it. Peel it. YEET it.**

Next.js (App Router) · TypeScript · Tailwind CSS v4 · GSAP (ScrollTrigger, Draggable) · Lenis.
This is the UI phase only: there is no backend, ordering, payment or auth.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
npm run test:e2e   # end-to-end regression tests (after a build; uses the installed Google Chrome)
npm run assets     # prepare image assets (scripts/assets.manifest.mjs); add -- --check to only validate sizes
```

## Routes

| Route   | What it is |
| ------- | ---------- |
| `/`     | Homepage: loading sticker → hero → tilted yellow marquee → About → WE SERVE food stickers → STORE (polaroid prints) → testimonials → contact → THANKS sticker game + footer (one screen). All section boundaries are straight (no wave transitions) |
| `/menu` | Fully prerendered menu grouped by category: sticky category tabs, search (names, ingredients, sizes, flavours), product dialog with sizes, flavours and extras. Deep links: `/menu?cat=smash-burgers` (`zinger-burgers`, `wings`, `loaded-fries`, `zinger-wraps`, `strips-meals`, `fries-sides`, `refreshments`, `kids-meals`) |

## Replacing placeholders

Everything marked *placeholder* on the site is meant to be swapped. None of it changes animation code.

| What | Where |
| ---- | ----- |
| Menu (the client's real menu in AED: 31 items in 9 categories, with sizes, flavours, extras and open questions in `toConfirm`) | `lib/menu.ts`, the single source for the homepage and `/menu` |
| Menu photos (cut out of the client's menu poster) | `public/images/menu/<section>/<slug>.webp`, referenced from `lib/menu.ts` |
| Hero food picture (client-supplied, `public/images/hero`), lifestyle and gallery photos | `lib/assets.ts` (files in `public/images/…`) |
| Photo credits for the current demo photography | `public/images/CREDITS.md` |
| About copy (temporary, pending client approval) | `lib/about.ts` |
| Branches (name, address, opening hours, map area, directions link) | `BRANCHES` in `lib/site.ts` |
| Phone, email, order/WhatsApp/social links | `lib/site.ts`, or the `NEXT_PUBLIC_*` env vars it reads |
| Offers | `components/OffersSection.tsx` |
| Brand story copy | `components/BrandExperience.tsx` |

### Photography

**Menu photos** are cut out of the client's menu poster (853×1280 px) with Apple's Vision subject-lifting, cleaned at the
edges, resampled 2× (Lanczos, no generative upscaling) and saved as transparent WebP. They are small, so `MenuPhoto` shows
them near their real size on a paper background instead of stretching them. Items the poster has no photo for show a
labelled "Photo coming soon" placeholder. Replace a file in `public/images/menu/` (keep the transparency) and update its
`width`/`height` in `lib/menu.ts`; several photos also need replacing because the cups and cartons carry another brand's
crown logo (see `imageNote` in `lib/menu.ts`).

**Lifestyle and gallery photos** are still **temporary CC0 stand-ins** (StockSnap and
rawpixel via Openverse), served as AVIF/WebP by `next/image`. Swap in YEET's own photography before launch; see
`public/images/CREDITS.md`.

### Environment variables (all optional)

```
NEXT_PUBLIC_SITE_URL       # canonical URL for metadata
NEXT_PUBLIC_ORDER_URL      # "Order now" buttons (defaults to /menu; the product dialog shows "link coming soon")
NEXT_PUBLIC_PHONE          # shown as "Phone number TBC" until set
NEXT_PUBLIC_EMAIL          # shown as "Email TBC" until set
NEXT_PUBLIC_WHATSAPP_URL
NEXT_PUBLIC_INSTAGRAM_URL
NEXT_PUBLIC_TIKTOK_URL
NEXT_PUBLIC_FACEBOOK_URL
```

## Asset preparation

`scripts/prepare-assets.mjs` (dev-only; `sharp` is a devDependency and never ships to the browser) turns source images into site assets from `scripts/assets.manifest.mjs`: trims transparent padding, can remove a plain studio backdrop (flood-filled from the edges, so light areas inside the product stay) and add a white die-cut border, then writes WebP at the listed widths and fails if an output exceeds its size budget. Sources are never modified. Prepared files are referenced only through `lib/assets.ts` (`PHOTOS`, `STICKERS`). The WE SERVE stickers come from the uploads in `public/icons/food` → `public/images/stickers` (about 400 KB total instead of 3 MB).

## Brand system

**Display font:** **SILICONE** (weights 400/700), served by the YEET Adobe Fonts Web Project: the kit stylesheet `https://use.typekit.net/bfu2ihn.css` is linked in `app/layout.tsx` and the `--font-display` token in `app/globals.css` uses `"silicone"`. The files are not self-hosted (Adobe licence). **Signika** (Google Fonts via `next/font/google`, one variable file, weights 300–700) is the secondary font for body copy, descriptions, prices, labels and forms. `--font-primary` / `--font-secondary` in `app/globals.css` are the two official tokens; `--font-display` / `--font-body` (used by components) point at them.

- **Colour:** brand red `#DD0303`, sampled from the original logo (`--color-brand` in `app/globals.css`), plus white/off-white and charcoal for body copy.
- **Type:** SILICONE (display, Adobe Fonts kit) + Signika (body, `next/font/google`).
- **Logo:** `public/brand/yeet-logo.png` is used as supplied, never redrawn. On red surfaces, `.logo-die-cut` adds a white die-cut ring around the silhouette as a presentation effect only.
- **Food icons:** `components/icons/FoodIcons.tsx` holds 18 SVG icons in one two-pass sticker style (white die-cut halo + red line art). Use them as `<FoodIcon name="burger" />`.

## Motion notes

- Lenis is the only smooth-scroll engine. It runs on GSAP's ticker and drives `ScrollTrigger.update` (`components/SmoothScrollProvider.tsx`).
- Homepage loader (`components/StickerLoader.tsx`): the supplied YEET loading sticker (`public/icons/loading` → prepared WebP in `public/images/loading`) slaps onto the brand red (CSS, from the first paint), then flips Biting ↔ Love every 130 ms (one GSAP loop of instant frame swaps: no fade, easing or scaling) while SILICONE and the hero image load (at least two frames, 4 s fallback). The loop stops on whichever icon is showing and that sticker peels away downward (flap drawn in the icon's own silhouette) while the red sheet slides down to reveal the page. It plays on the first homepage visit of a session and on reloads; other pages opened directly get no loader, and in-app navigations use a short red-sheet wipe (`app/template.tsx`).
- Homepage scroll position: the loader restores it after the pinned sections exist (the browser's own restoration ran before the pins added their scroll length, so desktop reloads came back in an earlier section). Reloads and back/forward return to the saved position, a fresh visit starts at the top, and a `#hash` lands on its section. Covered by `tests/e2e/navigation.spec.ts`.
- `prefers-reduced-motion` shows the loader's sticker still until the page is ready (no slap, spin or peel) and skips entrance animations, pins and the marquee. All content stays visible.
- WE SERVE (`components/WeServeSection.tsx`, curl drawing in `lib/stickerCurl.ts`): pins once it fills the screen; scrolling sticks the pairs on in order (BURGER → FRIES → WINGS → JUICE: arrives curved, one edge touches, the rest unrolls flat) and the finished composition holds before the pin releases. Then, scrubbed to the scroll (no extra pin), the stickers curl up and peel off from the 50/50 point between WE SERVE and the next section and fall off the bottom of the screen, face up. The bend extends the loader's fold idea to a round curl (2D canvas, same PNGs), with a brand-yellow backing. Scrolling up plays it all back.
- Entrance animations use `fromTo` on wrapper elements without CSS transitions, so they never fight hover transitions.
- The hero burger is the LCP image: it loads eagerly at high priority and is never hidden with opacity.
- Footer (`components/SiteFooter.tsx` + `components/ThanksGame.tsx`, on every page): one red screen with a static zigzag top edge, the white THANKS word under the supplied GAME stickers (`public/icons/GAME` → `public/images/thanks`), Back to top and the WhatsApp / Instagram / Facebook icons (`public/icons/footer` → `public/images/footer`; pending until the `NEXT_PUBLIC_*_URL` values are set). Hover (mouse), tap (touch) or Enter/Space (keyboard) peels a sticker off once; hit testing uses each PNG's silhouette, so only the uppermost visible sticker reacts. Nothing runs until a sticker is peeled.
# yeet_resto
# yeet_resto
