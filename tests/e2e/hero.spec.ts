import { expect, test, type Page } from "@playwright/test";

const loaderDone = (page: Page) =>
  page.waitForFunction(() => document.documentElement.dataset.intro === "done", null, { timeout: 10_000 });

/** At scroll 0: the hero fills the viewport and the yellow marquee section starts at or below its bottom edge. */
const firstScreen = (page: Page) =>
  page.evaluate(() => {
    const hero = document.querySelector("section[aria-labelledby='hero-title']")!.getBoundingClientRect();
    const marquee = document.querySelector("section[aria-label='Brand slogans']")!.getBoundingClientRect();
    return { vh: window.innerHeight, scrollY: window.scrollY, heroBottom: hero.bottom, marqueeTop: marquee.top };
  });

test.describe("hero first screen", () => {
  test("the first viewport is entirely the hero (no white from the next section)", async ({ page }) => {
    await page.goto("/");
    await loaderDone(page);
    const m = await firstScreen(page);
    expect(m.scrollY).toBe(0);
    expect(m.heroBottom).toBeGreaterThanOrEqual(m.vh);
    expect(m.marqueeTop).toBeGreaterThanOrEqual(m.vh - 1);
  });

  // Desktop and laptop sizes, including short laptop screens.
  for (const viewport of [
    { width: 1920, height: 1080 },
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
  ]) {
    test.describe(`${viewport.width}×${viewport.height}`, () => {
      test.use({ viewport });
      test("first viewport is all hero; artwork stays below the header and above the fold", async ({ page, isMobile }) => {
        test.skip(isMobile, "desktop layout");
        await page.goto("/");
        await loaderDone(page);
        await page.waitForTimeout(2600); // entrance animation finished
        const m = await firstScreen(page);
        expect(m.marqueeTop).toBeGreaterThanOrEqual(m.vh - 1);
        const art = await page.evaluate(() => {
          const r = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
          const header = Math.max(...Array.from(document.querySelectorAll("header > div")).map((d) => d.getBoundingClientRect()).filter((b) => b.height > 0).map((b) => b.bottom));
          return {
            header,
            vh: window.innerHeight,
            type: r("[data-enter='type']").top,
            logo: r("[data-enter='sticker']").top,
            bottoms: ["[data-enter='burger']", "[data-enter='chicken']", "[data-enter='fries']"].map((s) => r(s).bottom),
            overflow: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        expect(art.type).toBeGreaterThanOrEqual(art.header);
        expect(art.logo).toBeGreaterThanOrEqual(art.header);
        for (const bottom of art.bottoms) expect(bottom).toBeLessThanOrEqual(art.vh + 1);
        expect(art.overflow).toBe(0);
      });
    });
  }

  // Phones and tablets: the same composition, with the headline and both buttons, on one screen.
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 390, height: 664 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
    { width: 844, height: 390 },
  ]) {
    test.describe(`phone/tablet ${viewport.width}×${viewport.height}`, () => {
      test.use({ viewport });
      test("food, headline and buttons fit one screen without overlapping", async ({ page, isMobile }) => {
        test.skip(!isMobile, "touch layout");
        await page.goto("/");
        await loaderDone(page);
        await page.waitForTimeout(2600);
        const m = await page.evaluate(() => {
          const hero = document.querySelector("section[aria-labelledby='hero-title']")!;
          const box = (el: Element) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
          return {
            vw: window.innerWidth, vh: window.innerHeight, hero: box(hero).b,
            header: Math.max(...Array.from(document.querySelectorAll("header > div > div")).map((d) => d.getBoundingClientRect()).filter((b) => b.height > 0).map((b) => b.bottom)),
            food: ["burger", "chicken", "fries"].map((n) => box(hero.querySelector(`[data-enter='${n}'] img`)!)),
            title: box(hero.querySelector("h1")!),
            buttons: Array.from(hero.querySelectorAll(".sticker-cta")).map(box),
            overflow: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        expect(m.overflow).toBe(0);
        expect(Math.abs(m.hero - m.vh)).toBeLessThanOrEqual(1);
        expect(m.buttons).toHaveLength(2);
        for (const b of [...m.food, ...m.buttons, m.title]) {
          expect(b.l).toBeGreaterThanOrEqual(-1);
          expect(b.r).toBeLessThanOrEqual(m.vw + 1);
          expect(b.t).toBeGreaterThanOrEqual(m.header - 1);
          expect(b.b).toBeLessThanOrEqual(m.vh + 1);
        }
        // The food never reaches the copy (above it upright, beside it sideways).
        for (const f of m.food) expect(f.b <= m.title.t + 8 || f.l >= m.title.r - 1).toBe(true);
      });
    });
  }

  test("a tap on the burger shows BITE ME (touch)", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await page.goto("/");
    await loaderDone(page);
    await page.waitForTimeout(2600);
    await page.locator("[data-enter='burger']").tap();
    const badge = page.locator("[data-cursor='BITE ME']").getByText("Bite me");
    await expect(badge).toBeVisible();
    await expect(badge).toBeHidden({ timeout: 3000 });
  });

  test("annotations are gone; the outlined YEET and the desktop logo sticker are kept", async ({ page, isMobile }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    // "Big bite!" exactly: the tagline legitimately says "Big bites."
    await expect(hero).not.toContainText(/extra cheese|zero regrets|big bite!|scroll to peel/i);
    await expect(hero.locator("[data-enter='arrow'], [data-enter='note']")).toHaveCount(0);
    await loaderDone(page);
    await expect(hero.locator("[data-enter='type']")).toBeVisible();
    // The logo sticker is part of the desktop layout only (the mobile nav already shows the logo).
    await expect(hero.locator("[data-enter='sticker'] img")).toBeVisible({ visible: !isMobile });
  });
});
