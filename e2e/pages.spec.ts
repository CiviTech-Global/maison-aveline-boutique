import { bagButton, expect, test } from './helpers';

// The public copy has no server behind it. It must work under its sub-path and never pretend otherwise.
test('browsing works under the repository path', async ({ page }) => {
  await page.goto('./'); await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Men', exact: true }).click();
  await expect(page).toHaveURL(/\/maison-aveline-boutique\/men\//); await expect(page.locator('.card')).toHaveCount(31);
  await page.getByRole('link', { name: 'Warden coat' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Warden coat');
  await expect.poll(() => page.locator('.frames img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.goto('./collections/alloy/'); await expect(page.locator('h1')).toHaveText('Alloy');
});
test('it offers no checkout, account, messages or stock claims', async ({ page }) => {
  await page.goto('./shop/fringe-scarf/'); await expect(page.getByText(/in stock|only \d left/i)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
  await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); const bag = page.getByRole('dialog', { name: 'Your bag' });
  await expect(bag).toContainText('This site can’t take orders yet'); await expect(bag.getByRole('link', { name: 'Check out' })).toHaveCount(0);
  for (const [path, words] of [['checkout', 'can’t take orders yet'], ['account', 'aren’t open yet'], ['admin', 'no shop to manage'], ['order', 'no orders to track'], ['contact', 'messages can’t be sent']]) { await page.goto(`./${path}/`); await expect(page.locator('main')).toContainText(words!); }
  await page.goto('./'); await bagButton(page).click(); await expect(bag).toContainText('Long scarf');
});
test.describe('missing pages', () => { test.use({ ignore: /404/ }); test('a wrong address gets the designed 404', async ({ page }) => { const r = await page.goto('./nothing-here/'); expect(r!.status()).toBe(404); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing in this room'); }); });
