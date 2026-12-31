import * as T from 'three'
import { frameShot, rail } from '../render/camera'
import { drift } from '../score'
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
      [0.461, 1.631, -9.892],
      [-0.131, 1.322, -13.11],
      [-0.213, 0.417, -14.293],
      [0.143, -1.368, -14.86],
      [0.621, -3.611, -15.018],
    ),
    fall: rail(look, [1.213, 1.079, -20.37], [2.021, 1.16, -18.095], [1.578, 0.877, -16.746]),
  }
})
const ahead = new T.Vector3()
export function flight(camera: T.PerspectiveCamera, pose: Pose, w: number, m: boolean) {
  const p = pose.s === 8 ? pose.p : 1,
    t = pose.s === 10 ? pose.p : 0
  const approach = travel(p, 0.308, 1, -0.229)
  const dive = travel(t, 0, 0.611, 0.146)
  const rig = courses[+m]
  const eye = t ? rig.dive(dive) : rig.entry(approach)
  const gaze = t ? rig.fall(travel(t, 0, 0.414, 0.06)) : rig.gaze(approach)
  if (t > 0) {
    // Track a point ahead in the current rather than aiming back at
    // the ledge once the eye has dipped below the waterline.
    const tip = travel(t, 0.239, 0.443, 0.036)
    const yaw = 0.093 + 1.074 * tip - 0.416 * travel(t, 0.417, 0.565)
    const down = 0.043 + 0.61 * tip + 0.281 * travel(t, 0.4, 0.547)
    gaze.lerp(
      ahead.set(Math.sin(yaw), -Math.tan(down), -Math.cos(yaw)).multiplyScalar(3).add(eye),
      travel(t, 0.196, 0.393),
    )
  }
  // Track past the foreground oak while holding the mill in the distance.
  const glide = !pose.desktop ? 0 : drift(pose.s, pose.p, 9)
  eye.x += 0.41 * glide
  eye.y += 0.145 * glide
  eye.z -= 0.842 * glide
  gaze.x += 0.846 * glide
  gaze.y += 0.268 * glide
  const bank = 0.021 * glide + Math.sin(approach * Math.PI) * (0.091 - 0.173 * approach)
  const fov = m ? 51 : 46
  frameShot(
    camera,
    w,
    eye,
    gaze,
    fov + 4.35 * (1 - approach) + mix(0, 5.26, dive),
    bank - 0.104 * Math.sin(dive * Math.PI) + 0.321 * travel(t, 0.264, 0.421),
    0,
    (m ? 0.074 : 0.145) * (1 - travel(p, 0.611, 0.801)),
  )
  return { p, t, approach, dive, landing: travel(p, 0.802, 0.998, -0.028) }
}
