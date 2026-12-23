import * as T from 'three'
import { random, ease, mix, type Pose } from '../timeline'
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
   gl_PointSize=scale*(1.6+magnitude*9.);}
  `,
    fragmentShader: `uniform float fade;
  void main(){float r=length(gl_PointCoord-.5);
   vec3 c=mix(vec3(1.),vec3(.095,.548,.98),smoothstep(.0,.27,r));
   gl_FragColor=vec4(c,fade*(1.-smoothstep(.05,.5,r)));}`,
  })
  const stars = new T.Points(geo, mat)
  stars.frustumCulled = false
  mesh.add(stars)
  return {
    mesh,
    apply({ s, p }: Pose, w: number, m: boolean) {
      const landing = s === 10,
        collect = ease(p, 0.12, 0.54)
      const count = m ? (landing ? 720 : 980) : 1800
      geo.setDrawRange(0, count)
      mat.uniforms.scale.value = innerHeight / 545
      mat.uniforms.fade.value = landing
        ? 1 - ease(p, 0.78, 1)
        : ease(p, 0.01, 0.17) * (1 - ease(p, 0.46, 0.78))
      for (let i = 0; i < count; i++) {
        const [u, v, j] = seeds[i]
        const a = 19 * u + p * 4 + (i % 3) * 2.09
        if (landing) {
          const turn = ease(p, 0.51, 0.92)
          pos.setXYZ(
            i,
            mix((u - 0.5) * w * 2.1, w * (0.25 + v * Math.cos(a) * 0.62), turn),
            mix((v - 0.5) * 2.1, 0.32 * v * Math.sin(a) - 0.38, turn),
            j,
          )
        } else {
          const point = ridge(i % rows, u, w, m, ease(p, 0.36, 0.87))
          pos.setXYZ(
            i,
            mix(w * v * Math.cos(a), point.x, collect),
            mix(v * Math.sin(a), point.y, collect),
            j,
          )
        }
      }
      pos.needsUpdate = true
    },
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}
