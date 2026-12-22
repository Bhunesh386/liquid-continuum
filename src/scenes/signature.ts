import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { crystal, thread } from './common'
import { ease, key, mix, type Pose } from '../timeline'
export async function signature() {
  const mesh = new T.Group(),
    mat = crystal()
  const ridges = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(new T.BufferGeometry(), mat)
  mesh.add(ridges)
  let last = ''
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const split = s < 14 ? 0 : s === 14 ? key(p, 0, 0.05, 0.45, 0.92, 1, 1) : 1
    const assemble = s === 12 ? ease(p, 0.46, 0.84) : 1
    const twist = s === 16 ? ease(p, 0.1, 0.65) : 0
    const id = [w, m, split, assemble, twist, level].join()
    mat.opacity = assemble
    ridges.rotation.z = (1 - split) * 0.003 * Math.sin(time * 0.5)
    if (id === last) return
    last = id
    const all = []
    for (let i = 0; i < 16; i++) {
      const pts = []
      for (let j = 0; j <= 38; j++) {
        const t = j / 38,
          r = 0.086 + i * 0.052
        const a = t * Math.PI * 1.89 - 0.39 * Math.PI + 1.7 * (1 - r)
        const x = 0.8 * r * Math.cos(a),
          y = r * Math.sin(a)
        const u = x + 0.21 * y - 0.09 * Math.exp(-5 * r) * Math.sin(6 * a),
          v = y + 0.09 * Math.sin(a * 2)
        const k = i % 7
        const xx = mix(u * (m ? 0.48 : 0.9) - w * (m ? 0 : 0.51), (t * 1.03 - 0.95) * w, split)
        const yy = mix(
          v * (m ? 0.44 : 0.89) + (m ? 0.4 : 0),
          0.52 - k * 0.185 + Math.sin(t * 7) * twist * 0.3,
          split,
        )
        pts.push(
          new T.Vector3(
            mix(xx, (t - 0.5) * w * 1.52, twist),
            yy * assemble,
            0.07 * Math.cos(a + i),
          ),
        )
      }
      const thickness = mix(level ? 0.016 : 0.013, i < 7 ? 0.003 : 0.0001, split) + 0.012 * twist
      if (thickness > 0.001) all.push(thread(pts, thickness, level ? 60 : 32))
    }
    ridges.geometry.dispose()
    ridges.geometry = mergeGeometries(all)
    all.forEach((g) => g.dispose())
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
