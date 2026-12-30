import * as T from 'three'
import { clamp, ease, mix, random } from '../timeline'
import type { Controls } from './catalog'

// Seeded ridged noise. Shape the initial catchment around a meandering
// channel, then lift its two shoulders and the two distant summits.
export function landscape(n: number, seed: number, roughness: number) {
  const rng = random(seed)
  const phase = rng() * 6.28
  const field = new Float32Array(n * n)
  const ridges = new Float32Array(n * n)
  let amplitude = 0.523
  for (let octave = 0; octave < 7; octave++) {
    const cells = 4 << octave
    const map = Float32Array.from({ length: (cells + 1) ** 2 }, rng)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * cells) / n,
          y = (j * cells) / n,
          u = Math.floor(x),
          v = Math.floor(y)
        const t = ease(x - u, 0, 1),
          s = ease(y - v, 0, 1),
          k = v * (cells + 1) + u
        const z = mix(mix(map[k], map[k + 1], t), mix(map[k + cells + 1], map[k + cells + 2], t), s)
        field[j * n + i] += amplitude * z
        ridges[j * n + i] += amplitude * (1 - Math.abs(2 * z - 1))
      }
    amplitude *= 0.383 + 0.00372 * roughness
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i
      const x = (2 * i) / (n - 1) - 1,
        y = (2 * j) / (n - 1) - 1
      const river =
        0.144 * Math.sin(y * 5 + phase) +
        0.094 * Math.sin(8 * y + phase) -
        0.145 * y +
        0.148 * (field[k] - 0.56)
      const valley = ease(Math.abs(x - river), 0.019, 0.28)
      const alpine =
        1.479 * Math.exp(-4.73 * (x + 0.438) ** 2 - 6.87 * (y + 0.449) ** 2) +
        1.041 * Math.exp(-8.23 * (x - 0.412) ** 2 - 7.286 * (y + 0.183) ** 2)
      const hill = 0.172 + 0.144 * ((1 - y) * 0.5) + alpine
      field[k] = clamp(
        0.122 +
          valley *
            (0.109 +
              hill *
                (0.094 + 0.892 * ridges[k] + 0.584 * field[k]) *
                (0.365 +
                  0.635 * ease(Math.abs(x - river) + 0.174 * (ridges[k] - 0.43), 0.041, 0.415)) +
              0.115 * (field[k] - 0.41)),
        0.01,
        2.193,
      )
    }
  return field
}

