import { drift } from '../score'
import { through } from './return'
import * as T from 'three'
import { key, mix, type Pose } from '../timeline'
import { travel } from '../motion'
import studio from './studio.json'
import { iceRoute } from './freeze'
import { aperture } from './aperture'

const tau = Math.PI * 2

// A welded, periodic grid. Every longitude shares one section in a two-texel
// float atlas. Shape changes update only the eight coefficients per row.
export function shell(rows: number, sides: number) {
  const g = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(rows * sides * 3), 3)
  const index = new Uint16Array(rows * sides * 6)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides,
        b = ((i + 1) % rows) * sides,
        q = (j + 1) % sides
      position.setXYZ(a + j, Math.cos((tau * j) / sides), Math.sin((tau * j) / sides), i)
      index.set(
        [a + j, a + q, b + j, b + j, a + q, b + q],
        6 * (((i + Math.floor(rows / 4)) % rows) * sides + j),
      )
    }
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setAttribute('position', position)
  return g
}

// Evaluate the same periodic cubic basis as the Blender control cages.
function sample(cage: number[][], rows: number) {
  const out = new Float32Array(8 * rows)
  for (let i = 0; i < rows; i++) {
    const t = (i * cage.length) / rows,
      k = Math.floor(t),
      u = t - k
    const basis = [
      (1 - u) ** 3,
      4 - 6 * u * u + 3 * u ** 3,
      1 + 3 * u + 3 * u * u - 3 * u ** 3,
      u ** 3,
    ]
    for (let j = 0; j < 4; j++)
      for (let c = 0; c < 8; c++)
        out[8 * i + c] += (basis[j] * cage[(k + j + cage.length - 1) % cage.length][c]) / 6
  }
  return out
}

// All seven loose filaments contract onto this same center line.
export function closingCurve(w: number, m: boolean) {
  // Start on the lower left return of the original Blender cage. Both
  // the seven tips and the expanding shell use this periodic centreline.
  const g = sample(m ? studio.narrow : studio.seated, 144)
  const stations = Array.from({ length: 144 }, (_, j) => {
    const k = ((j + 102) % 144) * 8
    return new T.Vector3(
      (g[k] + g[k + 2] - 1) * w * (m ? 0.931 : 1.021) - w * 0.029,
      (1 - g[k + 1] - g[k + 3]) * (m ? 0.684 : 0.789) +
        (m ? -0.209 - 0.178 * (g[k] + g[k + 2] - 1) : 0.092),
      g[k + 4],
    )
  })
  return new T.CatmullRomCurve3(stations, true)
}

