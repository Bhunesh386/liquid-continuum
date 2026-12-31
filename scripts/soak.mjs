import { browser, url } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const b = await browser()
const p = await b.newPage({ viewport: { width: 800, height: 450 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
await p.goto(url + '?diagnostic=trace#hero')
await p.waitForFunction(() => window.continuum)
const meta = await p.evaluate(() => {
  const gl = document.querySelector('#stage').getContext('webgl2')
  return {
    ua: navigator.userAgent,
    renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    resolution: [innerWidth, innerHeight],
    origin: performance.timeOrigin,
  }
})
meta.commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
console.log(meta)
const path = process.env.RESULT || 'docs/validation/soak.json'
const rows = []
await p.exposeFunction('save', (sample) => {
  rows.push(...sample)
  writeFileSync(
    path,
    JSON.stringify({
      meta,
      errors,
      columns: [
        'elapsedMs',
        'segment',
        'p',
        'tier',
        'intervalMs',
        'workMs',
        'draws',
        'triangles',
        'points',
        'geometries',
        'textures',
        'heapBytes',
      ],
      rows,
    }),
  )
  console.log(rows.length, rows.at(-1)?.slice(0, 4))
})
await p.evaluate(async () => {
  const start = performance.now()
  let samples = []
  function record({ detail: d }) {
    samples.push([
      Math.round(performance.now() - start),
      d.s,
      +d.p.toFixed(3),
      d.tier,
      Math.round(d.dt * 10000) / 10,
      Math.round(d.work * 100) / 100,
      d.calls,
      d.triangles,
      d.points,
      d.geometries,
      d.textures,
      performance.memory?.usedJSHeapSize,
    ])
  }
  addEventListener('continuum', record)
  const a = window.continuum.stops
  let checkpoint = 0
  while (performance.now() - start < 900000) {
    const seconds = (performance.now() - start) / 1000
    const i = Math.min(17, Math.floor(seconds / 30))
    const t = (seconds % 30) / 30
    const phase =
      seconds < 540
        ? i + 1 - Math.abs(2 * t - 1)
        : 18 * (1 - Math.abs((((seconds - 540) / 18) % 2) - 1))
    const s = Math.min(17, Math.floor(phase))
    scrollTo(0, a[s] + (a[s + 1] - a[s]) * (phase - s))
    if (seconds >= checkpoint + 15) {
      checkpoint = seconds
      await window.save(samples.splice(0))
    }
    await new Promise((r) => requestAnimationFrame(r))
  }
  removeEventListener('continuum', record)
  await window.save(samples)
})
await b.close()
