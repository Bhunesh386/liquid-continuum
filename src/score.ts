import { pose, type Position } from './timeline'
import { travel } from './motion'

// Define distance in authored time. A broader lobe gives a camera turn,
// occlusion or change of scale more of the native track. The positive
// floor keeps a non-zero velocity between overlapping moves.
function pace(...beats: [number, number, number][]) {
  const n = 512
  const length = new Float64Array(n + 1)
  for (let i = 1; i <= n; i++) {
    const t = (i - 0.5) / n
    let weight = 1
    for (const [peak, width, gain] of beats) {
      const x = (t - peak) / width
      weight += gain * Math.exp(-x * x)
    }
    length[i] = length[i - 1] + weight
  }
  return (fraction: number) => {
    const d = fraction * length[n]
    let a = 0,
      b = n
    while (b - a > 1) {
      const mid = (a + b) >> 1
      if (length[mid] < d) a = mid
      else b = mid
    }
    return (a + (d - length[a]) / (length[b] - length[a])) / n
  }
}
const timing: Partial<Record<number, (t: number) => number>> = {
  1: pace([0.082, 0.112, 1.5], [0.265, 0.127, 0.7], [0.445, 0.079, 1.94], [0.69, 0.16, 0.74]),
  3: pace([0.287, 0.156, 0.6], [0.482, 0.145, 1.33], [0.68, 0.162, 0.94]),
  5: pace([0.119, 0.14, 1.73], [0.464, 0.186, 0.68], [0.686, 0.11, 1.47], [0.889, 0.1, 0.75]),
  6: pace([0.153, 0.125, 1.15], [0.48, 0.164, 1.65], [0.679, 0.14, 1.17]),
  8: pace([0.253, 0.151, 1.17], [0.511, 0.173, 1.81], [0.752, 0.143, 0.75]),
  10: pace([0.231, 0.133, 0.73], [0.408, 0.098, 1.29], [0.61, 0.132, 1.54], [0.786, 0.108, 0.72]),
  12: pace([0.242, 0.126, 1.3], [0.405, 0.135, 1.4], [0.632, 0.152, 1.15]),
  14: pace([0.253, 0.14, 0.68], [0.474, 0.141, 1.56], [0.77, 0.129, 0.66]),
}

// The raw position survives resize, history, focus and dialog restoration.
// Typography and the renderer both consume this one directed projection.
export function directed(at: Position, desktop: boolean) {
  if (!desktop) return pose(at)
  const { s, p } = at
  const part = timing[s]?.(p) ?? p
  const view = pose({ s, p: part })
  view.desktop = true
  if (s === 0) view.orbit = 0.053 * p
  if (s === 1) view.orbit = 0.053 + 0.947 * part
  if (s === 4) view.drive = 0.052 * (0.56 * p + 0.44 * p * p)
  if (s === 5) view.drive = 0.052 + 0.948 * part
  return view
}

// Tangential motion on either side of a text anchor. The offsets run
// through zero at direct navigation, then feed into the next camera rail.
export function drift(s: number, p: number, anchor: number) {
  if (s === anchor - 1) return (p - 1) * 2.65 * travel(p, 0.61, 0.98)
  if (s === anchor) return p
  if (s === anchor + 1) return (1 + 2.65 * p) * (1 - travel(p, 0.012, 0.347))
  return 0
}
