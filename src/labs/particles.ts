import { random, clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
import * as T from 'three'
import { field } from './view'
import { travel } from '../motion'

function software(c: Controls): Lab {
  const {
    canvas: { width: w, height: h },
    ctx: g,
  } = c
  const data = g.createImageData(w, h)
  const a = new Float32Array((c.mobile ? 12000 : 40000) * 4)
  let pulse = 0
  return {
    reset() {
      pulse = 0
      const r = random(142)
      for (let i = 0; i < a.length; i += 4) {
        const d = 0.48 * r() ** 0.7,
          t = d * 12 + (i % 12) * 0.524 + (r() + r() - 1) * 0.82 + (r() < 0.24 ? r() * 5 : 0)
        a[i] = 0.5 + (d * Math.cos(t) * w) / w
        a[i + 1] = 0.5 + d * Math.sin(t) * 0.74 - d * 0.34 * Math.cos(t)
        const orbit = 0.076 / (1 + 2 * d)
        a[i + 2] = -orbit * d * Math.sin(t)
        a[i + 3] = orbit * d * (0.74 * Math.cos(t) + 0.34 * Math.sin(t))
      }
    },
    act() {
      pulse = 1
    },
    step(dt) {
      pulse *= 0.955
      for (let i = 0; i < a.length; i += 4) {
        const x = c.x - a[i],
          y = c.y - a[i + 1],
          f =
            (((c.down ? 1 : pulse) * 0.0009 * (c.values.Force + 1)) / (x * x + y * y + 0.006)) *
            (c.mode === 1 ? -1 : 1)
        const ax = c.mode === 2 ? -y : x,
          ay = c.mode === 2 ? x : y
        for (let j = 0; j < 2; j++) {
          a[i + 2 + j] = clamp(a[i + 2 + j] * 0.976 + (j ? ay : ax) * f * dt, -0.65, 0.65)
          a[i + j] = (a[i + j] + a[i + 2 + j] * dt + 1) % 1
        }
      }
    },
    draw() {
      const d = data.data
      d.fill(0)
      for (let i = 0; i < a.length; i += 4) {
        const k = 4 * (Math.floor(a[i] * w) + w * Math.floor(a[i + 1] * h))
        d[k] += 175
        d[k + 1] += 176
        d[k + 2] = 255
        d[k + 3] += 102 + (i % 37) * 5
      }
      g.putImageData(data, 0, 0)
      g.globalCompositeOperation = 'lighter'
      for (let i = 0; i < a.length; i += 404) {
        const x = a[i] * w,
          y = a[i + 1] * h
        g.fillStyle = '#bcecff'
        g.fillRect(x, y, 2.1, 2.1)
      }
      const flare = g.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, h * 0.19)
      flare.addColorStop(0, '#f0fdff')
      flare.addColorStop(0.12, '#9ce2ff96')
      flare.addColorStop(1, '#0064ba00')
      g.fillStyle = flare
      g.fillRect(0, 0, w, h)
    },
  }
}

