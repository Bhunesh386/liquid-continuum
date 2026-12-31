import * as T from 'three'
import { mix, random } from '../timeline'
import { travel } from '../motion'
import { cutGlass, crystal, studioMap } from './crystal'

// Continue the leading half of the orbit in camera coordinates. On the
// descending pass its tangent banks from nearly horizontal to nearly vertical.
// The back half leaves under the lens before the strand breaks into facets.
export function iceRoute(w: number, m: boolean, d: number, drive: number) {
  const lift = travel(d, 0, 0.259)
  const bend = travel(d, 0.145, 0.419)
  const plunge = travel(d, 0.338, 0.634, 0.04)
  const seat = travel(d, 0.575, 0.94, -0.12)
  const leave = 0.31 * travel(drive, 0, 0.286, -0.02) + 0.69 * travel(drive, 0.359, 0.48)
  const paper = travel(d, 0.65, 0.806) * (1 - travel(drive, 0.082, 0.214))
  const freeze = travel(d, 0.235, 0.637)
  const widen = travel(d, 0.33, 0.582) * (1 - travel(d, 0.609, 0.88))
  function turn(t: number) {
    const x = 1 - t
    const orbit = 0.884 - 1.245 * x + 0.351 * x * x
    const wall = m
      ? 0.819 - 0.555 * x + 0.039 * Math.cos(5.71 * x - 2.08)
      : 0.824 -
        0.396 * t -
        0.205 / (1 + Math.exp(-19 * (t - 0.327))) +
        0.023 * Math.sin(10.3 * t + 0.2)
    const u = m ? x : mix(0.974 - 0.617 * t + 0.074 * Math.sin(4 * t), wall, seat)
    const v = m ? mix(0.914 - 0.72 * x, wall, seat) : t
    return [
      mix(x, u, plunge) + (m ? 0.03 : 1.22) * leave,
      mix(orbit, v, plunge) + (m ? 1.18 : 0.064) * leave,
    ]
  }
  function apply(data: Float32Array, k: number, sx: number, sy: number) {
    // Only the upper lip crosses the frame. In portrait the lower lip is
    // still visible at the start, and descends past the bottom first.
    if (sy < 0) {
      data[k + 1] -= lift * 1.91
      return
    }
    const t = 0.5 - 0.901 * sx
    const [px, py] = turn(t),
      [qx, qy] = turn(t + 0.001)
    const dx = (qx - px) * w,
      dy = qy - py
    const length = Math.sqrt(dx * dx + dy * dy)
    const weight =
      0.83 +
      0.21 * Math.sin(9.64 * t + 0.17) +
      0.128 * Math.cos(17.13 * t - 0.67) +
      0.155 * Math.sin(23 * t - 4.9 * d) +
      0.1 * Math.sin(38 * t - 7.5 * d) +
      seat *
        (0.55 * Math.exp(-(((t - 0.121) / 0.097) ** 2)) +
          0.21 * Math.exp(-(((t - 0.866) / 0.076) ** 2)))
    const offset = (m ? 0.564 : 1) * weight * (0.069 + 0.047 * t + 0.044 * widen + 0.102 * leave)
    data[k] = mix(data[k], (2 * px - 1) * w, bend)
    data[k + 1] = mix(data[k + 1] + 0.273 * lift, 1 - 2 * py, bend)
    data[k + 2] = mix(data[k + 2], 0.32 + 0.217 * t, bend)
    data[k + 3] = mix(data[k + 3], offset * 0.93, bend)
    data[k + 4] = mix(data[k + 4], (-dy * offset) / length, bend)
    data[k + 5] = mix(data[k + 5], (-dx * offset) / length, bend)
    data[k + 6] = mix(
      data[k + 6],
      0.65 * Math.sin(19 * t - 7 * d) + 0.19 * Math.cos(29 * t - 11 * d) - 0.196,
      bend,
    )
    data[k + 7] = mix(
      data[k + 7],
      0.21 * Math.cos(12 * t - 6 * d) + 0.08 * Math.cos(21 * t - 7 * d),
      bend,
    )
  }
  return { apply, paper, freeze }
}

