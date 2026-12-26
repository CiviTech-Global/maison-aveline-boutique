import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './helpers';

const PAGES = ['/', '/women/', '/shop/monolith-bag/', '/shop/officer-coat/', '/collections/', '/collections/loud-silence/', '/designers/', '/drops/', '/compare/', '/about/', '/contact/', '/credits/', '/wishlist/', '/checkout/', '/account/', '/help/', '/shop/?q=coat'];
for (const path of PAGES) {
  test(`accessibility: ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (path === '/checkout/') { await page.goto('/help/'); await page.evaluate(() => localStorage.setItem('noire.v1', JSON.stringify({ cart: [{ sku: 'signal-trench.crimson.38', qty: 1 }] }))); }
    await page.goto(path); await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}
test('accessibility: open menus and dialogs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/women/');
  const check = async (what: string) => { await page.waitForTimeout(250); const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze(); expect(violations.map((v) => `${what}, ${v.id}: ${v.nodes[0]!.target.join(' ')}`)).toEqual([]); };
  await page.getByRole('button', { name: 'Open menu' }).click(); await check('menu'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Filter/ }).click(); await check('filters'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Search' }).click(); await page.getByRole('combobox', { name: 'Search the shop' }).fill('satin'); await check('search'); await page.keyboard.press('Escape');
});
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [2560, 1300]] as const) {
  test(`nothing spills sideways at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const path of ['/', '/women/', '/shop/monolith-bag/', '/collections/alloy/', '/designers/', '/about/', '/compare/', '/help/', '/account/']) {
      await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
      const box = (await page.locator('header .tools').boundingBox())!; expect(box.x + box.width, `header on ${path}`).toBeLessThanOrEqual(w);
    }
  });
}
for (const [w, h] of [[390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1080]] as const) {
  test(`the cover reads at ${w} by ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
    const words = (await page.locator('.act.first .tagline').boundingBox())!, link = (await page.locator('.act.first .btn').boundingBox())!, bar = (await page.locator('header.bar').boundingBox())!;
    expect(words.x).toBeGreaterThanOrEqual(0); expect(words.x + words.width).toBeLessThanOrEqual(w); expect(words.y).toBeGreaterThan(bar.y + bar.height); expect(link.y).toBeGreaterThanOrEqual(words.y + words.height); expect(link.y + link.height).toBeLessThanOrEqual(h);
    expect(await page.locator('.flight .cover img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  });
}
test('people who ask for less motion get none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  const faint = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main h2, main p, main .card')].filter((e) => Number(getComputedStyle(e).opacity) < 1).length); expect(faint).toBe(0);
});
// On a slow line the scripts arrive long after the first scroll. Nothing may change size when they do.
for (const path of ['/', '/women/', '/shop/monolith-bag/', '/collections/red-room/']) test(`the page has its full height before any script: ${path}`, async ({ page, browser }) => {
  const height = (p: typeof page) => p.evaluate(() => Math.round(document.querySelector('main')!.getBoundingClientRect().height));
  const bare = await (await browser.newContext()).newPage(); await bare.route('**/*.js', () => new Promise(() => {})); await bare.goto(new URL(path, 'http://localhost:4100').href, { waitUntil: 'commit' }); await bare.locator('.foot-site').waitFor({ state: 'attached' }); await bare.evaluate(() => document.fonts.ready); await bare.waitForTimeout(500);
  await page.goto(path); await page.waitForTimeout(1500); expect(Math.abs(await height(page) - await height(bare))).toBeLessThanOrEqual(path.startsWith('/shop') ? 400 : 2); await bare.close();
});
test('the wall of new arrivals is walked past from end to end', async ({ page }) => {
  await page.goto('/'); const last = page.locator('.hangtrack > li').last(), to = (end: boolean) => page.evaluate((end) => { const e = document.querySelector<HTMLElement>('.hang')!, y = e.getBoundingClientRect().top + scrollY; scrollTo({ top: end ? y + e.offsetHeight - innerHeight : y, behavior: 'instant' }); }, end);
  await to(false); await page.waitForTimeout(300); expect((await last.boundingBox())!.x).toBeGreaterThan(1280); await to(true); await page.waitForTimeout(300); const b = (await last.boundingBox())!; expect(b.x).toBeGreaterThan(0); expect(b.x + b.width).toBeLessThanOrEqual(1280);
});
test('the first view is light and steady', async ({ page }) => {
  const sizes: Record<string, number> = {}; page.on('response', async (r) => { const b = await r.body().catch(() => null); if (b) { const k = r.url().split('?')[0]!.split('.').pop()!; sizes[k] = (sizes[k] ?? 0) + b.length; } });
  await page.addInitScript(() => { const w = window as unknown as { cls: number; lcp: number }; w.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { w.lcp = l.getEntries().at(-1)!.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await page.goto('/'); await page.waitForTimeout(1500);
  const m = await page.evaluate(() => { const w = window as unknown as { cls: number; lcp: number }; return { cls: w.cls, lcp: w.lcp }; });
  console.log('home', { ...m, js: sizes.js, avif: sizes.avif, css: sizes.css, woff2: sizes.woff2 });
  expect(m.cls).toBeLessThan(.05); expect(m.lcp).toBeLessThan(2500); expect(sizes.glb ?? 0, 'no 3D until it is near').toBe(0);
});
