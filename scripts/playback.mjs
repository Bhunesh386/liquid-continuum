import { browser, url } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const mobile = !!process.env.MOBILE
const size = mobile ? { width: 390, height: 844 } : { width: 960, height: 540 }
const dir = process.env.OUT || '.cache/shots'
const fps = Number(process.env.FPS || 12)
const duration = [
  2.2,
  1,
  3.8,
  1.4,
  3.6,
  1.2,
  4.8,
  3,
  1.2,
  3.8,
  1.5,
  3.3,
  mobile ? 6 : 4,
  3,
  1.4,
  2.8,
  3.5,
  3,
  1.8,
  0.9,
]
const shots = process.env.SHOTS?.split(',').map(Number) ?? duration.map((_, i) => i - 1)
mkdirSync(dir, { recursive: true })
const b = await browser(),
  p = await b.newPage({ viewport: size, isMobile: mobile, hasTouch: mobile })
const errors = [],
  records = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 500))
})
try {
  await p.goto(url + '?diagnostic=still#hero')
  await p.waitForFunction(() => window.continuum)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map((im) => {
        im.loading = 'eager'
        return im.decode().catch(() => {})
      }),
    )
  })
  for (const s of shots) {
    const n = Number(process.env.N || Math.round(duration[s + 1] * fps))
    for (let j = 0; j < n; j++) {
      const k = records.length,
        t = j / (n - 1),
        u = process.env.REVERSE ? 1 - t : t
      const state = await p.evaluate(
        async ({ s, t, age }) => {
          if (s === 18) await window.seekShot(t < 0.59 ? 17 : 0, t < 0.59 ? 1 : 0, age, 1, t)
          else await window.seekShot(Math.max(0, s), s < 0 ? 0 : t, age, s < 0 ? t : 1)
          if (s === 15) {
            const button =
              document.querySelectorAll('#skills button')[Math.min(6, Math.floor(t * 7))]
            if (button.getAttribute('aria-pressed') !== 'true') {
              button.click()
              await document.querySelector('#preview img').decode()
              document
                .querySelector('#preview img')
                .getAnimations()
                .forEach((a) => a.finish())
            }
          }
          const { stops, ...state } = window.continuum
          return state
        },
        { s, t: u, age: process.env.FREEZE ? 0 : k / fps },
      )
      assert.deepEqual(errors, [])
      records.push({ sought: s, progress: u, ...state })
      await p.screenshot({
        path: dir + '/' + String(k).padStart(4, '0') + '.jpg',
        quality: 90,
        timeout: 15000,
      })
    }
    console.log(s, records.length)
    writeFileSync(dir + '/frames.json', JSON.stringify(records))
  }
} finally {
  await b.close()
}
