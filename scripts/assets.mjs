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
for (const name of ['chassis', 'wheel', 'crystal', 'tower']) {
  const file = '.cache/' + name + '.glb'
  function generate() {
    execFileSync('node_modules/.bin/sculta', [
      'eval',
      '--strict',
      '--scene',
      '--out',
      file,
      'assets-src/sculta/' + name + '.sculta',
    ])
    return readFileSync(file)
  }
  const raw = generate()
  assert(raw.equals(generate()))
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
  assert(verified.getRoot().listMeshes().length > 0)
  writeFileSync('public/assets/' + name + '.glb', packed)
  console.log(name, raw.length, packed.length, mats)
}
