import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, PerspectiveCamera, Raycaster, Vector2 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { pose } from '../../src/timeline'
import { signalCamera } from '../../src/scenes/signal'
import { tracking, macroLens, odometer, route } from '../../src/scenes/tracking'
import { crossings } from '../../src/render/crossing'

const aspects = [390 / 844, 1, 16 / 9, 21 / 9]
it('covers the viewport with the real ridge before releasing the road', async () => {
  const bytes = readFileSync('public/assets/crystal.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(bytes).buffer, '')
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material.side = DoubleSide
  })
  const eye = new PerspectiveCamera(45, 1, 0.04, 260),
    ray = new Raycaster()
  const blanks = []
  for (const aspect of aspects) {
    tracking(eye, aspect, aspect < 0.95, route(odometer(1)), 1, 0, macroLens(crossings[6][2]))
    eye.updateMatrixWorld()
    for (const x of [-1, -0.75, -0.44, 0, 0.44, 0.75, 1]) {
      for (const y of [-1, -0.45, 0, 0.45, 1]) {
        ray.setFromCamera(new Vector2(x, y), eye)
        if (!ray.intersectObject(scene).length) blanks.push([aspect, x, y])
      }
    }
  }
  expect(blanks).toEqual([])
})

it.each(aspects)(
  'returns through the same branch at aspect %f and lands on the reading hold',
  (w) => {
    const camera = new PerspectiveCamera(45, 1, 0.04, 260)
    const sample = (s: number, p: number) => {
      signalCamera(camera, pose({ s, p }), w, w < 0.95)
      return {
        position: camera.position.clone(),
        rotation: camera.quaternion.clone(),
        fov: camera.fov,
      }
    }
    const frames = Array.from({ length: 801 }, (_, i) => sample(6, 0.2 + (0.8 * i) / 800))
    const finish = sample(7, 0.5)
    expect(finish).toEqual(sample(8, 0))
    expect(finish.position.distanceTo(frames[800].position)).toBeLessThan(1e-6)
    expect(finish.rotation.angleTo(frames[800].rotation)).toBeLessThan(1e-6)
    expect(finish.fov).toBeCloseTo(frames[800].fov, 6)
    let turn = 0,
      speed = 0
    for (let i = 800; i > 0; i--) {
      const shot = sample(6, 0.2 + (0.8 * i) / 800)
      turn = Math.max(turn, shot.rotation.angleTo(frames[i - 1].rotation))
      speed = Math.max(speed, shot.position.distanceTo(frames[i - 1].position))
      expect(shot.position.distanceTo(frames[i].position)).toBeLessThan(1e-8)
      expect(shot.rotation.angleTo(frames[i].rotation)).toBeLessThan(1e-6)
    }
    expect(turn).toBeLessThan(0.02)
    expect(speed).toBeLessThan(0.04)
  },
)
