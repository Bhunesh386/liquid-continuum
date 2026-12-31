import { contactField, flex } from '../render/contactField'
import * as T from 'three'
import { mix } from '../timeline'
import { travel } from '../motion'
import { cutGlass, crystal, studioMap } from '../render/crystal'
import { release } from './common'

// The arm that uncoils below the portal follows the two switchbacks of
// the royal road. Coordinates specify the projected centre, physical
// depth along the camera, and half breadth in viewport-height units.
const entering = [
  [-0.13, 1.49, 0.6, 0.293],
  [0.111, 1.173, 0.72, 0.248],
  [0.295, 0.911, 1.074, 0.137],
  [0.428, 0.723, 1.338, 0.084],
  [0.578, 0.593, 1.813, 0.052],
  [0.757, 0.488, 2.469, 0.037],
  [0.814, 0.399, 3.324, 0.023],
  [0.792, 0.34, 4.891, 0.016],
  [0.751, 0.292, 6.138, 0.011],
  [0.688, 0.283, 8.334, 0.0068],
  [0.66, 0.264, 9.92, 0.006],
  [0.718, 0.251, 11.31, 0.005],
  [0.718, 0.238, 13.42, 0.0042],
  [0.677, 0.244, 14.87, 0.003],
  [0.65, 0.246, 15.79, 0.0001],
]
const settling = [
  [1.171, 1.16, 1, 0.154],
  [0.822, 0.987, 1.427, 0.139],
  [0.646, 0.827, 2.103, 0.101],
  [0.672, 0.702, 2.867, 0.063],
  [0.941, 0.611, 3.37, 0.044],
  [0.962, 0.521, 4.26, 0.034],
  [0.945, 0.47, 5.12, 0.021],
  [0.726, 0.446, 6.37, 0.016],
  [0.779, 0.386, 7.824, 0.011],
  [0.865, 0.363, 9.97, 0.0084],
  [0.731, 0.342, 11.482, 0.0061],
  [0.561, 0.359, 13.59, 0.0049],
  [0.689, 0.322, 15.21, 0.0044],
  [0.65, 0.307, 17.63, 0.0029],
  [0.594, 0.304, 19.94, 0.0001],
]
const spilling = [
  [-0.191, 1.42, 0.673, 0.262],
  [0.144, 1.142, 0.77, 0.188],
  [0.392, 0.954, 0.913, 0.136],
  [0.541, 0.787, 1.139, 0.089],
  [0.761, 0.693, 1.481, 0.063],
  [0.884, 0.576, 2.053, 0.048],
  [0.8, 0.461, 2.556, 0.034],
  [0.683, 0.395, 3.05, 0.024],
  [0.526, 0.378, 3.88, 0.016],
  [0.457, 0.345, 4.98, 0.012],
  [0.628, 0.306, 5.991, 0.01],
  [0.654, 0.282, 6.88, 0.007],
  [0.562, 0.263, 7.54, 0.0054],
  [0.593, 0.246, 8.962, 0.0045],
  [0.61, 0.244, 10.31, 0.0001],
]
const over = [
  [-0.02, 1.45, 0.319, 0.219],
  [0.168, 1.271, 0.413, 0.166],
  [0.332, 1.085, 0.446, 0.128],
  [0.516, 0.936, 0.49, 0.103],
  [0.626, 0.856, 0.575, 0.068],
  [0.694, 0.797, 0.669, 0.049],
  [0.727, 0.694, 0.717, 0.041],
  [0.686, 0.605, 0.786, 0.034],
  [0.614, 0.533, 0.853, 0.028],
  [0.59, 0.486, 0.915, 0.019],
  [0.615, 0.444, 0.951, 0.017],
  [0.62, 0.411, 1.014, 0.009],
  [0.602, 0.377, 1.036, 0.006],
  [0.587, 0.359, 1.067, 0.005],
  [0.574, 0.335, 1.099, 0.0001],
]
export function valleyRoad(line: Float32Array, p: number, t: number, m: boolean) {
  const unroll = travel(p, 0.512, 0.927, -0.186)
  const arrive = travel(p, 0.769, 1, 0.292)
  const takeoff = travel(t, 0, 0.232, -0.21),
    plunge = travel(t, 0.168, 0.412, 0.023)
  const aim = travel(t, 0.192, 0.526)
  for (let i = 0; i < entering.length; i++) {
    const j = i * 4
    for (let a = 0; a < 4; a++) {
      const from = entering[i][a],
        home = settling[i][a],
        flight = spilling[i][a],
        down = over[i][a]
      const turning = mix(from, flight, unroll)
      line[j + a] = mix(mix(mix(turning, home, arrive), flight, takeoff), down, plunge)
    }
    if (m) {
      line[j] = 0.511 + (line[j] - 0.566) * 0.942 + 0.067 * (1 - arrive)
      line[j + 1] -= (0.116 * arrive - 0.084) * Math.max(0.0, 1 - i * 0.129)
      line[j + 3] *= 0.614
    }
    line[j + 3] *= 1 - 0.931 * aim * (i / 15) ** 3
    const pull = travel(t, 0.39, 0.534, -0.1)
    const hx = 0.608 + 0.033 * pull
    const hy = 0.433 + 0.049 * pull
    const draw = travel(t, 0.356 + 0.034 * (1 - i / 14), 0.54, 0.13)
    line[j] = mix(line[j], hx + 0.004 * (i - 7), draw)
    line[j + 1] = mix(line[j + 1], hy - 0.007 * (i - 7), draw)
    line[j + 3] *=
      (1 - travel(t, 0.424, 0.538)) *
      (1 - travel(t, 0.4, 0.474) * (1 - travel(i, 0, 4.3))) *
      (1 + 0.333 * pull * Math.sin(0.76 * i + 8 * draw))
  }
}

