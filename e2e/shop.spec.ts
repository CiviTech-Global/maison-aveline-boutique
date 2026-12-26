import type { Page } from '@playwright/test';
import { bagButton, expect, fillAddress, test } from './helpers';

test('a guest finds a coat, chooses a size, adds jewellery and orders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('NOIRÉ');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('combobox', { name: 'Search the shop' }).fill('signl trench');
  await page.getByRole('option', { name: /^Signal trench/ }).click();
  await expect(page).toHaveURL(/\/shop\/signal-trench\//);
  const add = page.locator('.buy').getByRole('button', { name: 'Add to bag' }), bag = page.getByRole('dialog', { name: 'Your bag' });
  await add.click(); await expect(page.getByText('Choose a size first')).toBeVisible(); await expect(bag).toBeHidden();
  await page.getByRole('radio', { name: '38', exact: true }).check(); await add.click();
  await expect(bag).toContainText('Crimson, size 38'); await expect(bag).toContainText('€1,190');
  await bag.getByRole('button', { name: 'Close bag' }).click();
  await page.goto('/shop/ripple-cuff/'); await page.getByRole('radio', { name: 'Black' }).check();
  await expect(page.locator('.frames img').first()).toHaveAttribute('alt', /in black/);
  await add.click(); await expect(bag).toContainText('Add a second Alloy set piece'); await bag.getByRole('button', { name: 'Close bag' }).click();
  await page.goto('/shop/shard-ring/'); await page.getByRole('radio', { name: '54', exact: true }).check(); await add.click(); await expect(bag).toContainText('Alloy set saving'); await expect(bag).toContainText('€1,973');   // 1190 + (480 + 390) less 10%
  await bag.getByRole('link', { name: 'Check out' }).click();

  await page.getByRole('button', { name: /^Place order/ }).click();
  await expect(page.getByText('Enter a valid email address')).toBeVisible(); await expect(page.getByLabel('Email')).toBeFocused();
  await page.getByLabel('Email').fill('sam@example.com'); await fillAddress(page);
  await page.getByRole('radio', { name: /Express/ }).check();
  await page.getByRole('button', { name: 'Place order, €2,003' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in');
  await expect(page.getByText('To pay on delivery.')).toBeVisible(); await expect(bagButton(page)).toHaveAccessibleName('Bag');
  await page.reload(); await expect(page.getByText('€2,003')).toBeVisible();     // the private link works on its own
});

test('filters, sorting and the back button agree with the address', async ({ page }) => {
  await page.goto('/women/'); await expect(page.locator('.card')).toHaveCount(51);
  await page.getByRole('group', { name: 'Category' }).getByRole('button', { name: 'Outerwear' }).click(); await expect(page).toHaveURL(/category=outerwear/); await expect(page.locator('.card')).toHaveCount(11);
  await page.getByRole('button', { name: /^Filter/ }).click(); const panel = page.getByRole('dialog', { name: 'Filters' });
  await panel.getByLabel('Black').check(); await expect(page).toHaveURL(/colour=Black/); await panel.getByLabel('Over €2,000').check();
  await panel.getByRole('button', { name: 'Show 2 pieces' }).click(); await expect(page.locator('.card')).toHaveCount(2);
  await page.reload(); await expect(page.locator('.card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Clear all' }).click(); await expect(page.locator('.card')).toHaveCount(11);
  await page.getByLabel('Sort by').selectOption('price-down'); await expect(page.locator('.card h3').first()).toHaveText('Officer coat');
  await page.locator('.card h3 a').first().click(); await expect(page.locator('h1')).toHaveText('Officer coat');
  await page.goBack(); await expect(page).toHaveURL(/sort=price-down/); await expect(page.locator('.card h3').first()).toHaveText('Officer coat');
  await page.goto('/shop/?q=zzzz'); await expect(page.getByText('Nothing matches all of that.')).toBeVisible();
});

test('the bag survives a reload and respects limits', async ({ page }) => {
  await page.goto('/shop/fringe-scarf/'); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Your bag' });
  for (let i = 0; i < 4; i++) await bag.getByRole('button', { name: 'One more' }).first().click();
  await expect(bag.getByRole('button', { name: 'One more' }).first()).toBeDisabled(); await expect(bag).toContainText('€800');
  await page.reload(); await bagButton(page).click(); await expect(bag.locator('output')).toHaveText('5');
  await bag.getByRole('button', { name: /^Remove/ }).click(); await expect(bag).toContainText('Nothing in here yet.');
  await page.keyboard.press('Escape'); await expect(bag).toBeHidden();
});

test('pictures enlarge, zoom and move on', async ({ page }) => {
  await page.goto('/shop/officer-coat/'); await page.getByRole('button', { name: /^Enlarge: Officer coat/ }).first().click();
  const zoom = page.getByRole('dialog', { name: 'Officer coat, enlarged' }), img = zoom.locator('img'), small = (await img.boundingBox())!.width;
  await img.click(); await expect.poll(async () => (await img.boundingBox())!.width).toBeGreaterThan(small * 1.4);
  const first = await img.getAttribute('src'); await zoom.getByRole('button', { name: 'Next picture' }).click(); await expect(img).not.toHaveAttribute('src', first!); await page.keyboard.press('Escape'); await expect(zoom).toBeHidden();
  await page.getByRole('button', { name: 'Size guide' }).click(); await expect(page.getByRole('dialog', { name: 'Size guide' })).toContainText('Women, French sizes');
});

test('the menu reaches every department', async ({ page, isMobile }) => {
  await page.goto('/');
  const menu = page.getByRole('dialog', { name: 'Menu' });
  for (const name of ['Men', 'Avant-garde', 'Tailoring', 'Limited editions', 'Designers']) { await page.getByRole('button', { name: 'Open menu' }).click(); await menu.getByRole('link', { name, exact: true }).click(); await expect(menu).toBeHidden(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(name); }
  if (!isMobile) { await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Women', exact: true }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Women'); }
});

test('a message to the house is sent', async ({ page }) => {
  await page.goto('/contact/'); await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByText('Enter your name')).toBeVisible();
  await page.getByLabel('Name').fill('Sam'); await page.getByLabel('Email').fill('sam@example.com'); await page.getByLabel('Message').fill('Does the ulster run large?');
  await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByText(/We have your message/)).toBeVisible();
});

