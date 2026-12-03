/**
 * Draws a flexible sticker that is partly stuck down and partly curling up off the surface.
 *
 * Same idea as the homepage loader's peel (a fold line moves across the flat sticker, and the part past it
 * curls back in the sticker's own silhouette), but the crease is a round bend: past the fold the sticker
 * follows a cylinder, drawn as thin strips. Strips that bend past 90° show the backing (brand yellow).
 * The sticker never turns over as a whole. Plain 2D canvas; it draws only when asked.
 */

export type Curl = {
  /** Fold position along the peel direction: 1 = completely flat, 0 = completely lifted. */
  fold: number;
  /** Bend radius as a share of the sticker's length: small = tight curl, large = gentle bend. */
  radius: number;
  /** Strength (0–1) of the shadow the lifted part casts on the surface. */
  shadow: number;
};

const PAD = 0.5; // free room around the sticker on the canvas, as a share of its size
const STEP = 0.16; // radians per strip
const MAX_BEND = 2.75; // radians: past this the lifted end stays straight

/** The image's silhouette filled with one colour. */
function tint(img: HTMLImageElement, w: number, h: number, fill: string) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) {
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
  }
  return c;
}

/** `angle`: peel direction in radians, from straight up (positive leans right). That corner lifts first. */
export function createStickerCurl(canvas: HTMLCanvasElement, img: HTMLImageElement, angle: number, backing: string) {
  const ctx = canvas.getContext("2d");
  let size: { w: number; h: number; back: HTMLCanvasElement; shade: HTMLCanvasElement } | null = null;

  const measure = () => {
    if (size) return size;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(img.offsetWidth * dpr);
    const h = Math.round(img.offsetHeight * dpr);
    if (!w || !h || !img.complete || !img.naturalWidth) return null;
    canvas.width = Math.round(w * (1 + PAD * 2));
    canvas.height = Math.round(h * (1 + PAD * 2));
    size = { w, h, back: tint(img, w, h, backing), shade: tint(img, w, h, "#5a1e00") };
    return size;
  };

  /** The flat <img> shows whenever nothing is bent, so the resting sticker is exactly the original. */
  const showFlat = () => {
    img.style.opacity = "";
    canvas.style.visibility = "hidden";
  };

  const draw = ({ fold, radius, shadow }: Curl) => {
    const s = fold < 0.999 ? measure() : null;
    if (!ctx || !s) return showFlat();
    const { w, h } = s;
    const len = w * Math.abs(Math.sin(angle)) + h * Math.cos(angle); // sticker's length along the peel direction
    const at = -len / 2 + fold * len; // fold line (distance from the centre along the peel direction)
    const r = Math.max(0.02, radius) * len;
    const total = len / 2 - at; // how much is lifted
    const arc = Math.min(total, MAX_BEND * r);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    /** Draws the sticker's strip from a to b, so that a lands on `to` and lengths are scaled by k. */
    const strip = (a: number, b: number, to: number, k: number, src: CanvasImageSource, alpha: number, shift = 0) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(canvas.width / 2 + shift * 0.5, canvas.height / 2 + shift);
      ctx.rotate(angle); // up (−y) is now the peel direction
      ctx.translate(0, -to);
      ctx.scale(1, k);
      ctx.translate(0, a);
      ctx.beginPath();
      ctx.rect(-w - h, -b - 0.8, (w + h) * 2, b - a + 1.2); // a hair of overlap hides the seams
      ctx.clip();
      ctx.rotate(-angle);
      ctx.drawImage(src, -w / 2, -h / 2, w, h);
      ctx.restore();
    };

    const lifted: { a: number; b: number; to: number; k: number; bend: number }[] = [];
    const n = Math.max(1, Math.ceil(arc / r / STEP));
    for (let i = 0; i < n; i++) {
      const a = (arc * i) / n;
      const b = (arc * (i + 1)) / n;
      const from = r * Math.sin(a / r);
      lifted.push({ a, b, to: from, k: (r * Math.sin(b / r) - from) / (b - a), bend: (a + b) / 2 / r });
    }
    if (total > arc) lifted.push({ a: arc, b: total, to: r * Math.sin(MAX_BEND), k: Math.cos(MAX_BEND), bend: MAX_BEND });

    if (shadow > 0.01) {
      // Under the stuck part too, so it only falls on the surface (no line across the sticker).
      for (const l of lifted) strip(at + l.a, at + l.b, at + l.to, l.k, s.shade, 0.22 * shadow, len * 0.035);
    }
    if (fold > 0) strip(-len, at, -len, 1, img, 1); // still stuck down
    for (const l of lifted) {
      if (Math.abs(l.k) < 0.01) continue;
      const isBack = l.k < 0;
      strip(at + l.a, at + l.b, at + l.to, l.k, isBack ? s.back : img, 1);
      // Soft shading: darkest where the sticker bends away (90°), none where it faces the viewer.
      const dark = (1 - Math.abs(Math.cos(l.bend))) * (isBack ? 0.34 : 0.22);
      if (dark > 0.01) strip(at + l.a, at + l.b, at + l.to, l.k, s.shade, dark);
    }
    img.style.opacity = "0";
    canvas.style.visibility = "visible";
  };

  return {
    draw,
    /** Does the one-off setup ahead of time, so the first animated frame is not slow. */
    prepare: () => void measure(),
    /** Re-measure on the next draw (after a resize). */
    invalidate: () => void (size = null),
    reset: showFlat,
  };
}
