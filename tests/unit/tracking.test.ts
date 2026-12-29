import { traction, trackHalf, tireRadius } from '../../src/scenes/vehicle'
import { PerspectiveCamera, Vector3 } from 'three'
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

it('rolls the inside and outside tires along their own trajectories without drift on reversal', () => {
  for (const x of [-trackHalf, trackHalf]) {
    let d0 = 0,
      travelled = 0
    const prev = new Vector3()
    for (let i = 0; i <= 1000; i++) {
      const d = odometer(i / 1000)
      const heading = traction(d, x).heading
      const p = route(d)
      p.x += x * Math.cos(heading)
      p.z -= x * Math.sin(heading)
      if (i > 0) travelled += prev.distanceTo(p)
      prev.copy(p)
      d0 = d
    }
    expect(-traction(d0, x).roll * tireRadius).toBeCloseTo(travelled, 3)
    expect(traction(0, x).roll).toBeCloseTo(0)
    expect(Math.abs(traction(d0, x).steer)).toBeLessThan(0.04)
  }
})
