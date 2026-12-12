import { open, register } from './lib.mjs';
const user = await register();
const steps = JSON.parse(process.argv[2] || '[]');
const { browser, page, errors, bad, shot } = await open({ user, mobile: process.argv.includes('mobile') });
await page.waitForTimeout(1200);
for (const [op, a, b] of steps) {
  if (op === 'click') await page.getByRole('button', { name: a, exact: true }).first().click();
  if (op === 'clickre')
    await page
      .getByRole('button', { name: new RegExp(a) })
      .first()
      .click();
  if (op === 'link') await page.getByRole('link', { name: a }).first().click();
  if (op === 'fill') await page.getByLabel(a).first().fill(b);
  if (op === 'press') await page.keyboard.press(a);
  if (op === 'wait') await page.waitForTimeout(a);
  if (op === 'shot') await shot(a);
  if (op === 'tree')
    console.log(
      (await page.locator('body').ariaSnapshot())
        .split('\n')
        .slice(0, a || 80)
        .join('\n'),
    );
}
console.log('errors:', errors, 'bad:', bad);
await browser.close();
