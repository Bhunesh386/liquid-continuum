import * as T from 'three'
import { filament, type Section } from '../render/filament'
import { mix } from '../timeline'
import { travel } from '../motion'
import { whirlpool } from './whirlpool'

// A water neck, one satellite and the parent drop in a single section
// sequence. The narrower saddle stretches before the two caps let go.
const bud: Section[] = [
  [-0.861, 0, 0, 0.0001],
  [-0.852, 0, 0.007, 0.016],
  [-0.824, -0.004, 0.011, 0.063],
  [-0.766, -0.011, 0.013, 0.082],
  [-0.707, -0.023, 0.011, 0.043],
  [-0.671, -0.029, 0.008, 0.013],
  [-0.544, -0.071, 0.003, 0.006],
  [-0.463, -0.074, 0, 0.021],
  [-0.367, -0.054, -0.006, 0.093],
  [-0.292, -0.037, -0.01, 0.185],
  [-0.16, -0.006, 0, 0.256],
  [0.006, 0, 0, 0.279],
  [0.176, 0.008, 0.011, 0.245],
  [0.283, 0.006, 0.003, 0.168],
  [0.338, 0, 0, 0.082],
  [0.351, 0, 0, 0.001],
]
const detach = bud.map(([x, y, z, r], i): Section => [
  x - (i < 6 ? 0.069 : 0),
  y + (i < 6 ? 0.044 : 0),
  z,
  i === 6 || i === 5 ? 0.0001 : r,
])
const point: Section[] = [
  [-0.239, 0, 0, 0.001],
  [-0.216, 0, 0, 0.014],
  [-0.125, 0, 0, 0.008],
  [-0.082, 0, 0, 0.019],
  [-0.042, 0, 0, 0.057],
  [0.023, 0, 0, 0.062],
  [0.061, 0, 0, 0.041],
  [0.076, 0, 0, 0.001],
]
const knot: Section[] = [],
  loop: Section[] = []