const iceRead = `
uniform sampler2D sections;
uniform vec2 size;
uniform float freeze,fall,drive,paper;
void rail(float q,out vec4 c,out vec4 a){
  int n=textureSize(sections,0).y;
  float t=(1.+asin(clamp((.5-q)/.901,-.999,.999))*.15915494)*float(n);
  int i=int(floor(t))%n,j=(i+1)%n;
  c=mix(texelFetch(sections,ivec2(0,i),0),texelFetch(sections,ivec2(0,j),0),fract(t));
  a=mix(texelFetch(sections,ivec2(1,i),0),texelFetch(sections,ivec2(1,j),0),fract(t));
}`

// A skirt behind the camera-facing edge opens room for the HTML, and
// specular chips follow the very same sections as the liquid glass.
export function frozenEdge() {
  const u = {
    sections: { value: null as T.DataTexture | null },
    paper: { value: 0 },
    freeze: { value: 0 },
    fall: { value: 0 },
    drive: { value: 0 },
    size: { value: new T.Vector2() },
    cutGlass,
    studioMap,
    sceneMap: { value: null as T.Texture | null },
    transmit: { value: 0 },
  }
  const sheet = new T.Mesh(
    new T.PlaneGeometry(1, 1, 1, 96),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        iceRead +
        `
    varying vec2 st;
    void main(){
      vec4 c,a;
      rail(.5+position.y*1.47,c,a);
      vec2 move=size.x<1.9?vec2(.0,-1.69):vec2(1.82,0.);
      st=uv;
      vec2 p=c.xy*2./size+move*(1.82*uv.x+1.-paper);
      gl_Position=vec4(p,.975,1.);
    }`,
      fragmentShader: `
    varying vec2 st;
    uniform float paper;
    void main(){
      float shadow=.149*exp(-st.x*24.)+.076*exp(-st.x*9.);
      vec3 c=vec3(.961,.961,.95)-vec3(1.,.66,.41)*shadow;
      gl_FragColor=vec4(c,smoothstep(.0,.36,paper)*smoothstep(.0,.217*(1.-paper)+.006,st.x));
    }`,
    }),
  )
  sheet.renderOrder = -4
  sheet.frustumCulled = false
  // Melt separates along the tangent. Tilt each suspended pearl away
  // from the solidifying crest while its neck pinches off.
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      vertexShader:
        iceRead +
        `
    varying vec3 n,p;
    void main(){
      float j=float(gl_InstanceID);
      float h=fract(j*.637+.26);
      float release=smoothstep(.414,.671,fall-.128*h);
      float t=.092+j*.035+.058*sin(j*4.1)+.175*(1.-fall)+drive*.253;
      vec4 c,a;rail(t,c,a);
      float r=(.01+.023*h*h)*release;
      vec2 normal2=normalize(a.xy);
      vec2 tangent=vec2(normal2.y,-normal2.x);
      float extension=1.41+h*1.36+(1.-release)*2.;
      float waist=1.-position.y*.24;
      vec2 arc=position.x*normal2*waist+position.y*tangent*extension;
      vec2 pivot=c.xy-a.xy*(.53+release*(.72+.451*h))-.051*h*normal2*release;
      p=vec3(pivot+arc*r,c.z+r*position.z*waist);
      n=vec3(normal2*position.x+tangent*(position.y/extension+.14),position.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader:
        `
    varying vec3 n,p;
    uniform sampler2D sceneMap;
    uniform vec2 size;
    uniform float transmit,paper;
    ` +
        crystal +
        `
    void main(){
      vec3 f=normalize(n);
      vec3 inside=refract(vec3(0.,0.,-1.),f,.702);
      vec3 floorTex=texture2D(sceneMap,p.xy/size+.5-.058*f.xy).rgb;
      vec3 base=mix(vec3(.93,.97,1.),floorTex,transmit*(1.-paper*.82));
      vec3 col=crystal(f,inside,normalize(vec3(f.xy*.5,-1.)),base,p,.14,.12);
      col=mix(col,vec3(.598,.764,.894),.32+.265*smoothstep(.71,1.,f.z));
      gl_FragColor=vec4(col+.08,.936);
    }`,
    }),
    8,
  )
  drops.frustumCulled = false
  drops.renderOrder = 2
  const geometry = new T.BufferGeometry()
  const positions: number[] = [],
    tags: number[] = []
  const rng = random(734)
  // Swept ice lamellae share the opening's tangent. The long twisted
  // section tapers into the edge instead of terminating in a radial spike.
  const fins = [
    [0.084, 0.129, 1, 0.95],
    [0.113, 0.129, -1, 0.63],
    [0.14, 0.063, 1, 1.17],
    [0.165, 0.14, 1, 0.672],
    [0.261, 0.124, 1, 0.7],
    [0.282, 0.093, -1, 0.86],
    [0.333, 0.058, -1, 0.69],
    [0.412, 0.055, 1, 0.49],
    [0.528, 0.103, 1, 0.44],
    [0.581, 0.093, -1, 0.83],
    [0.739, 0.115, -1, 1.31],
    [0.761, 0.11, 1, 0.47],
    [0.82, 0.133, 1, 0.81],
    [0.86, 0.115, -1, 0.97],
    [0.951, 0.128, 1, 0.61],
  ]
  const index: number[] = []
  for (const [t, r, sign, k] of fins) {
    const seed = rng(),
      start = positions.length / 3
    const steps = 12,
      sides = 7
    for (let i = 0; i <= steps; i++) {
      const h = i / steps
      const move = r * (2 * h - 1)
      const taper = Math.sin(Math.PI * h) ** 0.74
      const lift = 0.4 * (1 - h) + 0.73 * taper + 0.23 * Math.sin(5 * h) * taper
      const x = sign * (0.542 + lift * k * 0.585)
      const z = 0.248 + 0.083 * taper + 0.266 * seed
      const radius = (0.058 + 0.153 * k) * taper
      for (let j = 0; j < sides; j++) {
        const a = (Math.PI * 2 * j) / sides + 0.92 * h + seed
        positions.push(t + move, x + radius * Math.cos(a), z + radius * Math.sin(a))
        tags.push(t, seed)
        if (!i) continue
        const end = start + sides * i,
          b = end + j,
          c = end + ((j + 1) % sides)
        index.push(b - sides, c - sides, b, c - sides, c, b)
      }
    }
  }
  geometry.setIndex(index)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('tag', new T.Float32BufferAttribute(tags, 2))
  const chips = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: true,
      vertexShader:
        iceRead +
        `
    attribute vec2 tag;
    varying vec3 world;
    varying float weight;
    void main(){
      float t=tag.x;
      weight=smoothstep(.0,.56,freeze-.31*tag.y+.024*sin(30.*t));
      float flow=t+.12*(1.-fall)+.182*drive;
      vec4 c,a;
      rail(flow+(position.x-t)*weight,c,a);
      world=c.xyz+vec3(a.xy*position.y,c.w*position.z)*weight;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
      fragmentShader:
        `
    varying vec3 world;
    varying float weight;
    uniform sampler2D sceneMap;
    uniform vec2 size;
    uniform float transmit;
    ` +
        crystal +
        `
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      if(n.z<0.)n=-n;
      vec2 uv=world.xy/size+.5;
      vec3 base=mix(vec3(.59,.827,.941),texture2D(sceneMap,uv-.058*n.xy).rgb,transmit*.76);
      vec3 col=crystal(n,refract(vec3(0.,0.,-1.),n,.761),normalize(vec3(n.xy*.46,-1.)),base,world,.07,.19);
      col=mix(col,vec3(.72,.89,.97),.22+.092*(1.-n.z));
      gl_FragColor=vec4(col,weight*.669);
    }`,
    }),
  )
  chips.frustumCulled = false
  chips.renderOrder = 1
  function apply(
    map: T.DataTexture,
    w: number,
    d: number,
    drive: number,
    texture: T.Texture | null,
  ) {
    const f = iceRoute(w, w < 0.95, d, drive)
    u.sections.value = map
    u.size.value.set(2 * w, 2)
    u.paper.value = f.paper
    u.freeze.value = f.freeze
    u.fall.value = d
    u.drive.value = drive
    u.sceneMap.value = texture
    u.transmit.value = texture ? 1 : 0
    sheet.visible = f.paper > 0
    drops.visible = d > 0.42 && drive < 0.48
    drops.count = w < 0.95 ? 5 : 8
    chips.visible = f.freeze > 0.01 && drive < 0.48
    return f.freeze
  }
  return { sheet, chips, drops, apply }
}
