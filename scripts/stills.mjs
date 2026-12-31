import { browser, url } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// Art plates for graphics fallback, the capability lens and panel studies.
// Only the portfolio renderer supplies imagery. No storyboard is sampled.
const keys = {
  hero: [0, 0.02],
  earth: [2, 0.123],
  thawline: [4, 0.158],
  tracking: [5, 0.321],
  stratus: [3, 0.23],
  prism: [5, 0.788],
  junction: [6, 0.775],
  cascade: [10, 0.251],
  ai: [7, 0.262],
  verdant: [9, 0.27],
  about: [13, 0.018],
  contact: [17, 0.041],
}
const dest = process.env.ART_DIR || 'public/fallbacks'
mkdirSync(dest, { recursive: true })
const b = await browser()
try {
  const page = await b.newPage({ viewport: { width: 1216, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(new URL('?diagnostic=still', url).href)
  await page.waitForFunction(() => window.continuum)
  await page.evaluate(async () => {
    await document.fonts.ready
    const style = document.createElement('style')
    style.textContent = 'header,main,.cursor{opacity:0!important}'
    document.head.append(style)
    document.documentElement.dataset.art = 'only'
    window.dispatchEvent(new Event('resize'))
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
  for (const name of process.argv.slice(2)) {
    if (!Object.hasOwn(keys, name)) throw Error('Unknown composition ' + name)
    await page.evaluate(
      ([s, p]) =>
        Promise.race([
          window.seekShot(s, p, 1.45),
          new Promise((_, fail) =>
            setTimeout(() => fail(Error('Unable to draw scene ' + s)), 20000),
          ),
        ]),
      keys[name],
    )
    const buffer = await page.screenshot()
    const webp = await page.evaluate(async (data) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      c.getContext('2d').drawImage(img, 0, 0)
      return c.toDataURL('image/webp', 0.887).split(',')[1]
    }, buffer.toString('base64'))
    if (errors.length) throw Error(errors.join('\n'))
    const bytes = Buffer.from(webp, 'base64')
    writeFileSync(join(dest, name + '.webp'), bytes)
    console.log(name, bytes.length)
  }
} finally {
  await b.close()
}