for (let j = 0; j < 24; j++) {
  const a = (j * Math.PI) / 12
  knot.push([
    0.31 * (Math.cos(a) + 1.91 * Math.sin(2 * a)),
    0.263 * (Math.sin(a) + 1.82 * Math.cos(2 * a)),
    0.394 * Math.cos(3 * a),
    0.091 + 0.019 * Math.sin(a + 0.64),
  ])
  loop.push([
    Math.cos(a),
    0.358 * Math.sin(a * 2) + 0.204 * Math.cos(a),
    0.302 * Math.sin(a),
    0.135 + 0.038 * Math.cos(a * 2 + 0.53) + 0.018 * Math.sin(a),
  ])
}
const pennant: Section[] = [
  [-1, -0.187, 0, 0.002],
  [-0.914, 0.014, 0, 0.084],
  [-0.72, 0.213, -0.033, 0.199],
  [-0.41, 0.251, -0.17, 0.181],
  [-0.13, 0.053, 0.008, 0.169],
  [0.111, -0.179, 0.13, 0.224],
  [0.359, -0.12, 0.07, 0.149],
  [0.582, 0.203, 0, 0.139],
  [0.673, 0.337, -0.062, 0.128],
  [0.834, 0.286, -0.062, 0.104],
  [0.951, 0.044, 0, 0.113],
  [1.116, -0.039, 0.004, 0.069],
  [1.183, 0.091, 0.049, 0.001],
]
const offsets = [
  [0.494, 0.426, 0.826, 0.532, 0.393, 0.517],
  [0.236, 0.684, 0.649, 0.613, 0.851, 0.392],
  [0.183, 0.582, 0.261, 0.512, 0.593, 0.146],
  [0.529, 0.759, 0.155, 0.637, 0.566, 0.18],
  [0.279, 0.291, 0.112, 0.169, 0.23, 0.211],
  [0.368, 0.797, 0.13, 0.891, 0.512, 0.159],
  [0.571, 0.49, 0.079, 0.716, 0.42, 0.113],
  [0.327, 0.807, 0.097, 0.426, 0.814, 0.163],
  [0.726, 0.305, 0.19, 0.926, 0.376, 0.144],
]
function place(obj: T.Object3D, x: number, y: number, w: number, s: number, z: number) {
  obj.position.set(w * (2 * x - 1), y * 2 - 1, z)
  obj.scale.setScalar(Math.max(0.0001, s))
}
export function beads(scene: T.Group) {
  const lens = new T.Group()
  const glass = filament(bud, false, 108, 21)
  const orb = filament(bud, false, 81, 18)
  const infinity = filament(knot, true, 174, 16)
  const galaxy = whirlpool()
  const strand = filament(pennant, false, 101, 15)
  const pin = offsets.map(() => filament(point, false, 27, 10))
  scene.add(galaxy.mesh, infinity.mesh, strand.mesh)
  const all = [glass, orb, ...pin]
  for (const surface of all) {
    surface.mesh.material.transparent = true
    surface.u.clarity.value = 0.978
    lens.add(surface.mesh)
  }
  infinity.mesh.material.transparent = true
  infinity.mesh.renderOrder = 4
  strand.mesh.material.transparent = true
  strand.mesh.renderOrder = 4
  infinity.u.squeeze.value = 0.171
  strand.u.squeeze.value = 0.369
  // The first two experiments are the objects released inside the drops.
  // Attach them to the semantic buttons without per-frame layout reads.
  const lab = document.querySelector<HTMLElement>('#lab')!
  const cards = Array.from(lab.querySelectorAll<HTMLElement>('.exhibit')).slice(0, 2)
  const rects = cards.map(() => new T.Vector4())
  const pull = cards.map(() => new T.Vector3())
  const focus = cards.map(() => new T.Vector3())
  let last = 0
  let span = 0
  function sync() {
    const root = lab.getBoundingClientRect()
    span = Math.max(0, lab.scrollHeight - innerHeight) / innerHeight
    cards.forEach((card, i) => {
      const b = card.getBoundingClientRect(),
        img = card.querySelector('img')!
      const h = img.offsetHeight
      rects[i].set(
        (b.left + b.width / 2) / innerWidth,
        1 - (b.top - root.top + h * 0.5) / innerHeight,
        b.width / innerHeight,
        h / innerHeight,
      )
    })
  }
  sync()
  const events = new AbortController()
  cards.forEach((card, i) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect()
        if (i === 1) {
          pull[i].set((e.clientX * 2) / innerWidth - 1, 1 - (e.clientY * 2) / innerHeight, 1)
          return
        }
        pull[i].set(
          (2 * (e.clientX - r.left)) / r.width - 1,
          1 - (2 * (e.clientY - r.top)) / r.height,
          1,
        )
      },
      { signal: events.signal },
    )
    card.addEventListener('pointerleave', () => (pull[i].z = 0), { signal: events.signal })
    card.addEventListener('pointercancel', () => (pull[i].z = 0), { signal: events.signal })
  })
  function apply(t: number, w: number, m: boolean, time: number, read: number, spray: number) {
    const dt = Math.max(0, Math.min(0.058, time - last))
    last = time
    for (let n = 0; n < 2; n++) {
      const target = pull[n],
        smooth = focus[n]
      if (target.z && smooth.z < 0.01) smooth.set(target.x, target.y, 0)
      smooth.lerp(target, 1 - Math.exp(-dt * (target.z ? 18 : 9)))
    }
    const coming = travel(t, 0.351, 0.597, -0.113)
    const freedom = travel(t, 0.604, 0.835, -0.193)
    const launch = travel(t, 0.411, 0.556)
    const fill = travel(t, 0.617, 0.777, -0.063)
    const part = travel(t, 0.596, 0.739, 0.173)
    const returnHome = travel(t, 0.769, 1, 0.164)
    const shift = read * span
    const scale = m ? w * 1.28 : Math.min(1, w / 1.643)
    const dx = m ? 0.717 : 0.803,
      dy = m ? 0.458 : 0.436
    const x = mix(0.613, dx, coming),
      y = mix(0.563, dy, coming) - 0.047 * Math.sin(coming * Math.PI)
    const bx = mix(0.559, m ? 0.264 : 0.389, coming),
      by = mix(0.586, m ? 0.693 : 0.573, coming)
    const mag = scale * (0.049 + 1.045 * coming + 0.241 * part)
    lens.visible = t > 0.347 && shift < 0.849
    all.forEach((obj, i) => {
      obj.u.phase.value = time * 0.916 + t * 2 + i
      obj.u.open.value = i < 2 ? fill : 0
      obj.u.clarity.value = i < 2 ? 0.957 : 0.472
      obj.mesh.visible = i < 2 ? fill < 1 : true
      obj.u.strength.value = i < 2 ? 1.193 : 1.041
    })
    glass.morph(bud, detach, part)
    orb.morph(bud, detach, part)
    place(glass.mesh, x, y, w, mag, 1.248)
    glass.mesh.position.y += (m ? 0.268 : 0.596) * freedom
    glass.mesh.position.x -= (m ? -0.039 : 0.074) * freedom
    glass.mesh.rotation.z = 0.218 + 0.117 * coming - 0.113 * part
    place(orb.mesh, bx, by, w, (0.602 + 0.222 * fill) * mag, 1.181)
    orb.mesh.position.y -= (m ? 0.911 : 0.692) * travel(t, 0.614, 0.795, -0.113)
    orb.mesh.position.x += w * (m ? 0.51 : 0.419) * travel(t, 0.614, 0.795, -0.113)
    orb.mesh.rotation.z = 0.584 - 0.248 * coming
    pin.forEach((obj, i) => {
      const [px, py, rx, tx, ty, ry] = offsets[i]
      const ax = mix(0.609, px, coming),
        ay = mix(0.592, py, coming)
      const depth = Math.sin(i * 2.63 + time * 0.722)
      const rad = scale * mix(0.093, 0.208 + 0.951 * rx, coming) * (1 + 0.113 * depth)
      const settle = mix(0.301 + ry * 0.367, 0.39 + ry * 0.678, Math.cos(i * 4.2) * 0.5 + 0.5)
      place(
        obj.mesh,
        mix(ax, tx, freedom),
        mix(ay, ty + depth * 0.014, freedom) + shift,
        w,
        mix(rad, scale * settle, freedom),
        0.83 + 0.136 * i,
      )
      obj.mesh.rotation.z = 2.149 * i - 0.91 + freedom + depth * 0.179 + (i === 0 ? 2.46 : 0)
    })
    const sx = m ? 0.779 : 0.778,
      sy = m ? 0.603 : 0.753
    const drift = 0.004 * Math.sin(time * 0.733)
    place(
      infinity.mesh,
      mix(x, sx, freedom),
      mix(y, sy + drift, freedom) + shift,
      w,
      scale *
        mix(
          0.281 * coming,
          (m ? 0.307 * (1 - 0.905 * returnHome) : 0.345 * w) * (1.074 - 0.074 * returnHome),
          freedom,
        ),
      0.211,
    )
    infinity.mesh.rotation.z = 0.262 * (1 - freedom) + 0.027 * Math.sin(time * 0.691)
    infinity.mesh.visible = launch > 0.005 && shift < 0.677
    infinity.u.phase.value = time + t * 3.36
    infinity.u.strength.value = launch
    infinity.morph(knot, loop, travel(t, 0.528, 0.796))
    const cell = rects[1],
      first = rects[0]
    const grav = travel(t, 0.612, 0.795, -0.116)
    const centerX = mix(bx, mix(0.608, cell.x, returnHome), grav)
    const centerY = mix(by, mix(0.18, cell.y, returnHome), grav) + shift
    const width = mix(
      0.198 * mag,
      mix(m ? 0.631 : 1.13, (m ? 1.19 : 0.975) * cell.z, returnHome),
      travel(t, 0.65, 0.803),
    )
    place(galaxy.mesh, centerX, centerY, w, width, -0.269)
    galaxy.mesh.rotation.set(
      mix(0.617, m ? 1.008 : 1.159, grav),
      0.106,
      0.257 + 0.034 * Math.sin(time * 0.75),
    )
    galaxy.mesh.visible = t > 0.431 && centerY + width * 0.427 > 0 && centerY - width * 0.427 < 1
    galaxy.u.phase.value = time
    galaxy.u.turn.value = grav * 1.761
    galaxy.u.size.value = (innerHeight / 612) * mix(0.624, 1.286, grav)
    galaxy.u.alpha.value = launch * 1.572
    galaxy.u.cursor.value.copy(focus[1])
    galaxy.range(m ? Math.min(821, 1000 - spray) : 1634)
    const curl = travel(t, 0.792, 0.989, 0.091)
    strand.mesh.visible = t > 0.792 && first.y + shift < 1.293
    place(
      strand.mesh,
      first.x - 0.021,
      first.y + shift - 0.161 * (1 - curl),
      w,
      Math.min(first.z * (m ? 0.882 : 0.748), first.w * 2) * curl,
      0.097,
    )
    strand.u.phase.value = time * 1.586 + t * 4.718
    strand.u.strength.value = curl
    strand.u.ripple.value.copy(focus[0])
  }
  return {
    apply,
    sync,
    pane: {
      mesh: lens,
      view(tex: T.Texture | null) {
        for (const obj of all) obj.view(tex)
      },
    },
    dispose() {
      events.abort()
    },
  }
}
