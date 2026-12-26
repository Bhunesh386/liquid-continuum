import { PerspectiveCamera } from 'three'
import { it, expect } from 'vitest'
import { tracking, odometer, route } from '../../src/scenes/tracking'
it('keeps the rover moving once, with bounded camera velocity, acceleration and turn rate', () => {
  for (const mobile of [false, true]) {
    const camera = new PerspectiveCamera()
    const step = (i: number) => {
      const t = i / 1000,
        car = route(odometer(t))
      tracking(camera, mobile ? 0.462 : 1.78, mobile, car, t, 0, 0)
      return { q: camera.quaternion.clone(), eye: camera.position.clone(), car }
    }
    const poses = Array.from({ length: 1001 }, (_, i) => step(i))
    let speed = 0,
      turn = 0,
      accel = 0,
      clearance = 100
    for (let i = 1000; i > 0; i--) {
      const { q, eye, car } = poses[i],
        prev = poses[i - 1]
      clearance = Math.min(clearance, eye.distanceTo(car))
      expect(car.z).toBeLessThan(prev.car.z)
      expect(step(i).eye.distanceTo(eye)).toBe(0)
      speed = Math.max(speed, eye.distanceTo(prev.eye))
      turn = Math.max(turn, q.angleTo(prev.q))
      if (i > 1)
        accel = Math.max(
          accel,
          eye
            .clone()
            .add(poses[i - 2].eye)
            .addScaledVector(prev.eye, -2)
            .length(),
        )
    }
    expect(speed).toBeLessThan(0.18)
    expect(turn).toBeLessThan(0.03)
    expect(accel).toBeLessThan(0.005)
    expect(clearance).toBeGreaterThan(3)
  }
})
