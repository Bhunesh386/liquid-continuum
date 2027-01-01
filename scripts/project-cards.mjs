// Typeset the approved lead plates at their final sharing dimensions.
import { readFileSync } from 'node:fs'
import { browser } from './browser.mjs'
const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const anton = data(
  'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',
  'font/woff2',
)
const inter = data(
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  'font/woff2',
)
const chrome = await browser()
try {
  const page = await chrome.newPage({ viewport: { width: 1200, height: 630 } })
  for (const [slug, size, split] of [
    ['earth', 128, 0],
    ['thawline', 128, 0],
    ['orchestrator', 93, 1],
    ['verdant', 92, 2],
  ]) {
    const study = JSON.parse(readFileSync('src/ui/studies/' + slug + '.json', 'utf8'))
    const { name, assets } = study
    const art = data(`public/studies/${slug}/${assets[0].file}`, 'image/webp')
    const words = name.split(' ')
    const title = split
      ? words.slice(0, split).join(' ') + '<br>' + words.slice(split).join(' ')
      : name
    await page.setContent(`<!doctype html><style>
  @font-face{font-family:Anton;src:url(${anton})}
  @font-face{font-family:Inter;src:url(${inter});font-weight:100 900}
  body{margin:0;background:#080a0c;color:#f5f5f2}
  main{height:630px;background:linear-gradient(90deg,#080a0c 0%,#080a0c 20%,#080a0ca0 40%,transparent 73%),url(${art}) 236px center/1120px auto no-repeat;display:flex;align-items:center;padding-left:65px}
  h1{font:400 ${size}px/1.07 Anton;text-transform:uppercase;letter-spacing:-.02em;margin:0}
  footer{position:absolute;bottom:50px;font:570 21px Inter;letter-spacing:.01em}
  span{color:#a9e7ff;margin-left:19px;padding-left:19px;border-left:1px solid #a9e7ff}
  </style><main><h1>${title}</h1><footer>Bhunesh Sharma<span>Liquid Continuum</span></footer></main>`)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `public/brand/${slug}.jpg`, quality: 95 })
  }
} finally {
  await chrome.close()
}
