import { PerspectiveCamera, Vector3 } from 'three'
import { clamp, mix } from '../timeline'
type XYZ = [number, number, number]

// Natural cubic through world-space controls, parameterised by chord length.
// Solve the tridiagonal system once, then invert a sampled distance table.
export function rail(...controls: XYZ[]) {
  const points = controls.map((p) => new Vector3(...p)),
    last = points.length - 1
  const h = points.slice(1).map((v, i) => v.distanceTo(points[i]))
  const second = points.map(() => new Vector3()),
    upper = [0]
  for (let i = 1; i < last; i++) {
    const a = h[i - 1],
      b = h[i],
      denom = 2 * (a + b) - a * upper[i - 1]
    upper[i] = b / denom
    second[i]
      .addScaledVector(points[i + 1], 6 / b)
      .addScaledVector(points[i - 1], 6 / a)
      .addScaledVector(points[i], -6 * (1 / a + 1 / b))
      .addScaledVector(second[i - 1], -a)
      .divideScalar(denom)
  }
  for (let i = last - 1; i > 0; i--) second[i].addScaledVector(second[i + 1], -upper[i])
  function point(t: number, out: Vector3) {
    const i = Math.min(last - 1, Math.floor(t)),
      b = t - i,
      a = 1 - b,
      k = (h[i] * h[i]) / 6
    return out
      .lerpVectors(points[i], points[i + 1], b)
      .addScaledVector(second[i], k * (a * a * a - a))
      .addScaledVector(second[i + 1], k * (b * b * b - b))
  }
  const count = last * 192,
    lengths = new Float64Array(count + 1)
  const old = points[0].clone(),
    sample = new Vector3()
  for (let i = 1; i <= count; i++) {
    point(i / 192, sample)
    lengths[i] = lengths[i - 1] + sample.distanceTo(old)
    old.copy(sample)
  }
  return (u: number, out = new Vector3()) => {
    const d = clamp(u) * lengths[count]
    let lo = 0,
      hi = count
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (lengths[mid] < d) lo = mid
      else hi = mid
    }
    return point(mix(lo, hi, (d - lengths[lo]) / (lengths[hi] - lengths[lo])) / 192, out)
  }
}

// Independent focus rail for lead and follow-through. Roll is absolute, never accumulated.
export function frameShot(
  camera: PerspectiveCamera,
  w: number,
  eye: Vector3,
  focus: Vector3,
  fov: number,
  roll = 0,
  x = 0,
  y = 0,
) {
  camera.position.copy(eye)
  camera.lookAt(focus)
  camera.rotateZ(roll)
  camera.fov = fov
  camera.setViewOffset(1000 * w, 1000, x * w * 1000, y * 1000, 1000 * w, 1000)
}
