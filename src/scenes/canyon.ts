import { travel as glide } from '../motion'
import { relief } from '../render/relief'
import { sky, ice } from './weather'
import * as T from 'three'
import { key, ease, random, type Pose } from '../timeline'
import { batch, crystal, environment, model, thread } from './common'
const height = (x: number, z: number) =>
  0.065 * Math.sin(x * 0.6 + z * 0.91) + 0.044 * Math.cos(z * 1.5 + x)
const route = (s: number) => new T.Vector3(1.7 * (1 - Math.cos(s / 17)), 0, -s)
export async function canyon(signal: AbortSignal) {
  const [body, tire, prism, terrain] = await Promise.all([
    model('chassis', signal),
    model('wheel', signal),
    model('crystal', signal),
    relief(signal),
  ])
  const scene = environment(0x79b5d5, 0xd4f3ff, 0.023)
  const { mesh, camera } = scene
  const travel = { value: 0 }
  sky(mesh, terrain)
  const rng = random(84)
  const rover = new T.Group()
  const paint = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n local=position;',
      )
    shader.fragmentShader =
      'varying vec3 local;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      #ifdef USE_INSTANCING
        float r=length(local.yz);
        float a=atan(local.y,local.z);
        float bolt=length(vec2(r-.245,sin(a*4.)*.063));
        outgoingLight*=.58+.29*smoothstep(.0,.025,abs(r-.287))+.11*sin(116.*r);
        outgoingLight*=1.-.86*(1.-smoothstep(.029,.032,bolt));
        outgoingLight+=vec3(.34,.43,.52)*(1.-smoothstep(.012,.018,bolt));
        if(r>.411)outgoingLight+=vec3(.04,.062,.076)*step(.7,sin(32.*a+26.*r));
      #else
        if(local.y>.43&&local.y<1.08&&diffuseColor.b<.12){
          outgoingLight+=vec3(.022,.105,.17)*smoothstep(.38,1.06,local.y);
          outgoingLight+=vec3(.081,.179,.253)*smoothstep(.73,.99,sin(local.y*3.+local.z*1.57+local.x*1.9));
        }
        if(abs(local.x)>1.01){
          float gap=min(abs(local.z+.41),abs(local.z-.39));
          outgoingLight*=.68+.32*smoothstep(.0,.024,gap);
          if(abs(local.y-.18)<.031&&gap<.17) outgoingLight*=.13;
        }
      #endif
      #include <opaque_fragment>`,
      )
  }
  const hull = new T.Mesh(body, paint)
  hull.position.y = 1.04
  rover.add(hull)
  const wheels = new T.InstancedMesh(tire, paint, 6)
  wheels.frustumCulled = false
  rover.add(wheels)
  mesh.add(rover)
  const tread = batch(rover, new T.BoxGeometry(0.61, 0.09, 0.13), 96, () => 0x132431)
  tread.frustumCulled = false
  batch(
    rover,
    new T.BoxGeometry(0.35, 0.12, 0.06),
    4,
    (o, i) => {
      o.position.set(i % 2 ? 0.68 : -0.68, 1.23, i < 2 ? -2.02 : 1.95)
      return i < 2 ? 0x36efff : 0xff472e
    },
    new T.MeshBasicMaterial(),
  )
  batch(rover, new T.BoxGeometry(), 8, (o, i) => {
    if (i < 6) {
      o.position.set((i % 2 ? 1 : -1) * 1.03, 0.95, 1.36 * (Math.floor(i / 2) - 1))
      o.scale.set(0.32, 0.25, 0.95)
    } else if (i === 6) {
      o.position.set(0.52, 2.66, 0.2)
      o.scale.set(0.035, 1.02, 0.035)
    } else {
      o.position.set(0, 2.56, 0)
      o.scale.set(0.65, 0.26, 0.45)
    }
    return 0x16334a
  })
  // Roof rails, glass dividers, struts and cooling fins, all in one batch.
  const trim: [number, number, number, number, number, number, number][] = []
  for (const side of [-1, 1]) {
    const alloy = 0x859db0,
      black = 0x102230
    trim.push(
      [side * 0.74, 2.45, -0.3, 0.055, 0.07, 2.36, black],
      [side * 0.74, 1.48, -1.373, 0.064, 0.63, 0.07, alloy],
    )
    for (const z of [-1.12, -0.4, 0.21, 0.55])
      trim.push([side * 0.907, 1.814, z, 0.048, 0.63, 0.062, alloy])
    for (const z of [-1.36, 0, 1.36]) {
      trim.push(
        [side * 1.222, 1.286, z, 0.655, 0.084, 1.02, black],
        [side * 1.23, 1.352, z, 0.64, 0.06, 0.91, alloy],
      )
    }
    for (let j = 0; j < 7; j++)
      trim.push([side * 0.885, 1.52 + j * 0.045, 1.16, 0.06, 0.022, 0.714, alloy])
    for (let j = 0; j < 5; j++)
      trim.push([side * (0.062 + j * 0.123), 1.09, -1.952, 0.068, 0.22, 0.08, black])
    for (const z of [-0.85, -0.57, -0.29, -0.01, 0.27])
      trim.push([0, 2.426, z, 1.48, 0.04, 0.062, alloy])
  }
  batch(rover, new T.BoxGeometry(), trim.length, (o, i) => {
    const [x, y, z, w, h, d, color] = trim[i]
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    return color
  })
  const beams = batch(
    rover,
    new T.PlaneGeometry(1.46, 1.46),
    2,
    (o, i) => {
      o.position.set(i ? 0.69 : -0.69, 1.249, -2.036)
      o.rotation.y = Math.PI
      return 0xffffff
    },
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){float d=length((v-.5)*vec2(.8,1.22));gl_FragColor=vec4(.23,.85,1.,exp(-d*11.)*1.78+1.-smoothstep(.035,.061,d));}`,
    }),
  )
  beams.renderOrder = 4
  const ground = new T.PlaneGeometry(42, 134, 40, 90).rotateX(-Math.PI / 2).translate(0, 0, -24)
  const a = ground.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i)
    a.setY(i, height(x, z) + Math.max(0, Math.abs(x) - 10.5) * (0.2 + rng() * 0.4))
  }
  ground.computeVertexNormals()
  mesh.add(new T.Mesh(ground, ice(terrain, travel, true)))
  const rock = new T.DodecahedronGeometry(1, 0)
  // A folded wall on each side avoids hundreds of overlapping cliff faces.
  for (const sign of [-1, 1]) {
    const wall = new T.PlaneGeometry(1, 1, 134, 13)
    const pos = wall.attributes.position

    const field = random(sign + 9)
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i),
        u = pos.getY(i) + 0.5,
        z = t * 128 - 24
      const crest = 10 + 4 * Math.sin(t * 32) + 3 * Math.cos(t * 79) + 1.7 * Math.cos(t * 286)
      const rib = 0.5 + 0.5 * Math.sin(t * 220 + u * 1.4)
      const x = 11.5 + u * 3 + 3.7 * rib + 1.4 * Math.cos(t * 42) + field() * 1.47
      pos.setXYZ(i, x * sign, crest * u + field() - 0.8, z)
    }
    wall.computeVertexNormals()
    mesh.add(new T.Mesh(wall, ice(terrain, travel, false)))
  }
  batch(mesh, rock, 76, (o, i) => {
    o.position.set((i % 2 ? 1 : -1) * (10.3 + rng() * 9), 0.4, 20 - rng() * 92)
    o.scale.setScalar(0.12 + rng() * 0.95)
    o.scale.y *= 0.65
    return 0x91b6c9
  })
  const gems = batch(mesh, prism, 38, (o, i) => {
    o.position.set(i === 0 ? 6.4 : 7 + rng() * 4, 0, i === 0 ? -32 : -32 + (rng() - 0.5) * 14)
    o.scale.setScalar(i === 0 ? 2.1 : 0.24 + rng() * 1.1)
    o.rotation.z = i === 0 ? 0 : (rng() - 0.5) * 0.7
    return i % 2 ? 0x249ede : 0x92ecff
  })
  const jewel = new T.Mesh(prism, crystal())
  jewel.position.set(6.39, 0, -32)
  jewel.scale.setScalar(2.16)
  mesh.add(jewel)
  const fissure = new T.ShaderMaterial({
    uniforms: { stone: { value: terrain } },
    vertexShader: `varying vec3 v;varying vec3 N;
    void main(){vec4 q=vec4(position,1.);
    #ifdef USE_INSTANCING
    q=instanceMatrix*q;
    #endif
    v=q.xyz; N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*q;}`,
    fragmentShader: `uniform sampler2D stone;varying vec3 v;varying vec3 N;void main(){
 vec2 p=vec2(v.z+v.x*.3,v.y)*2.;
 float flake=texture2D(stone,p*.28).r; p+=flake*.071;float veins=0.;
 for(int i=0;i<4;i++){p=mat2(1.36,1.1,-1.1,1.36)*p;
 float d=abs(sin(p.y*.91+p.x*.7+.12*sin(7.*p.x)+.032*sin(18.*p.y)));
 veins+=.017/(.017+d);}
 gl_FragColor=vec4(mix(vec3(.01,.23,.36),vec3(.56,1.,1.),veins*.89+.53*flake+.18*N.x+.11*sin(p.x)),1.);}`,
  })
  gems.material.dispose()
  gems.material = fissure
  jewel.material.dispose()
  jewel.material = fissure
  const ribbon = new T.Mesh(
    thread(
      [
        new T.Vector3(-2, -1, -10),
        new T.Vector3(-5, 2, -2),
        new T.Vector3(-7, 8, -8),
        new T.Vector3(-11, 19, -11),
      ],
      0.268,
    ),
    crystal(),
  )
  mesh.add(ribbon)
  ribbon.frustumCulled = false
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.01,.085,.15,.85*(1.-smoothstep(.18,.5,length(v-.5))));}`,
    }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(2.3, 2.9, 1)
  shade.position.y = 0.18
  rover.add(shade)
  const flakes = new T.BufferGeometry()
  flakes.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 2700 }, () => rng() * 24 - 12),
      3,
    ),
  )
  const snow = new T.Points(
    flakes,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { age: { value: 0 } },
      vertexShader: `uniform float age;void main(){vec3 p=position;p.y=mod(p.y-age*1.1,18.)-7.;p.x+=sin(p.z+age)*.8;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v; gl_PointSize=clamp(21./-v.z,1.,9.);}`,
      fragmentShader: `void main(){gl_FragColor=vec4(.91,.98,1.,.82*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  mesh.add(snow)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const enter = s === 3 ? 1 - glide(p, 0.39, 1, 0.28) : 0
    const t = s < 5 ? 0 : s === 5 ? p : 1
    ribbon.visible = t < 0.19 && !m && enter < 0.9
    ribbon.scale.setScalar((1 - ease(t, 0, 0.19)) * (1 - ease(enter, 0.1, 0.9)))
    const distance = key(t, 0, 5, 13, 21, 29, 39)
    const car = route(distance)
    rover.position.copy(car)
    rover.rotation.y = -0.1 * Math.sin(distance / 17)
    hull.position.y = 1.04 + height(car.x, car.z) * 0.78
    hull.rotation.x = (height(car.x, car.z + 1) - height(car.x, car.z - 1)) * -0.36
    for (let i = 0; i < 6; i++) {
      const wheel = new T.Object3D(),
        x = i % 2 ? 1.22 : -1.22,
        z = (Math.floor(i / 2) - 1) * 1.36
      wheel.position.set(x, height(car.x + x, car.z + z) + 0.605, z)
      wheel.rotation.x = -distance / 0.605
      wheel.updateMatrix()
      wheels.setMatrixAt(i, wheel.matrix)
      for (let j = 0; j < 16; j++) {
        const angle = (Math.PI * j) / 8
        const block = new T.Matrix4()
          .makeRotationX(angle)
          .multiply(new T.Matrix4().makeTranslation(0, 0.58, 0))
        tread.setMatrixAt(i * 16 + j, block.premultiply(wheel.matrix))
      }
    }
    wheels.instanceMatrix.needsUpdate = true
    tread.instanceMatrix.needsUpdate = true
    travel.value = distance
    snow.position.set(car.x, 3, car.z)
    snow.material.uniforms.age.value = time
    flakes.setDrawRange(0, level ? (m ? 680 : 900) : 450)
    const phi = key(t, 2.75, 0.74, 0.22, -1.36, -0.21, 0.22)
    const r =
      key(t, m ? 13.4 : 16.5, m ? 11.8 : 8, m ? 9.35 : 6.35, m ? 9.28 : 6.35, 7, 6) + enter * 9
    const target = car.clone().add(new T.Vector3(0, 3.08 - ease(t, 0, 0.21) * 1.83 + enter * 2, 0))
    const peel = ease(t, 0.699, 1)
    target.lerp(new T.Vector3(6.4, 2.6, -32), peel)
    camera.position
      .copy(car)
      .add(
        new T.Vector3(
          Math.sin(phi) * r,
          key(t, 2.76, 2.34, 1.16, 1.29, 2.35, 3) + enter * 23,
          Math.cos(phi) * r,
        ),
      )
    camera.position.lerp(new T.Vector3(4.2, 2.75, -31.03), peel)
    // Track aft until the rover has cleared the near side of the fissure.
    const lift = 4 * peel * (1 - peel)
    camera.position.y += 1.25 * lift
    camera.position.z += 2.2 * lift
    camera.position.x -= enter * (m ? 6 : 9)
    camera.position.z += enter * 14
    target.z += enter * 3
    camera.aspect = w
    camera.fov = (m ? 56 + 5 * ease(t, 0.08, 0.4) * (1 - peel) : 45) - peel * 9
    camera.lookAt(target)
    camera.rotateZ(-0.118 * enter)
    camera.setViewOffset(
      1000,
      1000,
      (m ? 0 : 238) * (1 - ease(t, 0, 0.2)),
      m ? 176 * (1 - ease(t, 0, 0.2)) : 0,
      1000,
      1000,
    )
    camera.aspect = w
    camera.updateProjectionMatrix()
  }
  return {
    ...scene,
    apply,
    dispose() {
      terrain.dispose()
      scene.dispose()
    },
  }
}
