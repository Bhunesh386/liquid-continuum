import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const [mode = 'timing', label = 'current'] = process.argv.slice(2)
assert(['record', 'keys', 'timing'].includes(mode))
assert(/^[a-z0-9_-]+$/i.test(label))
const out = '.cache/' + label
mkdirSync(out, { recursive: true })
// A frozen production build stays available for private before/after comparisons.
const build = process.env.BASELINE ? { outDir: '.cache/baseline104' } : {}
const port = process.env.BASELINE ? 4177 : 4176
const cut = mode === 'record' && process.env.SEGMENTS
const server = await preview({ build, preview: { host: '127.0.0.1', port, strictPort: true } })
const b = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const selection = process.env.SEGMENTS
    ? process.env.SEGMENTS.split(',').map(Number)
    : [1, 3, 5, 6, 8, 10, 14, 16]
  for (const mobile of process.env.DESKTOP_ONLY
    ? [false]
    : process.env.PORTRAIT_ONLY
      ? [true]
      : [false, true]) {
    const size = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 }
    const file = out + '/' + (mobile ? 'portrait' : 'desktop')
    const p = await b.newPage({ viewport: size, isMobile: mobile, hasTouch: mobile })
    const errors = [],
      assets = new Set()
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text().slice(0, 400))
        console.error(errors.at(-1))
      }
    })
    p.on('response', (r) => {
      if (r.url().endsWith('.glb') && r.ok()) assets.add(r.url().split('/').pop())
    })
    const movie = mode === 'record'
    let finish
    const chapters = []
    if (movie) {
      const c = await p.context().newCDPSession(p)
      const pipe = spawn(
        'ffmpeg',
        [
          '-loglevel',
          'error',
          '-y',
          '-f',
          'image2pipe',
          '-framerate',
          '30',
          '-vcodec',
          'mjpeg',
          '-i',
          '-',
          '-an',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-threads',
          '3',
          '-crf',
          '17',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          file + '.mp4',
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] },
      )
      const closed = once(pipe, 'close')
      let start,
        count = 0,
        prev,
        captured = 0
      c.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
        c.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
        start ??= metadata.timestamp
        const next = Math.round((metadata.timestamp - start) * 30)
        while (count < next && prev) {
          pipe.stdin.write(prev)
          count++
        }
        prev = Buffer.from(data, 'base64')
        captured++
      })
      // Keep action times in the same clock as the recorded frame stream.
      await p.exposeFunction('chapter', (name) => chapters.push({ name, seconds: count / 30 }))
      await p.exposeFunction('playStudy', async () => {
        const surface = p.locator('dialog canvas[data-ready]')
        await surface.waitFor({ timeout: 12000 })
        const { x, y, width, height } = await surface.boundingBox()
        if (mobile) {
          await p.touchscreen.tap(x + width * 0.58, y + height * 0.47)
          await p.waitForTimeout(500)
          await p.touchscreen.tap(x + width * 0.34, y + height * 0.52)
        } else {
          await p.mouse.move(x + width * 0.4, y + height * 0.55)
          await p.mouse.down()
          await p.mouse.move(x + width * 0.67, y + height * 0.33, { steps: 32 })
          await p.mouse.move(x + width * 0.53, y + height * 0.64, { steps: 23 })
          await p.mouse.up()
        }
        await p.waitForTimeout(980)
      })
      await c.send('Page.startScreencast', { format: 'jpeg', quality: 90 })
      finish = async () => {
        await c.send('Page.stopScreencast')
        pipe.stdin.end(prev)
        assert.equal((await closed)[0], 0)
        writeFileSync(
          file + '-chapters.json',
          JSON.stringify({ captured, frames: count + 1, chapters }, null, 2),
        )
        console.log(file, { captured, count })
      }
    }
    try {
      await p.goto(
        (process.env.URL || 'http://127.0.0.1:' + port) +
          '?diagnostic=' +
          (mode === 'keys' ? 'still' : 'trace'),
      )
      await p.waitForFunction(() => window.continuum)
      // A preference change intentionally cancels the opening. Let Auto
      // present the actual intro before pinning the measured scroll route.
      if (movie)
        await p.waitForFunction(
          () => document.documentElement.style.getPropertyValue('--seat') === '1',
        )
      await p.selectOption('#quality', { label: 'Balanced' }, { force: true })
      const env = await p.evaluate(() => {
        const gl = document.querySelector('#stage').getContext('webgl2')
        return {
          renderer: gl.getParameter(
            gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
          ),
          resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          dpr: devicePixelRatio,
        }
      })
      console.log(b.version(), env)
      if (mode === 'keys') {
        const counters = []
        for (const [i, [s, t]] of (process.env.SHOTS
          ? JSON.parse(process.env.SHOTS)
          : [
              [-1, 0.22],
              [-1, 0.46],
              [0, 0],
              [1, 0.28],
              [1, 0.56],
              [2, 0.3],
              [3, 0.49],
              [4, 0.3],
              [5, 0.35],
              [5, 0.55],
              [6, 0.28],
              [7, 0.4],
              [8, 0.55],
              [9, 0.25],
              [10, 0.66],
              [12, 0.66],
              [13, 0.3],
              [14, 0.42],
              [16, 0.43],
              [17, 0.2],
            ]
        ).entries()) {
          await p.evaluate(
            ([s, t]) =>
              Promise.race([
                window.seekShot(Math.max(0, s), s < 0 ? 0 : t, 1, s < 0 ? t : 1),
                new Promise((_, reject) => setTimeout(() => reject(Error('Seek timeout')), 12000)),
              ]),
            [s, t],
          )
          assert.deepEqual(errors, [])
          assert(await p.locator('html.film.loaded').count(), 'Graphics fell back during seek')
          counters.push(await p.evaluate(() => window.continuum))
          await p.screenshot({ path: file + String(i).padStart(2, '0') + '.jpg', quality: 92 })
        }
        writeFileSync(file + '-keys.json', JSON.stringify(counters))
      } else {
        await p.waitForTimeout(movie ? 850 : 2300)
        if (movie && !mobile && !cut) {
          await p.mouse.move(320, 365)
          await p.mouse.move(686, 350, { steps: 27 })
          await p.mouse.click(686, 350)
          await p.mouse.move(1050, 510, { steps: 14 })
          await p.mouse.move(0, 0)
        }
        const samples = await p.evaluate(
          async ({ movie, period, selection, cut }) => {
            const wait = (n) => new Promise((resolve) => setTimeout(resolve, n))
            const stops = window.continuum.stops,
              rows = []
            const run = (s, ms, reverse, backwards = false) =>
              new Promise((resolve) => {
                const start = performance.now()
                function tick() {
                  const t = Math.min(1, (performance.now() - start) / ms)
                  const f = backwards ? 1 - t : reverse ? 0.5 - 0.5 * Math.cos(t * 2 * Math.PI) : t
                  scrollTo(0, Math.round(stops[s] + (stops[s + 1] - stops[s]) * f))
                  if (t < 1) requestAnimationFrame(tick)
                  else resolve()
                }
                tick()
              })
            let segment
            window.addEventListener('continuum', ({ detail: { stops, ...d } }) =>
              rows.push({ segment, ...d }),
            )
            if (cut) {
              for (const s of selection) {
                scrollTo(0, stops[s])
                const start = performance.now()
                function unsettled() {
                  const { s: k, p } = window.continuum
                  return Math.abs(stops[k] + p * (stops[k + 1] - stops[k]) - stops[s]) > 1
                }
                while (unsettled() && performance.now() - start < 8000) await wait(25)
                if (unsettled()) throw Error('Shot did not settle at ' + s)
                await wait(300)
                segment = s
                await run(s, period, false)
                await wait(225)
                if (s !== 17) {
                  await run(s, period * 0.88, false, true)
                  await wait(250)
                }
              }
            } else if (movie) {
              const waitUntil = async (test, label) => {
                const start = performance.now()
                while (!test()) {
                  if (performance.now() - start > 10000) throw Error('Timeout waiting for ' + label)
                  await wait(32)
                }
              }
              const close = async () => {
                document.querySelector('dialog [data-op=close]').click()
                await waitUntil(() => !document.querySelector('dialog').open, 'close')
                await wait(300)
              }
              for (const [s, ms] of [
                1200, 5900, 1300, 3900, 1400, 5200, 3000, 1400, 3900, 1500, 3400, 5400, 2700, 1400,
                2700, 2600, 3100, 1700,
              ].entries()) {
                segment = s
                await window.chapter('segment ' + s)
                if (s === 11) {
                  await wait(415)
                  await window.chapter('Particle Universe')
                  document.querySelectorAll('.exhibit')[1].click()
                  await window.playStudy()
                  await close()
                }
                if (s === 1) {
                  // Pause mid-fold and reverse through the newly formed turns
                  // before travelling through the opening without interruption.
                  for (const [a, b, duration, hold] of [
                    [0, 0.37, 1790, 340],
                    [0.37, 0.12, 560, 0],
                    [0.12, 0.235, 185, 0],
                    [0.235, 0, 670, 290],
                  ]) {
                    const start = performance.now()
                    let t
                    do {
                      t = Math.min(1, (performance.now() - start) / duration)
                      const progress = a + (b - a) * (0.5 - 0.5 * Math.cos(t * Math.PI))
                      scrollTo(0, Math.round(stops[1] + progress * (stops[2] - stops[1])))
                      await new Promise(requestAnimationFrame)
                    } while (t < 1)
                    await wait(hold)
                  }
                }
                await run(s, ms, false)
                if (s === 5) {
                  await wait(225)
                  // Reverse through the ice approach and side pass, then recover.
                  const start = performance.now()
                  while (performance.now() - start < 4700) {
                    const progress = (performance.now() - start) / 4700
                    const part = 0.69 + 0.31 * Math.cos(progress * 2 * Math.PI)
                    scrollTo(0, Math.round(stops[s] + part * (stops[s + 1] - stops[s])))
                    await new Promise(requestAnimationFrame)
                  }
                }
                if (s === 2) {
                  await wait(250)
                  await window.chapter('Liquid project panel')
                  document.querySelector('#earth .explore').click()
                  await waitUntil(
                    () =>
                      document.querySelector('dialog').style.getPropertyValue('--progress') === '1',
                    'panel',
                  )
                  await wait(680)
                  for (const tab of [1, 2]) {
                    document.querySelectorAll('dialog [role=tab]')[tab].click()
                    await wait(760)
                  }
                  await window.chapter('Gallery')
                  for (const op of ['next', 'expand', 'expand']) {
                    document.querySelector('dialog [data-op=' + op + ']').click()
                    await wait(895)
                  }
                  await close()
                }
                if (s === 15) {
                  for (const button of document.querySelectorAll('#skills button')) {
                    button.click()
                    await wait(485)
                  }
                }
              }
              await wait(450)
              // Show the email action without launching an external mail client during capture.
              await window.chapter('Contact')
              document.querySelector('#start-project').focus({ preventScroll: true })
              await wait(1350)
              await window.chapter('Return')
              document.querySelector('#contact a[href="#hero"]').click()
              await waitUntil(() => window.continuum.s === 0, 'return')
              await wait(1610)
            } else {
              for (const s of selection) {
                scrollTo(0, stops[s])
                await new Promise((r) => setTimeout(r, 550))
                segment = s
                await run(s, period, true)
                segment = undefined
              }
            }
            return rows.filter((r) => r.segment !== undefined)
          },
          { movie, selection, cut, period: Number(process.env.SAMPLE_MS || 2000) },
        )
        const summary = [...new Set(samples.map((r) => r.segment))].map((segment) => {
          const a = samples.filter((r) => r.segment === segment),
            dt = a.map((r) => r.dt * 1000).sort((a, b) => a - b)
          const n = a.length,
            median = (dt[Math.floor(n / 2)] + dt[Math.floor((n - 1) / 2)]) / 2
          return {
            segment,
            n,
            fps: +(1000 / median).toFixed(1),
            median: +median.toFixed(2),
            p95: +dt[Math.ceil(n * 0.95) - 1].toFixed(2),
            long: dt.filter((x) => x > 50).length,
            maxTri: Math.max(...a.map((r) => r.triangles)),
            tiers: [...new Set(a.map((r) => r.tier))].join(),
          }
        })
        writeFileSync(
          file + '-' + mode + '.json',
          JSON.stringify({
            version: b.version(),
            ...env,
            assets: [...assets],
            periodMs: movie ? undefined : Number(process.env.SAMPLE_MS || 2000),
            summary,
            samples,
          }),
        )
        assert.equal(summary.length, movie && !cut ? 18 : selection.length)
        for (const stat of summary) {
          assert(stat.n > 0 && stat.tiers === '1')
          const seen = samples.filter((x) => x.s === stat.segment && x.segment === stat.segment)
          assert(
            seen.some((x) => x.p > 0.79),
            'Incomplete pass ' + stat.segment,
          )
        }
        if (!movie) console.table(summary)
      }
      console.log([...assets])
      assert.deepEqual(errors, [])
    } finally {
      await finish?.()
      await p.close()
    }
  }
} finally {
  await b.close()
  await server.close()
}
