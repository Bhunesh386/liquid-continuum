import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const [mode = 'timing', label = 'current'] = process.argv.slice(2)
const out = '.cache/' + label
mkdirSync(out, { recursive: true })
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4176, strictPort: true } })
const b = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  for (const mobile of [false, true]) {
    const size = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 }
    const file = out + '/' + (mobile ? 'portrait' : 'desktop')
    const p = await b.newPage({ viewport: size, isMobile: mobile, hasTouch: mobile })
    const errors = [],
      assets = new Set()
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 400))
    })
    p.on('response', (r) => {
      if (r.url().endsWith('.glb') && r.ok()) assets.add(r.url().split('/').pop())
    })
    const movie = mode === 'record'
    let finish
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
      await c.send('Page.startScreencast', { format: 'jpeg', quality: 90 })
      finish = async () => {
        await c.send('Page.stopScreencast')
        pipe.stdin.end(prev)
        assert.equal((await closed)[0], 0)
        console.log(file, { captured, count })
      }
    }
    try {
      await p.goto(
        (process.env.URL || 'http://127.0.0.1:4176') +
          '?diagnostic=' +
          (mode === 'keys' ? 'still' : 'trace'),
      )
      await p.waitForFunction(() => window.continuum)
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
            ([s, t]) => window.seekShot(Math.max(0, s), s < 0 ? 0 : t, 1, s < 0 ? t : 1),
            [s, t],
          )
          await p.screenshot({ path: file + String(i).padStart(2, '0') + '.jpg', quality: 92 })
        }
      } else {
        await p.waitForTimeout(movie ? 2600 : 2300)
        const samples = await p.evaluate(async (movie) => {
          const stops = window.continuum.stops,
            rows = []
          const run = (s, ms, reverse) =>
            new Promise((resolve) => {
              const start = performance.now()
              function tick() {
                const t = Math.min(1, (performance.now() - start) / ms)
                const f = reverse ? 0.5 - 0.5 * Math.cos(t * 2 * Math.PI) : t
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
          if (movie) {
            for (const [s, ms] of [
              1200, 3900, 1300, 3900, 1400, 5200, 3000, 1400, 3900, 1500, 3400, 5400, 2700, 1400,
              2700, 2600, 3100, 1700,
            ].entries()) {
              segment = s
              await run(s, ms, false)
            }
            await new Promise((r) => setTimeout(r, 600))
          } else {
            for (const s of [1, 3, 5, 6, 8, 10, 14, 16]) {
              scrollTo(0, stops[s])
              await new Promise((r) => setTimeout(r, 550))
              segment = s
              await run(s, Number(window.sampleMs || 2000), true)
              segment = undefined
            }
          }
          return rows.filter((r) => r.segment !== undefined)
        }, movie)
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
        console.table(summary)
        writeFileSync(
          file + '-' + mode + '.json',
          JSON.stringify({ version: b.version(), ...env, assets: [...assets], summary, samples }),
        )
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
