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
    cy: key(o, 0.436, 0.394, 0.491, 0.51, m ? 0.422 : 0.033, m ? 0.384 : -0.19),
    span: width * key(o, 0.44, 0.419, 0.519, 0.538, 0.73, m ? 0.64 : 0.884),
    radius: key(o, 0.29, 0.299, 0.455, 0.32, m ? 0.221 : 0.662, m ? 0.199 : 0.777),
    slope: key(o, 0.44, 0.665, 0.596, 0.56, 0.326, m ? 0.211 : 0.25) * (m ? 0.61 : 1),
    breadth: key(o, 0.051, 0.082, 0.17, 0.036, 0.023, 0.019),
    depth: key(o, 0.079, 0.121, 0.169, 0.046, 0.023, 0.024) * (m ? 0.7 : 1),
    bank: key(o, 0, 0.088, 0.038, 0.008, 0, 0),
    horizon,
  }
}
