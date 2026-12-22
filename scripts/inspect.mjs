import { browser, url } from './browser.mjs'
const b = await browser()
const page = await b.newPage({
  viewport: { width: +process.env.W || 1100, height: +process.env.H || 646 },
})
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 450))
})
page.on('pageerror', console.error)
await page.goto(url + '#hero')
await page.waitForTimeout(1000)
for (const hash of process.argv.slice(2)) {
  await page.evaluate((h) => {
    if (+h) scrollTo(0, (innerHeight * +h) / 100)
    else location.hash = h
  }, hash)
  await page.waitForTimeout(680)
  console.log(
    hash,
    await page.evaluate(() => [
      scrollY,
      document.documentElement.className,
      document.documentElement.dataset.scene,
      document.querySelector('canvas')?.dataset.pack,
    ]),
  )
  await page.screenshot({ path: '.cache/' + hash + '.jpg', quality: 92 })
}
await b.close()