export function create(c: Controls, gpu?: T.WebGLRenderer): Lab {
  if (!gpu || gpu.getContext().isContextLost()) return software(c)
  const show = field(c, gpu)
  const camera = new T.Camera()
  const scene = new T.Group()
  const count = c.mobile ? 14200 : 46800
  const rng = random(142)
  const xyz = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 3)
  const g = new T.BufferGeometry()
  for (let i = 0; i < count; i++) {
    const t = i * 3
    // Randomness lives in each star's rest orbit. All other deformation
    // is a continuous function of age, pressure and the moving focus.
    const r = 0.021 + 1.37 * rng() ** 1.24
    const dust = i % 7 === 0
    const arm = i % 4
    const spread = (rng() + rng() + rng() + rng() - 2) * (dust ? 1.46 : 0.167)
    const a = arm * Math.PI * 0.5 - 5.966 * Math.sqrt(r + 0.031) + spread
    xyz[t] = r * Math.cos(a)
    xyz[t + 1] = r * Math.sin(a)
    xyz[t + 2] = (rng() - 0.5) * (dust ? 1.417 : 0.038 + 0.13 * r)
    seeds[t] = rng()
    seeds[t + 1] = rng()
    seeds[t + 2] = rng()
  }
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('seed', new T.BufferAttribute(seeds, 3))
  const u = {
    age: { value: 0 },
    force: { value: 0 },
    press: { value: 0 },
    pulse: { value: 0 },
    aim: { value: new T.Vector2() },
    origin: { value: new T.Vector2() },
    aspect: { value: c.canvas.width / c.canvas.height },
    density: { value: c.canvas.height / 610 },
    mode: { value: 0 },
    dive: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: u,
    vertexShader: `
   attribute vec3 seed;
   uniform vec2 aim,origin;
   uniform float age,force,press,pulse,aspect,density,mode,dive;
   varying float star,defocus,intensity,hue;
   mat2 rotate(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}

   void main(){
     float radius=length(position.xy);
     vec2 arm=rotate(age*(.033+.031/(.19+radius))+.72*dive)*position.xy;
     float height=position.z+.102*sin(5.62*arm.x+age*.47-1.49*arm.y)*dive;
     float front=height-.33*arm.y;
     float shift=1./max(.296,1.061-.427*front);
     vec2 p=vec2(arm.x,arm.y*.439+height*.347);
     p=rotate(.247)*p*mix(1.331,1.94,dive)*shift;
     p.x*=clamp(aspect*.614,.669,1.591);
     p.y+=.023-.081*dive;
     // The four spiral arms open into a continuous advancing fold as
     // the lens dives below the plane of the gallery miniature.
     float x=(seed.y*2.-1.)*aspect*1.166;
     float plane=seed.x;
     float h=(.47*sin(x*.965+.312*age+plane*2.3-.48)+.36*cos(plane*5.18+.329*age+x*.816)
        +.154*sin(plane*9.-x*.971+age*.581)+.094*position.y);
     float nearSide=cos(4.36*plane+x*.689+age*.197);
     h+=position.z*.604-.168;
     p=mix(p,vec2(x,h),dive);
     front=mix(front,.284*nearSide+position.z*.7,dive);
     vec2 to=aim-p;
     float reach=length(to);
     float push=press*force*exp(-reach*1.597);
     vec2 focus=mix(origin,aim,step(1.5,mode));
     float vortex=max(pulse,step(1.5,mode)*press*.794);
     float pull=(mode<.5?1.:-1.)*(1.-step(1.5,mode));
     float wave=sin(6.283*plane+age*1.6);
     p+=to*push*pull*(1.39+.264*wave)*(1.-vortex);
     p+=vec2(-to.y,to.x)*push*.333;
     // A continuous spiral funnel. Streamlines actually recede below
     // the focus, with a near shoulder and a much smaller throat.
     float u=clamp(radius/1.392,.0001,1.);
     float branch=mod(float(gl_VertexID),4.)*1.570796;
     float phi=branch-4.219*log(.137+u)+age*1.041+(.521+u*.231)*sin(plane*6.283)+.91*position.z;
     float depth=pow(1.-u,3.29);
     float rad=(.048+.028*plane+(1.687+.46*position.z)*u+.079*abs(position.z))*(.792+.249*force)*clamp(aspect,.645,1.);
     vec2 whirl=rotate(.269)*vec2(cos(phi)*rad,sin(phi)*rad*.564);
     whirl+=vec2(-.101,-.141)*depth+position.z*.333;
     whirl.y+=.322*sqrt(u)-.133+.196*sin(2.763*whirl.x+.41*age)*u;
     whirl.x+=.171*sin(whirl.y*3.79)*u;
     float mixV=smoothstep(.0,.832,vortex);
     p=mix(p,focus+whirl,mixV);
     front=mix(front,clamp(.427*sin(phi)*u-.18*depth+position.z*.483,-.97,.97),mixV);
     gl_Position=vec4(p.x/aspect,p.y,.0,1.);
     defocus=smoothstep(.127,.493,abs(front-.007));
     star=pow(seed.z,13.);
     float bright=1.158+3.047*star+.489*seed.y+.381*mixV;
     float cone=defocus*(1.437+15.*star);
     float size=max(1.,(bright+cone)*density*(.961+.684*max(.0,front)));
     gl_PointSize=clamp(size,1.,38.);
     float mass=.317+1.097*star+.19*seed.x;
     intensity=mass*(.93+.155*sin(age*1.13+seed.x*37.))*(1.-.49*depth*mixV)*(1.+mixV*.703);
     intensity*=mix(1.,smoothstep(.006,.179,u),mixV*.81);
     intensity*=1.-.37*defocus;
     hue=seed.x;
   }`,
    fragmentShader: `
    varying float star,defocus,intensity,hue;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float r=length(q);
      float iris=1.-smoothstep(.29,.493,r);
      float ring=exp(-abs(r-.38)*22.)*.103;
      float core=.78*(1.-smoothstep(.03,.36,r))+.38*iris;
      vec3 c=mix(vec3(.318,.659,.847),vec3(1.),min(1.,.107+.69*hue+star));
      gl_FragColor=vec4(c,intensity*mix(core,ring+.043*iris,defocus));
    }`,
  })
  const points = new T.Points(g, material)
  points.frustumCulled = false
  scene.add(points)
  let remaining = 0
  function aim() {
    u.aim.value.set((c.x * 2 - 1) * u.aspect.value, 1 - 2 * c.y)
  }
  return {
    act() {
      aim()
      u.origin.value.copy(u.aim.value)
      remaining = 1
      u.pulse.value = 1
    },
    step(dt) {
      u.age.value += dt
      remaining = Math.max(0, remaining - dt * 0.512)
      u.pulse.value = travel(remaining, 0.0, 0.658, 0.227)
      const force = c.down ? 1 : c.hover ? 0.672 : 0
      u.press.value += (force - u.press.value) * (1 - Math.exp(-dt * 9.4))
    },
    reset() {
      remaining = u.pulse.value = u.age.value = u.press.value = 0
      u.origin.value.set(0, 0)
    },
    draw() {
      aim()
      u.force.value = 0.254 + 0.0091 * c.values.Force
      u.mode.value = c.mode
      u.density.value = Math.min(1.94, gpu.domElement.height / 719) * (c.mobile ? 1.279 : 1.054)
      u.dive.value = travel(c.reveal ?? 1)
      show(scene, camera)
    },
    dispose() {
      g.dispose()
      material.dispose()
    },
  }
}
