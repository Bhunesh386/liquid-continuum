import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ease, key, random, type Pose } from '../timeline'
import { batch, environment, crystal, thread } from './common'
export async function neural() {
  const scene = environment(0x02080d, 0x001528, 0.055)
  const { mesh, camera } = scene,
    rng = random(132),
    wires: T.BufferGeometry[] = [],
    nodes: T.Vector3[] = []
  function split(start: T.Vector3, direction: number, len: number, depth: number) {
    const end = start
      .clone()
      .add(new T.Vector3(Math.cos(direction) * len, Math.sin(direction) * len, (rng() - 0.5) * len))
    const mid = start
      .clone()
      .lerp(end, 0.5)
      .addScalar((rng() - 0.5) * len * 0.4)
    wires.push(thread([start, mid, end], 0.009 + depth ** 3 * 0.002, depth > 2 ? 10 : 3))
    nodes.push(end)
    if (depth)
      for (const sign of [-1, 1])
        split(end, direction + sign * (0.17 + rng() * 0.71), len * 0.67, depth - 1)
  }
  for (let i = 0; i < 9; i++) split(new T.Vector3(1.6, 0.45, 0), i * 0.7, 1 + rng() * 0.86, 4)
  const mat = crystal()
  const branches = new T.Mesh(mergeGeometries(wires), mat)
  wires.forEach((g) => g.dispose())
  mesh.add(branches)
  const dots = batch(
    mesh,
    new T.IcosahedronGeometry(0.035),
    nodes.length,
    (o, i) => {
      o.position.copy(nodes[i])
      o.scale.setScalar(i % 9 === 0 ? 2 : 1)
      return i % 4 ? 0xc4faff : 0x00a6ff
    },
    new T.MeshBasicMaterial(),
  )
  const path = new T.CatmullRomCurve3([
    new T.Vector3(-2, -4, 1),
    new T.Vector3(-0.4, -0.45, 0.3),
    new T.Vector3(2, 0.2, 0.75),
    new T.Vector3(4, 2.5, 0),
    new T.Vector3(2, 1, -0.7),
    new T.Vector3(1, -1.2, 0.2),
    new T.Vector3(3, -1.5, 2),
  ])
  mesh.add(new T.Mesh(new T.TubeGeometry(path, 112, 0.215, 18), mat))
  const signal = batch(
    mesh,
    new T.SphereGeometry(0.064, 10, 6),
    16,
    () => 0x77eeff,
    new T.MeshBasicMaterial(),
  )
  signal.frustumCulled = false
  const portal = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat)
  mesh.add(portal)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number) {
    const opening = s === 8 ? p : 0,
      ice = s === 6 ? 1 - ease(p, 0.4, 0.98) : 0
    const pull = key(opening, 0, 0.27, 0.82, 1, 1, 1)
    camera.position.set(m ? 0.85 : 0, 0, key(opening, m ? 9 : 7, 5, 3, 1.3, 0.9, 0.6) - ice * 4)
    camera.position.x += (1.6 - camera.position.x) * pull
    camera.position.y = 0.45 * pull + (m ? -0.95 : 0) * (1 - pull)
    camera.aspect = w
    camera.fov = m ? 56 : 45
    camera.updateProjectionMatrix()
    portal.position.set(1.6, 0.45, 0.14)
    portal.scale.setScalar(0.2 + ease(opening, 0.08, 0.51) * 1.18)
    branches.scale.setScalar(1 - ice * 0.48)
    dots.scale.copy(branches.scale)
    for (let i = 0; i < 16; i++) {
      const pos = path.getPointAt((i / 16 + time * 0.08) % 1)
      signal.setMatrixAt(i, new T.Matrix4().makeTranslation(...pos.toArray()))
    }
    signal.instanceMatrix.needsUpdate = true
  }
  return { ...scene, apply }
}
