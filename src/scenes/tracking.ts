import { Vector3, type PerspectiveCamera } from 'three'
import { rail, frameShot } from '../render/camera'
import { travel } from '../motion'
import { clamp } from '../timeline'

export const route = (d: number) => new Vector3(1.7 * (1 - Math.cos(d / 17)), 0, -d)
// Integral of a smooth acceleration ramp, with a constant-speed middle.
function ramp(t: number) {
  const u = clamp(t / 0.14)
  return 0.14 * u ** 3 * (1 - u * 0.5) + Math.max(0, t - 0.14)
}
export const odometer = (t: number) => 39 * (t < 0.5 ? ramp(t) / 0.86 : 1 - ramp(1 - t) / 0.86)
const rigs = [false, true].map((m) => {
  const r = m ? 13.4 : 16.5
  return rail(
    [Math.sin(2.75) * r, 2.76, Math.cos(2.75) * r],
    [m ? 8.04 : 7.45, 3.04, -7.5],
    [m ? 9.21 : 7.94, 2.75, 0.3],
    [5.8, 1.92, m ? 8.6 : 5.7],
    [2.3, 1.34, m ? 9.97 : 6.6],
    [-3.7, 1.02, m ? 9.16 : 5.9],
    [m ? -9.36 : -6.8, 1.31, 2.4],
    [m ? -9.78 : -6.9, 1.35, -0.28],
  )
})
// Arc across the wake, let the car pass, then pick up the right wall.
const exit = rail([-5.9, 1.5, -23.2], [-4.2, 2.12, -26.4], [0.22, 2.86, -29.2], [4.2, 2.75, -31.03])
export function tracking(
  camera: PerspectiveCamera,
  w: number,
  m: boolean,
  car: Vector3,
  t: number,
  enter: number,
  macro: number,
) {
  const release = travel(t, 0.63, 0.995, -0.12)
  const sweep = 0.61 * travel(t, 0, 0.365, 0.26) + 0.39 * travel(t, 0.18, 0.72, -0.08)
  const eye = rigs[+m](sweep).add(car)
  const lock = travel(t, 0, 0.285, 0.21),
    lead = travel(t, 0.55, 0.94)
  const focus = car.clone().add(new Vector3(0, 3.08 - lock * 1.83, (m ? -0.09 : -0.54) * lock))
  eye.x -= enter * (m ? 6 : 9)
  eye.z += enter * (14 + Math.cos(2.75) * 9)
  eye.y += enter * 23
  focus.y += enter * 2
  focus.z += enter * 3
  eye.lerp(exit(travel(t, 0.61, 1, -0.22)), release)
  focus.lerp(new Vector3(6.4, 2.6, -32), lead)
  eye.addScaledVector(new Vector3(0.86, -0.11, -0.41), macro)
  const bank =
    -0.118 * enter + 0.054 * Math.sin(sweep * Math.PI * 2) - 0.059 * Math.sin(lead * Math.PI)
  frameShot(
    camera,
    w,
    eye,
    focus,
    (m ? 56 : 45) +
      (m ? (11 + clamp((0.46 - w) * 58, 0, 6)) * travel(t, 0, 0.205) : 2 * lock) * (1 - release) -
      9 * release,
    m ? 0.56 * bank : bank,
    m ? 0 : 0.238 * (1 - lock),
    m ? 0.176 * (1 - lock) : 0,
  )
}
