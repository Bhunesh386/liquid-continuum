import { closingCurve } from '../render/optics'
import { travel } from '../motion'
import * as T from 'three'
import { crystal } from './common'
import { ridge, rows } from './ridge'
import { ease, mix, type Pose } from '../timeline'
export async function signature() {
  const mesh = new T.Group(),
    mat = crystal()
  const ridges = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(new T.BufferGeometry(), mat)
  ridges.frustumCulled = false
  const axis = new T.Vector3(),
    side = new T.Vector3(),
    tangent = new T.Vector3(),
    normal = new T.Vector3()
  function surface(steps: number, sides: number) {
    const count = rows * (steps + 1) * (sides + 1)
    if (ridges.geometry.attributes.position?.count === count) return ridges.geometry
    ridges.geometry.dispose()
    const g = (ridges.geometry = new T.BufferGeometry())
    for (const name of ['position', 'normal']) {
      g.setAttribute(
        name,
        new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
      )
    }
    const uv = new T.BufferAttribute(new Float32Array(count * 2), 2)
    const indices = []
    for (let i = 0; i < rows; i++)
      for (let j = 0; j <= steps; j++)
        for (let k = 0; k <= sides; k++) {
          const a = (i * (steps + 1) + j) * (sides + 1) + k,
            b = a + sides + 1
          uv.setXY(a, j / steps, k / sides)
          if (j < steps && k < sides) indices.push(a, b, a + 1, b, b + 1, a + 1)
        }
    g.setAttribute('uv', uv)
    g.setIndex(indices)
    return g
  }
  mesh.add(ridges)
  let last = ''
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const split = s < 14 ? 0 : s === 14 ? p : 1
    const growth = s === 12 ? ease(p, 0.36, 0.87) : 1
    const twist = s === 16 ? travel(p, 0.116, 0.678) : 0
    mat.uniforms.night.value = 0.29 + 0.71 * twist
    mat.uniforms.fade.value =
      s === 12
        ? ease(p, 0.33, 0.66)
        : s === 14
          ? 1 - ease(p, 0.69, 0.94)
          : s === 15
            ? 0
            : s === 16
              ? ease(p, 0.01, 0.2) * (1 - ease(p, 0.56, 0.79))
              : 1
    ridges.visible = mat.uniforms.fade.value > 0
    if (!ridges.visible) return
    mat.uniforms.phase.value = time * 0.57 + 8 * (growth + split + twist)
    const id = [split, growth, w, m, level, twist].join()
    if (last === id) return
    last = id
    const steps = level ? 62 : 33,
      sides = level ? 13 : 8
    const g = surface(steps, sides)
    const { position, normal: n } = g.attributes
    const cross = Array.from({ length: sides + 1 }, (_, k) => [
      Math.cos((2 * Math.PI * k) / sides),
      Math.sin((2 * Math.PI * k) / sides),
    ])
    let count = 0
    const loop = closingCurve(w, m)
    const centers = Array.from({ length: steps + 1 }, (_, j) =>
      loop.getPointAt((j / steps) * (0.44 + 0.56 * travel(twist, 0.47, 1))),
    )
    const size = m ? Math.min(0.369, w) : Math.min(0.87, w * 0.53)
    const settled = ease(split, 0.08, 0.555)
    for (let i = 0; i < rows; i++) {
      const keep = i >= 5 && i <= 11
      if (!keep && settled === 1) continue
      const pts = []
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          at = ridge(i, t, w, m, growth)
        const lag = 0.037 * Math.sin(i * 0.91)
        const unravel = travel(split, 0.06 + (1 - t) * 0.27 + lag, 0.474 + (1 - t) * 0.16 + lag)
        const xx = (t * (m ? 1.8 : 1.25) - 0.92) * w
        const yy = (i - 8) * 0.196 - 0.102
        const tension = Math.sin(Math.PI * unravel)
        const wave =
          Math.sin(t * 8 + i * 0.35 - split * 7) * 0.186 * (1 - settled) +
          tension * 0.046 * Math.sin(16 * t - 12 * split + i * 0.31)
        const end = centers[j]
        const foldDelay = (1 - t) * 0.17 + (i - 5) * 0.016
        const fold = !keep ? 0 : travel(twist, foldDelay, 0.8 + foldDelay * 0.73, 0.12)
        const bow = 4 * fold * (1 - fold)
        const wind = t * 8.8 + i * 0.51 - twist * 6.4
        pts.push(
          new T.Vector3(
            mix(mix(at.x, xx, unravel), end.x, fold) + bow * 0.143 * w * Math.cos(wind),
            mix(mix(at.y, yy + wave, unravel), end.y, fold) + bow * 0.284 * Math.sin(wind),
            mix(at.z, end.z, fold) +
              bow * 0.2 * Math.cos(wind) +
              0.091 * Math.sin(Math.PI * unravel),
          ),
        )
      }
      const radius = mix(size * 0.043 * (2 - growth), keep ? 0.008 : 0, settled) + twist * 0.017
      if (radius < 0.0005) continue
      // Keep the same cross section at a given material coordinate as
      // the ridge unravels. Reuse one indexed surface for all active strands.
      for (let j = 0; j <= steps; j++) {
        const t = j / steps
        tangent.subVectors(pts[Math.min(j + 1, steps)], pts[Math.max(0, j - 1)]).normalize()
        axis.set(-tangent.y, tangent.x, 0).normalize()
        side.crossVectors(axis, tangent)
        const r =
          radius *
          Math.sqrt(Math.min(1, t * 38, (1 - t) * 38)) *
          (0.93 + 0.12 * Math.sin(t * 12 + i))
        for (const [x, y] of cross) {
          normal.copy(axis).multiplyScalar(x).addScaledVector(side, y)
          n.setXYZ(count, normal.x, normal.y, normal.z)
          position.setXYZ(
            count++,
            pts[j].x + r * normal.x,
            pts[j].y + r * normal.y,
            pts[j].z + r * normal.z,
          )
        }
      }
    }
    position.needsUpdate = n.needsUpdate = true
    g.setDrawRange(0, (count / ((steps + 1) * (sides + 1))) * steps * sides * 6)
  }
  return {
    mesh,
    apply,
    dispose() {
      ridges.geometry.dispose()
      mat.dispose()
    },
  }
}
