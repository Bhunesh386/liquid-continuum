export const names = [
  'hero',
  'earth',
  'thawline',
  'ai',
  'verdant',
  'lab',
  'about',
  'capabilities',
  'contact',
]
export const sequence = [
  'hero',
  'hero-earth',
  'earth',
  'earth-thaw',
  'thawline',
  'rover',
  'ice-ai',
  'ai',
  'ai-verdant',
  'verdant',
  'verdant-lab',
  'lab',
  'lab-about',
  'about',
  'about-cap',
  'capabilities',
  'cap-contact',
  'contact',
]
export const stable = names.map((n) => sequence.indexOf(n))
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
export function ease(p: number, a = 0, b = 1) {
  const x = clamp((p - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export function key(p: number, ...v: number[]) {
  const x = clamp(p) * (v.length - 1),
    i = Math.min(v.length - 2, Math.floor(x)),
    t = x - i
  function tangent(k: number) {
    const a = v[k] - v[k - 1],
      b = v[k + 1] - v[k]
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }
  return mix(v[i], v[i + 1], ease(t)) + t * (1 - t) * ((1 - t) * tangent(i) - t * tangent(i + 1))
}
export type Position = { s: number; p: number }
export function stops(h: number, mobile: boolean, extra: number[] = [], cinematic = true) {
  const lengths = mobile
    ? [80, 100, 90, 130, 90, 100, 60, 90, 120, 90, 110, 350, 90, 140, 70, 200, 90, 120]
    : cinematic
      ? [26, 239, 62, 222, 56, 287, 236, 63, 253, 66, 245, 237, 207, 60, 191, 66, 154, 80]
      : [100, 180, 120, 220, 120, 180, 120, 120, 200, 120, 200, 250, 150, 120, 120, 180, 150, 100]
  const out = [0]
  lengths.forEach((v, i) =>
    out.push(out[i] + Math.max((h * v) / 100, extra[stable.indexOf(i)] || 0)),
  )
  return out
}
export function locate(y: number, a: number[]): Position {
  const s = clamp(
    a.findLastIndex((x) => x <= y),
    0,
    a.length - 2,
  )
  return { s, p: clamp((y - a[s]) / (a[s + 1] - a[s])) }
}
export const pixel = ({ s, p }: Position, a: number[]) => mix(a[s], a[s + 1], p)
export function pose({ s, p }: Position) {
  const id = stable.indexOf(s)
  const before = stable.findLastIndex((n) => n < s)
  const opacity =
    id >= 0
      ? 1
      : s === 1
        ? 1 - ease(p, 0.186, 0.32) + ease(p, 0.684, 0.866)
        : s === 3
          ? 1 - ease(p, 0, 0.241) + ease(p, 0.702, 0.923)
          : s === 5
            ? 1 - ease(p, 0, 0.19)
            : s === 6
              ? ease(p, 0.75, 1)
              : 1 - ease(p, 0, 0.27) + ease(p, 0.74, 1)
  return {
    s,
    p,
    page: id >= 0 ? id : before + Number(p > 0.5),
    opacity,
    desktop: false,
    drive: s < 5 ? 0 : s === 5 ? p : 1,
    orbit: s === 0 ? 0 : s === 1 ? p : 1,
    descent: s < 3 ? 0 : s === 3 ? p : 1,
  }
}
export type Pose = ReturnType<typeof pose>
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
