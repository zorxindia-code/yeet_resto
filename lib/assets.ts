/**
 * Photography used outside the menu dataset (menu product photos live in lib/menu.ts).
 *
 * All current files are CC0 demo stand-ins (see public/images/CREDITS.md). Swap a path to
 * YEET's own photography and every component using it updates; no layout or animation
 * code needs to change. Cutouts are transparent WebP; keep transparency when replacing them.
 */
type Cutout = { src: string; width: number; height: number; alt: string };

export const PHOTOS = {
  hero: {
    burger: { src: "/images/food/cutouts/burger.webp", width: 916, height: 646, alt: "Cheeseburger with tomato, cheese and crisp lettuce" },
    drumstick: { src: "/images/food/cutouts/drumstick.webp", width: 1000, height: 503, alt: "Crispy fried chicken drumstick" },
    fries: { src: "/images/food/cutouts/fries.webp", width: 740, height: 633, alt: "Cup of golden fries with herbs" },
  } satisfies Record<string, Cutout>,
  /** Mobile-only full-bleed photography (phones get photo-led layouts; desktop keeps the cutouts). */
  mobile: {
    hero: { src: "/images/lifestyle/gallery-5.webp", alt: "Guest holding out a half-eaten burger", position: "50% 30%" },
    menu: { src: "/images/lifestyle/crew.webp", alt: "Friends sharing burgers and fries around a table", position: "50% 50%" },
    combo: { src: "/images/lifestyle/gallery-strips.webp", alt: "Crispy chicken strips with dipping sauces" },
    branch: { src: "/images/lifestyle/room.webp", alt: "Restaurant dining room" },
  },
  lifestyle: {
    room: "/images/lifestyle/room.webp",
    crew: "/images/lifestyle/crew.webp",
    kitchen: "/images/lifestyle/kitchen.webp",
  },
  gallery: [1, 2, 3, 4, 5].map((n) => `/images/lifestyle/gallery-${n}.webp`).concat("/images/lifestyle/gallery-strips.webp"),
};

/**
 * WE SERVE food stickers and their lettering: prepared by `npm run assets` (scripts/assets.manifest.mjs)
 * from the uploaded originals in public/icons/food (trimmed, WebP). Point components here, not at files.
 */
const art = (src: string, width: number, height: number) => ({ src, width, height });
export const STICKERS = {
  burger: { art: art("/images/stickers/burger.webp", 820, 761), lettering: art("/images/stickers/burger-text.webp", 720, 244) },
  wings: { art: art("/images/stickers/wings.webp", 820, 734), lettering: art("/images/stickers/wings-text.webp", 720, 339) },
  wrap: { art: art("/images/stickers/wrap.webp", 820, 618), lettering: art("/images/stickers/wrap-text.webp", 720, 307) },
  shake: { art: art("/images/stickers/shake.webp", 673, 1046), lettering: art("/images/stickers/shake-text.webp", 720, 242) },
} as const;

/** Homepage loading sticker: the supplied Biting and Love icons (prepared WebP; scripts/assets.manifest.mjs). */
export const LOADING_ICONS = ["/images/loading/yeet-loading-01.webp", "/images/loading/yeet-loading-02.webp"] as const;
