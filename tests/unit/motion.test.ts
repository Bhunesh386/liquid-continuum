import { it, expect } from 'vitest'
import { Presentation, travel } from '../../src/motion'
import { rail, frameShot } from '../../src/render/camera'
import { PerspectiveCamera, Vector3 } from 'three'

it('settles after an interrupted flick without frame dependence or recoil', () => {
  const spring = new Presentation()
  const first = spring.follow(600, 0.05)
  spring.reset(0)
  for (let i = 0; i < 6; i++) spring.follow(600, 1 / 120)
  expect(spring.y).toBeCloseTo(first, 9)
  expect(spring.follow(0, 0.01)).toBeLessThan(first)
  for (let i = 0; i < 16; i++) spring.follow(0, 1 / 60)
  expect(spring.y).toBe(0)
  expect(spring.velocity).toBe(0)
})
it('passes controls at constant arc speed, with bounded turns and reversible roll', () => {
  const path = rail([0, 3, 10], [1, 2, 7], [5, 2, 4], [7, 3, 0]),
    camera = new PerspectiveCamera(),
    target = new Vector3()
  const positions = Array.from({ length: 501 }, (_, i) => path(i / 500))
  const speeds = positions.slice(1).map((v, i) => v.distanceTo(positions[i]))
  expect(Math.max(...speeds) / Math.min(...speeds)).toBeLessThan(1.01)
  for (const w of [0.46, 1.8]) {
    const sample = (p: number) => {
      const u = travel(p, 0, 1, 0.2)
      frameShot(camera, w, path(u), target, 45 + 3 * u, 0.08 * Math.sin(u * Math.PI))
      return camera.quaternion.clone()
    }
    const q = positions.map((_, i) => sample(i / 500))
    for (let i = 500; i > 0; i--) {
      expect(sample(i / 500).angleTo(q[i])).toBeLessThan(1e-6)
      expect(q[i].angleTo(q[i - 1])).toBeLessThan(0.02)
    }
  }
})
it('keeps the closing spline inside its arc table through the last millimetres', () => {
  let max = 0
  for (let i = 0; i <= 10000; i++) {
    const twist = travel(0.65 + i / 300000, 0.116, 0.678)
    max = Math.max(max, 0.44 + 0.56 * travel(twist, 0.47, 1))
  }
  expect(max).toBe(1)
})
