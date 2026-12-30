import { browser, url } from './browser.mjs'
import { writeFileSync } from 'node:fs'

// Sample the actual interactive exhibits. Reuse the same renderer, then
// downsample in Chrome so the command works on Windows without ImageMagick.
const b = await browser()
try {
  const p = await b.newPage({ viewport: { width: 1000, height: 797 }, deviceScaleFactor: 1.25 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(new URL('?diagnostic=still', url).href)
  await p.waitForFunction(() => window.continuum && window.seekShot)
  await p.evaluate(() => document.fonts.ready)
  await p.evaluate(() => window.seekShot(11, 0.38, 1, 1))
  for (let i = 0; i < 8; i++) {
    await p
      .locator('.exhibit')
      .nth(i)
      .evaluate((button) => button.click())
    const canvas = p.locator('dialog canvas[data-ready]')
    await canvas.waitFor({ timeout: 18000 })
    await p.locator('#toggle').evaluate((btn) => {
      if (btn.textContent === 'Pause') btn.click()
    })
    await p.locator('#reset').evaluate((btn) => btn.click())
    // Author one exact pose per exhibit. The first two thumbnails are also
    // used by the gallery when an active WebGL canvas is unavailable.
    await p.evaluate(async (steps) => {
      const step = document.querySelector('#step')
      for (let j = 0; j < steps; j++) step.click()
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    }, [27, 65, 46, 19, 39, 5, 49, 18][i])
    const webp = await canvas.evaluate((c) => {
      if (c.dataset.detail === 'simplified') throw Error('Artwork needs the WebGL exhibit')
      const dst = document.createElement('canvas')
      dst.width = 640
      dst.height = Math.round((640 * c.height) / c.width)
      const g = dst.getContext('2d')
      g.imageSmoothingQuality = 'high'
      g.drawImage(c, 0, 0, dst.width, dst.height)
      return dst.toDataURL('image/webp', 0.9).split(',')[1]
    })
    if (errors.length) throw Error(errors.join('\n'))
    const bytes = Buffer.from(webp, 'base64')
    writeFileSync('public/fallbacks/lab' + i + '.webp', bytes)
    console.log('Lab', i + 1, bytes.length)
    await p.keyboard.press('Escape')
    await p.locator('dialog').waitFor({ state: 'hidden' })
  }
} finally {
  await b.close()
}
