import { browser, url } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const b = await browser()
try {
  const page = await b.newPage({ viewport: { width: 800, height: 450 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + '?diagnostic=trace#lab')
  await page.waitForFunction(() => window.continuum)
  await page.locator('.exhibit').nth(1).click()
  await page.locator('dialog canvas[data-ready]').waitFor()
  await page.locator('dialog canvas').focus()
  const samples = await page.evaluate(async () => {
    const dt = [],
      feedback = []
    let start = performance.now(),
      t = start,
      next = 0,
      apply = 0
    const canvas = document.querySelector('dialog canvas')
    while (t - start < 30000) {
      const before = t
      await new Promise((r) => requestAnimationFrame(r))
      t = performance.now()
      dt.push(+(t - before).toFixed(1))
      if (apply) {
        feedback.push(+(t - apply).toFixed(1))
        apply = 0
      }
      if (t - start >= next) {
        next += 500
        apply = performance.now()
        for (const key of [next % 2000 < 1000 ? 'ArrowRight' : 'ArrowLeft', 'Enter'])
          canvas.dispatchEvent(new KeyboardEvent('keydown', { key }))
      }
    }
    return { dt, feedback }
  })
  const quantile = (a, p) => [...a].sort((x, y) => x - y)[Math.ceil(a.length * p) - 1]
  const result = {
    errors,
    lab: 'Particle Universe',
    resolution: [800, 450],
    medianFps: 1000 / quantile(samples.dt, 0.5),
    p95IntervalMs: quantile(samples.dt, 0.95),
    p95DispatchToNextRafMs: quantile(samples.feedback, 0.95),
  }
  console.log(result)
  writeFileSync(
    process.env.RESULT || 'docs/validation/lab-trace.json',
    JSON.stringify({ ...result, ...samples }),
  )
} finally {
  await b.close()
}
