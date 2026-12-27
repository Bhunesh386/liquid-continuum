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
for (const name of ['chassis', 'wheel', 'crystal', 'tower']) {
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
  await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  const packed = await io.writeBinary(doc)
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
    triangles > 0 && triangles <= { chassis: 1200, wheel: 700, crystal: 70, tower: 164 }[name],
    name + ' ' + triangles,
  )
  console.log(name, triangles, 'triangles')
  writeFileSync('public/assets/' + name + '.glb', packed)
  console.log(name, raw.length, packed.length, mats)
}
writeFileSync('src/render/studio.json', readFileSync(exportDir + '/studio.json'))
