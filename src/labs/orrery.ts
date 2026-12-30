import * as T from 'three'
import { random } from '../timeline'
import { release } from '../scenes/common'
import type { Controls } from './catalog'
import { field } from './view'

export type Orbit = {
  x: number
  y: number
  vx: number
  vy: number
  m: number
  radius: number
  surface: number
  trail: Float32Array
  head: number
  used: number
}

// Project the entire system through the same inclined plane, including
// pointer coordinates and velocity vectors. The simulation is isotropic.
export function dial(c: Controls) {
  const { width: w, height: h } = c.canvas
  const span = Math.min(w * 0.961, h * 1.502)
  const tilt = c.mobile ? 0.565 : 0.429
  const angle = c.mobile ? 0.546 : 0.371
  const co = Math.cos(angle),
    si = Math.sin(angle)
  const right = new T.Vector2(co, -si * tilt).multiplyScalar(span)
  const down = new T.Vector2(si, co * tilt).multiplyScalar(span)
  function project(x: number, y: number, out: T.Vector3) {
    return out.set(
      w * 0.5 + right.x * x + right.y * y,
      h * 0.5 + down.x * x + down.y * y,
      y * Math.sqrt(1 - tilt * tilt) * span,
    )
  }
  function unproject(x: number, y: number, out: T.Vector2) {
    return out.set((co * x + si * y) / span, (-si * x + co * y) / (tilt * span))
  }
  return { span, project, unproject, right, down, w, h }
}

const light = `
 varying vec2 st;
 varying vec3 toLight;
 varying float kind;
 uniform float age;
 float hash(vec3 p) {
   p=fract(p*vec3(.1031,.11369,.13787));
   p+=dot(p,p.yxz+19.19);
   return fract((p.x+p.y)*p.z);
 }
 float noise(vec3 p) {
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec2 c=vec2(0.,1.);
   return mix(
     mix(mix(hash(i),hash(i+c.yxx),f.x),mix(hash(i+c.xyx),hash(i+c.yyx),f.x),f.y),
     mix(mix(hash(i+c.xxy),hash(i+c.yxy),f.x),mix(hash(i+c.xyy),hash(i+1.),f.x),f.y),f.z);
 }
 void main(){
   float l=length(st);
   float pixel=clamp(fwidth(l),.007,.19);
   float body=1.-smoothstep(1.-.5*pixel,1.+.5*pixel,l);
   vec3 n=normalize(vec3(st.x,-st.y,sqrt(max(.0,1.-dot(st,st)))));
   float turn=age*.109+kind*1.773;
   vec3 p=n;
   p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
   if(kind<.5) {
     float rim=exp(-abs(l-.969)*16.);
     float f=0.;
     if(l<1.03){
       p+=.066*noise(6.*p+.12*age);
       f=.434*noise(6.*p)+.334*noise(23.*p)+.232*noise(57.*p);
     }
     vec3 star=mix(vec3(.121,.19,.247),vec3(1.,.91,.816),smoothstep(.182,.859,f));
     star+=vec3(.176,.191,.184)+rim*vec3(.871,.753,.581);
     float haze=exp(-1.822*abs(l-.986));
     float ray=pow(max(.0,1.-abs(st.y+.167*st.x)),34.)*.164;
     vec3 corona=vec3(.989,.873,.772)*(.628+.372*rim);
     float glow=(.556*haze+ray+.534*rim)*(1.-smoothstep(2.15,3.,l));
     gl_FragColor=vec4(mix(corona,star,body),body+(1.-body)*glow);
   }else{
     if(l>1.35)discard;
     vec3 sun=normalize(toLight);
     float day=dot(n,sun);
     float rim=smoothstep(.24,1.,l);
     float scatter=pow(max(.0,day*.634+.366),.486);
     float hill=noise(p*5.72)+.512*noise(p*13.6)+.38*noise(p*36.);
     float spray=noise(11.*p+2.*hill)+.6*noise(31.*p);
     float cloud=smoothstep(.819,1.26,spray);
     vec3 sea=vec3(.037,.135,.231);
     vec3 earth=mix(sea,vec3(.563,.582,.526),smoothstep(.907,1.092,hill));
     vec3 frost=mix(vec3(.27,.373,.461),vec3(.958,.943,.861),smoothstep(.379,1.261,hill));
     vec3 surface=mix(kind<1.5?earth:frost,vec3(.899,.967,1.),cloud);
     vec3 sky=vec3(.449,.739,.953)*rim;
     vec3 col=surface*(.055+vec3(1.288,1.24,1.161)*smoothstep(-.169,.744,day));
     col+=sky*(.075+.782*scatter)+vec3(.37,.396,.422)*pow(max(.0,day),9.);
     col+=vec3(.392,.703,1.)*pow(rim,7.)*(.18+.819*scatter);
     float edge=exp(-15.*max(.0,l-1.))*(.061+scatter*.563);
     gl_FragColor=vec4(mix(vec3(.414,.711,.898),col,body),body+(1.-body)*edge);
   }
 }
`

