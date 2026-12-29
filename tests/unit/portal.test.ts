import { expect, it } from 'vitest'
import { throat } from '../../src/scenes/portal'

it.each([390 / 844, 1, 16 / 9, 21 / 9])(
  'opens a continuous, reversible throat before the chamber is released at aspect %f',
  (w) => {
    const data = new Float32Array(36 * 4)
    let last = 0,
      step = 0,
      spacing = Infinity,
      thickness = Infinity
    const history = Array.from({ length: 669 }, (_, i) => {
      const { r, wall, x, y } = throat(data, i / 1000, w, w < 0.95)
      if (i > 0) step = Math.max(step, r - last)
      expect(r).toBeGreaterThan(last)
      last = r
      for (let j = 0; j < data.length; j += 4) {
        const k = (j + 4) % data.length
        spacing = Math.min(
          spacing,
          Math.hypot(data[j] - data[k], data[j + 1] - data[k + 1], data[j + 2] - data[k + 2]),
        )
        thickness = Math.min(thickness, data[j + 3])
      }
      if (i === 668) {
        for (const u of [0, 1])
          for (const v of [0, 1]) {
            expect(Math.hypot((u - x) * w, v - y)).toBeLessThan(r - wall)
          }
      }
      return data.slice()
    })
    expect(step).toBeLessThan(0.009)
    expect(spacing).toBeGreaterThan(0.006)
    expect(thickness).toBeGreaterThan(0.01)
    for (let i = 668; i >= 0; i -= 11) {
      throat(data, i / 1000, w, w < 0.95)
      expect(data).toEqual(history[i])
    }
  },
)
