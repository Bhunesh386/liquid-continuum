import { closingCurve } from '../render/optics'
import { drift } from '../score'
import { travel } from '../motion'
import * as T from 'three'
import type { Input } from '../render/input'
import { selection } from './selection'
import { easel, rows } from './ridge'
import { ease, mix, type Pose } from '../timeline'
import { flutes, plinth } from './polish'

export async function signature() {
  const table = plinth()
  const { u } = table
  const folio = selection()
  const { layout } = folio
  const mesh = new T.Group()
  mesh.add(table.mesh, folio.mesh)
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
    folio.sync()
    lift = (Math.max(0, about.scrollHeight - innerHeight) * 2) / innerHeight
    stamp = ''
  }
  sync()
  function prepare(m: boolean, level: number) {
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
    return glass
  }
  const cap = new T.Vector3()
  function apply({ desktop, s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const turn = s === 12 ? p : 1
    const split = s < 14 ? 0 : s === 14 ? p : 1
    const fold = s === 16 ? travel(p, 0.136, 0.689) : 0
    const height = m ? (s < 13 ? 0 : s === 13 ? p : 1) * lift : 0
    const retreat = travel(split, 0.031, 0.286)
    const orbit = !desktop ? 0 : drift(s, p, 13)
    const roll = !desktop ? 0 : drift(s, p, 15)
    const frame = camera.camera(turn, w, m, height, retreat, orbit)
    const alter = travel(split, 0.16, 0.597)
    const fall = travel(p, 0.159, 0.513)
    u.day.value = s === 16 ? 1 - fall : travel(turn, 0.546, 0.79)
    u.room.value = s === 16 ? 0 : travel(turn, 0.396, 0.605)
    u.macro.value = frame.macro
    u.age.value = time * 0.731 + turn * 4.31 + split * 3.1416 + fold * 2.7
    u.aspect.value = w
    u.flow.value = 4 * alter * (1 - alter)
    u.volume.value = s === 16 ? 1 - travel(p, 0.555, 0.788) * 0.87 : 1
    const { offset, opening, progress } = folio.update(s, p, w, time, roll)
    table.mesh.visible = s <= 15 || p < 0.788
    table.mesh.renderOrder = -1
    pane.visible = s < 16 || p < 0.791
    const tense = travel(split, 0.618, 0.819) * (s === 16 ? 1 - travel(p, 0.06, 0.293) : 1)
    u.picked.value.set(layout.active, tense)
    if (!pane.visible) return
    const glass = prepare(m, level)
    // After the inner curls drain, submit only the seven strands and
    // any rolled lip or cord that's actually shaping the selected lens.
    glass.mesh.count = split < 0.591 ? rows : opening > 0 ? (layout.stacked ? 10 : 9) : 7
    const key = [
      w,
      turn,
      height,
      orbit,
      roll,
      split,
      fold,
      level,
      offset,
      opening,
      progress,
      layout.revision,
      s === 16 ? p : 0,
    ].join()
    if (stamp === key) return
    stamp = key
    if (s === 16 && (!curve || width !== w)) {
      curve = closingCurve(w, m)
      width = w
    }
    let low = 50,
      near = 0,
      weight = 0
    let index = 0
    for (let i = 0; i < glass.mesh.count; i++) {
      const keep = i < 7
      for (let k = 0; k <= steps; k++) {
        const t = k / steps,
          v = station
        camera.form(v, i, t, turn)
        if (split > 0) {
          const row = keep ? i : 6
          const bias = 0.025 * Math.sin(row * 0.84)
          const cast = travel(split, 0.092 + bias, 0.389 + bias)
          const peel = travel(split, 0.334 + bias + 0.057 * (1 - t), 0.615 + bias)
          const draw = travel(t, 0.263, 1.063)
          const track = t * 7.14 + i * 0.482
          const settle = travel(split, 0.351, 0.596)
          const release = s === 16 ? travel(p, 0.066, 0.336) : 0
          const bend = Math.sin(track * 1.171 - 3.412 * split)
          const horizon = layout.y[row] + offset
          const baseline = mix((3 - row) * 0.212 - 0.024, horizon, settle)
          const start = mix(-w * 0.929, layout.start, settle)
          const end = mix(w * 0.947, layout.end, tense)
          const span = mix(start, end, t)
          const taper = 0.61 + 0.29 * t + 0.1 * Math.sin(t * 7.331 + i)
          const bead = Math.exp(-((1 - t) ** 2) / (m ? 0.00034 : 0.00077))
          const radius = mix(m ? 0.008 : 0.0143, m ? 0.00255 : 0.00478, tense)
          if (keep) {
            // First pull the long ends clear, leaving the left-hand whorl
            // intact. The release front then runs back along each strand.
            const crest = Math.sin(19.128 * t - 13.131 * split + row * 0.274)
            const wind = (bend * 0.067 + crest * 0.088) * (1 - settle) * cast
            const tail = cast * draw
            const reach = mix(0.193, 1.011, t)
            v.x = mix(mix(v.x, end * reach, tail), span, peel)
            v.y = mix(mix(v.y, baseline + wind, tail), baseline + wind, peel)
            v.z = mix(v.z, 0.091 + 0.019 * row, peel) + 0.063 * tail * (1 - peel) * bend
            const tip =
              (layout.active === i ? (m ? 0.0125 : 0.029) : m ? 0.0049 : 0.011) * tense +
              0.014 * (1 - tense)
            v.w = mix(v.w, radius * taper + bead * tip, tail + (1 - tail) * peel)
            v.w += 0.006 * cast * (1 - settle) * Math.sin(t * Math.PI)
          } else {
            // Six tighter ridges feed back into the lowest curl. Reuse the
            // vacated stations for the rolled upper and lower lens lips.
            const join = travel(split, 0.319 + 0.009 * (i - 7), 0.591)
            v.x = mix(v.x, mix(start, end, t * 0.672), join)
            v.y = mix(v.y, baseline + (1 - join) * 0.084 * bend, join)
            v.z = mix(v.z, 0.18, join)
            v.w *= 1 - travel(join, 0.485, 1)
            if (opening > 0) {
              if (i === 7 || i === 8) folio.edge(t, i === 7 ? 1 : -1, v)
              if (i === 9 && layout.stacked) folio.cord(t, v)
            }
          }
          if (keep && release > 0) {
            v.y += 0.067 * release * Math.sin(track + fold * 5)
            v.w += release * 0.0042
          }
          if (s === 16 && curve && keep) {
            // The upper tips roll over the raised shoulder first. The
            // heel follows a broader sweep and feeds the remaining loop.
            const delay = 0.014 * i + 0.063 * (1 - t)
            const pull = travel(p, 0.152 + delay, 0.462 + delay * 0.68)
            const wrap = travel(p, 0.368 + delay * 0.8, 0.656 + delay * 0.65)
            const seal = travel(p, 0.459 + delay * 0.57, 0.701 + delay * 0.118)
            const phase = t * 7.92 - 4.51 * fold + i * 0.897
            const f = travel(t, 0.015, 0.89)
            const flare = (1 - seal) * (0.48 + 0.57 * (1 - f))
            const run = (t * 2.181 - 1.142) * w
            const y0 = (m ? 0.64 : 1) * (-0.516 + 1.086 * f + 0.137 * Math.sin(t * 8.1 + 1.302))
            const amp = (m ? 0.064 : 0.127) * flare
            const trail =
              Math.sin(phase) * amp + (3 - i) * (0.022 + 0.072 * (1 - f) ** 3) * (1 - seal)
            const extend = travel(p, 0.446 + delay * 0.722, 0.679 + delay * 0.297)
            curve.getPointAt(t * (0.627 + 0.373 * extend), cap)
            v.x = mix(v.x, mix(run, cap.x, wrap) + amp * 0.213 * Math.cos(phase), pull)
            v.y = mix(v.y, mix(y0, cap.y, wrap) + trail, pull)
            v.z = mix(v.z, cap.z * wrap + amp * 1.46 * Math.cos(phase), pull)
            const swell =
              0.71 + 0.38 * Math.sin(phase * 1.19) + 0.29 * Math.sin(2.91 * t + i * 0.247)
            const r = (m ? 0.021 : 0.051) * swell * (1 + 0.271 * Math.cos(t * 4.47))
            v.w = mix(v.w, r, pull) * (1 - travel(p, 0.644, 0.777))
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
    if (opening > 0)
      u.foot.value.set(
        w * (layout.stacked ? -0.09 : 0.57),
        layout.bottom + offset + 0.009,
        w * (layout.stacked ? 0.581 : 0.339),
        opening * 0.718,
      )
    if (s === 16 && p > 0.2)
      u.foot.value.set(
        -w * 0.476,
        m ? -0.611 : -0.82,
        w * 0.62,
        travel(p, 0.203, 0.473) * (1 - travel(p, 0.587, 0.778)) * 0.524,
      )
    glass.path.needsUpdate = true
  }
  return {
    mesh,
    hit(x: number, y: number) {
      if (!glass) return false
      const px = 2 * (x - 0.5) * u.aspect.value,
        py = 2 * y - 1
      const d = glass.data
      for (let k = 0; k < glass.mesh.count * (steps + 1) * 4; k += 4) {
        if (d[k + 3] > 0.001 && Math.hypot(d[k] - px, d[k + 1] - py) < d[k + 3] + 0.022) return true
      }
      return false
    },
    interact(input: Input) {
      const w = u.aspect.value
      glass?.u.pull.value.set(2 * (input.x - 0.5) * w, 2 * input.y - 1, input.pull)
      glass?.u.grip.value.set(
        2 * (input.holdX - 0.5) * w,
        2 * input.holdY - 1,
        input.dragX * 2 * w,
        input.dragY * 2,
      )
      glass?.u.pulse.value.set(2 * (input.rippleX - 0.5) * w, 2 * input.rippleY - 1, input.age)
    },
    pane: {
      mesh: pane,
      view(texture: T.Texture | null) {
        glass?.view(texture)
      },
    },
    apply,
    prepare,
    sync,
    dispose() {
      glass?.dispose()
      folio.dispose()
      table.dispose()
    },
  }
}
