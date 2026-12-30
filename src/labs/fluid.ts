import type { WebGLRenderer } from 'three'
import { marbling } from './marbling'
import { clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
export function create(c: Controls, gpu?: WebGLRenderer): Lab {
  if (gpu) {
    const study = marbling(c, gpu)
    if (study) return study
  }
  c.canvas.dataset.detail = 'simplified'
  const n = 96,
    len = n * n
  const make = () => new Float32Array(len)
  let u = make(),
    v = make(),
    d = make(),
    a = make(),
    b = make(),
    ink = make()
  const pressure = make(),
    div = make(),
    surface = document.createElement('canvas')
  surface.width = surface.height = n
  const g = surface.getContext('2d')!,
    image = g.createImageData(n, n)
  let x0 = 0.5,
    y0 = 0.5
  function clear() {
    for (const field of [u, v, d, a, b, ink]) field.fill(0)
  }
  function paint(x: number, y: number, dx: number, dy: number) {
    for (let j = 1; j < n - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i,
          r = Math.exp(-((i - x * n) ** 2 + (j - y * n) ** 2) / 23)
        u[k] = clamp(u[k] + dx * r, -50, 50)
        v[k] = clamp(v[k] + dy * r, -50, 50)
        d[k] = Math.min(1, r + d[k])
      }
  }
  function sample(f: Float32Array, x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = i + j * n,
      s = x - i,
      t = y - j
    return (1 - t) * ((1 - s) * f[k] + s * f[k + 1]) + t * ((1 - s) * f[k + n] + s * f[k + n + 1])
  }
  return {
    reset() {
      clear()
      x0 = y0 = 0.5
      for (let i = 0; i < 18; i++) {
        const a = i * 0.53
        paint(
          0.18 + i * 0.037,
          0.52 + 0.148 * Math.sin(a),
          42 * Math.cos(a * 2),
          38 * Math.sin(a * 1.6),
        )
      }
    },
    act(drag) {
      if (c.mode) {
        clear()
        return
      }
      const power = 0.092 + c.values.Strength * 0.0131
      paint(
        c.x,
        c.y,
        power * (drag ? (c.x - x0) * 480 : 20),
        power * (drag ? (c.y - y0) * 480 : -40),
      )
      x0 = c.x
      y0 = c.y
    },
    step(dt) {
      if (c.down) paint(c.x, c.y, 2, -5)
      for (let j = 1; j < n - 1; j++)
        for (let i = 1; i < n - 1; i++) {
          const k = j * n + i,
            x = clamp(i - dt * u[k], 0.5, n - 1.5),
            y = clamp(j - dt * v[k], 0.5, n - 1.5)
          const visc = 0.998 - c.values.Viscosity * 0.0008
          a[k] = sample(u, x, y) * visc
          b[k] = sample(v, x, y) * visc
          ink[k] = sample(d, x, y) * 0.997
        }
      ;[a, u] = [u, a]
      ;[b, v] = [v, b]
      ;[ink, d] = [d, ink]
      pressure.fill(0)
      for (let k = n; k < len - n; k++) div[k] = 0.5 * (u[k + 1] - u[k - 1] + v[k + n] - v[k - n])
      for (let t = 0; t < 12; t++)
        for (let j = 1; j < n - 1; j++)
          for (let i = 1; i < n - 1; i++) {
            const k = j * n + i
            pressure[k] =
              (pressure[k - 1] + pressure[k + 1] + pressure[k - n] + pressure[k + n] - div[k]) *
              0.25
          }
      for (let j = 1; j < n - 1; j++)
        for (let i = 1; i < n - 1; i++) {
          const k = j * n + i
          u[k] -= 0.5 * (pressure[k + 1] - pressure[k - 1])
          v[k] -= 0.5 * (pressure[k + n] - pressure[k - n])
        }
    },
    draw() {
      for (let k = 0; k < len; k++) {
        const shear = Math.hypot(u[k] - (u[k - 1] || 0), v[k] - (v[k - n] || 0))
        const f = d[k] ** 0.59 * (0.74 + 0.29 * Math.sin(17 * d[k] + 0.27 * shear) + 0.072 * shear)
        image.data.set([f * f * 215, 228 * f, 243 * Math.sqrt(f), 255], 4 * k)
      }
      g.putImageData(image, 0, 0)
      c.ctx.drawImage(surface, 0, 0, c.canvas.width, c.canvas.height)
    },
  }
}
