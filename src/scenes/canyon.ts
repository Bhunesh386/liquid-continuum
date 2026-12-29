import { wake } from './snow'
import { vehicle } from './vehicle'
import { route, odometer, tracking, macroLens } from './tracking'
import { travel as glide } from '../motion'
import { relief } from '../render/relief'
import { sky, ice, spindrift } from './weather'
import * as T from 'three'
import { random, type Pose } from '../timeline'
import { calvingFace } from './rift'
import { environment, model, release } from './common'
const height = (x: number, z: number) =>
  0.065 * Math.sin(x * 0.6 + z * 0.91) + 0.044 * Math.cos(z * 1.5 + x)
export async function canyon(signal: AbortSignal) {
  const [vehicleParts, prism, terrain, gorge, fracture, divide, ablation, fault] =
    await Promise.all([
      vehicle(signal),
      model('crystal', signal),
      relief(signal),
      model('gorge', signal),
      relief(signal, 'cleavage'),
      relief(signal, 'divide'),
      relief(signal, 'ablation'),
      relief(signal, 'fault'),
    ])
  const scene = environment(0x79b5d5, 0xd4f3ff, 0.023)
  const { mesh, camera } = scene
  const travel = { value: 0 }
  sky(mesh, terrain, false, divide)
  const wind = spindrift(mesh, terrain, travel)
  const rng = random(84)
  const { rover, track } = vehicleParts(terrain, divide)
  mesh.add(rover)
  // Place edge loops at the shoulders of each tire depression. The vertex
  // shader lowers the compacted snow only after the leading axle passes.
  const shoulders = [0, 0.55, 0.766, 0.849, 0.96, 1.22, 1.504, 1.61, 1.77, 2.82, 5.5, 9.72, 39]
  const routeX = (z: number) =>
    1.7 * (1 - Math.cos(z / 17)) +
    2.26 * Math.sin(0.186 * z) * glide(z, 1, 19) +
    5.89 * Math.tanh(0.0385 * Math.max(0, z - 8))
  const ground = new T.PlaneGeometry(1, 1, 24, 102).rotateX(-Math.PI / 2)
  const a = ground.attributes.position
  const rut = new T.BufferAttribute(new Float32Array(a.count), 1)
  const steps = 25
  for (let i = 0; i < a.count; i++) {
    const j = (i % steps) - 12
    const f = shoulders[Math.abs(j)] * Math.sign(j)
    const t = 2 * a.getZ(i)
    const z = t * 61 + 72 * t ** 3 - 17
    const x = f + routeX(z)
    const snow =
      (0.074 + rng() * 0.124) * Math.max(0, Math.abs(x) - 6) +
      0.00036 * Math.max(0, Math.abs(z + 12) - 47) ** 2
    a.setXYZ(i, x, height(x, z) + snow, z)
    rut.setX(i, f)
  }
  ground.setAttribute('apron', rut)
  function contact(x: number, z: number) {
    let l = 0,
      h = 102
    while (h > l + 1) {
      const mid = (h + l) >> 1
      if (a.getZ(mid * steps) > z) h = mid
      else l = mid
    }
    // PlaneGeometry turns its quads on the upper-right to lower-left diagonal.
    const base = l * steps
    const fy = (z - a.getZ(base)) / (a.getZ(base + steps) - a.getZ(base))
    const k = base + 12
    const across = x - a.getX(k) - (a.getX(k + steps) - a.getX(k)) * fy
    const j = shoulders.findIndex((p) => p >= Math.abs(across))
    const i = k + (across > 0 ? Math.max(0, j - 1) : -Math.max(j, 1))
    const fx = (across - rut.getX(i)) / (rut.getX(i + 1) - rut.getX(i))
    const corners = a.getY(i + 1) * fx + a.getY(i + steps) * fy
    const extra = Math.max(0, fx + fy - 1)
    return (
      corners +
      a.getY(i) * (1 - fx - fy) +
      extra * (a.getY(i) + a.getY(i + steps + 1) - a.getY(i + 1) - a.getY(i + steps))
    )
  }
  ground.computeVertexNormals()
  mesh.add(new T.Mesh(ground, ice(terrain, travel, true, fracture)))
  mesh.add(new T.Mesh(gorge, ice(terrain, travel, false, fracture, ablation)))
  const pane = calvingFace(prism, fracture, ablation, fault)
  const powder = wake(mesh, rover, terrain)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const enter = s === 3 ? 1 - glide(p, 0.39, 1, 0.28) : 0
    const t = s < 5 ? 0 : s === 5 ? p : 1

    const distance = odometer(t)
    const macro = s === 6 ? macroLens(p) : 0
    const car = route(distance)
    track(car, distance, t, enter, m, macro, contact)
    travel.value = distance
    wind.value = time
    powder(t, distance, time, m, level)
    tracking(camera, w, m, car, t, enter, macro)
    camera.updateMatrixWorld()
    pane.apply(t, macro, s === 6 ? p : 0)
  }
  return {
    ...scene,
    apply,
    fracture,
    pane,
    dispose() {
      release(pane.mesh)
      fault.dispose()
      fracture.dispose()
      divide.dispose()
      ablation.dispose()
      terrain.dispose()
      scene.dispose()
    },
  }
}
