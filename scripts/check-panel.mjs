import { browser, url } from './browser.mjs'
import assert from 'node:assert/strict'
const b = await browser()
const page = await b.newPage({ viewport: { width: 760, height: 480 } })
page.on('pageerror', console.error)
await page.goto(url + '#earth')
for (const name of process.argv.slice(2)) {
  await page.evaluate((n) => (location.hash = n), name)
  const button = page.locator('#' + name + ' .explore')
  await button.waitFor()
  const top = await page.evaluate(() => scrollY)
  await button.click()
  for (const text of ['Overview', 'Engineering', 'Gallery'])
    await page.getByRole('tab', { name: text }).click()
  await page.getByText('Expand', { exact: true }).click()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  assert.ok(await button.evaluate((el) => document.activeElement === el))
  assert.ok(Math.abs(top - (await page.evaluate(() => scrollY))) <= 1)
  console.log(name, 'restore', top)
}
await b.close()
