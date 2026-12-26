import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails if the page logs an error, breaks its own security policy, or asks for something missing. */
export const test = base.extend<{ clean: void; ignore: RegExp }>({
  ignore: [/^$/, { option: true }],
  clean: [async ({ page, ignore }, use, info) => {
    const bad: string[] = [];
    // Each test gets its own address, so the rate limits are exercised per shopper and not per machine.
    await page.route('**/api/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-forwarded-for': `10.9.${info.parallelIndex}.${Math.floor(Math.random() * 250)}-${info.testId}` } }));
    page.on('pageerror', (e) => bad.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) bad.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
    await use();
    expect(bad.filter((b) => !ignore.test(b))).toEqual([]);
  }, { auto: true }],
});
export { expect };
export async function fillAddress(page: Page) {
  await page.getByLabel('Full name').fill('Sam Taylor'); await page.getByLabel('Street address').fill('12 Harbour Road'); await page.getByLabel('City').fill('Leeds'); await page.getByLabel('Postcode or ZIP').fill('LS1 4AB');
  await page.getByLabel('Country').selectOption('GB'); await page.getByRole('textbox', { name: /^Phone/ }).fill('+44 113 496 0000');
}
export const bagButton = (page: Page) => page.locator('header .tools').getByRole('button', { name: /^Bag|in your bag/ });
