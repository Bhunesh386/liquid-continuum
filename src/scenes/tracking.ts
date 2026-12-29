import chase from './chase.json'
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
// Blender location F-curves, converted to a distance rail once at load time.
const rigs = chase.map((points) => {
  // Blender's auto handles can put neighbouring samples nearly on top
  // of each other at the rear turn. Fair them before arc length inversion.
  const path = points.map(
    (p, i) =>
      p.map((v, j) =>
        i < 2 || i > points.length - 3
          ? v
          : (points[i - 2][j] +
              4 * points[i - 1][j] +
              6 * v +
              4 * points[i + 1][j] +
              points[i + 2][j]) /
            16,
      ) as [number, number, number],
  )
  return rail(...path)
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
  const sweep = 0.704 * travel(t, 0, 0.345, 0.34) + 0.296 * travel(t, 0.192, 0.671, -0.15)
  const eye = rigs[+m](sweep).add(car)
  const lock = travel(t, 0, 0.285, 0.21),
    lead = travel(t, m ? 0.633 : 0.55, 0.94)
  const focus = car.clone().add(new Vector3(0, 3.08 - lock * 1.83, (m ? -0.09 : -0.54) * lock))
  // The gimbal trails vertical wheel travel and leads into the profile.
  const load = Math.sin(Math.PI * sweep) ** 2
  const wake = odometer(t)
  eye.y += load * (0.06 * Math.sin(0.91 * wake - 0.58) + 0.024 * Math.cos(1.5 * wake))
  focus.y += load * 0.034 * Math.sin(0.91 * wake)
  focus.x += load * (m ? 0.064 : 0.32) * Math.sin(5 * sweep)
  // A diagonal, high establishing view settles onto the foot of the left wall.
  eye.x += enter * 1.96
  eye.z -= enter * 34
  eye.y += enter * 21
  focus.y += enter * 1.2 + (1 - lock) * 0.45
  focus.z += enter * 19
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
      (m ? (14 + clamp((0.46 - w) * 78, 0, 9)) * travel(t, 0, 0.205) : 2 * lock) * (1 - release) -
      9 * release,
    m ? 0.56 * bank : bank,
    m ? 0.179 * (1 - lock) : (0.265 - 0.09 * enter) * (1 - lock),
    m ? 0.14 * (1 - lock) : -0.015 * (1 - lock),
  )
}
