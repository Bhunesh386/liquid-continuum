import { browser, url } from './browser.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const browserInstance = await browser()
try {
  const p = await browserInstance.newPage({ viewport: { width: 790, height: 500 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(url + '?diagnostic=still#lab')
  await p.waitForFunction(() => window.continuum)
  const dev = await p.context().newCDPSession(p)
  const results = []
  // Wait for the actual surface before exercising the three tabs.
  for (let i = 0; i < 12; i++) {
    const id = ['earth', 'thawline', 'ai', 'verdant'][i] || 'lab'
    await p.evaluate((id) => (location.hash = id), id)
    await p.waitForFunction(
      (id) =>
        document.documentElement.dataset.scene === id &&
        document.documentElement.classList.contains('loaded'),
      id,
    )
    const selector = i < 4 ? '#' + id + ' .explore' : '.exhibit'
    const button = p.locator(selector).nth(Math.max(0, i - 4))
    const samples = []
    for (let n = 0; n < 10; n++) {
      const y = await p.evaluate(() => scrollY)
      await button.evaluate((el) => el.click())
      if (i >= 4) {
        const surface = p.locator('dialog canvas[data-ready]')
        await surface.waitFor()
        await surface.evaluate((el) => {
          el.focus()
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
        })
        await p.evaluate(() => {
          for (const s of ['#toggle', '#step', '#reset', '#reset'])
            document.querySelector(s).click()
        })
      } else {
        await p.waitForFunction(
          () => document.querySelector('dialog')?.style.getPropertyValue('--progress') === '1',
        )
        for (const tab of await p.getByRole('tab').all()) {
          await tab.click()
          assert.equal(await tab.getAttribute('aria-selected'), 'true')
        }
      }
      await p.waitForTimeout(180)
      await p.locator('[data-op=close]').evaluate((el) => el.click())
      await p.locator('dialog').waitFor({ state: 'hidden' })
      assert.ok(await button.evaluate((el) => document.activeElement === el))
      const diff = (await p.evaluate(() => scrollY)) - y
      assert.ok(Math.abs(diff) <= 1, 'restore ' + diff)
      if ([0, 4, 9].includes(n)) {
        await dev.send('HeapProfiler.collectGarbage')

        const heap = await dev.send('Runtime.getHeapUsage')
        const { geometries, textures } = await p.evaluate(() => window.continuum)
        samples.push({ cycle: n + 1, heap: heap.usedSize, geometries, textures, diff })
      }
    }
    results.push({ id, index: i, samples })
    console.log(id, i)
    writeFileSync(
      process.env.RESULT || 'docs/validation/cycles.json',
      JSON.stringify({ errors, results }, null, 2),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browserInstance.close()
}
