import { browser, url } from './browser.mjs'
import { execFileSync } from 'node:child_process'
const b = await browser()
const page = await b.newPage({ viewport: { width: 1120, height: 665 } })
page.on('pageerror', console.error)
await page.goto(url + '?diagnostic=still#hero')
await page.evaluate(() => {
  const style = document.createElement('style')
  style.textContent = 'header,main,.cursor{opacity:0!important}'
  document.head.append(style)
  document.documentElement.dataset.art = "only"
  window.dispatchEvent(new Event("resize"))
})
for (const hash of process.argv.slice(2)) {
  await page.evaluate((h) => (location.hash = h), hash)
  await page.waitForFunction(
    (h) =>
      document.documentElement.dataset.scene === h &&
      document.documentElement.classList.contains('loaded'),
    hash,
  )
  await page.waitForTimeout(500)
  await page.screenshot({ path: '.cache/still.png' })
  execFileSync('convert', [
    '.cache/still.png',
    '-quality',
    '87',
    'public/fallbacks/' + hash + '.webp',
  ])
  console.log(hash)
}
await b.close()
