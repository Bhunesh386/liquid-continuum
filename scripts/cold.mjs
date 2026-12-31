import { browser } from './browser.mjs'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
}
const policy = readFileSync('dist/_headers', 'utf8')
  .split('Content-Security-Policy: ')[1]
  .split(/\r?\n/)[0]
const server = createServer((req, res) => {
  const file = resolve('dist', '.' + new URL(req.url, 'http://localhost').pathname)
  try {
    const path = file === resolve('dist') ? resolve('dist', 'index.html') : file
    if (!path.startsWith(resolve('dist') + sep)) throw Error()
    const bytes = gzipSync(readFileSync(path))
    res.writeHead(200, {
      'Content-Security-Policy': policy,
      'Content-Type': types[extname(path)],
      'Content-Encoding': 'gzip',
      'Content-Length': bytes.length,
    })
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const launch = await browser()
const network = process.env.CONTROLLED
  ? {
      offline: false,
      latency: 40,
      downloadThroughput: 2500000,
      uploadThroughput: 625000,
    }
  : null
const out = {
  network,
  errors: [],
  samples: [],
  gzip: Object.fromEntries(
    readdirSync('dist/assets')
      .filter((n) => n.endsWith('.js'))
      .map((n) => [n, gzipSync(readFileSync('dist/assets/' + n)).length]),
  ),
}
try {
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ])
    for (let run = 1; run <= 3; run++) {
      const page = await launch.newPage({ viewport: { width, height }, hasTouch: width === 390 })
      if (network) {
        const dev = await page.context().newCDPSession(page)
        await dev.send('Network.enable')
        await dev.send('Network.emulateNetworkConditions', network)
      }
      page.on('pageerror', (e) => out.errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') out.errors.push(m.text().slice(0, 200))
      })
      await page.addInitScript(() => {
        window.vitals = { cls: 0 }
        const observe = (type, f) =>
          new PerformanceObserver((list) => list.getEntries().forEach(f)).observe({
            type,
            buffered: true,
          })
        observe('layout-shift', (e) => {
          if (!e.hadRecentInput) window.vitals.cls += e.value
        })
        observe('largest-contentful-paint', (e) => (window.vitals.lcp = e.startTime))
        addEventListener(
          'DOMContentLoaded',
          () => (window.vitals.domContentLoaded = performance.now()),
        )
        addEventListener(
          'continuum',
          () => (window.vitals.firstFrameSubmitted = performance.now()),
          { once: true },
        )
      })
      await page.goto('http://127.0.0.1:' + server.address().port + '/?diagnostic=trace', {
        timeout: 90000,
      })
      await page.waitForFunction(
        () =>
          window.continuum &&
          getComputedStyle(document.querySelector('h1 span:last-child')).opacity === '1',
        null,
        { timeout: 90000 },
      )
      await page.waitForTimeout(250)
      const sample = await page.evaluate(() => ({
        ...window.vitals,
        settledObserved: performance.now(),
        initialJS: performance
          .getEntriesByType('resource')
          .filter((r) => new URL(r.name).pathname.endsWith('.js'))
          .reduce((s, r) => s + r.encodedBodySize, 0),
        bytes: [
          ...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource'),
        ].reduce((sum, r) => sum + r.transferSize, 0),
      }))
      out.samples.push({ width, height, run, ...sample })
      console.log(out.samples.at(-1))
      await page.close()
      writeFileSync(process.env.RESULT || 'docs/validation/cold.json', JSON.stringify(out, null, 2))
    }
} finally {
  await launch.close()
  server.close()
}
