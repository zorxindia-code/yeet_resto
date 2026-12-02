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
 * WE SERVE illustrated stickers and their text graphics: the supplied brand artwork from
 * public/icons/food ("Artboard 13–19", juice.png), copied under descriptive names to
 * public/images/we-serve. The MENU button is HTML/CSS (.sticker-cta), designed from menu-button.png.
 */
const png = (name: string, width: number, height: number) => ({ src: `/images/we-serve/${name}.png`, width, height });
export const WE_SERVE_ART = {
  burger: { art: png("burger", 223, 205), text: png("burger-text", 260, 82) },
  fries: { art: png("fries", 164, 194) as ReturnType<typeof png> | null, text: png("fries-text", 183, 95) },
  wings: { art: png("wings", 238, 189), text: png("wings-text", 179, 73) },
  juice: { art: png("juice", 170, 228), text: png("juice-text", 179, 94) },
};

/** Homepage loading sticker: the supplied Biting and Love icons (prepared WebP; scripts/assets.manifest.mjs). */
export const LOADING_ICONS = ["/images/loading/yeet-loading-01.webp", "/images/loading/yeet-loading-02.webp"] as const;

/**
 * THANKS sticker game (footer): the supplied yellow stickers from public/icons/GAME ("Artboard 27–31"),
 * copied under descriptive names to public/images/thanks. Small originals, served as is: each file
 * doubles as the mask for its own peel backing and hit testing, so it is requested only once.
 */
const thanks = (name: string, width: number, height: number) => ({ src: `/images/thanks/${name}.png`, width, height });
export const THANKS_ART = {
  smileFlower: thanks("smile-flower", 206, 205),
  heart: thanks("heart", 216, 193),
  sun: thanks("sun", 215, 219),
  fork: thanks("fork", 311, 198),
  happyFlower: thanks("happy-flower", 220, 230),
};

/** Footer icons: the supplied originals from public/icons/footer, copied to public/images/footer. */
const footer = (name: string, width: number, height: number) => ({ src: `/images/footer/${name}.png`, width, height });
export const FOOTER_ICONS = {
  backToTop: footer("back-to-top", 200, 180),
  whatsapp: footer("whatsapp", 200, 205),
  instagram: footer("instagram", 200, 205),
  facebook: footer("facebook", 200, 205),
};