export function orrery(
  c: Controls,
  gpu: T.WebGLRenderer,
  map: ReturnType<typeof dial>,
  limit: number,
) {
  const { span, project, right, down, w, h } = map
  const camera = new T.OrthographicCamera(0, w, h, 0, 0.1, span * 12)
  camera.position.z = span * 6
  const age = { value: 0 },
    sun = { value: new T.Vector3() }
  const draw = field(c, gpu)
  const scene = new T.Scene()
  const disc = new T.PlaneGeometry(2, 2)
  const center = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
  const surface = new T.InstancedBufferAttribute(new Float32Array(limit), 1)
  disc.setAttribute('centerSize', center)
  disc.setAttribute('materialId', surface)
  const planets = new T.InstancedMesh(
    disc,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { age, sun },
      vertexShader: `
      attribute vec4 centerSize;
      attribute float materialId;
      uniform vec3 sun;
      varying vec2 st;
      varying vec3 toLight;
      varying float kind;
      void main(){
        st=position.xy*(materialId<.5?3.:1.36);
        kind=materialId;
        toLight=sun-centerSize.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(centerSize.xyz+vec3(st*centerSize.w,0.),1.);
      }`,
      fragmentShader: light,
    }),
    limit,
  )
  planets.frustumCulled = false
  planets.renderOrder = 2
  scene.add(planets)
  const dust = new T.BufferGeometry()
  const count = c.mobile ? 840 : 2240
  const rng = random(55)
  const pebbles = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pebbles[i * 3] = 6.2831853 * rng()
    pebbles[i * 3 + 1] =
      0.397 + 0.018 * (rng() + rng() + rng() - 1.5) + (i % 5 === 0 ? 0.042 * rng() : 0)
    pebbles[i * 3 + 2] = rng() ** 2
  }
  dust.setAttribute('position', new T.BufferAttribute(pebbles, 3))
  const belt = new T.Points(
    dust,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { age, sun, right: { value: right }, down: { value: down }, span: { value: span } },
      vertexShader: `
      uniform float age,span;
      uniform vec3 sun;
      uniform vec2 right,down;
      varying float intensity;
      void main(){
        float theta=position.x+age*sqrt(.045/pow(position.y,3.));
        vec2 p=vec2(cos(theta),sin(theta))*position.y;
        vec2 screen=vec2(dot(right,p),-dot(down,p));
        screen.y+=sin(theta*3.+position.z*172.)*span*.009;
        vec3 pos=sun+vec3(screen,p.y*span*.895);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        intensity=(.236+.834*position.z)*(.834+.712*p.y);
        gl_PointSize=1.64+3.19*position.z*position.z;
      }`,
      fragmentShader: `varying float intensity;
    void main(){
      float a=1.-smoothstep(.074,.493,length(gl_PointCoord-.5));
      gl_FragColor=vec4(.824,.911,1.,a*intensity);
    }`,
    }),
  )
  belt.frustumCulled = false
  scene.add(belt)

  const track = new T.BufferGeometry()
  const lines = new T.BufferAttribute(new Float32Array(limit * 129 * 6), 3)
  const power = new T.BufferAttribute(new Float32Array(limit * 129 * 2), 1)
  track.setAttribute('position', lines)
  track.setAttribute('weight', power)
  const indices = new T.BufferAttribute(new Uint16Array(limit * 128 * 6), 1)
  track.setIndex(indices)
  const arcs = new T.Mesh(
    track,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float weight; varying float opacity,transverse;
      void main(){opacity=abs(weight);transverse=sign(weight);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float opacity,transverse;
      void main(){gl_FragColor=vec4(.689,.886,1.,opacity*(1.-smoothstep(.064,.943,abs(transverse))));}`,
    }),
  )
  arcs.frustumCulled = false
  arcs.renderOrder = 1
  scene.add(arcs)
  const sorted: Orbit[] = []
  const p = new T.Vector3(),
    q = new T.Vector3()
  return {
    draw(bodies: Orbit[], elapsed: number) {
      age.value = elapsed
      project(bodies[0].x, bodies[0].y, sun.value)
      sun.value.y = h - sun.value.y
      sorted.length = 0
      sorted.push(...bodies)
      sorted.sort((a, b) => a.y - b.y)
      let top = 0,
        count = 0
      for (const [i, b] of sorted.entries()) {
        project(b.x, b.y, p)
        center.setXYZW(i, p.x, h - p.y, p.z, span * b.radius * (1 + 0.351 * Math.tanh(b.y)))
        surface.setX(i, b.surface)
        if (!b.surface) continue
        let dx = 0,
          dy = 0
        for (let j = 0; j <= b.used; j++) {
          if (j < b.used) {
            const k = ((b.head - j + 127) % 128) * 2
            project(b.trail[k], b.trail[k + 1], q)
          } else q.copy(p)
          const sx = q.x - p.x,
            sy = q.y - p.y
          const shine = 1 - j / 128
          const near = Math.max(0.0, p.z / span)
          const width =
            (0.884 + 0.721 * shine ** 3 + 0.633 * near) /
            Math.max(0.012, Math.hypot(dx + sx, dy + sy))
          const nx = (dy + sy) * width,
            ny = (dx + sx) * width
          lines.setXYZ(top, p.x + nx, h - p.y + ny, p.z)
          lines.setXYZ(top + 1, p.x - nx, h - p.y - ny, p.z)
          const v =
            (0.122 + 0.942 * shine ** 3 + 0.223 * near) * Math.min(1, (b.used - j) * 0.12 + 0.08)
          power.setX(top, -v)
          power.setX(top + 1, v)
          if (j) {
            indices.array[count++] = top - 2
            indices.array[count++] = top - 1
            indices.array[count++] = top
            indices.array[count++] = top
            indices.array[count++] = top - 1
            indices.array[count++] = top + 1
          }
          top += 2
          dx = sx
          dy = sy
          p.copy(q)
        }
      }
      indices.needsUpdate = true
      planets.count = bodies.length
      track.setDrawRange(0, count)
      lines.needsUpdate = power.needsUpdate = center.needsUpdate = surface.needsUpdate = true
      draw(scene, camera)
    },
    dispose() {
      release(scene)
    },
  }
}