test('the 3D bag loads, changes colour and moves to the seam', async ({ page }) => {
  await page.goto('/shop/monolith-bag/'); await page.getByRole('button', { name: 'Turn it in 3D' }).click();
  await expect(page.locator('.viewer.live')).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(1000);
  const canvas = page.locator('.viewer canvas'), a = await canvas.screenshot();
  await page.getByRole('button', { name: 'Seam' }).click(); await page.waitForTimeout(1500);
  const b = await canvas.screenshot(); expect(b.equals(a)).toBe(false);
  await page.getByRole('radio', { name: 'Crimson' }).check(); await expect(canvas).toHaveAttribute('aria-label', /Crimson/); await page.waitForTimeout(800);
  expect((await canvas.screenshot()).equals(b)).toBe(false);
});

test('without WebGL the still picture stays', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith('webgl') ? null : (get as (...x: unknown[]) => unknown).call(this, t, ...a); } as never; });
  await page.goto('/shop/visor/?view=3d'); await expect(page.locator('.viewer[data-state=failed]')).toBeVisible({ timeout: 30_000 }); await expect(page.locator('.viewer .still')).toBeVisible();
});
test('three coats stand side by side', async ({ page }) => {
  await page.goto('/outerwear/');
  for (const name of ['Low coat', 'Drift trench', 'Interval coat']) { await page.locator('.card').filter({ hasText: name }).first().hover(); await page.getByRole('button', { name: `Compare ${name}`, exact: true }).click(); }
  await page.getByRole('link', { name: 'Compare', exact: true }).click(); await expect(page).toHaveURL(/\/compare\//);
  const table = page.locator('table.versus'); await expect(table.locator('thead th')).toHaveCount(4); await expect(table.getByRole('row', { name: /^Price/ })).toContainText('€1,950');
  await table.getByRole('button', { name: 'Remove Drift trench' }).click(); await expect(table.locator('thead th')).toHaveCount(3);
  await page.reload(); await expect(table.locator('thead th')).toHaveCount(3);
});

const walkTo = async (page: Page, t: number) => { await page.evaluate((t) => scrollTo({ top: t * (document.querySelector<HTMLElement>('.flight')!.offsetHeight - innerHeight), behavior: 'instant' }), t); await page.waitForTimeout(900); };
/** The colour on screen, a little left of the middle: grey-black letters outside, crimson wall inside. */
const wall = async (page: Page) => { const png = (await page.screenshot()).toString('base64'); return page.evaluate(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = i.width; c.height = i.height; x.drawImage(i, 0, 0); const [r, g, b] = x.getImageData(i.width * .28, i.height * .3, 1, 1).data; return r! > 90 && r! > (g! + b!) * 1.5 ? 'crimson' : 'dark'; }, png); };
test('scrolling walks through the name into the red room', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('.flight .stage')).toHaveClass(/on.*full/, { timeout: 30_000 }); expect(await wall(page)).toBe('dark');
  await walkTo(page, .5); await expect(page.getByRole('link', { name: 'Shop new arrivals' })).toBeHidden();
  await walkTo(page, 1); expect(await wall(page)).toBe('crimson');
  const link = page.getByRole('link', { name: 'See the collection' }).first(); await expect(link).toBeVisible(); await link.click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Red Room');
});
// The film is an extra. Whoever scrolls before it arrives, or never gets it, must still be walked through the O.
test('the walk works from the first scroll, without the film and on a line rated 2g', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { effectiveType: '2g', saveData: false } }));
  await page.route('**/media/walk/*.webp', (r) => (r.request().resourceType() === 'fetch' ? new Promise(() => {}) : r.continue()));
  await page.goto('/', { waitUntil: 'commit' }); await page.locator('.act.first .btn').waitFor();
  const size = () => page.locator('.cover').evaluate((e) => e.getBoundingClientRect().width / innerWidth), before = await size();
  await walkTo(page, .4); expect(await size()).toBeGreaterThan(before * 1.8); await expect(page.locator('.flight .stage')).not.toHaveClass(/on/);
  await walkTo(page, 1); expect(await wall(page)).toBe('crimson'); await expect(page.getByRole('link', { name: 'See the collection' }).first()).toBeVisible();
});

test.use({ ignore: /WebGL ?context|WebGLRenderer/i });