export function coefficients(rows: number) {
  const { seated, awake, narrow } = studio
  const wide = sample(seated, rows),
    small = sample(narrow, rows),
    unfurl = sample(awake, rows)
  const data = new Float32Array(rows * 8)
  const map = new T.DataTexture(data, 2, rows, T.RGBAFormat, T.FloatType)
  let last = ''
  function update(pose: Pose, w: number, m: boolean, intro: number, passage = -1) {
    const contact = pose.s >= 16,
      o = contact ? 0 : pose.orbit
    const gather = pose.s === 16 ? travel(pose.p, 0.599, 0.804) : 1
    const drive = pose.s === 4 || pose.s === 5 ? pose.drive : 0
    const coast = !pose.desktop ? 0 : drift(pose.s, pose.p, 2)
    const id = [w, m, intro, o, coast, contact, gather, pose.descent, drive, passage].join()
    if (last === id) return
    last = id
    if (contact) {
      const cage = m ? small : wide
      const sx = w * (m ? 0.931 : 1.021),
        sy = m ? 0.684 : 0.789
      for (let i = 0; i < rows; i++) {
        const k = i * 8
        const flow = travel(gather, 0.028 * Math.sin((i * tau) / rows), 1)
        const volume = 0.17 + 0.91 * flow
        data[k] = (cage[k] + cage[k + 2] - 1) * sx - w * 0.029
        data[k + 1] =
          (1 - cage[k + 1] - cage[k + 3]) * sy +
          (m ? -0.209 - 0.178 * (cage[k] + cage[k + 2] - 1) : 0.092)
        data[k + 2] = cage[k + 4]
        data[k + 3] = cage[k + 5] * volume
        data[k + 4] = (cage[k] - cage[k + 2]) * sx * volume
        data[k + 5] =
          ((cage[k + 3] - cage[k + 1]) * sy - (m ? 0.178 : 0) * (cage[k] - cage[k + 2])) * volume
        data[k + 6] = cage[k + 6]
        data[k + 7] = cage[k + 7] * 1.46
      }
      if (passage >= 0) through(data, cage, w, m, passage)
      map.needsUpdate = true
      return
    }
    const ice = pose.descent > 0 ? iceRoute(w, m, pose.descent, drive) : null
    const rim = aperture(o, m)
    const expand = travel(intro, 0, 0.223, 0.25)
    const opening = travel(intro, 0.187, 0.415, -0.07)
    const advance = travel(intro, 0.392, 0.627, 0.21)
    const recede = travel(intro, 0.556, 0.924, 0.22)
    const rush = advance * (1 - recede)
    const grip = m ? small : wide
    const ring = travel(o, 0, 0.181, 0.12)
    const hide = travel(o, 0, 0.112, 0.16) * (1 - travel(o, 0.102, 0.192))
    const unwrap = 1 - travel(o, 0.178, 0.441)
    const eclipse = travel(o, 0.36, 0.46) * (1 - travel(o, 0.46, 0.583))
    const bank = (m ? 0.33 : 1) * travel(o, 0.459, 0.605) * (1 - travel(o, 0.62, 0.811))
    for (let i = 0; i < rows; i++) {
      const k = i * 8,
        angle = (tau * i) / rows,
        sin = Math.sin(angle),
        cos = Math.cos(angle)
      // Camera passes the nape of the raised right shoulder while the lower
      // fold leads the move back to the text. There is no pause at the macro.
      const settle = travel(intro, 0.432 - 0.041 * sin, 0.901 - 0.058 * sin)
      const zoom = m ? 1 + 0.056 * rush : 1 + 0.167 * rush + 0.037 * (advance - recede)
      const a = m ? grip[k] : mix(unfurl[k], grip[k], settle)
      const b = m ? grip[k + 1] : mix(unfurl[k + 1], grip[k + 1], settle)
      const c = m ? grip[k + 2] : mix(unfurl[k + 2], grip[k + 2], settle)
      const d = m ? grip[k + 3] : mix(unfurl[k + 3], grip[k + 3], settle)
      let x = (a + c - 1) * w * zoom - 0.028 * w * rush
      let y = (1 - b - d) * zoom - (m ? 0.087 : 0.318 + 0.196 * (a + c - 1)) * rush
      let z = m ? grip[k + 4] : mix(unfurl[k + 4], grip[k + 4], settle)
      let h = (m ? grip[k + 5] : mix(unfurl[k + 5], grip[k + 5], settle)) * zoom
      let u = (a - c) * w * zoom
      let v = (d - b) * zoom
      let shear = m ? grip[k + 6] : mix(unfurl[k + 6], grip[k + 6], settle)
      let flute = (m ? grip[k + 7] : mix(unfurl[k + 7], grip[k + 7], settle)) * 1.46
      if (opening < 1) {
        // The return half is inside the leading wall while the two poles
        // draw apart. Move them apart in depth before opening either eye.
        const s = sin
        const r = m ? 0.04 : 0.085
        const thick = mix(
          r,
          (0.047 + 0.069 * s * s + 0.424 * s ** 8 + 0.011 * Math.sin(3 * s + intro * 14)) *
            (m ? 0.41 : 1),
          expand,
        )
        const width = mix(r, 0.915 * w, expand)
        const arch =
          key(
            0.5 + 0.5 * s,
            -0.29,
            -0.155,
            -0.08,
            -0.103,
            -0.158,
            -0.175,
            -0.106,
            0.063,
            0.244,
            0.302,
            0.158,
          ) +
          (0.206 - intro) * 0.29 * Math.cos(s * 4.3)
        const lift = expand * arch * (m ? 0.61 : 1)
        const belly = Math.abs(cos) * thick * (cos > 0 ? 1 : 0.93)
        const twist = expand * 0.59 * Math.sin(5 * s + intro * 8)
        x = mix(width * s + 0.093 * w * Math.sin(expand * Math.PI), x, opening)
        y = mix(lift - 0.016, y, opening)
        z = mix(0.04 * expand * s, z, travel(intro, 0.18, 0.36))
        h = mix(belly, h, opening)
        u = mix(0, u, opening)
        v = mix(cos * thick * (cos > 0 ? 1 : 0.93), v, opening)
        shear = mix(twist * Math.sign(cos), shear, opening)
        flute = mix(expand * 0.21, flute, opening)
      }
      if (o > 0) {
        // Widen the right eye. The old left heel clears the gate before
        // the reverse side unrolls into the lower wall of the aperture.
        // As the horizon settles, put stations on the visible rim. Most
        // of the return wall is below the camera at this point.
        const focus = m ? 0 : travel(o, 0.804, 1) * (1 - travel(pose.descent, 0, 0.23))
        const theta = angle - 0.56 * unwrap * cos - focus * 0.786 * Math.sin(angle + 0.077)
        const sx = Math.sin(theta),
          sy = Math.cos(theta)
        const band =
          1 +
          0.47 * bank * travel(-sx - sy, -0.25, 1.4) +
          0.106 * Math.sin(theta * 2 - 4.5 * o) +
          0.09 * Math.sin(3 * theta + 3 * o)
        const ax = rim.span * sx,
          half = rim.breadth * sx * band
        const heel = hide * travel(-sin, -0.07, 0.92)
        x = mix(x, w * 2 * (rim.cx + ax - 0.5), ring) - w * 1.32 * heel
        y = mix(y, 2 * (rim.cy + ax * rim.slope + rim.radius * sy - 0.5), ring) - 0.42 * heel
        // Push the close return past the bottom edge before the far side
        // slips behind the globe. The crossover never travels across land.
        const near = bank * travel(-sy, -0.17, 0.69)
        y -= near * 1.15 * travel(sx, -0.667, 0.45)
        x += w * bank * travel(sx, 0.041, 0.98) * 0.56
        z = mix(z, -0.56 * sy + 0.94 * rim.horizon + (0.095 - 0.256 * bank) * sx, ring)
        u = mix(u, 2 * w * half, ring)
        v = mix(v, 2 * (half * rim.slope + band * (sy * rim.depth + rim.bank * ax)), ring)
        // The near wall overtakes the camera. Extend only its outer
        // contour so the clear eye stays locked to the projected sky.
        const dx = eclipse * rim.span * sx * 0.89 * w
        const dy = eclipse * (rim.radius * sy + rim.slope * ax) * 0.89
        x += dx + coast * w * (0.048 - 0.041 * sy)
        u += dx
        y += dy + coast * (0.077 + 0.037 * sx)
        v += dy
        h = mix(h, 2 * rim.depth * band * (m ? 0.77 : 1), ring) + 0.23 * eclipse
        shear = mix(
          shear,
          0.6 * Math.sin(2 * theta + 5 * o) + 0.27 * Math.cos(3 * theta - 7 * o),
          ring,
        )
        flute = mix(flute, 0.143 * Math.cos(4 * theta - 3 * o), ring)
      }
      data[k] = x
      data[k + 1] = y
      data[k + 2] = z
      data[k + 3] = h
      data[k + 4] = u
      data[k + 5] = v
      data[k + 6] = shear
      data[k + 7] = flute
      if (ice) ice.apply(data, k, sin, cos)
    }
    if (passage >= 0) through(data, grip, w, m, passage)
    map.needsUpdate = true
  }
  function hit(x: number, y: number) {
    // Work from the drawn cross sections, including elliptical shoulders.
    for (let k = 0; k < data.length; k += 8) {
      const dx = x - data[k],
        dy = y - data[k + 1]
      const radius = 0.022 + Math.hypot(data[k + 4], data[k + 5])
      if (dx * dx + dy * dy < radius * radius) return true
    }
    return false
  }
  return { map, update, hit }
}
