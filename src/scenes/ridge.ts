import * as T from 'three'
import { clamp, mix, ease } from '../timeline'
import { travel } from '../motion'
import whorl from './whorl.json'

// Arc samples of the Blender curves, in the camera plane. Keep the same
// material coordinate when a falling bead becomes a solid section.
export const rows = whorl.length
export function ridge(i: number, t: number, out: T.Vector4) {
  const track = whorl[i],
    last = track.length / 4 - 1
  const x = clamp(t) * last,
    k = Math.min(Math.floor(x), last - 1),
    u = x - k
  const A = Math.max(k - 1, 0) * 4,
    B = k * 4,
    C = (k + 1) * 4,
    D = Math.min(k + 2, last) * 4
  for (let j = 0; j < 4; j++) {
    const a = track[A + j],
      b = track[B + j],
      c = track[C + j],
      d = track[D + j]
    const curvature = c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))
    out.setComponent(j, (b + 0.5 * u * curvature) * 0.0001)
  }
  return out
}

export function easel() {
  const turn = new T.Matrix4(),
    angle = new T.Euler()
  const point = new T.Vector3()
  const seat = new T.Vector2()
  let scale = 1,
    macro = 0,
    flight = 0,
    focus = 0,
    tilt = 0
  // All grains and stations on a ridge share one moving front.
  const extent = new Float64Array(rows)
  const fronts = new Float64Array(rows)
  const seeds = Float64Array.from(whorl, (_, i) => 0.483 + 0.132 * Math.sin(i * 1.788))
  function camera(p: number, w: number, m: boolean, read: number, pull = 0, orbitAngle = 0) {
    for (let i = 0; i < rows; i++) {
      const birth = 0.279 + 0.026 * Math.sin(i * 1.86)
      extent[i] =
        0.003 + 0.997 * travel(p, birth + 0.003, 0.483 + 0.037 * Math.cos(1.831 * i), 0.21)
      fronts[i] = ease(p, birth, birth + 0.078)
    }
    macro = 1 - travel(p, 0.284, 0.627, 0.071)
    flight = 1 - travel(p, 0.527, 0.956, 0.119)
    const orbit = travel(p, 0.39, 0.604, 0.094)
    const shift = travel(p, 0.531, 0.891, -0.077)
    const size = m ? Math.min(0.369, w * 0.837) : Math.min(0.857, w * 0.499)
    const dolly = m ? Math.min(0.931, w * 0.887) : Math.min(0.913, w * 0.769)
    scale =
      mix(size, dolly, flight) *
      (1 + macro * (m ? 2.013 : 1.609) + (m ? -0.058 : 0.217) * orbit * flight) *
      (1 - pull * 0.053)
    tilt = orbit * flight
    const yaw = 0.456 * flight - 0.527 * macro
    const pitch = 0.34 * flight + 0.187 * macro
    const bank = (0.299 - 0.098 * orbit) * flight
    angle.set(
      pitch + 0.093 * orbitAngle,
      yaw - 0.298 * orbitAngle,
      bank + 0.044 * orbitAngle,
      'ZXY',
    )
    turn.makeRotationFromEuler(angle)
    focus = macro * 0.136
    seat.set(m ? 0 : -w * 0.535 * shift, (m ? 0.427 : -0.043) * shift + 0.032 * flight + read)
    return { x: seat.x, y: seat.y, size: scale, macro, flight }
  }
  function place(out: T.Vector4, i: number, t: number, p: number) {
    // A slight longitudinal ripple survives only while the front travels
    // along the ridge. Use a perspective divide during the near orbit.
    const pulse = flight * Math.sin(8.7 * t + i * 0.391 + p * 11.413)
    point.set(
      out.x - focus,
      out.y - macro * 0.078 + 0.044 * macro * pulse,
      out.z - 0.094 + 0.022 * pulse,
    )
    point.applyMatrix4(turn)
    // The suspended arch opens along the diagonal on the way out of the
    // close shot. Its shoulders spread across the studio as the camera
    // clears the plane, carrying the low left tips down to the receiver.
    const x = out.x,
      y = out.y,
      z = out.z - 0.13
    point.x = mix(point.x, 0.965 * x + 0.591 * y - 0.117 * z - 0.077, tilt)
    point.y = mix(point.y, 0.274 * x + 0.872 * y + 0.165 * z + 0.068, tilt)
    point.z = mix(point.z, 0.481 * z - 0.634 * x + 0.574 * y, tilt)
    const lens = scale / Math.max(0.553, 1 - (0.071 + 0.337 * macro) * point.z)
    return out.set(
      seat.x + point.x * lens,
      seat.y + point.y * lens,
      point.z * (1 + 0.764 * macro),
      out.w *
        lens *
        (0.989 -
          0.034 * macro -
          0.161 * tilt +
          0.109 * ease(-out.x, 0.04, 0.72) * ease(-out.y, -0.31, 0.493) +
          0.062 * Math.sin(6.4 * t + 0.812 * i) +
          0.044 * pulse),
    )
  }
  function form(out: T.Vector4, i: number, u: number, p: number) {
    const t = mix(seeds[i], u, extent[i])
    place(ridge(i, t, out), i, t, p)
    const front = fronts[i]
    out.w *= front
    if (front < 1) {
      const slip = (1 - front) * 0.169
      out.x += slip * Math.sin(4.1 * t + 1.84 * i + p * 12)
      out.y += slip * Math.cos(2.47 * i + 6.8 * t + p * 10)
      out.z += slip
    }
    return front
  }
  return { camera, form }
}
