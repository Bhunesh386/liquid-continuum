import { travel } from '../motion'
// Projected rim shared by the transmitting mesh and the sky behind it.
export function aperture(o: number, m: boolean) {
  const sweep = Math.sin(Math.PI * o) ** 2
  const scale =
    1 +
    0.36 * travel(o, 0.03, 0.24) -
    0.47 * travel(o, 0.24, 0.43) +
    0.69 * travel(o, 0.43, 0.72) -
    0.631 * travel(o, 0.69, 1)
  const horizon = travel(o, 0.61, 1)
  const height = m ? 1.45 : 2.03
  return {
    scale,
    span: 0.464 + (m ? 0.166 : 0) * horizon,
    horizon,
    sweep,
    x: 0.045 * sweep - 0.052 * travel(o, 0.27, 0.53) * (1 - travel(o, 0.54, 0.88)),
    y: -travel(o, 0.52, 1) * (m ? 0.255 : 0.218),
    radius: (m ? 0.152 : 0.149) + 0.048 * sweep + (m ? 0.049 : 0.052) * horizon,
    slope:
      (m ? 0.23 + 0.158 * horizon : 0.438) -
      0.11 * sweep +
      0.34 * sweep * Math.sin(6.283 * o + 0.48),
    height,
  }
}
