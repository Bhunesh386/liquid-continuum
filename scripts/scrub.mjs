import { browser, url } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const b = await browser(),
  log = []
try {
  for (const [width, height] of [
    [960, 540],
    [390, 844],
  ]) {
    const p = await b.newPage({ viewport: { width, height } })
    p.on('pageerror', console.error)
    await p.goto(url + '?diagnostic=trace#hero')
    await p.waitForFunction(() => window.continuum)
    const renderer = await p.evaluate(() => {
      const gl = document.querySelector('#stage').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    })
    await p.evaluate(() => {
      const select = document.querySelector('#quality')
      select.value = 'Balanced'
      select.dispatchEvent(new Event('change'))
    })
    const samples = await p.evaluate(async () => {
      const a = window.continuum.stops,
        frames = []
      const sample = () =>
        new Promise((r) => window.addEventListener('continuum', (e) => r(e.detail), { once: true }))
      for (let i = 0; i < 5; i++) await sample()
      for (const segment of [1, 3, 5, 6, 8, 10, 12, 14, 16]) {
        for (let i = 0; i < 14; i++) {
          const t = [0, 0.15, 0.31, 0.48, 0.55, 0.7, 0.8, 0.94, 0.86, 0.73, 0.48, 0.27, 0.55, 0.7][
            i
          ]
          const start = performance.now()
          scrollTo(0, Math.round(a[segment] + (a[segment + 1] - a[segment]) * t))
          const { stops, ...d } = await sample()
          frames.push({ ...d, waitMs: performance.now() - start })
        }
      }
      return frames
    })
    const values = (k) => samples.map((x) => 1000 * x[k]).sort((a, b) => a - b)
    const dt = values('dt'),
      work = values('work')
    const median = (values) =>
      (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2
    const p95 = Math.ceil(dt.length * 0.95) - 1
    const result = {
      renderer,
      width,
      height,
      n: dt.length,
      fps: 1000 / median(dt),
      p95: dt[p95],
      cpu: median(work) / 1000,
      p95cpu: work[p95] / 1000,
      p95ToSubmission: samples.map((x) => x.waitMs).sort((a, b) => a - b)[p95],
      maxToSubmission: Math.max(...samples.map((x) => x.waitMs)),
      long: dt.filter((x) => x > 50).length,
      tiers: [...new Set(samples.map((x) => x.tier))],
    }
    console.log(result)
    log.push({ result, samples })
    writeFileSync(process.env.RESULT || '.cache/v102-timing.json', JSON.stringify(log))
    await p.close()
  }
} finally {
  await b.close()
}
