import { closingCurve } from '../render/optics'
import { travel } from '../motion'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { crystal } from './common'
import { ridge, rows } from './ridge'
import { ease, mix, type Pose } from '../timeline'
export async function signature() {
  const mesh = new T.Group(),
    mat = crystal()
  const ridges = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(new T.BufferGeometry(), mat)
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
    const curves = []
    const loop = closingCurve(w, m)
    const size = m ? Math.min(0.369, w) : Math.min(0.87, w * 0.53)
    const settled = ease(split, 0.08, 0.555)
    for (let i = 0; i < rows; i++) {
      const keep = i >= 5 && i <= 11
      if (!keep && settled === 1) continue
      const pts = []
      for (let j = 0; j <= 50; j++) {
        const t = j / 50,
          at = ridge(i, t, w, m, growth)
        const lag = 0.037 * Math.sin(i * 0.91)
        const unravel = travel(split, 0.06 + (1 - t) * 0.27 + lag, 0.474 + (1 - t) * 0.16 + lag)
        const xx = (t * (m ? 1.8 : 1.25) - 0.92) * w
        const yy = (i - 8) * 0.196 - 0.102
        const wave = Math.sin(t * 8 + i * 0.35 - split * 7) * 0.186 * (1 - settled)
        const end = loop.getPointAt(t * (0.44 + 0.56 * travel(twist, 0.47, 1)))
        const fold = travel(twist, 0.025 * (i - 5), 0.91 + (i - 5) * 0.015, 0.12)
        const bow = 4 * fold * (1 - fold)
        const wind = t * 6.283 + i * 0.28 - twist * 4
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
      const curve = new T.CatmullRomCurve3(pts)
      const g = new T.TubeGeometry(curve, level ? 62 : 33, radius, level ? 13 : 8)
      const attr = g.attributes.position
      for (let k = 0; k < attr.count; k++) {
        const t = g.attributes.uv.getX(k),
          tip = Math.min(t, 1 - t)
        const taper = Math.sqrt(Math.min(1, tip * 38)) * (0.93 + 0.12 * Math.sin(t * 12 + i))
        const v = new T.Vector3().fromBufferAttribute(attr, k).lerp(curve.getPointAt(t), 1 - taper)
        attr.setXYZ(k, v.x, v.y, v.z)
      }
      curves.push(g)
    }
    ridges.geometry.dispose()
    ridges.geometry = mergeGeometries(curves)
    curves.forEach((g) => g.dispose())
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
