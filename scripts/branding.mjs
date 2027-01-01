// Run against a local preview using URL, as in scripts/stills.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { browser, url } from './browser.mjs'
const owner = JSON.parse(readFileSync('src/identity.json', 'utf8'))
const folder = 'public/brand/'
function decode(data) {
  return Buffer.from(data.split(',')[1], 'base64')
}

// Windows icon directory followed by full-colour PNG entries.
function iconFile(entries) {
  const header = Buffer.alloc(6 + 16 * entries.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)
  let offset = header.length
  entries.forEach(([size, bytes], i) => {
    const pos = 6 + i * 16
    header[pos] = header[pos + 1] = size
    header.writeUInt16LE(1, pos + 4)
    header.writeUInt16LE(32, pos + 6)
    header.writeUInt32LE(bytes.length, pos + 8)
    header.writeUInt32LE(offset, pos + 12)
    offset += bytes.length
  })
  return Buffer.concat([header, ...entries.map(([, bytes]) => bytes)])
}

async function icons(page) {
  const source = readFileSync(folder + 'favicon.svg', 'utf8')
  const entries = []
  for (const [size, file] of [
    [16, 'favicon-16'],
    [32, 'favicon-32'],
    [48, null],
    [180, 'apple-touch-icon'],
    [192, 'icon-192'],
    [512, 'icon-512'],
  ]) {
    const png = decode(
      await page.evaluate(
        async ({ source, size }) => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = size
          const ctx = canvas.getContext('2d')
          if (size >= 180) {
            ctx.fillStyle = '#080A0C'
            ctx.fillRect(0, 0, size, size)
          }
          const mark = new Image()
          mark.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
          await mark.decode()
          ctx.drawImage(mark, 0, 0, size, size)
          return canvas.toDataURL()
        },
        { source, size },
      ),
    )
    if (file) writeFileSync(folder + file + '.png', png)
    if (size <= 48) entries.push([size, png])
  }
  writeFileSync('public/favicon.ico', iconFile(entries))
}

async function share(page) {
  await page.goto(new URL('?diagnostic=still', url).href)
  await page.waitForFunction(() => window.continuum)
  await page.evaluate(async () => {
    await document.fonts.load('200px Anton')
    await document.fonts.load('700 22px "Inter Variable"')
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>header, main, .cursor{opacity:0!important}</style>',
    )
    document.documentElement.dataset.art = 'only'
    window.dispatchEvent(new Event('resize'))
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    await window.seekShot(17, 0.44, 1.45)
  })
  const plate = await page.screenshot()
  const card = await page.evaluate(
    async ({ name, frame }) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 630
      const ctx = canvas.getContext('2d')
      const glass = new Image()
      glass.src = 'data:image/png;base64,' + frame
      await glass.decode()
      const [given, family] = name.toUpperCase().split(' ')
      ctx.fillStyle = '#080A0C'
      ctx.fillRect(0, 0, 1200, 630)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(glass, 0, 55, 1200, 630)
      ctx.fillStyle = '#F5F5F2'
      ctx.font = '216px Anton'
      ctx.letterSpacing = '-4px'
      ctx.fillText(given, 48, 265)
      ctx.textAlign = 'right'
      ctx.fillText(family, 1150, 491)
      // Bring the near edge of the actual glass ribbon across the two lines of type.
      ctx.save()
      ctx.translate(0, 55)
      ctx.clip(
        new Path2D(
          'M307 401 C439 348 547 291 651 236 C735 195 836 143 941 119 L945 160 C813 193 707 261 590 315 Q416 408 318 424 Z',
        ),
      )
      ctx.drawImage(glass, 0, 0, 1200, 630)
      ctx.restore()
      ctx.translate(69, 564)
      ctx.strokeStyle = '#004CFF'
      ctx.lineWidth = 4.5
      for (let i = 0; i < 6; i++) {
        ctx.beginPath()
        ctx.moveTo(-19, 0)
        ctx.lineTo(19, 0)
        ctx.stroke()
        ctx.rotate(Math.PI / 6)
      }
      ctx.resetTransform()
      ctx.letterSpacing = '1.6px'
      ctx.font = '760 22px "Inter Variable"'
      ctx.textAlign = 'left'
      ctx.fillText('CREATIVE DEVELOPER', 107, 572)
      ctx.fillStyle = '#A9E7FF'
      ctx.textAlign = 'right'
      ctx.fillText('GAMES  ·  AI  ·  INTERACTIVE EXPERIENCES', 1149, 572)
      return canvas.toDataURL('image/png')
    },
    { name: owner.name, frame: plate.toString('base64') },
  )
  writeFileSync(folder + 'liquid-continuum.png', decode(card))
}
const b = await browser()
try {
  const page = await b.newPage({ viewport: { width: 2400, height: 1260 } })
  if (!process.argv.includes('--share-only')) await icons(page)
  if (!process.argv.includes('--icons-only')) await share(page)
} finally {
  await b.close()
}
