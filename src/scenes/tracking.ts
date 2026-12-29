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
export const odometer = (t: number) => 45.6 * (t < 0.5 ? ramp(t) / 0.86 : 1 - ramp(1 - t) / 0.86)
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
// Integrate a smooth acceleration, coasting and braking envelope. Carry
// a second slower translation through the rear angle, without a held pose.
function carriage(t: number, duration: number, rise: number, fall: number) {
  const area = duration - 0.5 * (rise + fall)
  if (t < rise) {
    const u = t / rise
    return (rise * u ** 3 * (1 - 0.5 * u)) / area
  }
  if (t < duration - fall) return (t - 0.5 * rise) / area
  const u = clamp((duration - t) / fall)
  return 1 - (fall * u ** 3 * (1 - 0.5 * u)) / area
}
// Arc across the wake, let the car pass, then pick up the right wall.
const exit = rail(
  [8.29, 1.34, -25.92],
  [7.365, 1.51, -28.54],
  [5.76, 1.99, -30.86],
  [5.47, 2.4, -32.28],
)
// Move almost along the face normal before looking into the fork.
export function macroLens(p: number) {
  return 0.816 * travel(p, 0, 0.328, 0.32) + 0.184 * travel(p, 0.116, 0.624, 0.164)
}

export function tracking(
  camera: PerspectiveCamera,
  w: number,
  m: boolean,
  car: Vector3,
  t: number,
  enter: number,
  macro: number,
) {
  const release = travel(t, 0.514, 0.814, -0.126)
  const sweep =
    0.722 * carriage(t, m ? 0.272 : 0.222, m ? 0.078 : 0.068, m ? 0.088 : 0.067) +
    0.051 * travel(t, 0.136, 0.415) +
    0.227 * travel(t, 0.276, m ? 0.69 : 0.648, 0.06)
  const eye = rigs[+m](sweep).add(car)
  const lock = travel(t, 0, 0.285, 0.21),
    lead = travel(t, m ? 0.658 : 0.664, 0.95)
  const focus = car.clone().add(new Vector3(0, 3.08 - lock * 1.83, (m ? -0.09 : -0.54) * lock))
  // The gimbal trails vertical wheel travel and leads into the profile.
  const load = Math.sin(Math.PI * sweep) ** 2
  const wake = odometer(t)
  eye.y += load * (0.06 * Math.sin(0.91 * wake - 0.58) + 0.024 * Math.cos(1.5 * wake))
  focus.y += load * 0.034 * Math.sin(0.91 * wake)
  focus.x += load * (m ? 0.064 : 0.32) * Math.sin(5 * sweep)
  // A diagonal, high establishing view settles onto the foot of the left wall.
  eye.x += enter * 1.96 - travel(t, 0.453, 0.609) * (m ? 0.84 : 0.415)
  eye.z -= enter * 34
  eye.y += enter * 21
  focus.y += enter * 1.2 + (1 - lock) * 0.45
  focus.z += enter * 19
  eye.lerp(exit(travel(t, 0.532, 1, -0.039)), release)
  focus.lerp(new Vector3(5.6, 1.61, -34.9), lead)
  eye.addScaledVector(new Vector3(-0.358, 0.052, -2.016), macro)
  eye.y += 0.26 * Math.sin(Math.PI * macro)
  eye.x -= 0.14 * Math.sin(Math.PI * macro)
  const bank =
    -0.118 * enter +
    0.054 * Math.sin(sweep * Math.PI * 2) -
    0.059 * Math.sin(lead * Math.PI) -
    0.112 * macro
  frameShot(
    camera,
    w,
    eye,
    focus,
    (m ? 56 : 45) +
      (m
        ? 11.6 * travel(t, 0.043, 0.168) * (1 - travel(t, 0.23, 0.352)) +
          10.2 * travel(t, 0.432, 0.606) * (1 - travel(t, 0.649, 0.787))
        : 0) +
      (m ? (20 + clamp((0.46 - w) * 78, 0, 9)) * travel(t, 0, 0.205) : 2 * lock) *
        (1 - travel(t, 0.778, 0.984)) -
      2.3 * travel(t, 0.766, 1) -
      macro * (m ? 8.2 : 10.5 + Math.max(0, 1 - 1.87 / w) * 34),
    m ? 0.56 * bank : bank,
    m
      ? 0.179 * (1 - lock) - 0.101 * travel(t, 0.822, 0.975) * (1 - macro)
      : (0.265 - 0.09 * enter) * (1 - lock) +
          0.127 * travel(t, 0.094, 0.265) * (1 - travel(t, 0.409, 0.582)) +
          0.09 * Math.sin(lead * Math.PI),
    m ? 0.14 * (1 - lock) : -0.015 * (1 - lock),
  )
}
