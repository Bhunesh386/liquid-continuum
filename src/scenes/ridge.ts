import { Vector3 } from 'three'

// Bend parallel chords around a whorl. Particles and solid strands use the
// same coordinates, so reversing the scroll returns each drop to its ridge.
export const rows = 17
export function ridge(i: number, t: number, w: number, m: boolean, growth: number) {
  const y = (i - 8) * 0.113,
    x = (2 * t - 1) * Math.sqrt(1 - y * y),
    r = Math.hypot(x, y),
    a = -3.08 * Math.pow(Math.max(0, 1 - r), 1.79) - 0.42 + 0.044 * Math.sin(y * 5),
    u = x * Math.cos(a) - y * Math.sin(a),
    v = x * Math.sin(a) + y * Math.cos(a)
  const size = m ? Math.min(0.369, w * 1.02) : Math.min(0.87, w * 0.53)
  const ox = m ? 0 : -w * 0.531,
    oy = m ? 0.414 : -0.029
  const amplitude = 1 + 1.44 * (1 - growth)
  return new Vector3(
    size * (u * 0.76 + 0.23 * v) * amplitude + ox * growth,
    size * (v + 0.034 * Math.sin(7 * u + v * 3)) * amplitude + oy * growth,
    0.174 * (1 - r * r) + 0.025 * Math.sin(t * 7 + y * 6),
  )
}
