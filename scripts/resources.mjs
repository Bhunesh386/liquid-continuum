// Dedicated diagnostic run. Never install these observers on a timed run.
// Count requested WebGL storage, not backing-store size or driver residency.
import { browser, url } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

function observeStorage() {
  const gl = WebGL2RenderingContext.prototype
  const buffers = new Map(),
    textures = new Map(),
    depth = new Map()
  const attachments = new Set(),
    bound = new Map(),
    formats = new Set()
  let slot = gl.TEXTURE0,
    render
  const bpp = new Map([
    [gl.R8, 1],
    [gl.RG8, 2],
    [gl.RGB8, 4],
    [gl.SRGB8, 4],
    [gl.RGBA8, 4],
    [gl.SRGB8_ALPHA8, 4],
    [gl.R16F, 2],
    [gl.RG16F, 4],
    [gl.RGBA16F, 8],
    [gl.R32F, 4],
    [gl.RG32F, 8],
    [gl.RGBA32F, 16],
    [gl.RGBA, 4],
    [gl.RGB, 4],
    [gl.DEPTH_COMPONENT16, 2],
    [gl.DEPTH_COMPONENT24, 4],
    [gl.DEPTH_COMPONENT32F, 4],
    [gl.DEPTH24_STENCIL8, 4],
  ])
  function size(w, h, f, levels) {
    if (!bpp.has(f)) formats.add(f)
    let total = 0
    for (let i = 0; i < levels; i++) {
      total += w * h * (bpp.get(f) ?? 16)
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
    }
    return total
  }
  const stalls = []
  function track(name, observe) {
    const real = gl[name]
    gl[name] = function (...args) {
      const start = performance.now()
      const value = Reflect.apply(real, this, args)
      const ms = performance.now() - start
      if (this.canvas.id === 'stage') {
        if (ms > 12) stalls.push({ name, ms, seek: window.requestedFrame })
        observe?.apply(this, args)
      }
      return value
    }
  }
  for (const call of [
    'linkProgram',
    'compileShader',
    'getProgramParameter',
    'getShaderParameter',
    'getActiveUniform',
    'getActiveAttrib',
    'checkFramebufferStatus',
    'drawElements',
    'drawArrays',
    'texSubImage2D',
    'generateMipmap',
    'blitFramebuffer',
  ])
    track(call)
  track('bufferData', function (target, src, usage, offset = 0, length = 0) {
    const buffer = this.getParameter(
      target === gl.ELEMENT_ARRAY_BUFFER
        ? gl.ELEMENT_ARRAY_BUFFER_BINDING
        : gl.ARRAY_BUFFER_BINDING,
    )
    const stride = src?.BYTES_PER_ELEMENT || 1
    buffers.set(
      buffer,
      typeof src === 'number' ? src : length ? length * stride : src.byteLength - offset * stride,
    )
  })
  track('deleteBuffer', (buffer) => buffers.delete(buffer))
  track('activeTexture', (unit) => (slot = unit))
  track('bindTexture', (target, t) => bound.set(slot + '-' + target, t))
  function texture(target) {
    return bound.get(
      slot +
        '-' +
        (target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z
          ? gl.TEXTURE_CUBE_MAP
          : target),
    )
  }
  track('texStorage2D', (target, levels, f, w, h) => {
    textures.set(texture(target), size(w, h, f, levels) * (target === gl.TEXTURE_CUBE_MAP ? 6 : 1))
  })
  track('texImage2D', (target, l, f, ...args) => {
    if (l) return
    const [w, h] = args.length === 3 ? [args[2].width, args[2].height] : args
    const cube =
      target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z
    textures.set(texture(target), size(w, h, f, 1) * (cube ? 6 : 1))
  })
  track('texStorage3D', (target, levels, f, w, h, d) =>
    textures.set(texture(target), size(w, h, f, levels) * d),
  )
  track('framebufferTexture2D', (target, attachment, type, t) => {
    if (t) attachments.add(t)
  })
  track('deleteTexture', (t) => {
    textures.delete(t)
    attachments.delete(t)
  })
  track('bindRenderbuffer', (target, r) => (render = r))
  track('renderbufferStorage', (target, f, w, h) => depth.set(render, size(w, h, f, 1)))
  track('renderbufferStorageMultisample', (target, samples, f, w, h) =>
    depth.set(render, size(w, h, f, 1) * Math.max(samples, 1)),
  )
  track('deleteRenderbuffer', (r) => depth.delete(r))
  const sum = (rows) => [...rows.values()].reduce((a, v) => a + v, 0)
  window.storageSnapshot = () => {
    let maps = 0,
      targets = sum(depth)
    for (const [tex, bytes] of textures) {
      if (attachments.has(tex)) targets += bytes
      else maps += bytes
    }
    const { s, p } = window.continuum
    const canvas = document.querySelector('#stage')
    return {
      s,
      p,
      width: canvas.width,
      height: canvas.height,
      buffers: sum(buffers),
      maps,
      targets,
      stalls: stalls.splice(0),
      unknown: [...formats],
    }
  }
}

const b = await browser()
try {
  const output = []
  for (const mobile of [false, true]) {
    const page = await b.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      deviceScaleFactor: mobile ? 2 : 1,
      hasTouch: mobile,
      isMobile: mobile,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(observeStorage)
    await page.goto(url + '?diagnostic=still')
    await page.waitForFunction(() => window.continuum)
    const samples = await page.evaluate(async () => {
      const records = []
      for (let s = 0; s < 18; s++) {
        for (const p of [0.12, 0.45, 0.69, 0.91]) {
          window.requestedFrame = [s, p]
          await window.seekShot(s, p, 1)
          records.push(window.storageSnapshot())
        }
      }
      return records
    })
    const peak = Object.fromEntries(
      ['maps', 'buffers', 'targets'].map((key) => [key, Math.max(...samples.map((s) => s[key]))]),
    )
    const unknown = [...new Set(samples.flatMap((s) => s.unknown))]
    console.log({ mobile, peak, unknown, errors })
    console.log('Calls over 12 ms', samples.flatMap((x) => x.stalls).length)
    output.push({ mobile, peak, unknown, errors, samples })
    await page.close()
    assert.deepEqual(errors, [])
    assert(Object.values(peak).every((v) => v > 0))
  }
  writeFileSync(process.env.RESULT || '.cache/resources.json', JSON.stringify(output, null, 2))
} finally {
  await b.close()
}
