import { url } from './browser.mjs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const load = createRequire(import.meta.url)
for (const name of process.argv.slice(2)) {
  const runner = load(
    name === 'firefox' && process.env.FF_RUNNER ? process.env.FF_RUNNER : 'playwright',
  )
  const b = await runner[name].launch({ timeout: 30000 })
  console.log(name, b.version())
  try {
    const p = await b.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(12000)
    await p.goto(url + '#earth')
    await p.locator('#earth .explore').click()
    await p.getByRole('tab', { name: 'Gallery' }).click()
    await p.getByText('Expand', { exact: true }).click()
    await p.keyboard.press('Escape')
    await p.keyboard.press('Escape')
    await p.locator('dialog').waitFor({ state: 'hidden' })
    console.log('Gallery restored')
    await p.locator('#settings summary').click()
    await p.locator('nav a[href="#lab"]').click()
    await p.locator('.exhibit').nth(2).click()
    await p.waitForSelector('dialog canvas[data-ready]')
    await p.locator('#step').click()
    await p.getByRole('button', { name: 'Close' }).click()
    await p.locator('#settings summary').click()
    await p.locator('nav a[href="#contact"]').click()
    await p.locator('#contact footer a').last().click()
    await p.waitForSelector('html[data-scene=hero]')
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.waitForTimeout(4000)
    console.log(
      JSON.stringify({
        name,
        version: b.version(),
        errors,
        graphics: await p.evaluate(() => document.documentElement.className),
        checks:
          'Portrait reduced motion, gallery, Escape, gravity Step, close, contact, home, enable motion',
      }),
    )
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
