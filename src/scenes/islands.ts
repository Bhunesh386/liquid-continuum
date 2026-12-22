import * as T from 'three'
import { ease, key, random, type Pose } from '../timeline'
import { environment, model, batch, thread, crystal } from './common'
export async function islands(signal: AbortSignal) {
  const tower = await model('tower', signal)
  const scene = environment(0x70b4df, 0xfff6df, 0.024),
    { mesh, camera } = scene
  const rng = random(321)
  const centers = [
    [-4, 1, 0, 3.5],
    [4, -1, 3, 3],
    [0.5, 0, -6, 2.3],
    [7, 3, -13, 3],
    [-6, 1, -21, 5],
    [1, 3, -36, 6],
    [-12, -4, 4, 6],
  ]
  batch(mesh, new T.DodecahedronGeometry(1, 0), centers.length * 25, (o, i) => {
    const [x, y, z, r] = centers[Math.floor(i / 25)],
      a = i * 2.4
    const rad = i % 25 ? r * rng() * 0.82 : 0
    o.position.set(x + Math.cos(a) * rad, y - 0.55, z + Math.sin(a) * rad)
    const s = i % 25 ? r * (0.18 + rng() * 0.17) : r
    o.scale.set(s, s * rng() * 1.8 + 0.4, s)
    o.position.y -= o.scale.y * 0.85
    return [0x564c36, 0x807457, 0x444d3b][i % 3]
  })
  batch(mesh, new T.DodecahedronGeometry(1, 1), centers.length, (o, i) => {
    const [x, y, z, r] = centers[i]
    o.position.set(x, y - 0.32, z)
    o.scale.set(r, 0.55, r)
    return 0x7d9e34
  })
  batch(
    mesh,
    tower,
    53,
    (o, i) => {
      const [x, y, z, r] = centers[i % 7],
        a = i * 0.31
      const h = i % 7 === 0 ? 0.88 : 0.5
      o.position.set(x + Math.sin(a) * r * 0.5, y, z + Math.cos(a) * r * 0.38)
      o.scale.setScalar(h * (0.5 + rng() * 0.88))
      return 0xffffff
    },
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  )
  batch(mesh, new T.ConeGeometry(1, 1, 5), 520, (o, i) => {
    const [x, y, z, r] = centers[i % 7],
      a = i * 3.377,
      b = r * (0.55 + rng() * 0.43)
    o.position.set(x + Math.sin(a) * b, y + 0.19, z + Math.cos(a) * b)
    o.scale.setScalar(0.1 + rng() * 0.14)
    o.scale.y *= 3 + rng() * 3
    return [0x417320, 0x204e30, 0x778a1a, 0xaab83e][i % 4]
  })
  batch(
    mesh,
    new T.IcosahedronGeometry(1, 0),
    105,
    (o, i) => {
      o.position.set(
        (rng() - 0.5) * 82,
        i < 85 ? -9 + rng() * 3 : 5 + rng() * 6,
        i < 85 ? 10 - rng() * 65 : -35 - rng() * 20,
      )
      o.scale.setScalar(2 + rng() * 4)
      o.scale.y *= 0.6
      return 0xf7ffff
    },
    new T.MeshLambertMaterial(),
  )
  const falls = batch(
    mesh,
    new T.CylinderGeometry(0.067, 0.13, 14, 6),
    105,
    (o, i) => {
      const [x, y, z, r] = centers[Math.floor(i / 15)]
      o.position.set(x + ((i % 15) - 7) * 0.062, y - 6.95, z + r * 0.945 + 0.12 * rng())
      o.rotation.x = -0.04
      return i % 4 ? 0xbfefff : 0xf8ffff
    },
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.72 }),
  )
  const drops = batch(
    mesh,
    new T.IcosahedronGeometry(0.045),
    360,
    () => 0xeaffff,
    new T.MeshBasicMaterial(),
  )
  drops.frustumCulled = false
  const stream = new T.Mesh(
    thread(
      [
        new T.Vector3(2, -2, 9),
        new T.Vector3(5, 0.6, 3),
        new T.Vector3(-2, 0, 2),
        new T.Vector3(-0.7, 2, -2),
        new T.Vector3(4, 1, -8),
        new T.Vector3(8, 3, -13),
      ],
      0.12,
      130,
    ),
    crystal(),
  )
  mesh.add(stream)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const t = s === 10 ? p : 0,
      arrival = s === 8 ? 1 - ease(p, 0.55, 1) : 0
    const zoom = ease(t, 0, 0.68)
    camera.aspect = w
    camera.fov = m ? 54 : 45
    camera.position.set(
      key(t, 0, -1.6, -3.55, -4, -4, -4),
      key(t, 2.9, 2.1, 0.2, -1, -2, -3) + arrival * 2,
      key(t, m ? 18 : 13, 8, 5, 4.1, 4, 3.93) + arrival * 12,
    )
    camera.lookAt(-4 * zoom, 1.4 - zoom * 2.7 + arrival, zoom * 3)
    camera.updateProjectionMatrix()
    drops.count = m ? 100 : level ? 300 : 160
    for (let i = 0; i < drops.count; i++) {
      const x = Math.sin(i * 98) * 0.61,
        y = 1 - ((i * 0.731 + time * 2.3) % 9)
      drops.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(-4 + x, y, 3.83 + Math.sin(i * 0.32) * 0.3),
      )
    }
    drops.instanceMatrix.needsUpdate = true
    falls.position.y = 0.015 * Math.sin(time * 6)
  }
  return { ...scene, apply }
}
