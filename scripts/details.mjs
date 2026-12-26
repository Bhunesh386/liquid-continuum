import { browser, url } from './browser.mjs'
import { mkdirSync } from 'node:fs'
const root = process.env.DETAILS || '.cache/details'
mkdirSync(root, { recursive: true })
const b = await browser()
try {
  for (const [width, height] of [
    [1120, 720],
    [390, 844],
  ]) {
    const p = await b.newPage({ viewport: { width, height } })
    const shot = async (name) =>
      p.screenshot({ path: root + '/' + name + '-' + width + '.jpg', quality: 90 })
    const anchor = async (id) => {
      const section = [2, 4, 7, 9, 11, 15][
        ['earth', 'thawline', 'ai', 'verdant', 'lab', 'capabilities'].indexOf(id)
      ]
      await p.waitForFunction(() => window.continuum?.stops)
      await p.evaluate((s) => scrollTo(0, Math.ceil(window.continuum.stops[s])), section)
      await p.waitForFunction(
        (s) => window.continuum.s === s && document.documentElement.classList.contains('loaded'),
        section,
      )
    }
    await p.goto(url + '?diagnostic=still#earth')
    for (const id of ['earth', 'thawline', 'ai', 'verdant']) {
      await anchor(id)
      await p.locator('#' + id + ' .explore').click()
      await p.locator('dialog .art img').evaluate((im) => im.decode())
      await p.waitForTimeout(960)
      await shot('project-' + id)
      await p.keyboard.press('Escape')
      await p.locator('dialog').waitFor({ state: 'hidden' })
    }
    await anchor('lab')
    await p
      .locator('#gallery img')
      .evaluateAll((imgs) => imgs.forEach((im) => (im.loading = 'eager')))
    const stops = await p.evaluate(() => window.continuum.stops)
    for (const pct of [0, 25, 50, 75, 100]) {
      const y = Math.ceil(stops[11] + ((stops[12] - stops[11] - 2) * pct) / 100)
      await p.evaluate((y) => scrollTo(0, y), y)
      await p.waitForFunction((y) => window.continuum.y === y, y)
      await p
        .locator('#gallery img')
        .evaluateAll((imgs) => Promise.all(imgs.map((im) => im.decode())))
      await shot('gallery-' + String(pct).padStart(3, '0'))
    }
    await anchor('capabilities')
    for (let j = 0; j < 7; j++) {
      await p.locator('#skills button').nth(j).focus()
      await p.locator('#preview img').evaluate((im) => im.decode())
      await p.waitForTimeout(400)
      await shot('capability-' + (j + 1))
    }
    await p.close()
    console.log('Captured detail views', width)
  }
} finally {
  await b.close()
}
