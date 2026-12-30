import { travel } from '../motion'
import * as T from 'three'
import { random, ease, mix, type Pose } from '../timeline'
import { release } from './common'
import { beads } from './beads'
import { undertow } from './undertow'
import { ridge, rows } from './ridge'
export async function particles() {
  const mesh = new T.Group(),
    rng = random(6)
  const geo = new T.BufferGeometry()
  const seeds = Array.from({ length: 1800 }, () => [rng(), rng(), rng()])
  const pos = new T.BufferAttribute(new Float32Array(seeds.length * 3), 3)
  geo.setAttribute('position', pos)
  const mag = new T.Float32BufferAttribute(
    seeds.map((a) => a[2] ** 8),
    1,
  )
  geo.setAttribute('magnitude', mag)
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { fade: { value: 0 }, scale: { value: 1 } },
    vertexShader: `attribute float magnitude;uniform float scale;void main(){
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_PointSize=scale*(1.6+magnitude*9.)*(1.+position.z*.56);}
  `,
    fragmentShader: `uniform float fade;
  void main(){vec2 q=gl_PointCoord-.5;
   float r=length(q);
   vec3 c=mix(vec3(1.),vec3(.095,.548,.98),smoothstep(.0,.27,r));
   c+=vec3(.46,.82,1.)*exp(-length(q+vec2(.14,.16))*17.);
   gl_FragColor=vec4(c,fade*(1.-smoothstep(.05,.5,r)+.38*exp(-abs(r-.35)*35.)));}`,
  })
  const stars = new T.Points(geo, mat)
  stars.frustumCulled = false
  mesh.add(stars)
  const water = new T.Group()
  const drops = beads(water)
  const wake = undertow(water)
  mesh.add(water)
  return {
    mesh,
    pane: drops.pane,
    sync: drops.sync,
    apply({ s, p }: Pose, w: number, m: boolean, time: number) {
      water.visible = s === 10 || s === 11
      stars.visible = !water.visible
      if (water.visible) {
        const t = s === 10 ? p : 1
        wake(t, w, m, time)
        drops.apply(t, w, m, time, s === 11 ? p : 0)
        return
      }
      drops.pane.mesh.visible = false
      const count = m ? 980 : 1800
      geo.setDrawRange(0, count)
      mat.uniforms.scale.value = innerHeight / 545
      mat.uniforms.fade.value = ease(p, 0.01, 0.17) * (1 - ease(p, 0.46, 0.78))
      for (let i = 0; i < count; i++) {
        const [u, v, j] = seeds[i]
        const delay = 0.16 * j + 0.038 * Math.sin(i)
        const collect = travel(p, 0.066 + delay, 0.51 + delay, 0.28)
        const arm = (i % 3) * 2.094
        const spiral = 4 * collect * (1 - collect)
        const a = 15 * u + collect * (3.7 + 2.2 * j) + arm + time * 0.076
        const depth = 0.55 + 1.17 * j
        const radial = depth * (v + 0.13 * Math.sin(u * 11 + p * 4))
        {
          const point = ridge(i % rows, u, w, m, ease(p, 0.36, 0.87))
          pos.setXYZ(
            i,
            mix(w * radial * Math.cos(a), point.x, collect) +
              spiral * w * (0.38 * Math.cos(arm + p * 4) + 0.12 * Math.sin(u * 6.28)),
            mix(radial * Math.sin(a), point.y, collect) +
              spiral * (0.29 * Math.sin(arm + p * 4) - 0.14 * Math.cos(u * 6.28)),
            mix(j, point.z, collect) + 0.31 * spiral * Math.cos(a),
          )
        }
      }
      pos.needsUpdate = true
    },
    dispose() {
      drops.dispose()
      release(drops.pane.mesh)
      release(mesh)
    },
  }
}
