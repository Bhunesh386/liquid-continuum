import * as T from 'three'
import { frameShot, rail } from '../render/camera'
import { travel } from '../motion'
import { mix, type Pose } from '../timeline'

// The sun, the weirs and the belfry are fixed. Bank out over the first
// viaduct, peek through its western span and settle under the oak. The
// following move keeps the lower weir in view as the camera tips over.
const courses = [false, true].map((m) => {
  const station: [number, number, number] = m ? [2.71, 0.18, 1.74] : [0, 0, 0]
  const look: [number, number, number] = m ? [3.62, 0.29, -22] : [0, 0.568, -22]
  return {
    entry: m
      ? rail([3.16, 0.32, 12], [1.8, -1.13, 7], [0.16, 0.98, 3.6], station)
      : rail(
          [6.7, 0.42, 12.85],
          [2.5, -1.29, 9.38],
          [-4.48, 1.356, 3.101],
          [-3.24, 0.7, 1.83],
          station,
        ),
    gaze: m
      ? rail([4.67, 1.34, -22], [3.82, 1.07, -22], look)
      : rail([1.74, 3.173, -22], [-1.241, 1.657, -22], [1.76, 1.13, -22], look),
    dive: rail(
      station,
      m ? [2.627, 1.27, -5] : [-0.717, 1.135, -4.22],
      [1.936, 2.141, -9.892],
      [3.293, 1.285, -13.49],
      [2.333, -0.478, -14.493],
      [1.93, -2.74, -15.126],
      [1.63, -4.5, -15.276],
    ),
    fall: rail(
      look,
      [2.24, 0.743, -19.217],
      [2.081, 0.926, -16.898],
      [1.536, -0.559, -16.361],
      [1.544, -3.45, -16.574],
      [1.519, -4.744, -16],
    ),
  }
})
export function flight(camera: T.PerspectiveCamera, pose: Pose, w: number, m: boolean) {
  const p = pose.s === 8 ? pose.p : 1,
    t = pose.s === 10 ? pose.p : 0
  const approach = travel(p, 0.308, 1, -0.229)
  const dive = travel(t, 0, 0.609, 0.187)
  const rig = courses[+m]
  const eye = t ? rig.dive(dive) : rig.entry(approach)
  const gaze = t ? rig.fall(travel(t, 0, 0.576, 0.03)) : rig.gaze(approach)
  const bank = Math.sin(approach * Math.PI) * (0.091 - 0.173 * approach)
  const fov = m ? 51 : 46
  frameShot(
    camera,
    w,
    eye,
    gaze,
    fov + 4.35 * (1 - approach) + mix(0, 5.26, dive),
    bank - 0.187 * Math.sin(dive * Math.PI),
    0,
    (m ? 0.074 : 0.145) * (1 - travel(p, 0.611, 0.801)),
  )
  return { p, t, approach, dive, landing: travel(p, 0.802, 0.998, -0.028) }
}
