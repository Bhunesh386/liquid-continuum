import { afterEach, expect, it, vi } from 'vitest'
import { Mesh, Vector3, type ShaderMaterial, type DataTexture } from 'three'
import { sculpture } from '../../src/render/optics'
import { shell, coefficients } from '../../src/render/sweep'
import type { Input } from '../../src/render/input'
import { pose } from '../../src/timeline'

afterEach(() => {
  vi.unstubAllGlobals()
})

// Exercise the same mesh update as Chrome. No DOM lettering or WebGL context
// is needed to inspect the geometry and paired optical attributes.
it.each([16 / 9, 390 / 844])(
  'rebuilds the same glass after a reversed crossing at aspect %f',
  (aspect) => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
    const rig = sculpture(),
      mobile = aspect < 0.95
    const input = {
      x: 0,
      y: 0,
      pull: 0,
      strain: 0,
      rippleX: 0,
      rippleY: 0,
      age: 1,
      speed: 0,
    } as Input
    const sample = (p: number, intro = 1, quality = 1) => {
      const state = pose({ s: p > 0 ? 1 : 0, p })
      rig.transmission(null, 0, new Vector3(aspect / 2, 0.5, p * 0.4))
      rig.apply(state, aspect, mobile, intro, 0, input, quality)
      const active = rig.group.children.filter((obj) => obj.visible) as Mesh[]
      let triangles = 0
      for (const { geometry: g } of active) {
        triangles += g.index!.count / 3
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
      }
      expect(triangles).toBeLessThanOrEqual(mobile ? 40000 : 80000)
      const mesh = active.find(
        (a) =>
          (a.material as ShaderMaterial).uniforms.sections &&
          !(a.material as ShaderMaterial).uniforms.loose.value,
      )!
      const map = (mesh.material as ShaderMaterial).uniforms.sections.value as DataTexture
      const data = map.image.data as Float32Array
      expect(data.every(Number.isFinite)).toBe(true)
      expect(data.length).toBe(8 * map.image.height)
      return data
    }
    for (const phase of [0, 0.19, 0.41, 0.71, 1]) sample(0, phase)
    const atCrossing = sample(0.34).slice()
    sample(0.82)
    sample(1)
    sample(0.13, 1, 0)
    sample(0.24, 1, 2)
    expect(sample(0.34)).toEqual(atCrossing)
  },
)

it('joins both periodic seams with two oppositely wound faces per edge', () => {
  const grid = shell(72, 24),
    ix = grid.index!.array,
    edges = new Map<number, number>()
  for (let i = 0; i < ix.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = ix[i + k],
        b = ix[i + ((k + 1) % 3)],
        id = Math.min(a, b) * 65536 + Math.max(a, b)
      edges.set(id, (edges.get(id) ?? 0) + Math.sign(a - b))
    }
  expect(edges.size).toBe(ix.length / 2)
  expect([...edges.values()].every((v) => v === 0)).toBe(true)
  grid.dispose()
})

it.each([16 / 9, 390 / 844])(
  'keeps both silhouette rails ordered in projection at aspect %f',
  (w) => {
    const n = 264,
      m = w < 0.95,
      field = coefficients(n)
    const data = field.map.image.data as Float32Array
    const inverted = []
    for (const t of [0.4, 0.57, 0.68, 0.85, 1]) {
      field.update(pose({ s: 0, p: 0 }), w, m, t)
      for (let i = 0; i < n; i++) {
        const k = 8 * i,
          a = 8 * ((i + n - 1) % n),
          b = 8 * ((i + 1) % n)
        for (const side of [-1, 1]) {
          const dx = data[b] - data[a] + side * (data[b + 4] - data[a + 4])
          const dy = data[b + 1] - data[a + 1] + side * (data[b + 5] - data[a + 5])
          if (dx * data[k + 5] - dy * data[k + 4] <= 0) inverted.push([t, i, side])
        }
      }
    }
    expect(inverted).toEqual([])
    field.map.dispose()
  },
)
