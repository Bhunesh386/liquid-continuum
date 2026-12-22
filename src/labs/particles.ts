import { random, clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
export function create(c: Controls): Lab {
  const {
    canvas: { width: w, height: h },
    ctx: g,
  } = c
  const data = g.createImageData(w, h)
  const a = new Float32Array((c.mobile ? 12000 : 40000) * 4)
  let pulse = 0
  return {
    reset() {
      pulse = 0
      const r = random(142)
      for (let i = 0; i < a.length; i += 4) {
        const d = 0.48 * r() ** 0.7,
          t = d * 11 + (i % 12) * 0.52 + r() * 0.45
        a[i] = 0.5 + (d * Math.cos(t) * h) / w
        a[i + 1] = 0.5 + d * Math.sin(t)
        a[i + 2] = a[i + 3] = 0
      }
    },
    act() {
      pulse = 1
    },
    step(dt) {
      pulse *= 0.955
      for (let i = 0; i < a.length; i += 4) {
        const x = c.x - a[i],
          y = c.y - a[i + 1],
          f =
            (((c.down ? 1 : pulse) * 0.0009 * (c.values.Force + 1)) / (x * x + y * y + 0.006)) *
            (c.mode === 1 ? -1 : 1)
        const ax = c.mode === 2 ? -y : x,
          ay = c.mode === 2 ? x : y
        for (let j = 0; j < 2; j++) {
          a[i + 2 + j] = clamp(a[i + 2 + j] * 0.976 + (j ? ay : ax) * f * dt, -0.65, 0.65)
          a[i + j] = (a[i + j] + a[i + 2 + j] * dt + 1) % 1
        }
      }
    },
    draw() {
      const d = data.data
      d.fill(0)
      for (let i = 0; i < a.length; i += 4) {
        const k = 4 * (Math.floor(a[i] * w) + w * Math.floor(a[i + 1] * h))
        d[k] += 99
        d[k + 1] += 176
        d[k + 2] = 255
        d[k + 3] += 199
      }
      g.putImageData(data, 0, 0)
    },
  }
}
