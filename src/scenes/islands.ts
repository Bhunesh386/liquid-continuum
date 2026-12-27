import { frameShot, rail } from '../render/camera'
import { travel } from '../motion'
import * as T from 'three'
import { random, type Pose } from '../timeline'
import { environment, model, batch, thread, crystal } from './common'
import { sky } from './weather'
import { relief } from '../render/relief'

export async function islands(signal: AbortSignal) {
  const [tower, stone, buttress, cedar] = await Promise.all([
    model('tower', signal),
    relief(signal),
    model('crag', signal),
    model('cedar', signal),
  ])
  const scene = environment(0x70b4df, 0xfff6df, 0.022),
    { mesh, camera } = scene
  sky(mesh, stone, true)
  const rng = random(321)
  const islands = [
    [-4, 1, 0, 3.5],
    [4, -0.65, 3, 2.86],
    [0.94, 0.67, -8, 2.19],
    [7, 3, -13, 3.4],
    [-7, 1, -21, 5],
    [0.35, 3.7, -36, 6],
    [-11, -2, 5, 6],
    [15, -1, -21, 4],
    [-21, 3.1, -18, 2.63],
  ]
  batch(mesh, buttress, 54, (o, i) => {
    const [x, y, z, r] = islands[i % 9],
      a = i * 2.09 + i * 0.26
    const b = r * (0.58 + rng() * 0.2)
    o.position.set(x + Math.cos(a) * b, y - r * 0.26, z + Math.sin(a) * b)
    o.scale.set(0.113 * r, r * (0.15 + 0.32 * rng()), 0.154 * r)
    return i % 2 ? 0x394836 : 0x535835
  })
  // Near silhouettes resolve into wind-bent crowns and trunks above the mist.
  batch(
    mesh,
    cedar,
    20,
    (o, i) => {
      const [x, y, z, r] = islands[i % 3]
      const bearing = i * 2.399
      o.position.set(x + Math.cos(bearing) * r * 0.79, y - 0.034, z + Math.sin(bearing) * r * 0.79)
      o.rotation.y = bearing
      o.scale.setScalar(r * (0.14 + 0.09 * Math.sin(i) ** 2))
      return 0xffffff
    },
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  )
  const age = { value: 0 },
    uniforms = { stone: { value: stone }, age }
  const terrain = new T.PlaneGeometry(1, 1, 26, 10)
  const p = terrain.attributes.position
  const profile = [0.001, 0.34, 0.73, 0.96, 1, 0.993, 0.907, 0.83, 0.71, 0.4, 0.001]
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / 27),
      a = ((i % 27) * Math.PI * 2) / 26
    const radius =
      profile[j] *
      (1 + 0.105 * Math.sin(a * 8) + 0.088 * Math.sin(a * 13 + j * 0.22) + 0.047 * Math.cos(a * 5))
    const y =
      j <= 3 ? 0.04 - j * 0.014 : -0.042 - (j - 4) * 0.224 + Math.sin(a * 5 + j * 0.18) * j * 0.036
    p.setXYZ(i, Math.cos(a) * radius, y, Math.sin(a) * radius)
  }
  terrain.computeVertexNormals()
  batch(
    mesh,
    terrain,
    islands.length,
    (o, i) => {
      const [x, y, z, r] = islands[i]
      o.position.set(x, y, z)
      o.scale.set(r, r * (0.62 + 0.31 * Math.cos(i * 1.63)), r)
      o.rotation.y = i * 2.3
      return 0xffffff
    },
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 P,N;varying float altitude;
   void main(){altitude=position.y;N=mat3(instanceMatrix)*normal;P=(instanceMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`,
      fragmentShader: `varying vec3 P,N;varying float altitude;uniform sampler2D stone;
   void main(){
    float d=length(cameraPosition-P);
    vec2 uv=vec2(P.x+.51*P.z,P.y);
    float n=texture2D(stone,uv*vec2(.41,.085)).r;
    float top=smoothstep(.32,.83,abs(normalize(N).y));
    float g=mix(texture2D(stone,uv*.76).r,texture2D(stone,P.xz*.32).r,top);
    n=mix(n,texture2D(stone,P.xz*.11+g*.048).r,top);
    float light=.3+.67*abs(dot(normalize(N),normalize(vec3(.53,.95,-.35))));
    vec3 rock=mix(vec3(.062,.115,.092),vec3(.546,.49,.306),n*n+g*.25);
    vec3 grass=mix(vec3(.066,.208,.053),vec3(.74,.82,.199),g*n+.25);
    vec3 c=mix(rock,grass,smoothstep(-.14,.014,altitude+n*.21-.112));
    c*=light*(1.1+altitude*.49);
    c=mix(c,vec3(.763,.875,.902),smoothstep(7.,52.,d)*.8+.47*smoothstep(2.,8.,-P.y));
    gl_FragColor=vec4(c,1.);
   }`,
    }),
  )
  // Stepped keeps, a shared belt of high windows and narrow copper spires.
  const castle = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 })
  castle.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocal=position;',
      )
    shader.fragmentShader =
      'varying vec3 local;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   float a=atan(local.x,local.z);
   if(abs(sin(a*6.))<.365&&local.y>.44&&local.y<2.21&&fract(local.y*2.2)<.53) outgoingLight*=.125;
   #include <opaque_fragment>`,
      )
  }
  batch(
    mesh,
    tower,
    46,
    (o, i) => {
      const [x, y, z, r] = islands[i % islands.length],
        a = i * 2.37
      const k = i < islands.length ? 0 : r * (0.18 + 0.31 * rng())
      o.position.set(x + Math.cos(a) * k, y, z + Math.sin(a) * k)
      const h = r * (i < islands.length ? 0.226 : 0.09 + 0.07 * rng())
      o.scale.set(h, h * (i % 2 ? 1.14 : 0.92), h)
      return 0xffffff
    },
    castle,
  )
  batch(mesh, new T.BoxGeometry(), 68, (o, i) => {
    const [x, y, z, r] = islands[i % islands.length],
      a = i * 3.28
    const k = r * (0.2 + 0.24 * rng())
    o.position.set(x + Math.cos(a) * k, y + 0.07 * r, z + Math.sin(a) * k)
    o.rotation.y = a
    o.scale.set(0.16 * r, r * (0.11 + rng() * 0.19), 0.2 * r)
    return i % 2 ? 0xc69c61 : 0xdbc17c
  })
  // Stone aqueduct entering the western citadel.
  const arch = new T.Shape()
  arch.moveTo(-0.76, 0)
  arch.lineTo(0.76, 0)
  arch.lineTo(0.76, -4.4)
  arch.lineTo(0.61, -4.4)
  arch.lineTo(0.61, -1)
  arch.absarc(0, -1, 0.61, 0, Math.PI, false)
  arch.lineTo(-0.61, -4.4)
  arch.lineTo(-0.76, -4.4)
  arch.closePath()
  batch(
    mesh,
    new T.ExtrudeGeometry(arch, { depth: 0.44, bevelEnabled: false, curveSegments: 6 }),
    7,
    (o, i) => {
      o.position.set(-14.2 + i * 1.41, 1.16, 4.85 - i * 0.57)
      o.rotation.y = 0.383
      return 0xb1996c
    },
  )
  // Sunlit crown cutouts and rolling banks of mist share eye-facing quads.
  function layer(cloud: boolean) {
    return new T.ShaderMaterial({
      uniforms,
      transparent: cloud,
      depthWrite: !cloud,
      defines: cloud ? { CLOUD: 1 } : {},
      vertexShader: `uniform float age;varying vec2 v;varying vec3 seed;varying float depth;
    void main(){v=uv;seed=instanceMatrix[3].xyz;
     vec4 p=modelViewMatrix*vec4(seed,1.);
     p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
     #ifdef CLOUD
       p.x+=.64*sin(seed.x*.37+age*.19);
       p.y+=.196*cos(age*.31+seed.y);
     #else
       p.x+=.047*uv.y*uv.y*sin(seed.x+seed.z+.72*age);
     #endif
     depth=-p.z;gl_Position=projectionMatrix*p;
    }`,
      fragmentShader: `varying vec2 v;varying vec3 seed;varying float depth;uniform sampler2D stone;
    void main(){
     float detail=texture2D(stone,v*.49+seed.xy).r;
     float n=texture2D(stone,v*.134+seed.xz).r;
     float d=length(v-.5)-.27+.19*(.3-detail)+.24*(.51-n);
     #ifdef CLOUD
      vec3 color=mix(vec3(.51,.663,.74),vec3(1.,.975,.863),v.y*.73+n*.37+detail*.18);
      gl_FragColor=vec4(color,.67*(1.-smoothstep(-.11,.18,d)));
     #else
      if(d>0.)discard;
      vec3 c=mix(vec3(.013,.102,.043),vec3(.624,.77,.086),smoothstep(.46,1.25,n*.71+detail*.42+v.y*.53));
      c+=vec3(.34,.28,.06)*smoothstep(.69,.93,detail);
      gl_FragColor=vec4(mix(c,vec3(.75,.822,.839),smoothstep(8.,44.,depth)),1.);
     #endif
    }`,
    })
  }
  batch(
    mesh,
    new T.PlaneGeometry(),
    1230,
    (o, i) => {
      if (i >= 1030) {
        const t = rng(),
          h = 0.11 + 0.71 * rng()
        o.position.set(-5 + t * 2.6, 6.8 - 0.82 * t + 0.87 * rng(), 6.1 + rng())
        o.scale.set(h, h, h)
        return 0x607636
      }
      const [x, y, z, r] = islands[i % islands.length],
        a = i * 2.4
      const k = r * (0.37 + 0.625 * rng()),
        h = r * (0.077 + rng() * 0.181)
      o.position.set(x + k * Math.cos(a), y + h * 0.16, z + k * Math.sin(a))
      o.scale.set(h, h * (0.88 + 1.31 * rng()), h)
      return 0x46832e
    },
    layer(false),
  )
  batch(
    mesh,
    new T.PlaneGeometry(),
    85,
    (o, i) => {
      o.position.set(
        (rng() - 0.5) * 63,
        i < 65 ? -5.5 + rng() * 2.5 : 5 + rng() * 6,
        i < 65 ? 2.4 - rng() * 46 : -32 - rng() * 22,
      )
      const r = 4 + rng() * 10
      o.scale.set(r * 1.6, r * 0.84, r)
      return 0xffffff
    },
    layer(true),
  )
  const falls = batch(
    mesh,
    new T.PlaneGeometry(1, 1, 8, 17),
    islands.length,
    (o, i) => {
      const [x, y, z, r] = islands[i]
      o.position.set(x, y - 6.93, z + r * 1.005)
      o.scale.set(r * 0.395, 14, 1)
      return 0xffffff
    },
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `uniform float age; varying vec2 v;void main(){v=uv;vec3 p=position;
   p.z+=.034*sin(uv.x*25.+age*4.+uv.y*15.)*(1.-uv.y);
   p.z+=.09+sqrt(1.-uv.y)*.86;
   p.x*=1.28-uv.y*.36;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 v;uniform float age;uniform sampler2D stone;
   void main(){
    float fall=sqrt(max(0.,1.-v.y));
    float strand=v.x+.082*fall*sin(fall*17.-age*3.+v.x*6.);
    float n=texture2D(stone,vec2(strand*.46,-fall*.23+age*.095)).r;
    float lace=texture2D(stone,vec2(v.x*.14,v.y*.43+age*.091)).r;
    float streak=texture2D(stone,vec2(strand*3.,-fall*.49+age*.195)).r;
    n+=.24*(streak-.5);
    float froth=smoothstep(.52,.91,n*.57+lace*.59);
    float a=(1.-smoothstep(.25,.52,abs(v.x-.5)+n*.134))*(.68+.32*froth)*smoothstep(.31,.85,v.y);
    gl_FragColor=vec4(mix(vec3(.34,.671,.736),vec3(1.),.22+froth*.53+.34*streak),a);
   }`,
    }),
  )
  falls.renderOrder = 2
  const drops = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 680 }, () => new T.Vector3((rng() - 0.5) * 1.33, rng() * 7, rng() * 0.44)),
  )
  const spray = new T.Points(
    drops,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float age;
  void main(){vec3 p=position;float u=fract(p.y/7.+age*.34);
   p.y=1.-7.*u*u;
   p.x+=.22*u*u*sin(position.y*19.+age);
   p.z+=sqrt(max(0.,1.-p.y))*.21;
   vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(11./-q.z,1.,12.);}`,
      fragmentShader: `void main(){gl_FragColor=vec4(.9,.988,1.,.79*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  spray.position.set(-4, 0, 3.48)
  spray.frustumCulled = false
  mesh.add(spray)
  const glass = crystal()
  glass.uniforms.night.value = 0.34
  const stream = new T.Mesh(
    thread(
      [
        [-3.1, -2.12, 21],
        [-1.34, -1.42, 14.7],
        [1, -0.56, 10],
        [2.27, 0.93, 7],
        [5.27, 1.03, 3],
        [1.13, 1.21, 1],
        [-2.2, 1.55, 0],
        [-1.02, 1.23, -3],
        [4.8, 2.38, -8],
        [7, 3, -13],
      ].map((p) => new T.Vector3(...p)),
      0.196,
      146,
    ),
    glass,
  )
  stream.renderOrder = 3
  mesh.add(stream)
  const paths = [false, true].map((m) => {
    const home: [number, number, number] = m ? [-1.66, 2.41, 19] : [0, 2.32, 14.6]
    const lock: [number, number, number] = m ? [-1.66, -0.78, 0] : [0, 0.79, 0]
    return {
      entry: rail([5.7, 4.82, 26], [4.31, 2.69, 22.3], [m ? 0.5 : 2.18, 1.87, m ? 20 : 17.6], home),
      watch: rail([-0.54, 1.32, 1], [0.57, 1.1, 0], lock),
      dive: rail(
        home,
        [m ? -1.6 : -0.45, 2.1, 11.44],
        [-2.68, 1.35, 7.16],
        [-3.85, 0.44, 5.38],
        [-4, -2.2, 4.59],
      ),
      follow: rail(lock, [-2.45, 0.68, 1.59], [-3.9, -0.11, 3.1], [-4, -2.62, 3.39]),
    }
  })
  function apply({ s, p }: Pose, w: number, m: boolean, time: number) {
    const t = s === 10 ? p : 0,
      approach = s === 8 ? travel(p, 0.263, 1, 0.12) : 1
    const fall = travel(t, 0, 0.784, 0.29)
    const rig = paths[+m]
    const eye = t ? rig.dive(fall) : rig.entry(approach)
    const target = t ? rig.follow(travel(t, 0, 0.759, 0.28)) : rig.watch(approach)
    frameShot(
      camera,
      w,
      eye,
      target,
      (m ? 54 : 45) + 4 * (1 - approach) + 2.5 * fall,
      -0.071 * Math.sin(approach * Math.PI) + 0.087 * Math.sin(fall * Math.PI),
    )
    drops.setDrawRange(0, m ? 250 : 680)
    age.value = time + t * 1.3 + (approach - 1) * 2.4
    glass.uniforms.phase.value = age.value * 1.37 + 4 * fall
    glass.uniforms.flow.value = 0.28 + 0.52 * fall + 0.37 * (1 - approach)
    stream.rotation.y = 0.064 * Math.sin(Math.PI * approach) - 0.134 * fall
  }
  return {
    ...scene,
    apply,
    dispose() {
      scene.dispose()
      stone.dispose()
    },
  }
}
