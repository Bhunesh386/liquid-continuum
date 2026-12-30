export const exhibits = [
  'Liquid Glass',
  'Particle Universe',
  'Gravity Playground',
  'Generative Geometry',
  'Fluid Simulation',
  'Procedural Terrain',
  'Shader Playground',
  'Physics Sandbox',
]
export type Lab = {
  step: (dt: number) => void
  draw: () => void
  act: (drag: boolean) => void
  reset: () => void
  release?: () => void
  cancel?: () => void
  dispose?: () => void
}
export type Controls = {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  x: number
  y: number
  down: boolean
  hover?: boolean
  reveal?: number
  dx?: number
  dy?: number
  mobile: boolean
  values: Record<string, number>
  mode: number
  seed: number
}
export const specs: [string, string, string[], Record<string, number>][] = [
  [
    'Drag the surface to stretch it, then release.',
    'Ripple',
    [],
    { Thickness: 48, Distortion: 60 },
  ],
  [
    'Move to pull the stars. Press for a vortex.',
    'Pulse',
    ['Attract', 'Repel', 'Vortex'],
    { Force: 65 },
  ],
  [
    'Drag a launch vector or tap to use the speed and angle.',
    'Launch',
    [],
    { Mass: 45, Speed: 38, Angle: 15 },
  ],
  [
    'Drag to rotate the sculpture or change the curves.',
    'New seed',
    [],
    { Symmetry: 48, Twist: 45, Frequency: 50, Rotation: 35 },
  ],
  ['Move across the field to paint a current.', 'Inject dye', [], { Strength: 64, Viscosity: 24 }],
  [
    'Drag to orbit. Change the waterline or generate a landscape.',
    'Generate',
    [],
    { Elevation: 70, Roughness: 50, Water: 36, Rotation: 9 },
  ],
  [
    'Place the light and tune the surface.',
    'Move light',
    ['Ice', 'Silver', 'Cobalt'],
    { Distortion: 58, Speed: 35, Light: 65 },
  ],
  [
    'Drag a casting to throw it. Tap empty space to spawn.',
    'Spawn',
    ['Spawn', 'Select', 'Throw'],
    { Force: 65, Direction: 20 },
  ],
]
export function shuffle(n: number) {
  const result = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
