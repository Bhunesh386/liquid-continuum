import { browser, url } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const target = process.env.MATRIX || '.cache/matrix'
mkdirSync(target, { recursive: true })
const b = await browser()
const records = [],
  errors = []
const p = await b.newPage({ viewport: { width: 800, height: 460 } })
p.setDefaultTimeout(90000)
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
async function capture(label, y) {
  await p.evaluate((y) => scrollTo(0, y), Math.round(y))
  await p.waitForFunction(
    (y) =>
      Math.abs(window.continuum.y - y) <= 1 &&
      document.documentElement.classList.contains('loaded'),
    Math.round(y),
  )
  await p.evaluate(() => document.fonts.ready)
  const result = await p.evaluate(async () => {
    await Promise.all(
      [...document.querySelectorAll('section:not([inert]) img')]
        .filter((im) => im.getBoundingClientRect().top < innerHeight)
        .map((im) => im.decode().catch(() => {})),
    )
    return {
      ...window.continuum,
      scene: document.documentElement.dataset.scene,
      width: innerWidth,
      height: innerHeight,
    }
  })
  await p.screenshot({ path: target + '/' + label + '.jpg', quality: 86 })
  delete result.stops
  records.push({ label, ...result })
  writeFileSync(target + '/index.json', JSON.stringify({ records, errors }, null, 1))
}
try {
  await p.goto(url + '?diagnostic=still#hero')
  await p.waitForFunction(() => !!window.continuum)
  await p.evaluate(() => document.fonts.ready)
  const a = await p.evaluate(() => window.continuum.stops)
  if (!process.env.SETTLED) {
    for (const direction of ['forward', 'reverse']) {
      const bridges = [1, 3, 5, 6, 8, 10, 12, 14, 16]
      for (const s of direction === 'forward' ? bridges : bridges.reverse()) {
        const keys = [-1, 0, 20, 40, 60, 80, 100, 101]
        for (const v of direction === 'forward' ? keys : keys.reverse()) {
          const y =
            v === -1 ? a[s] - 2 : v === 101 ? a[s + 1] + 2 : a[s] + ((a[s + 1] - a[s]) * v) / 100
          await capture(
            direction + '-' + String(s).padStart(2, '0') + '-' + String(v).padStart(3, '0'),
            y,
          )
        }
        console.log(direction, s)
      }
    }
  }
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 680],
    [360, 800],
    [430, 900],
    [768, 1024],
    [1024, 768],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(
      (h) => window.continuum.stops[1] === h,
      height * (width <= 700 ? 0.8 : 1),
    )
    const points = await p.evaluate(() => window.continuum.stops)
    for (const s of width === 390 || width === 1440
      ? [0, 2, 4, 7, 9, 11, 13, 15, 17]
      : [0, 11, 17]) {
      await capture('settled-' + width + '-' + String(s).padStart(2, '0'), points[s] + 1)
    }
    console.log('width', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
