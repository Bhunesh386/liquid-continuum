import { travel } from '../motion'
// Projected rim shared by the transmitting mesh and the sky behind it.
export function aperture(o: number, m: boolean) {
  const sweep = Math.sin(Math.PI * o) ** 2
  const scale = 1 + 0.54 * travel(o, 0, 0.43, -0.22) - 0.54 * travel(o, 0.39, 0.97, 0.18)
  const height = m ? 1.45 : 2.03
  return {
    scale,
    sweep,
    x: 0.09 * sweep - 0.092 * travel(o, 0.27, 0.53) * (1 - travel(o, 0.54, 0.88)),
    y: -travel(o, 0.52, 1) * (m ? 0.46 : 0.303),
    radius: (m ? 0.174 : 0.181) + 0.048 * sweep,
    slope: (m ? 0.23 : 0.395) - 0.23 * sweep + 0.22 * sweep * Math.sin(6.283 * o + 0.48),
    height,
  }
}
