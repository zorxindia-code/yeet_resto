/** Configured URL or null. Null renders as a visibly pending (disabled) control, never a dead link. */
const configured = (value: string | undefined) => (value && value.trim() ? value.trim() : null);

/**
 * Central place for brand/business placeholders.
 * Replace values here (or via NEXT_PUBLIC_* env vars) when real details are supplied.
 * Nothing in this file is a verified business fact.
 */
export const SITE = {
  name: "YEET RESTO CAFÉ",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com",
  tagline: "Big bites. Bold flavours. Good moods.",
  // PLACEHOLDER — replace with real values
  hours: "PLACEHOLDER — add opening hours",
  // Pending client details: null until supplied (shown as "TBC", not as a dead tel:/mailto: link).
  phone: configured(process.env.NEXT_PUBLIC_PHONE),
  email: configured(process.env.NEXT_PUBLIC_EMAIL),
  // Until an ordering link exists, "Order" buttons open the menu.
  orderUrl: configured(process.env.NEXT_PUBLIC_ORDER_URL) ?? "/menu",
  orderConfigured: configured(process.env.NEXT_PUBLIC_ORDER_URL) !== null,
  whatsappUrl: configured(process.env.NEXT_PUBLIC_WHATSAPP_URL),
  instagramUrl: configured(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
  tiktokUrl: configured(process.env.NEXT_PUBLIC_TIKTOK_URL),
  facebookUrl: configured(process.env.NEXT_PUBLIC_FACEBOOK_URL),
} as const;

/**
 * The branches, as given by the client; the first one is selected by default. `mapQuery` is what Google
 * Maps shows: only the area for now. When the client sends the exact place, put its full address (or
 * "lat,lng") in `mapQuery` and its link in `directionsUrl`: "View Area" then becomes "Get Directions".
 */
export type Branch = { id: string; name: string; address: string; mapQuery: string; directionsUrl: string | null };
export const BRANCHES: readonly [Branch, ...Branch[]] = [
  {
    id: "jvt",
    name: "Jumeirah Village Triangle",
    address: "Jumeirah Village Triangle (JVT), Dubai, United Arab Emirates",
    mapQuery: "Jumeirah Village Triangle, Dubai, United Arab Emirates",
    directionsUrl: null,
  },
  {
    id: "al-barsha",
    name: "Al Barsha",
    address: "Al Barsha, Dubai, United Arab Emirates",
    mapQuery: "Al Barsha, Dubai, United Arab Emirates",
    directionsUrl: null,
  },
];

/**
 * Navigation, in display order. `spy` is the homepage section that makes a link active while it is
 * in view (scroll only). Clicking always follows `href`: MENU is active over WE SERVE but still
 * opens the /menu page.
 */
export const NAV_LINKS: readonly { label: "Home" | "About" | "Menu" | "Experience" | "Contact"; href: string; spy?: string }[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about", spy: "about" },
  { label: "Menu", href: "/menu", spy: "categories" },
  { label: "Experience", href: "/#store", spy: "store" },
  { label: "Contact", href: "/#contact", spy: "contact" },
];
