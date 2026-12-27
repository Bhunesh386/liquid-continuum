import { afterEach, expect, it, vi } from 'vitest'
import { Mesh, Vector3 } from 'three'
import { sculpture } from '../../src/render/optics'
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
        for (const attr of ['position', 'normal', 'farWall', 'radius']) {
          expect(g.attributes[attr].array.every(Number.isFinite)).toBe(true)
        }
      }
      expect(triangles).toBeLessThanOrEqual(mobile ? 40000 : 80000)
      return active.map((mesh) => mesh.geometry.attributes.position.array)
    }
    for (const phase of [0, 0.19, 0.41, 0.71, 1]) sample(0, phase)
    const atCrossing = sample(0.34).map((array) => array.slice())
    expect(atCrossing.length).toBe(3)
    sample(0.82)
    sample(1)
    sample(0.13, 1, 0)
    sample(0.24, 1, 2)
    const reversed = sample(0.34)
    expect(reversed.length).toBe(atCrossing.length)
    for (const [i, array] of reversed.entries()) {
      expect(array.every((value, k) => value === atCrossing[i][k])).toBe(true)
    }
  },
)
