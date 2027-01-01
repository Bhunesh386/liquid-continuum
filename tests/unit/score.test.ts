import { expect, it } from 'vitest'
import { directed, drift } from '../../src/score'
import { locate, pixel, stops } from '../../src/timeline'
import { Presentation } from '../../src/motion'
import { Adaptive } from '../../src/quality'

it('keeps the desktop track length and gives each major change a continuous reversible clock', () => {
  const a = stops(720, false)
  expect(a.at(-1)).toBeCloseTo(19800)
  for (const s of [1, 3, 5, 6, 8, 10, 12, 14]) {
    expect(a[s + 1] - a[s]).toBeGreaterThan(120 * 8)
    const frames = Array.from({ length: 81 }, (_, i) => directed({ s, p: i / 80 }, true).p)
    expect(frames[0]).toBe(0)
    expect(frames[80]).toBe(1)
    for (let i = 79; i >= 0; i--) {
      expect(frames[i + 1]).toBeGreaterThan(frames[i])
      expect(directed(locate(pixel({ s, p: i / 80 }, a), a), true).p).toBeCloseTo(frames[i], 9)
    }
  }
})

it('carries subject motion through the reading intervals without jumps', () => {
  const frame = (s: number, p: number) => directed({ s, p }, true)
  expect(frame(0, 0.5).orbit).toBeGreaterThan(0)
  expect(frame(0, 1).orbit).toBe(frame(1, 0).orbit)
  expect(frame(4, 0.5).drive).toBeGreaterThan(0)
  expect(frame(4, 1).drive).toBeCloseTo(frame(5, 0).drive)
  for (const a of [2, 7, 9, 13, 15]) {
    expect(drift(a - 1, 1, a)).toBeCloseTo(drift(a, 0, a))
    expect(drift(a, 0.5, a)).toBeGreaterThan(0)
    expect(drift(a, 1, a)).toBeCloseTo(drift(a + 1, 0, a))
  }
})

it('settles after a reversal across refresh rates and retains detail at 30 Hz', () => {
  const quality = new Adaptive()
  for (let i = 0; i < 360; i++) expect(quality.sample(1 / 30, true)).toBe(1)
  for (const hz of [30, 60, 120]) {
    const camera = new Presentation()
    for (let i = 0; i < hz / 10; i++) camera.follow(240, 1 / hz, 26)
    const start = camera.y
    for (let i = 0; i < hz * 0.4; i++) {
      const prior = camera.y
      expect(camera.follow(60, 1 / hz, 26)).toBeLessThanOrEqual(prior)
    }
    expect(start).toBeGreaterThan(160)
    expect(camera.y).toBe(60)
  }
})
