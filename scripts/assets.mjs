import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, weld, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import validator from 'gltf-validator'
import assert from 'node:assert/strict'
mkdirSync('.cache', { recursive: true })
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const blender =
  process.env.BLENDER_PATH ||
  (process.platform === 'win32'
    ? String.raw`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
    : 'blender')
const exportDir = '.cache/blender'
mkdirSync(exportDir, { recursive: true })
execFileSync(
  blender,
  [
    '--background',
    '--factory-startup',
    '--threads',
    '3',
    '--python-exit-code',
    '1',
    '--python',
    'assets-src/blender/production.py',
    '--',
    exportDir,
  ],
  { stdio: 'inherit' },
)
for (const name of ['chassis', 'wheel', 'crystal', 'tower', 'crag', 'cedar', 'gorge']) {
  const file = exportDir + '/' + name + '.glb'
  const raw = readFileSync(file)
  const { issues } = await validator.validateBytes(raw)
  assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.slice(0, 2)))
  const doc = await io.read(file)
  const mats = doc
    .getRoot()
    .listMaterials()
    .map((m) => m.getName())
  assert(mats.length > 0)
  // Blender can emit equivalent attributes in a different dictionary order.
  for (const mesh of doc.getRoot().listMeshes())
    for (const primitive of mesh.listPrimitives()) {
      for (const key of primitive.listSemantics().sort()) {
        const attr = primitive.getAttribute(key)
        primitive.setAttribute(key, null).setAttribute(key, attr)
      }
    }
  await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  // Meshopt may reorder semantics on individual primitives during quantization.
  // Canonicalize the final JSON without changing buffer views or binary offsets.
  const packed = Buffer.from(await io.writeBinary(doc))
  const size = packed.readUInt32LE(12)
  const json = JSON.parse(packed.toString('utf8', 20, 20 + size))
  for (const mesh of json.meshes)
    for (const prim of mesh.primitives) {
      prim.attributes = Object.fromEntries(
        Object.entries(prim.attributes).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      )
    }
  const header = Buffer.from(JSON.stringify(json))
  assert(header.length <= size)
  packed.fill(32, 20, 20 + size)
  header.copy(packed, 20)
  const verified = await io.readBinary(packed)
  assert(
    new Set(
      verified
        .getRoot()
        .listMaterials()
        .map((m) => m.getBaseColorFactor().join()),
    ).size === mats.length,
    name + ' lost material contrast',
  )
  const triangles = verified
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
    .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
  assert(
    triangles > 0 &&
      triangles <=
        { chassis: 1200, wheel: 700, crystal: 70, tower: 164, crag: 40, cedar: 72, gorge: 10700 }[
          name
        ],
    name + ' ' + triangles,
  )
  console.log(name, triangles, 'triangles')
  writeFileSync('public/assets/' + name + '.glb', packed)
  console.log(name, raw.length, packed.length, mats)
}
writeFileSync('src/scenes/signal.json', readFileSync(exportDir + '/signal.json'))
writeFileSync('src/scenes/chase.json', readFileSync(exportDir + '/chase.json'))
writeFileSync('public/assets/ablation.webp', readFileSync(exportDir + '/ablation.webp'))
writeFileSync('public/assets/divide.webp', readFileSync(exportDir + '/divide.webp'))
writeFileSync('public/assets/cleavage.webp', readFileSync(exportDir + '/cleavage.webp'))
writeFileSync('public/assets/atmosphere.webp', readFileSync(exportDir + '/atmosphere.webp'))
writeFileSync('public/assets/studio.webp', readFileSync(exportDir + '/studio.webp'))
writeFileSync('src/render/studio.json', readFileSync(exportDir + '/studio.json'))
