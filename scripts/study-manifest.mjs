// Refresh the review inventory from the same content used by the desktop tabs.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const sources = {
  'Concept artwork':
    'Original image generation, exported to WebP. An imagined scene. No standalone screenshot or scientific data.',
  'Portfolio render':
    'Chrome WebGL capture of Liquid Continuum with interface hidden. Shows only the portfolio scene.',
  'Concept diagram':
    'Scripted SVG. Illustrative coordinates, paths and examples describe principles or design questions.',
  'Reported checkpoint':
    'Scripted SVG from the owner’s historical THAWLINE counts. No new standalone results.',
  'Shader study':
    'Scripted SVG of the two symmetric terms in impulse() in src/scenes/neural.ts at zero thaw. Illustrates light intensity only.',
  'Portfolio study':
    'Scripted SVG interpreting src/scenes/islands.ts. Composition and rendering studies apply to the portfolio alone.',
}
const hashes = new Set()
const tabs = ['Overview', 'Engineering', 'Gallery']
let report = `# Desktop visual asset manifest

Each row describes one source file in the order it appears in Gallery. A placement counts one appearance in a tab. Thumbnails and enlarged views reuse the same file and count once within Gallery.

## Creation methods and limits

${Object.entries(sources)
  .map(([kind, note]) => '- **' + kind + '** — ' + note)
  .join('\n\n')}

Rebuild the vector illustrations with **node scripts/study-figures.mjs**. Refresh this inventory with **node scripts/study-manifest.mjs**. The four portfolio stills use seekShot with clock 1.45 at 1920 × 1080. Their segment and progress are eclipse (1, 0.53), breach (5, 0.867), filaments (6, 0.726) and mill (9, 0.35).
`
let placements = 0
for (const slug of ['earth', 'thawline', 'orchestrator', 'verdant']) {
  const path = 'src/ui/studies/' + slug + '.json'
  const { name, assets } = JSON.parse(readFileSync(path, 'utf8'))
  const dir = 'public/studies/' + slug
  assert.deepEqual(assets.map((a) => a.file).sort(), readdirSync(dir).sort(), slug)
  const counts = tabs.map((tab) => assets.filter((a) => a.tabs.includes(tab)).length)
  const total = counts.reduce((a, b) => a + b, 0)
  placements += total
  report += `
## ${name}

[Content and metadata](../../${path}) · ${assets.length} files · ${tabs.map((t, i) => t + ' ' + counts[i]).join(' · ')} · ${total} placements

| File | Tabs | Type | Purpose | Caption | Alternative text |
| --- | --- | --- | --- | --- | --- |
`
  for (const [i, a] of assets.sort((a, b) => a.galleryOrder - b.galleryOrder).entries()) {
    assert.equal(a.galleryOrder, i + 1)
    assert.ok(a.alt && a.caption && a.title && sources[a.kind], a.file)
    const file = dir + '/' + a.file
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex')
    assert.ok(!hashes.has(hash), file)
    hashes.add(hash)
    report += `| [${a.file}](../../${file}) | ${a.tabs.join(', ')} | ${a.kind} | ${a.title} | ${a.caption} | ${a.alt} |\n`
  }
}
writeFileSync('docs/validation/case-study-assets.md', report)
console.log(hashes.size, 'unique assets,', placements, 'tab placements')
