import { expect, test, type Page } from "@playwright/test";

/** The homepage loader has finished and released the page. */
const loaderDone = (page: Page) =>
  page.waitForFunction(() => document.documentElement.dataset.intro === "done", null, { timeout: 10_000 });

/** Which homepage section is at the top of the viewport. */
const sectionAtTop = (page: Page) =>
  page.evaluate(() => {
    let current = "hero";
    for (const id of ["about", "categories", "store", "testimonials", "contact"]) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 80) current = id;
    }
    return current;
  });

test.describe("homepage scroll restoration", () => {
  test("a reload at the top stays at the top", async ({ page }) => {
    await page.goto("/");
    await loaderDone(page);
    await page.reload();
    await loaderDone(page);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await sectionAtTop(page)).toBe("hero");
  });

  // Regression: on desktop the browser restored the position before the pinned sections (burger
  // assembly, takeaway bag) added their scroll length, so reloads further down came back a whole pin
  // too early, in an earlier section (assembly / categories).
  // 12000 is past the height the page has before the pins exist, so it also covers Lenis clamping
  // the jump to a stale page height (desktop).
  for (const y of [2000, 5400, 7000, 9000, 12000]) {
    test(`a reload at ${y}px returns to the same position and section`, async ({ page }) => {
      await page.goto("/");
      await loaderDone(page);
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(600);
      const before = { y: await page.evaluate(() => Math.round(window.scrollY)), section: await sectionAtTop(page) };
      await page.reload();
      await loaderDone(page);
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(before.y);
      expect(await sectionAtTop(page)).toBe(before.section);
    });
  }

  test("a fresh visit with a hash lands on that section", async ({ page }) => {
    await page.goto("/#contact");
    await loaderDone(page);
    await page.waitForTimeout(500);
    expect(await sectionAtTop(page)).toBe("contact");
  });

  test("the loader never leaves the page locked or covered", async ({ page }) => {
    await page.goto("/");
    await loaderDone(page);
    const state = await page.evaluate(() => ({
      locked: document.documentElement.classList.contains("intro-lock"),
      loaderShown: (() => {
        const el = document.querySelector<HTMLElement>(".site-loader");
        return !!el && getComputedStyle(el).display !== "none";
      })(),
    }));
    expect(state).toEqual({ locked: false, loaderShown: false });
  });
});

test.describe("navigation", () => {
  test("/menu opened directly has no loader and marks Menu as current", async ({ page, isMobile }) => {
    await page.goto("/menu");
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).toBe("done");
    await expect(page.locator(".site-loader")).toHaveCount(0);
    if (!isMobile) await expect(page.locator('header nav a[aria-current="page"]')).toHaveText("Menu");
  });

  test("About from /menu lands on the About section", async ({ page }) => {
    await page.goto("/menu");
    await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/#about"]')!.click());
    await page.waitForURL(/\/#about$/);
    await page.waitForTimeout(1500);
    expect(await sectionAtTop(page)).toBe("about");
  });

  test("the full-screen menu has no \"You're here\" tag", async ({ page }) => {
    await page.goto("/menu");
    await expect(page.locator("#fullscreen-nav")).not.toContainText(/You.re here/i);
  });
});
