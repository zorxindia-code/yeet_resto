/**
 * Asset manifest for scripts/prepare-assets.mjs. Each entry: one source file → optimised output(s).
 *   src         source image (never modified)
 *   out         output path without extension (".webp" is added; with several widths, "-<w>" too)
 *   maxWidth    largest output width (px); `widths` lists every size to write instead
 *   budgetKB    file-size budget per output (the run fails if exceeded)
 *   trim        trim transparent padding (default true); `margin` = share added back (default 0.02)
 *   keyBackground { tolerance }  remove a plain backdrop sampled from the corners
 *   dieCut      { width }       add a white die-cut border (px) following the silhouette
 *
 * The WE SERVE sticker artwork already includes its die-cut border and outline, so it is only
 * trimmed and converted. Sources stay in public/icons/food (the uploaded originals).
 */
const sticker = (name, budgetKB = 110) => ({ src: `public/icons/food/${name}.png`, out: `public/images/stickers/${name}`, maxWidth: 820, budgetKB });
const lettering = (name) => ({ src: `public/icons/food/${name}-text.png`, out: `public/images/stickers/${name}-text`, maxWidth: 720, budgetKB: 40 });

// Loading-sticker icons (Biting, Love): already tightly cropped die-cut artwork; converted only.
const loadingIcon = (n) => ({ src: `public/icons/loading/yeet-loading-0${n}.png`, out: `public/images/loading/yeet-loading-0${n}`, maxWidth: 440, budgetKB: 40, trim: false });

const manifest = [
  loadingIcon(1),
  loadingIcon(2),
  sticker("burger"),
  sticker("wings"),
  sticker("wrap"),
  sticker("shake"),
  lettering("burger"),
  lettering("wings"),
  lettering("wrap"),
  lettering("shake"),
];

export default manifest;
