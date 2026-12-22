import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = 'docs/validation/'
const load = (name) => JSON.parse(readFileSync(root + name + '.json', 'utf8'))
const sample = load('soak'),
  { rows } = sample
const quantile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
function stats(rows) {
  const dt = rows.map((r) => r[4]).filter((n) => n > 0)
  if (!dt.length) return null
  return {
    samples: dt.length,
    medianFps: +(1000 / quantile(dt, 0.5)).toFixed(2),
    p95IntervalMs: quantile(dt, 0.95),
    over50Percent: +((100 * dt.filter((n) => n > 50).length) / dt.length).toFixed(2),
    p95WorkMs: quantile(
      rows.map((r) => r[5]),
      0.95,
    ),
    maxCalls: Math.max(...rows.map((r) => r[6])),
    maxTriangles: Math.max(...rows.map((r) => r[7])),
    maxGeometries: Math.max(...rows.map((r) => r[9])),
    maxTextures: Math.max(...rows.map((r) => r[10])),
  }
}
const cold = load('cold')
const matrix = load('matrix')
const paired = matrix.records.filter((r) => r.label.startsWith('forward'))
for (const f of paired) {
  const r = matrix.records.find((r) => r.label === f.label.replace('forward', 'reverse'))
  assert.equal(r.y, f.y)
  assert.equal(r.s, f.s)
  assert.equal(r.p, f.p)
}
const report = {
  durationToLastRenderedSample: rows.at(-1)[0],
  soak: stats(rows),
  errors: sample.errors,
  groups: Array.from({ length: 18 }, (_, i) => stats(rows.filter((r) => r[1] === i))),
  cold: [1280, 390].map((width) => {
    const runs = cold.samples.filter((r) => r.width === width)
    return {
      width,
      runs: runs.length,
      ...Object.fromEntries(
        ['domContentLoaded', 'firstFrameSubmitted', 'settledObserved', 'bytes', 'cls', 'lcp'].map(
          (k) => [
            k,
            quantile(
              runs.map((r) => r[k]),
              0.5,
            ),
          ],
        ),
      ),
    }
  }),
  scriptGzipWithoutRapier: Object.entries(cold.gzip).reduce(
    (total, [key, n]) => total + (key.startsWith('rapier-') ? 0 : n),
    0,
  ),
  pairedPositions: paired.length,
  captures: matrix.records.length,
}
writeFileSync(root + 'metrics.json', JSON.stringify(report, null, 2))
console.log(report.soak, report.cold, report.pairedPositions, report.scriptGzipWithoutRapier)
