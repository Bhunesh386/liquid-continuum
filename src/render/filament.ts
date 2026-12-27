import * as T from 'three'
import { travel } from '../motion'

// The two finer turns unwind around the same centre as the Earth. Their
// inclinations change independently as the eye passes through the opening.
export function filament(material: T.ShaderMaterial, high: boolean) {
  const rows = 112,
    sides = 16
  const g = new T.PlaneGeometry(1, 1, rows, sides)
  const { position, normal } = g.attributes
  const back = new T.BufferAttribute(new Float32Array(position.count * 4), 4)
  const radius = new T.BufferAttribute(new Float32Array(position.count), 1)
  g.setAttribute('farWall', back)
  g.setAttribute('radius', radius)
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  const c = new T.Vector3(),
    t = new T.Vector3(),
    v = new T.Vector3(),
    a = new T.Vector3()
  const normalAt = new T.Vector3()
  const circle = Array.from({ length: sides + 1 }, (_, i) => [
    Math.cos((i * 2 * Math.PI) / sides),
    -Math.sin((i * 2 * Math.PI) / sides),
  ])
  function apply(o: number, w: number, m: boolean, disc: T.Vector3) {
    const birth = travel(o, high ? 0.105 : 0.15, high ? 0.27 : 0.37)
    const flight = travel(o, high ? 0.345 : 0.42, high ? 0.65 : 0.72)
    const life = birth * (1 - travel(flight, 0.48, 1))
    mesh.visible = life > 0.002
    if (!mesh.visible) return
    const turn = travel(o, 0.115, 0.67)
    const roll = high ? 0.35 - 1.29 * birth + turn * 0.97 : 0.39 - 1.29 * turn
    const cos = Math.cos(roll),
      sin = Math.sin(roll)
    const unit = m ? w : 1
    const r = unit * ((high ? 1.04 : 1.28) + flight * 1.74)
    const h = r * (0.31 + 0.105 * Math.cos(o * 9 + (high ? 0 : 2.9)))
    const cx = disc.x * 2 - w,
      cy = disc.y * 2 - 1
    for (let i = 0; i <= rows; i++) {
      const k = i / rows,
        angle = 2 * Math.PI * k
      const u = Math.cos(angle),
        s = Math.sin(angle)
      const sweep = Math.sin(angle * 2 - 5 * turn)
      const weight = unit * life * (0.026 + 0.012 * sweep + 0.009 * Math.sin(angle + turn))
      c.set(cx + r * cos * u - h * sin * s, cy + r * sin * u + h * cos * s, -s * 0.66 * unit)
      t.set(-r * cos * s - h * sin * u, -r * sin * s + h * cos * u, -u * 0.66 * unit).normalize()
      a.set(-t.y, t.x, 0).normalize()
      v.crossVectors(a, t)
      for (let j = 0; j <= sides; j++) {
        const index = j * (rows + 1) + i
        const [x, y] = circle[j]
        const twist = 0.48 * sweep,
          dz = y + twist * x
        position.setXYZ(
          index,
          c.x + weight * (a.x * x + v.x * dz),
          c.y + weight * (a.y * x + v.y * dz),
          c.z + weight * v.z * dz,
        )
        radius.setX(index, weight)
        normalAt
          .copy(a)
          .multiplyScalar(x - y * twist)
          .addScaledVector(v, y)
          .normalize()
        normal.setXYZ(index, normalAt.x, normalAt.y, normalAt.z)
        normalAt
          .copy(a)
          .multiplyScalar(x + y * twist)
          .addScaledVector(v, -y)
          .normalize()
        back.setXYZW(index, normalAt.x, normalAt.y, normalAt.z, 2 * weight * Math.abs(y))
      }
    }
    for (const attribute of [position, normal, radius, back]) attribute.needsUpdate = true
  }
  return { mesh, apply }
}
