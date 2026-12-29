import { it, expect } from 'vitest'
import { coefficients } from '../../src/render/sweep'
import { pose } from '../../src/timeline'
import { iceRoute } from '../../src/render/freeze'

it.each([390 / 844, 16 / 9])(
  'preserves the front crest from orbit to the drive and back at aspect %f',
  (w) => {
    const mobile = w < 0.95
    const rows = mobile ? 192 : 264
    const field = coefficients(rows)
    function sample(s: number, p: number) {
      field.update(pose({ s, p }), w, mobile, 1)
      return field.map.image.data as Float32Array
    }
    const first = sample(3, 1).slice()
    expect(sample(4, 0.35)).toEqual(first)
    expect(sample(5, 0)).toEqual(first)
    const cold = sample(3, 0.594).slice()
    // The upper lip moves over the top of the planet then beyond the screen.
    // Both front silhouette rails must remain ordered even on a narrow display.
    const lost: number[] = []
    for (let i = 0; i <= 140; i++) {
      const data = i <= 100 ? sample(3, i / 100) : sample(5, (i - 100) * 0.012)
      const at = (j: number) => 8 * ((j + rows) % rows)
      for (let j = -rows / 4 + 2; j <= rows / 4 - 2; j++) {
        const a = at(j - 1),
          k = at(j),
          b = at(j + 1)
        if (Math.abs(data[k]) > w + 0.09 || Math.abs(data[k + 1]) > 1.09) continue
        if (i === 140 || !(data[k + 3] > 0)) lost.push(i)
        for (const side of [-1, 1]) {
          const dx = data[b] - data[a] + side * (data[b + 4] - data[a + 4])
          const dy = data[b + 1] - data[a + 1] + side * (data[b + 5] - data[a + 5])
          if (!(dx * data[k + 5] - dy * data[k + 4] > 0)) lost.push(i)
        }
      }
    }
    expect([...new Set(lost)]).toEqual([])
    expect(sample(3, 0.594)).toEqual(cold)
    expect(iceRoute(w, mobile, 1, 0).paper).toBe(1)
    expect(iceRoute(w, mobile, 1, 0.22).paper).toBe(0)
    field.map.dispose()
  },
)
