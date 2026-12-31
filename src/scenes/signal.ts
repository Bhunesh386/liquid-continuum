import * as T from 'three'
import seeds from './signal.json'
import { drift } from '../score'
import { travel } from '../motion'
import { frameShot, rail } from '../render/camera'
import type { Pose } from '../timeline'

const entry = new T.Vector3().fromArray(seeds.entry)
const root = new T.Vector3().fromArray(seeds.root)
const closeUp = new T.Vector3().fromArray(seeds.top)
const horizontal = (2 * Math.atan(0.4) * 180) / Math.PI
const portrait = new T.Matrix4().makeRotationZ(0.381).scale(new T.Vector3(0.632, 1.11, 0.851))
portrait.setPosition(root.clone().sub(root.clone().applyMatrix4(portrait)))

// Dwell inside the filament as the ice peels back. A second, longer arc
// discovers the broad front fold and arrives at the authored projection.
const rig = [false, true].map((m) => {
  const home: [number, number, number] = m ? [1.47, -0.941, 9.17] : [0, 0, 6.75]
  const register = (p: T.Vector3) => (m ? p.clone().applyMatrix4(portrait) : p.clone())
  const start = register(entry),
    joint = register(closeUp)
  const startEye = start.clone().add(new T.Vector3(0.094, -0.087, 0.926))
  const settle = new T.Vector3(home[0], home[1], 0)
  return {
    start,
    startEye,
    settle,
    in: rail(
      startEye.toArray(),
      [start.x - 0.11, start.y + 0.092, 1.617],
      [joint.x - 0.28, joint.y + 0.467, 2.61],
      [m ? 1.812 : 1.422, 0.758, 3.61],
      [m ? 1.96 : 0.537, 0.317, 5.29],
      home,
    ),
    out: rail(
      home,
      [m ? 2.006 : 0.73, m ? -0.331 : 0.315, 5.86],
      [1.78, 0.688, 3.273],
      [1.58, 0.72, 1.24],
    ),
  }
})
export const landing = root
export function bearing(rootMesh: T.Object3D, m: boolean) {
  rootMesh.matrixAutoUpdate = false
  if (m) rootMesh.matrix.copy(portrait)
  else rootMesh.matrix.identity()
  rootMesh.matrixWorldNeedsUpdate = true
}
export function signalCamera(
  camera: T.PerspectiveCamera,
  { desktop, s, p }: Pose,
  w: number,
  m: boolean,
) {
  const thaw = s === 6 ? p : 1,
    opening = s === 8 ? p : 0
  const seek = travel(thaw, 0.291, 0.998, -0.494)
  const peel = travel(opening, 0, 0.699, 0.26)
  const { start, in: emerge, out, settle } = rig[+m]
  const eye = s === 6 ? emerge(seek) : out(peel)
  const orbit = !desktop ? 0 : drift(s, p, 7)
  eye.x += 0.584 * orbit
  eye.z -= 0.297 * orbit
  eye.y += 0.163 * orbit
  const target = start.clone().lerp(root, travel(thaw, 0.513, 0.775, 0.282))
  target.lerp(settle, travel(thaw, 0.595, 1, 0.263))
  target.x -= (m ? 0.527 : 1.094) * travel(thaw, 0.507, 0.697) * (1 - travel(thaw, 0.75, 0.978))
  target.y += 0.118 * travel(thaw, 0.356, 0.561) * (1 - travel(thaw, 0.58, 0.716))
  if (m) target.y -= 0.478 * travel(thaw, 0.639, 0.781) * (1 - travel(thaw, 0.796, 0.952))
  target.lerp(root, travel(opening, 0, 0.512, 0.408))
  target.x += 0.168 * orbit
  target.y += 0.037 * orbit
  const framing = travel(thaw, 0.568, 0.985) * (1 - travel(opening, 0, 0.44))
  const fov = m
    ? Math.max(56.1, (2 * Math.atan(0.239 / w) * 180) / Math.PI)
    : Math.max(horizontal, (2 * Math.atan(0.621 / w) * 180) / Math.PI)
  const lean =
    -0.032 * orbit +
    0.105 * (1 - seek) -
    0.131 * Math.sin(Math.PI * seek) -
    0.086 * Math.sin(Math.PI * peel)
  frameShot(camera, w, eye, target, 44 + (fov - 44) * framing - 2.5 * peel, lean)
  camera.updateMatrixWorld()
  return { thaw, opening, seek, peel }
}
