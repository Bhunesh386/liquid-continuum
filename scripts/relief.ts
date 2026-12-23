// Periodic, deterministic relief shared by cloud decks, ice and distant crags.
import { execFileSync } from 'node:child_process'
import { random } from '../src/timeline.ts'
const size = 1024,
  rng = random(308),
  data = Buffer.alloc(size * size)
const fields = Array.from({ length: 9 }, (_, i) => {
  const n = 4 << i,
    values = Float32Array.from({ length: n * n }, rng)
  return (x: number, y: number) => {
    x *= n
    y *= n
    const a = Math.floor(x),
      b = Math.floor(y)
    x -= a
    y -= b
    x = x * x * (3 - 2 * x)
    y = y * y * (3 - 2 * y)
    const row = (j: number) => values[j * n + a] * (1 - x) + values[j * n + ((a + 1) % n)] * x
    return row(b) * (1 - y) + row((b + 1) % n) * y
  }
})
for (let i = 0; i < data.length; i++) {
  const x = (i % size) / size,
    y = Math.floor(i / size) / size
  let h = 0
  fields.forEach((sample, j) => {
    h += (sample(x, y) - 0.5) * Math.pow(0.72, j)
  })
  data[i] = Math.min(255, Math.max(0, 128 + 154 * h))
}
execFileSync(
  'convert',
  [
    '-size',
    size + 'x' + size,
    '-depth',
    '8',
    'gray:-',
    '-quality',
    '91',
    'public/assets/relief.webp',
  ],
  { input: data },
)