const erosion = `     float hash(vec2 q){
       vec3 m=fract(q.xyx*vec3(.1031,.11369,.13787));
       m+=dot(m,m.yxz+21.31);
       return fract((m.x+m.y)*m.z);
     }
     float noise(vec2 p){
       vec2 f=fract(p),q=floor(p);
       f=f*f*(3.-2.*f);
       return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
     }
`
export function range(c: Controls, w: number) {
  const n = c.mobile ? 93 : 155
  const group = new T.Group()
  const top = new T.PlaneGeometry(2, 2, n - 1, n - 1)
  const vert = top.attributes.position
  const u = { water: { value: 0 }, phase: { value: 0 } }
  const shade = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `varying vec3 P,N;
     void main(){
       P=position;N=normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `varying vec3 P,N;
     uniform float water,phase;
${erosion}
     void main(){
       vec3 n=normalize(N);
       vec3 face=normalize(cross(dFdx(P),dFdy(P)));
       vec2 vein=P.xy+vec2(.472,-.728)*P.z;
       float detail=.484*noise(vein*41.)+.313*noise(vein*93.)+.203*noise(vein*202.);
       float strata=noise(vec2(P.x+.711*P.y+.393*P.z,P.z-.422*P.y)*vec2(31.,47.));
       if(P.z<water+.0001){
         float ripple=noise(vec2(P.x+.129*cos(P.y*9.),P.y-.032*detail)*vec2(14.34,107.)+vec2(0.,.744*phase));
         vec3 waterColor=mix(vec3(.012,.307,.442),vec3(.496,.921,.964),.196+.71*ripple*ripple);
         gl_FragColor=vec4(waterColor+.038*sin(P.y*76.+phase),1.);return;
       }
       n=normalize(mix(n,face,.247)+.312*(detail-.5)*vec3(1.,-.5,.278));
       float height=P.z-water;
       float grade=abs(n.z);
       float sun=clamp(dot(n,normalize(vec3(-.759,.13,.734))),.0,1.);
       vec3 grass=mix(vec3(.086,.134,.047),vec3(.471,.596,.172),smoothstep(.18,.779,detail));
       vec3 rock=mix(vec3(.075,.144,.184),vec3(.598,.544,.428),.48*detail+.52*strata);
       vec3 color=mix(grass,rock,smoothstep(.21,.48,height+.178*(1.-grade)-.094*strata));
       float snow=smoothstep(.418,.638,height+.29*(grade-.62)+.358*(detail-.441)+.182*(strata-.5));
       color=mix(color,vec3(.928,.973,1.),snow);
       float damp=smoothstep(.0,.023,height);
       color*=vec3(.168,.266,.398)+sun*vec3(.832,.761,.644);
       color*=.781+.331*damp;
       color+=vec3(.347,.274,.123)*(1.-smoothstep(.003,.047,height))*(.25+detail);
       color+=vec3(.031,.054,.088)*smoothstep(.13,.938,P.y);
       gl_FragColor=vec4(color,1.);
     }`,
  })
  group.add(new T.Mesh(top, shade))
  const edges = new T.BufferGeometry()
  const wall = new Float32Array(4 * n * 2 * 3),
    index = []
  for (let j = 0; j < 4; j++)
    for (let i = 1; i < n; i++) {
      const k = (j * n + i) * 2
      index.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  edges.setAttribute('position', new T.BufferAttribute(wall, 3))
  edges.setIndex(index)
  const cliff = new T.Mesh(
    edges,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `varying vec3 P; void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 P;
${erosion}
   void main(){
     vec2 section=vec2(P.x+P.y,P.z);
     float fault=noise(section*8.);
     float grain=noise(section*vec2(116.,27.));
     float band=noise(vec2(section.x*62.,section.y*4.)+.61*fault);
     float layer=noise(vec2(section.x*6.,section.y*72.+2.*fault));
     float side=step(.999,abs(P.x));
     vec3 rock=mix(vec3(.046,.069,.082),vec3(.754,.743,.66),.646*band+.232*grain+.173*layer);
     rock*=.497+.459*side+.243*noise(section*185.);
     gl_FragColor=vec4(rock*(.157+.882*smoothstep(-.24,.21,P.z)),1.);
   }`,
    }),
  )
  group.add(cliff)
  const nimbus = new T.TextureLoader().load('/assets/nimbus.webp')
  const veil = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { nimbus: { value: nimbus }, phase: u.phase },
      vertexShader: `
      uniform float phase;
      varying vec2 st;
      void main(){
        float i=float(gl_InstanceID);
        float wind=phase*.133+i*4.131;
        float j=mod(i,2.);
        vec3 start=vec3((2.*j-1.)*(.777+.088*sin(wind)),.644-.423*floor(i*.5)+.129*cos(wind),.541+.111*cos(2.7*i)+.061*sin(wind));
        vec4 pos=modelViewMatrix*vec4(start,1.);
        float s=.471+.154*sin(i*5.173);
        pos.xy+=position.xy*vec2(s,.467*s);
        st=vec2((uv.x*.96+.02+j)*.5,.98-.96*uv.y);
        gl_Position=projectionMatrix*pos;
      }`,
      fragmentShader: `
      uniform sampler2D nimbus;
      varying vec2 st;
      void main(){
        vec3 m=texture2D(nimbus,st).rgb;
        vec3 tint=mix(vec3(.421,.542,.631),vec3(.988,.997,1.),m.r)+m.g*.07;
        gl_FragColor=vec4(tint,pow(m.b,1.056)*.613*smoothstep(.0,.198,min(fract(st.x*2.),1.-fract(st.x*2.))));
      }`,
    }),
    6,
  )
  veil.frustumCulled = false
  group.add(veil)
  let shape = '',
    last = '',
    heights: Float32Array = new Float32Array()
  function update() {
    const v = c.values
    const key = c.seed + ',' + v.Roughness
    if (key !== shape) {
      heights = landscape(n, c.seed, v.Roughness)
      shape = key
    }
    const stamp = [key, v.Water, v.Elevation].join()
    if (last === stamp) return
    last = stamp
    u.water.value = -0.122 + v.Water * 0.00368
    for (let i = 0; i < heights.length; i++)
      vert.setZ(i, Math.max(u.water.value, heights[i] * (0.165 + v.Elevation * 0.00568) - 0.081))
    vert.needsUpdate = true
    top.computeVertexNormals()
    const attr = edges.attributes.position
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < n; i++) {
        const k = [i, n * i + n - 1, n * n - i - 1, n * (n - 1 - i)][j],
          id = (j * n + i) * 2
        attr.setXYZ(id, vert.getX(k), vert.getY(k), vert.getZ(k))
        attr.setXYZ(id + 1, vert.getX(k), vert.getY(k), -0.192)
      }
    attr.needsUpdate = true
    edges.computeBoundingSphere()
    top.computeBoundingSphere()
  }
  group.scale.setScalar(Math.min(0.695, w * 0.628))
  group.position.y = -0.121
  return {
    mesh: group,
    dispose() {
      nimbus.dispose()
    },
    draw(time: number, yaw: number, pitch: number) {
      update()
      u.phase.value = time
      group.rotation.set(
        -0.936 + clamp(pitch, -0.334, 0.469),
        0,
        c.values.Rotation * 0.062832 + yaw,
      )
    },
  }
}
