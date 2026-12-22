import * as T from 'three'
import { key, ease, random, type Pose } from '../timeline'
import { batch, crystal, environment, model, thread } from './common'
const height = (x: number, z: number) =>
  0.11 * Math.sin(x * 0.6 + z * 0.91) + 0.065 * Math.cos(z * 1.5 + x)
const route = (s: number) => new T.Vector3(1.7 * (1 - Math.cos(s / 17)), 0, -s)
export async function canyon(signal: AbortSignal) {
  const [body, tire, prism] = await Promise.all(
    ['chassis', 'wheel', 'crystal'].map((n) => model(n, signal)),
  )
  const scene = environment(0x79b5d5, 0xd4f3ff, 0.023)
  const { mesh, camera } = scene
  const rng = random(84)
  const rover = new T.Group()
  const paint = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })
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
      o.position.set(i % 2 ? 0.68 : -0.68, 1.1, i < 2 ? -1.95 : 1.95)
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
  const ground = new T.PlaneGeometry(42, 116, 48, 110).rotateX(-Math.PI / 2).translate(0, 0, -24)
  const a = ground.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i)
    a.setY(i, height(x, z) + Math.max(0, Math.abs(x) - 6) * (0.2 + rng() * 0.4))
  }
  ground.computeVertexNormals()
  mesh.add(new T.Mesh(ground, new T.MeshStandardMaterial({ color: 0xc4dded, flatShading: true })))
  const rock = new T.DodecahedronGeometry(1, 0)
  // A folded wall on each side avoids hundreds of overlapping cliff faces.
  for (const sign of [-1, 1]) {
    const wall = new T.PlaneGeometry(1, 1, 146, 12)
    const pos = wall.attributes.position
    const colors = []
    const field = random(sign + 9)
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i),
        u = pos.getY(i) + 0.5,
        z = t * 128 - 24
      const crest = 12 + 4 * Math.sin(t * 32) + 3 * Math.cos(t * 79) + 1.7 * Math.cos(t * 286)
      const rib = 0.5 + 0.5 * Math.sin(t * 220 + u * 1.4)
      const x = 10.2 + u * 5 + 2.5 * rib + 1.4 * Math.cos(t * 42) + field() * 0.8
      pos.setXYZ(i, x * sign, crest * u + field() - 0.8, z)
      const snow = ease(u, 0.79, 1) + 0.42 * (1 - ease(u, 0, 0.21))
      const c = new T.Color(0x0c4162)
        .lerp(new T.Color(0x54c1d4), rib * 0.62 + field() * 0.16)
        .lerp(new T.Color(0xdaf7ff), snow)
      colors.push(...c.toArray())
    }
    wall.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    wall.computeVertexNormals()
    mesh.add(
      new T.Mesh(
        wall,
        new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true }),
      ),
    )
  }
  batch(mesh, rock, 108, (o, i) => {
    o.position.set((i % 2 ? 1 : -1) * (6 + rng() * 12), 0.4, 20 - rng() * 92)
    o.scale.setScalar(0.15 + rng() * 1.8)
    o.scale.y *= 0.65
    return 0x66869d
  })
  batch(mesh, prism, 38, (o, i) => {
    o.position.set(i === 0 ? 6.4 : 7 + rng() * 4, 0, i === 0 ? -32 : -32 + (rng() - 0.5) * 14)
    o.scale.setScalar(i === 0 ? 2.1 : 0.4 + rng() * 1.8)
    o.rotation.z = i === 0 ? 0 : (rng() - 0.5) * 0.7
    return i % 2 ? 0x249ede : 0x92ecff
  })
  const jewel = new T.Mesh(prism, crystal())
  jewel.position.set(6.39, 0, -32)
  jewel.scale.setScalar(2.16)
  mesh.add(jewel)
  const fissure = new T.ShaderMaterial({
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;void main(){
 vec2 p=vec2(v.z+v.x*.3,v.y)*2.;
 float veins=0.;
 for(int i=0;i<4;i++){p=mat2(1.36,1.1,-1.1,1.36)*p;
 float d=abs(sin(p.y*.91+p.x*.7+.12*sin(7.*p.x)+.032*sin(18.*p.y)));
 veins+=.017/(.017+d);}
 gl_FragColor=vec4(mix(vec3(.01,.23,.36),vec3(.56,1.,1.),veins*1.6+.22*sin(p.x)),1.);}`,
  })
  jewel.material.dispose()
  jewel.material = fissure
  const ribbon = new T.Mesh(
    thread(
      [
        new T.Vector3(-2, 0, -5),
        new T.Vector3(-5, 2, 0),
        new T.Vector3(-7, 8, -8),
        new T.Vector3(11, 9, -13),
      ],
      0.46,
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
  const tracks = batch(mesh, new T.BoxGeometry(0.58, 0.046, 0.14), 400, (o, i) => {
    const v = route(Math.floor(i / 2) * 0.205)
    v.x += i % 2 ? 1.22 : -1.22
    v.y = height(v.x, v.z) + 0.013
    o.position.copy(v)
    o.rotation.y = i % 2 ? 0.22 : -0.22
    return 0x7196ac
  })
  const flakes = new T.BufferGeometry()
  flakes.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 2700 }, () => rng() * 24 - 12),
      3,
    ),
  )
  const snow = new T.Points(flakes, new T.PointsMaterial({ size: 0.042, color: 0xffffff }))
  mesh.add(snow)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number, level: number) {
    const enter = s === 3 ? 1 - ease(p, 0.55, 1) : 0
    const t = s < 5 ? 0 : s === 5 ? p : 1
    ribbon.scale.setScalar(1 - ease(t, 0, 0.19))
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
    tracks.count = Math.floor(distance / 0.205) * 2
    snow.position.set(car.x, 5 - (time % 4), car.z)
    flakes.setDrawRange(0, level ? 900 : 450)
    const phi = key(t, 3.01, 0.88, 0.39, -1.57, -1.89, -1.9)
    const r = key(t, m ? 9 : 13, 8, 6.4, m ? 9 : 6.6, 7, 6) + enter * 9
    const target = car.clone().add(new T.Vector3(0, 1.7 + enter * 4, 0))
    const peel = ease(t, 0.65, 1)
    target.lerp(new T.Vector3(6.4, 2.6, -32), peel)
    camera.position
      .copy(car)
      .add(
        new T.Vector3(
          Math.sin(phi) * r,
          key(t, 3.7, 3, 1.32, 1.52, 2.6, 3) + enter * 10,
          Math.cos(phi) * r,
        ),
      )
    camera.position.lerp(new T.Vector3(4.2, 2.75, -31.03), peel)
    camera.aspect = w
    camera.fov = (m ? 56 : 45) - peel * 9
    camera.lookAt(target)
    camera.setViewOffset(
      1000,
      1000,
      (m ? 0 : 238) * (1 - ease(t, 0, 0.2)),
      m ? 170 * (1 - ease(t, 0, 0.2)) : 0,
      1000,
      1000,
    )
    camera.aspect = w
    camera.updateProjectionMatrix()
  }
  return { ...scene, apply }
}
