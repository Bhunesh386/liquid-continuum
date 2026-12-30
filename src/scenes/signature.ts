import { closingCurve } from '../render/optics'
import { travel } from '../motion'
import * as T from 'three'
import { easel, rows } from './ridge'
import { ease, mix, type Pose } from '../timeline'
import { flutes, plinth } from './polish'

export async function signature() {
  const table = plinth()
  const { mesh, u } = table
  const pane = new T.Group()
  const camera = easel(),
    station = new T.Vector4()
  const about = document.getElementById('about')!
  let lift = 0,
    stamp = '',
    curve: T.CatmullRomCurve3 | undefined,
    width = 0
  let steps = 0
  let glass: ReturnType<typeof flutes> | undefined
  function sync() {
    lift = (Math.max(0, about.scrollHeight - innerHeight) * 2) / innerHeight
    stamp = ''
  }
  sync()
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const turn = s === 12 ? p : 1
    const split = s < 14 ? 0 : s === 14 ? p : 1
    const fold = s === 16 ? travel(p, 0.116, 0.678) : 0
    const height = m ? (s < 13 ? 0 : s === 13 ? p : 1) * lift : 0
    const retreat = travel(split, 0.031, 0.286)
    const frame = camera.camera(turn, w, m, height, retreat)
    const alter = travel(split, 0.16, 0.597)
    const fall = travel(p, 0.13, 0.72)
    u.day.value = s === 16 ? 1 - fall : travel(turn, 0.546, 0.79)
    u.room.value = s === 16 ? 0 : travel(turn, 0.396, 0.605)
    u.macro.value = frame.macro
    u.age.value = time * 0.731 + turn * 4.31 + split * 3.1416 + fold * 2.7
    u.aspect.value = w
    u.flow.value = 4 * alter * (1 - alter)
    u.volume.value = 1
    mesh.visible = s <= 14 && split < 0.736
    pane.visible =
      s === 12 || s === 13 || (s === 14 && split < 0.925) || (s === 16 && p > 0.003 && p < 0.791)
    if (!pane.visible) return
    const next = level === 0 ? 47 : m ? 66 : 94
    if (next !== steps || !glass) {
      if (glass) {
        pane.remove(glass.mesh)
        glass.dispose()
      }
      steps = next
      glass = flutes(steps, level === 0 ? 9 : m ? 13 : 17, u)
      pane.add(glass.mesh)
      stamp = ''
    }
    const key = [w, turn, height, split, fold, level, s === 16 ? p : 0].join()
    if (stamp === key) return
    stamp = key
    if (s === 16 && (!curve || width !== w)) {
      curve = closingCurve(w, m)
      width = w
    }
    const cap = new T.Vector3()
    let low = 50,
      near = 0,
      weight = 0
    let index = 0
    for (let i = 0; i < rows; i++) {
      const keep = i >= 3 && i < 10
      for (let k = 0; k <= steps; k++) {
        const t = k / steps,
          v = station
        camera.form(v, i, t, turn)
        if (split > 0) {
          const bias = 0.027 * Math.sin(i * 0.91)
          const stretch = travel(
            split,
            0.09 + (1 - t) * 0.218 + bias,
            0.461 + (1 - t) * 0.16 + bias,
          )
          const xx = (t * (m ? 1.8 : 1.25) - 0.92) * w
          const yy = (6 - i) * 0.196 - 0.102
          const tension = Math.sin(Math.PI * stretch)
          const wave =
            Math.sin(t * 8 + i * 0.35 - split * 7) * 0.186 * (1 - alter) +
            tension * 0.046 * Math.sin(16 * t - 12 * split + i * 0.31)
          v.x = mix(v.x, xx, stretch)
          v.y = mix(v.y, yy + wave, stretch)
          v.z += 0.091 * tension
          v.w = mix(v.w, keep ? 0.008 : 0, alter)
          if (s === 14) v.w *= 1 - ease(p, 0.69, 0.925)
          if (s === 16 && curve) {
            const delay = (1 - t) * 0.17 + (i - 3) * 0.016
            const grip = !keep ? 0 : travel(fold, delay, 0.8 + delay * 0.73, 0.12)
            const bow = 4 * grip * (1 - grip)
            const wind = t * 8.8 + i * 0.51 - fold * 6.4
            curve.getPointAt(t * (0.44 + 0.56 * travel(fold, 0.47, 1)), cap)
            v.x = mix(v.x, cap.x, grip) + bow * 0.143 * w * Math.cos(wind)
            v.y = mix(v.y, cap.y, grip) + bow * 0.284 * Math.sin(wind)
            v.z = mix(v.z, cap.z, grip) + bow * 0.2 * Math.cos(wind)
            v.w = keep ? (v.w + 0.017 * fold) * ease(p, 0.01, 0.2) * (1 - ease(p, 0.56, 0.789)) : 0
          }
        }
        v.toArray(glass.data, index)
        index += 4
        low = Math.min(low, v.y - v.w)
        const strength = Math.exp(-23 * v.y)
        near += v.x * strength
        weight += strength
      }
    }
    u.foot.value.set(
      near / weight,
      low + 0.002,
      frame.size * 0.926,
      travel(turn, 0.417, 0.574) * (1 - travel(split, 0.226, 0.496)),
    )
    glass.path.needsUpdate = true
  }
  return {
    mesh,
    pane: {
      mesh: pane,
      view(texture: T.Texture | null) {
        glass?.view(texture)
      },
    },
    apply,
    sync,
    dispose() {
      glass?.dispose()
      table.dispose()
    },
  }
}
