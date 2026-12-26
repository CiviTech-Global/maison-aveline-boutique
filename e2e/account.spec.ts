import { bagButton, expect, fillAddress, test } from './helpers';
import { STAFF } from './staff';

const person = () => `shopper-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
test.use({ ignore: /40[1-9] .*\/api\// });

test('an account keeps orders, addresses and the wishlist across devices', async ({ page, browser }) => {
  const email = person();
  await page.goto('/men/'); await page.getByRole('button', { name: 'Save Warden coat to wishlist', exact: true }).click();
  await page.goto('/account/'); await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Robin Vale'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('short');
  await page.locator('form').getByRole('button', { name: 'Create account' }).click(); await expect(page.locator('.err')).toHaveText('Use at least 10 characters');
  await page.getByLabel('Password').fill('a long enough one'); await page.locator('form').getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Signed in as Robin Vale')).toBeVisible();
  await page.goto('/shop/ear-line/'); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); await page.getByRole('link', { name: 'Check out' }).click();
  await expect(page.getByLabel('Email')).toHaveValue(email); await fillAddress(page); await page.getByRole('button', { name: /^Place order/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in'); await expect(bagButton(page)).toHaveAccessibleName('Bag');
  await page.goto('/account/'); await expect(page.locator('main .extra')).toContainText('Ear line'); await page.getByRole('button', { name: 'Addresses' }).click(); await expect(page.getByText('12 Harbour Road')).toBeVisible();

  const other = await browser.newContext(), p2 = await other.newPage(); await p2.goto(new URL('/account/', page.url()).href);
  await p2.getByLabel('Email').fill(email); await p2.getByLabel('Password').fill('wrong password'); await p2.locator('form').getByRole('button', { name: 'Sign in' }).click(); await expect(p2.getByRole('alert').filter({ hasText: 'don’t match' })).toBeVisible();
  await p2.getByLabel('Password').fill('a long enough one'); await p2.locator('form').getByRole('button', { name: 'Sign in' }).click(); await expect(p2.getByText('Signed in as')).toBeVisible();
  await p2.getByRole('link', { name: 'Wishlist' }).first().click(); await expect(p2.locator('.card')).toContainText('Warden coat'); await other.close();
});

test('staff ship an order, the buyer returns part of it, and staff refund it', async ({ page, browser }) => {
  const email = person();
  await page.goto('/account/'); await page.getByRole('button', { name: 'Create an account' }).click(); await page.getByLabel('Name').fill('Noa Lind'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('a long enough one'); await page.locator('form').getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Signed in as Noa Lind')).toBeVisible();
  for (const id of ['ripple-cuff', 'fringe-scarf']) { await page.goto(`/shop/${id}/`); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); await page.getByRole('button', { name: 'Close bag' }).click(); }
  await page.goto('/checkout/'); await fillAddress(page); await page.getByRole('button', { name: 'Place order, €640' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in');
  const number = /NR-\d+/.exec(await page.locator('main').innerText())![0], order = page.url();

  const desk = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': `10.8.0.${Math.floor(Math.random() * 250)}` } }), staff = await desk.newPage(); await staff.goto(new URL('/account/', order).href);
  await staff.getByLabel('Email').fill(STAFF.email); await staff.getByLabel('Password').fill(STAFF.password); await staff.locator('form').getByRole('button', { name: 'Sign in' }).click(); await staff.getByRole('link', { name: 'Open shop admin' }).click();
  const row = staff.locator('.extra').filter({ hasText: number }); await row.getByLabel(/Tracking number/).fill('TRK-77'); await row.getByRole('button', { name: 'Mark shipped' }).click(); await row.getByRole('button', { name: 'Mark delivered' }).click(); await expect(row).toContainText('delivered');

  await page.goto(order); await expect(page.locator('.track')).toContainText('TRK-77'); await page.getByRole('button', { name: 'Return something' }).click();
  await page.getByRole('button', { name: 'Ask for a return' }).click(); await expect(page.getByText('Choose at least one piece')).toBeVisible();
  await page.getByLabel(/^How many: Long scarf/).selectOption('1'); await page.getByRole('button', { name: 'Ask for a return' }).click(); await expect(page.locator('.returns')).toContainText('Expected refund €160');

  await staff.getByRole('button', { name: 'Returns' }).click(); const ret = staff.locator('.extra').filter({ hasText: number });
  await ret.getByRole('button', { name: 'Approve' }).click(); await ret.getByRole('button', { name: 'Refund', exact: true }).click(); await expect(ret).toContainText('Refunded €160');
  await page.reload(); await expect(page.locator('.returns')).toContainText('Refunded €160'); await desk.close();
});

test('staff set an opening time, shoppers wait for it, and then it sells', async ({ page, browser }) => {
  const desk = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': `10.7.0.${Math.floor(Math.random() * 250)}` } }), staff = await desk.newPage(); await page.goto('/drops/'); await staff.goto(new URL('/account/', page.url()).href);
  await staff.getByLabel('Email').fill(STAFF.email); await staff.getByLabel('Password').fill(STAFF.password); await staff.locator('form').getByRole('button', { name: 'Sign in' }).click(); await staff.getByRole('link', { name: 'Open shop admin' }).click(); await staff.getByRole('button', { name: 'Drops' }).click();
  const later = new Date(Date.now() + 26 * 3_600_000), local = new Date(later.getTime() - later.getTimezoneOffset() * 60_000).toISOString().slice(0, 16), row = staff.locator('li').filter({ has: staff.getByLabel('Opening time of Manta jacket') });
  await row.getByLabel('Opening time of Manta jacket').fill(local); await row.getByRole('button', { name: 'Save' }).click(); await expect(row.getByRole('button', { name: 'Open now' })).toBeVisible();
  await page.goto('/shop/manta-jacket/'); await expect(page.locator('.buy').getByRole('timer')).toContainText(/1d \d\d:\d\d:\d\d/); await expect(page.locator('.buy').getByRole('button', { name: 'Add to bag' })).toHaveCount(0);
  await row.getByRole('button', { name: 'Open now' }).click(); await expect(row.getByRole('button', { name: 'Open now' })).toHaveCount(0);
  await page.reload(); await page.getByRole('radio', { name: 'M', exact: true }).check(); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); await expect(page.getByRole('dialog', { name: 'Your bag' })).toContainText('Manta jacket'); await desk.close();
});

test('staff pages are closed to shoppers', async ({ page }) => {
  await page.goto('/admin/'); await expect(page.getByText('This page is for shop staff.')).toBeVisible();
});
test('an order link without its key shows nothing', async ({ page }) => {
  await page.goto('/order/?id=00000000-0000-4000-8000-000000000000&key=guess'); await expect(page.getByText('We can’t show that order')).toBeVisible();
});
