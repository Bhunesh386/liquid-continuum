import * as T from 'three'
import { travel } from '../motion'
import { mix } from '../timeline'
import { studioMap } from './crystal'

// The return passes through the lifted right eye. Match the lens and glass
// against a common rest cage while navigation changes the semantic anchor.
export function returnPath(t: number, m: boolean) {
  const roll = travel(t, 0.024, 0.274) * (1 - travel(t, 0.314, 0.572))
  const move = travel(t, 0.231, 0.587) * (1 - travel(t, 0.561, 0.97))
  const approach = travel(t, 0.28, 0.58) * (1 - travel(t, 0.575, 0.916))
  const zoom = 1 + move * 0.861 + approach * (m ? 2 : 1.694)
  const x = m ? 0.497 : 0.539,
    y = m ? 0.181 : 0.164
  return { roll, zoom, x, y, move }
}
export function through(data: Float32Array, grip: Float32Array, w: number, m: boolean, t: number) {
  const { roll, zoom, x, y, move } = returnPath(t, m)
  const shared = travel(t, 0.171, 0.492)
  for (let i = 0; i < data.length; i += 8) {
    const angle = (i / data.length) * Math.PI * 2
    const a = grip[i] + grip[i + 2] - 1
    const b = 1 - grip[i + 1] - grip[i + 3]
    const tail = Math.exp(-Math.pow((angle - 2.195) / 0.502, 2))
    const bow = roll * tail
    const shift = move * 0.074 * Math.sin(angle * 3 + t * 12)
    const k = zoom * (1 + shift)
    data[i] = (mix(data[i], a * w, shared) + w * (0.179 * bow - move * x)) * k
    data[i + 1] = (mix(data[i + 1], b, shared) - bow * (m ? 0.841 : 0.847) - move * y) * k
    data[i + 2] = mix(data[i + 2], grip[i + 4], shared) + 0.134 * bow
    const reach = 1 - 0.513 * bow
    data[i + 3] = mix(data[i + 3], grip[i + 5], shared) * Math.sqrt(k) * reach
    data[i + 4] = mix(data[i + 4], (grip[i] - grip[i + 2]) * w, shared) * k * reach
    data[i + 5] = mix(data[i + 5], grip[i + 3] - grip[i + 1], shared) * k * reach
    data[i + 6] += 0.28 * roll * Math.cos(angle * 4 + t * 6)
  }
}
export function returnLight() {
  const u = { centre: { value: new T.Vector4() }, clock: { value: 0 }, studioMap }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,1.,1.);}`,
      fragmentShader: `
   varying vec2 v;
   uniform vec4 centre;
   uniform float clock;
   uniform sampler2D studioMap;
   void main(){
     vec2 q=v-centre.xy;
     q.y-=q.x*.391;
     q*=vec2(1.46,2.68);
     float r=length(q);
     float scatter=smoothstep(.17,.52,clock);
     float reach=smoothstep(.254,.708,clock);
     vec2 st=q/(1.1+reach*4.);
     vec2 ray=st*.42+.5+.069*vec2(sin(7.*st.y+clock*6.),cos(5.*st.x-clock*4.));
     vec3 light=texture2D(studioMap,vec2(clamp(ray.x,.002,.994),.676+.318*clamp(ray.y,.004,.992))).rgb;
     float core=1.-smoothstep(max(0.,centre.z*.54-.072),centre.z+.118,r);
     float edge=exp(-abs(r-centre.z*.694)*3.8);
     vec3 dusk=vec3(.0314,.0392,.0471);
     vec3 porcelain=vec3(.961,.961,.949);
     vec3 col=mix(dusk,porcelain,core*scatter);
     col+=light*edge*scatter*.58+vec3(.067,.207,.286)*edge*scatter;
     col=mix(col,porcelain,smoothstep(.536,.609,clock));
     gl_FragColor=vec4(col,centre.w);
   }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -8
  function apply(t: number, m: boolean) {
    mesh.visible = t >= 0 && t < 0.821
    if (!mesh.visible) return
    const { x, y, move, zoom } = returnPath(t, m)
    u.centre.value.set(
      (1 - move) * x * zoom,
      (1 - move) * y * zoom,
      0.081 + 4.28 * travel(t, 0.291, 0.659),
      1 - travel(t, 0.608, 0.821),
    )
    u.clock.value = t
  }
  return { mesh, apply }
}