const approachTurn = [
  [-0.083, 0.278],
  [0.089, 0.198],
  [0.19, 0.121],
  [0.169, 0.054],
  [0.104, 0.029],
  [0.05, 0.029],
  [-0.04, 0.019],
  [0.026, 0.01],
  [0.073, -0.003],
  [0.025, -0.007],
  [0, 0],
]
export function rill() {
  const gate = new T.Vector3()
  const contact = contactField()
  const u = {
    ...contact.u,
    line: { value: new Float32Array(60) },
    aspect: { value: 1 },
    age: { value: 0 },
    transmit: { value: 0 },
    windowMap: { value: null as T.Texture | null },
    cutGlass,
    studioMap,
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
   uniform vec4 line[15];
   uniform float age,aspect;
   varying vec2 v;
   varying vec3 axis;
   varying vec4 clip;
   varying float reach;
   ${flex}
   vec4 get(int i){ return line[clamp(i,0,14)]; }
   void main(){
     v=uv;
     float f=.014+13.971*uv.x;
     int i=int(floor(f));
     float t=fract(f),u=1.-t;
     vec4 a=get(i-1),b=get(i),c=get(i+1),d=get(i+2);
     vec4 p=(a*u*u*u+b*(4.-6.*t*t+3.*t*t*t)+c*(1.+3.*t+3.*t*t-3.*t*t*t)+d*t*t*t)/6.;
     vec4 slope=(b-a)*(.5*u*u)+(c-b)*(.5+u*t)+(d-c)*(.5*t*t);
     vec2 direction=normalize(slope.xy*vec2(aspect,-1.));
     vec2 side=vec2(-direction.y,direction.x);
     float a1=6.2831853*uv.y;
     float h=cos(a1),z=sin(a1);
     float twist=sin(f*1.491-age*.741);
     vec2 q=vec2((p.x-.5)*aspect,.5-p.y)+side*p.w*(h+.038*twist+.063*z*h);
     float radius=2.*p.z*p.w/projectionMatrix[1][1];
     float depth=p.z-radius*(.521*z+.152*h*twist+.043*sin(3.*a1+1.4*f-age));
     reach=p.w;
     axis=vec3(side,twist);
     vec3 point=vec3(q*2.*depth/projectionMatrix[1][1],-depth);
     clip=projectionMatrix*vec4(point,1.);
     // The lens shift is already included when projecting the gate.
     clip.xy+=projectionMatrix[2].xy*clip.w;
     clip=deflect(clip);gl_Position=clip;
   }`,
    fragmentShader: `
    uniform float age,aspect,transmit;
    uniform sampler2D windowMap;
    varying vec2 v;
    varying vec3 axis;
    varying vec4 clip;
    varying float reach;
    ${crystal}
    void main(){
      float a=6.2831853*v.y,t=28.*v.x;
      float x=cos(a),z=sin(a);
      vec2 along=vec2(axis.y,-axis.x);
      float ridge=.097*sin(4.*a+t-age*1.71)+.054*cos(6.*a+t*.784-age)+.026*sin(9.*a-.531*t+age);
      if(cutGlass)ridge*=.51;
      vec3 n=normalize(vec3(axis.xy*(.614*x+ridge-axis.z*.137)+along*(.102*sin(.874*t+2.*a-age)),z));
      vec3 ray=refract(vec3(.0,.0,-1.),n,1./1.456);
      vec3 back=normalize(vec3(axis.xy*(.489*x-.843*ridge)+along*.211*cos(t-a-age),-.969));
      vec2 pos=clip.xy/clip.w*.5+.5;
      vec2 address=pos+ray.xy*(.068+1.17*reach)/vec2(aspect,1.);
      vec3 field=mix(vec3(.479,.68,.791),texture2D(windowMap,clamp(address,.001,.999)).rgb,transmit);
      vec3 band=crystal(n,ray,back,field,vec3(t*.33,axis.z,v.y),.058,.659);
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float spark=pow(max(.0,dot(r,normalize(vec3(-.54,.438,.731)))),26.);
      float silk=pow(max(.0,dot(r,normalize(vec3(.338,.491,.976)))),19.);
      vec3 sky=mix(vec3(.113,.392,.564),vec3(.937,.98,1.),smoothstep(-.73,.948,r.y));
      band=surroundings(windowMap,pos,n,back,band,transmit);
      vec3 c=mix(band,sky,cutGlass?.063:.291)+spark*vec3(1.382,.811,.338)+silk*vec3(.241,.702,.941);
      float glimmer=pow(max(.0,sin(12.*a+1.138*t-age*.876)),14.);
      float caustic=pow(max(.0,sin(6.*a-.459*t+.9*age)),7.);
      c+=vec3(.65,.539,.427)*glimmer*(.225+.775*caustic);
      c+=vec3(.396,.328,.197)*caustic*(.6+.4*sin(1.07*t+age));
      c+=(cutGlass?.36:1.)*vec3(.027,.248,.368)*pow(max(.0,sin(t*.479+2.*a-age*1.656)),15.);
      float filament=sin(28.*a-.479*t+3.71*ridge-age*.724);
      c+=vec3(.29,.282,.254)*pow(max(.0,filament),13.)*(.62+.38*sin(t-1.477*age));
      gl_FragColor=vec4(c,1.);
    }`,
  })
  const high = new T.PlaneGeometry(1, 1, 181, 16),
    compact = new T.PlaneGeometry(1, 1, 110, 12)
  const mesh = new T.Mesh(high, mat)
  mesh.frustumCulled = false
  return {
    mesh,
    interact: contact.interact,
    hit(x: number, y: number) {
      const stations = u.line.value
      const w = u.aspect.value
      for (let i = 4; i < stations.length; i += 4) {
        const dx = w * (stations[i] - stations[i - 4]),
          dy = stations[i + 1] - stations[i - 3]
        const a = w * (x - stations[i - 4]),
          b = 1 - y - stations[i - 3]
        const t = T.MathUtils.clamp((dx * a + dy * b) / Math.max(0.00001, dx * dx + dy * dy), 0, 1)
        if (Math.hypot(a - t * dx, b - t * dy) < stations[i + 3] + 0.009) return true
      }
      return false
    },
    view(tex: T.Texture | null) {
      u.transmit.value = tex ? 1 : 0
      u.windowMap.value = tex
    },
    apply(p: number, t: number, w: number, m: boolean, age: number, camera: T.PerspectiveCamera) {
      mesh.geometry = m ? compact : high
      mesh.visible = t < 0.541
      u.aspect.value = w
      u.age.value = age
      const road = u.line.value
      valleyRoad(road, p, t, m)
      // Attach the tail to the gate during the turn. The last stations
      // detach only as the camera plunges over the spring.
      if (t < 0.336) {
        camera.updateMatrixWorld()
        gate.set(3.86, 3.356, -22.161).project(camera)
        const dx = gate.x * 0.5 + 0.5 - road[56],
          dy = 0.5 - gate.y * 0.5 - road[57]
        for (let i = 4; i < 15; i++) {
          const gain = travel(i, 4.08, 8.387) * (1 - travel(t, 0.164, 0.336))
          road[i * 4] += dx * gain
          road[i * 4 + 1] += dy * gain
          const turn = (1 - travel(p, 0.637, 0.819)) * travel(i, 3, 5)
          const [a, b] = approachTurn[i - 4]
          road[i * 4] = mix(road[i * 4], 0.5 + gate.x * 0.5 + a, turn)
          road[i * 4 + 1] = mix(road[i * 4 + 1], 0.5 - gate.y * 0.5 + b, turn)
        }
      }
    },
    dispose() {
      mesh.geometry = high
      release(mesh)
      compact.dispose()
    },
  }
}
