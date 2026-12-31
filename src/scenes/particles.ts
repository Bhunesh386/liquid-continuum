import * as T from 'three'
import type { Pose } from '../timeline'
import { release } from './common'
import { beads } from './beads'
import { undertow } from './undertow'
import { gather } from './gather'

export async function particles() {
  const mesh = new T.Group(),
    water = new T.Group(),
    imprint = new T.Group()
  const drops = beads(water)
  const wake = undertow(water)
  const stream = await gather(imprint)
  mesh.add(water, imprint)
  return {
    mesh,
    pane: drops.pane,
    sync() {
      drops.sync()
      stream.sync()
    },
    apply({ s, p }: Pose, w: number, m: boolean, time: number) {
      water.visible = s === 10 || s === 11
      imprint.visible = s === 12
      if (water.visible) {
        const t = s === 10 ? p : 1
        const spray = wake(t, w, m, time)
        drops.apply(t, w, m, time, s === 11 ? p : 0, spray)
        return
      }
      drops.pane.mesh.visible = false
      if (imprint.visible) stream.apply(p, w, m, time)
    },
    dispose() {
      stream.dispose()
      drops.dispose()
      release(drops.pane.mesh)
      release(mesh)
    },
  }
}
