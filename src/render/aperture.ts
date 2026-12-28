import { key } from '../timeline'
import { travel } from '../motion'

// Centre, thickness and tilt of the same projected opening in the glass and sky.
// Radii are in viewport fractions, Y up. The lens closes around the horizon
// in portrait, while on a wide screen the lower arc passes under the camera.
export function aperture(o: number, m: boolean) {
  const horizon = travel(o, 0.51, 0.94)
  const width = m ? 1 + 0.27 * horizon : 1
  return {
    cx: key(o, 0.57, 0.505, 0.556, 0.503, m ? 0.51 : 0.61, m ? 0.48 : 0.72),
    cy: key(o, 0.436, 0.399, 0.491, 0.459, m ? 0.422 : 0.063, m ? 0.394 : -0.156),
    span: width * key(o, 0.44, 0.417, 0.52, 0.517, 0.799, m ? 0.64 : 0.884),
    radius: key(o, 0.29, 0.281, 0.449, 0.372, m ? 0.221 : 0.686, m ? 0.199 : 0.835),
    slope: key(o, 0.44, 0.631, 0.596, 0.574, 0.363, m ? 0.211 : 0.374) * (m ? 0.61 : 1),
    breadth: key(o, 0.051, 0.082, 0.17, 0.036, 0.023, 0.019),
    depth: key(o, 0.079, 0.121, 0.169, 0.046, 0.033, 0.028) * (m ? 0.7 : 1),
    bank: key(o, 0, 0.088, 0.038, 0.008, 0, 0),
    horizon,
  }
}
