import type { WebGLRenderer } from 'three'
import type { Position } from './timeline'
export const diagnostic = new URLSearchParams(location.search).get('diagnostic')
export const frozen = diagnostic === 'still'
export function record(
  renderer: WebGLRenderer,
  position: Position,
  stops: number[],
  tier: number,
  dt: number,
  work: number,
  y: number,
) {
  if (!diagnostic) return
  const { memory, render } = renderer.info
  const data = {
    ...position,
    stops,
    tier,
    dt,
    work,
    calls: render.calls,
    triangles: render.triangles,
    points: render.points,
    ...memory,
    y,
  }
  Object.assign(window, { continuum: data })
  window.dispatchEvent(new CustomEvent('continuum', { detail: data }))
}
