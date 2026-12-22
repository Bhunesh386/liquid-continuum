import { expect, it } from 'vitest'
import { key, pose, locate, pixel, stops, stable } from '../../src/timeline'
import { Adaptive } from '../../src/quality'
it('round trips the schedule including endpoints and reverse traversal', () => {
  const a = stops(100, false),
    b = stops(100, true)
  expect(a.at(-1)).toBe(2750)
  expect(b.at(-1)).toBe(2120)
  for (const y of [...a, ...a.toReversed(), 40, 1931, 2749]) {
    const pos = locate(y, a)
    expect(pixel(pos, a)).toBe(y)
    expect(pose(locate(pixel(pos, b), b)).p).toBeCloseTo(pos.p)
  }
  for (const s of stable) expect(pose({ s, p: 0 }).opacity).toBe(1)
})
it('interpolates each authored key and never overshoots', () => {
  const track = [0, 0.3, 4, 1, 2, 0]
  track.forEach((x, i) => expect(key(i / 5, ...track)).toBe(x))
  for (let i = 0; i <= 100; i++) expect(key(i / 100, ...track)).toBeLessThanOrEqual(4)
})
it('holds quality against isolated spikes', () => {
  const q = new Adaptive()
  expect(q.sample(0.06)).toBe(1)
  for (let i = 0; i < 100; i++) q.sample(0.04)
  expect(q.tier).toBe(0)
  for (let i = 0; i < 720; i++) q.sample(0.016)
  expect(q.tier).toBe(2)
})
