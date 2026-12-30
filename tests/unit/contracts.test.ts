import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { kick } from '../../src/labs/gravity'
import { landscape } from '../../src/labs/optical'
import { shuffle } from '../../src/labs/catalog'
import { random } from '../../src/timeline'
import { copyEmail } from '../../src/ui/end'
import { Session } from '../../src/ui/session'
import { release } from '../../src/scenes/common'
import { BoxGeometry, Mesh, MeshBasicMaterial, Group } from 'three'
it('cancels closing or stale dialog imports before attaching resources', () => {
  const session = new Session(),
    previous = session.begin()
  expect(previous()).toBe(true)
  const next = session.begin()
  expect(previous()).toBe(false)
  session.cancel()
  expect(next()).toBe(false)
})
it('disposes a scene’s shared geometry and material exactly once', () => {
  const root = new Group(),
    geometry = new BoxGeometry(),
    mat = new MeshBasicMaterial()
  root.add(new Mesh(geometry, mat), new Mesh(geometry, mat))
  let count = 0
  geometry.addEventListener('dispose', () => count++)
  mat.addEventListener('dispose', () => count++)
  release(root)
  expect(count).toBe(2)
})
it('repeats terrain and seeded streams but shuffles each exhibit once', () => {
  const a = random(7),
    b = random(7)
  for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  const grid = landscape(32, 10, 50)
  expect(grid).toEqual(landscape(32, 10, 50))
  expect(grid).not.toEqual(landscape(32, 11, 50))
  expect(shuffle(8).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
})
it('softens coincident gravitational bodies and caps speeds', () => {
  const bodies = [0.01, 0.01, 0.011].map((x) => ({ x, y: 0.12, trail: [], vx: 0, vy: 0, m: 4 }))
  for (let i = 0; i < 120; i++) kick(bodies, 1 / 120)
  expect(bodies.every(({ vx, vy }) => Math.abs(vx) <= 1 && Math.abs(vy) <= 1)).toBe(true)
  expect(bodies[0].vx).toBeGreaterThan(0)
})
it('reports clipboard success only after the write resolves', async () => {
  const address = 'test@example.invalid'
  let text = ''
  expect(
    await copyEmail('', {
      async writeText() {
        throw Error()
      },
    }),
  ).toMatch(/unavailable/)
  expect(
    await copyEmail(address, {
      async writeText(s) {
        text = s
      },
    }),
  ).toMatch(/Copied/)
  expect(text).toBe(address)
  expect(
    await copyEmail(address, {
      async writeText() {
        throw Error()
      },
    }),
  ).toMatch(/unavailable/)
})
it('decodes Meshopt GLBs with material assignments and finite bounding boxes', async () => {
  await MeshoptDecoder.ready
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  for (const name of [
    'wheel',
    'wishbone',
    'carriage',
    'snowtire',
    'chassis',
    'tower',
    'crystal',
    'crag',
    'cedar',
    'gorge',
    'axon',
    'synapse',
    'fibre',
    'coil',
    'heath',
    'aerie',
    'grove',
    'holm',
    'sails',
    'oak',
    'spur',
  ]) {
    const doc = await io.readBinary(readFileSync('public/assets/' + name + '.glb'))
    const meshes = doc.getRoot().listMeshes()
    expect(meshes.length).toBeGreaterThan(0)
    for (const mesh of meshes)
      for (const primitive of mesh.listPrimitives()) {
        expect(primitive.getMaterial()).toBeTruthy()
        const xyz = primitive.getAttribute('POSITION')!
        expect([...xyz.getMin([]), ...xyz.getMax([])].every(Number.isFinite)).toBe(true)
      }
  }
})
