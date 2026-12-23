import { browser, url } from './browser.mjs'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const b = await browser()
const p = await b.newPage({ viewport: { width: 950, height: 640 } })
p.on('pageerror', console.error)
await p.goto(url + '#lab')
await p.waitForFunction(() => document.documentElement.classList.contains('loaded'))
for (let i = 0; i < 8; i++) {
  await p
    .locator('.exhibit')
    .nth(i)
    .evaluate((b) => b.click())
  await p.waitForSelector('dialog canvas[data-ready]')
  await p.waitForTimeout(i === 7 ? 325 : 950)
  await p.locator('#toggle').click()
  const png = await p.locator('dialog canvas').evaluate((c) => c.toDataURL().split(',')[1])
  fs.writeFileSync('.cache/lab.png', Buffer.from(png, 'base64'))
  execFileSync('convert', [
    '.cache/lab.png',
    '-resize',
    '640x',
    '-quality',
    '87',
    'public/fallbacks/lab' + i + '.webp',
  ])
  console.log(i)
  await p.keyboard.press('Escape')
  await p.locator('dialog').waitFor({ state: 'hidden' })
}
await b.close()
