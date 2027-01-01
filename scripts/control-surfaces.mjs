// Run with node scripts/control-surfaces.mjs after changing the original
// control.svg or .liquid styles. Only the decoration is rasterized.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { browser } from './browser.mjs'

const chrome = await browser()
try {
  const page = await chrome.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 4,
  })
  const save = async (name, width, height) => {
    const png = await page.screenshot({ clip: { x: 0, y: 0, width, height }, omitBackground: true })
    const bytes = execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-i',
        'pipe:0',
        '-frames:v',
        '1',
        '-lossless',
        '1',
        '-compression_level',
        '6',
        '-f',
        'webp',
        'pipe:1',
      ],
      { input: png },
    )
    writeFileSync('src/' + name + '.webp', bytes)
    console.log(name, bytes.length)
  }
  const svg = readFileSync('src/control.svg').toString('base64')
  await page.setContent(
    `<body style="margin:0"><img width="360" height="108" src="data:image/svg+xml;base64,${svg}"></body>`,
  )
  await page.locator('img').evaluate((img) => img.decode())
  await save('control', 360, 108)
  // Outside .film these are the source CSS rules. Keep a 12px guard for
  // the outer shadow and the changing lip on both sides of the button.
  await page.setContent('<button class="liquid" aria-label="Surprise me"></button>')
  await page.addStyleTag({ path: 'src/style.css' })
  await page.addStyleTag({
    content: `
    :root, body {background:transparent}
    button.liquid{margin:12px;width:216px;height:56px;transition:none}
  `,
  })
  await save('surprise', 240, 80)
  await page.locator('button').hover()
  await save('surprise-active', 240, 80)
} finally {
  await chrome.close()
}
