import signal from './signal.json'
import { travel } from '../motion'
import { rail, frameShot } from '../render/camera'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random, type Pose } from '../timeline'
import { batch, environment, crystal } from './common'

export async function neural() {
  const scene = environment(0x010609, 0x001528, 0.055)
  const { mesh, camera } = scene,
    rng = random(132)
  const wires: T.BufferGeometry[] = [],
    nodes: T.Vector3[] = [],
    weights: number[] = []
  const twigs: T.Vector3[] = []
  const origin = new T.Vector3(1.52, 0.59, 0)
  const grove = new T.Group()
  grove.position.copy(origin)
  mesh.add(grove)
  function split(start: T.Vector3, direction: number, len: number, depth: number) {
    const end = start
      .clone()
      .add(
        new T.Vector3(
          Math.cos(direction) * len,
          Math.sin(direction) * len,
          (rng() - 0.5) * len * 1.34,
        ),
      )
    const mid = start
      .clone()
      .lerp(end, 0.5)
      .addScalar((rng() - 0.5) * len * 0.53)
    const radius = 0.004 + depth ** 3 * 0.00055
    const curve = new T.CatmullRomCurve3([start, mid, end])
    const tube = new T.TubeGeometry(curve, depth > 1 ? 6 : 3, radius, depth > 1 ? 4 : 3)
    const attr = tube.attributes.position
    const order = new Float32Array(attr.count)
    tube.setAttribute('order', new T.BufferAttribute(order, 1))
    for (let i = 0; i < attr.count; i++) {
      const t = tube.attributes.uv.getX(i)
      order[i] = 4 - depth + t
      const v = new T.Vector3().fromBufferAttribute(attr, i).lerp(curve.getPointAt(t), t * 0.64)
      attr.setXYZ(i, v.x, v.y, v.z)
    }
    wires.push(tube)
    nodes.push(end)
    weights.push(depth)
    if (depth)
      for (const sign of [-1, 1])
        split(end, direction + sign * (0.11 + rng() * 0.77), len * (0.6 + rng() * 0.19), depth - 1)
  }
  for (let i = 0; i < 9; i++) split(new T.Vector3(), i * 0.698, 0.97 + rng() * 0.86, 4)
  for (const [i, tip] of nodes.entries()) {
    if (weights[i] > 1) continue
    const axis = tip.clone().normalize()
    for (let k = 0; k < 3; k++) {
      const end = tip.clone().addScaledVector(axis, 0.045 + rng() * 0.23)
      end.x += (rng() - 0.5) * 0.265
      end.y += (rng() - 0.5) * 0.265
      twigs.push(tip, end)
    }
  }
  const tips = new T.LineBasicMaterial({ color: 0xc0eeff, transparent: true })
  grove.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(twigs), tips))
  const mat = crystal(),
    growth = { value: 0 }
  const branches = new T.Mesh(
    mergeGeometries(wires),
    new T.ShaderMaterial({
      uniforms: { growth, phase: mat.uniforms.phase },
      vertexShader: `attribute float order;varying float arrival;varying vec3 N,P;void main(){arrival=order;N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float arrival; varying vec3 N,P;uniform float phase,growth;
    void main(){
      if(growth<arrival)discard;
      float light=pow(max(0.,cos(arrival*2.8-phase)),16.)+exp(-abs(growth-arrival)*8.);
      float frost=1.-smoothstep(.0,1.3,growth-arrival);
      float glint=pow(abs(normalize(N).y),3.);
      vec3 c=mix(vec3(.088,.34,.52),vec3(.87,.988,1.),glint);
      c=mix(c,vec3(.38,.84,.98),frost)+vec3(.39,.81,1.)*light;
      c+=vec3(.29,.47,.61)*pow(1.-abs(normalize(N).z),3.);
      gl_FragColor=vec4(c*(1.-smoothstep(.96,3.4,abs(P.z))*.75),1.);
    }`,
    }),
  )
  wires.forEach((g) => g.dispose())
  grove.add(branches)
  const beads = nodes.filter((_, i) => weights[i] >= 2)
  const spheres = batch(
    grove,
    new T.SphereGeometry(0.065, 7, 4),
    beads.length,
    (o, i) => {
      o.position.copy(beads[i])
      o.scale.setScalar(0.62 + rng() * 0.72)
      return 0xffffff
    },
    mat,
  )
  const base = Array.from({ length: spheres.count }, (_, i) => {
    const matrix = new T.Matrix4()
    spheres.getMatrixAt(i, matrix)
    return matrix
  })
  const ranks = weights.filter((v) => v >= 2)
  const sparks = new T.BufferGeometry().setFromPoints(nodes)
  sparks.setAttribute('weight', new T.Float32BufferAttribute(weights, 1))
  const pointMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { growth, phase: mat.uniforms.phase, resolution: { value: 1 } },
    vertexShader: `attribute float weight;uniform float phase,resolution,growth;varying float intensity;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);
      float order=5.-weight;
      intensity=smoothstep(order-.17,order+.21,growth)*(.45+.55*pow(max(0.,cos(order*2.8-phase)),6.));
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(resolution*(.092+weight*weight*.04)*(intensity+.5)/-p.z,3.,112.);
    }`,
    fragmentShader: `varying float intensity;
    void main(){vec2 p=abs(gl_PointCoord-.5);float d=length(p);
     float rays=exp(-min(p.x,p.y)*118.-d*7.);
     gl_FragColor=vec4(vec3(.12,.61,1.)*(rays+exp(-d*10.)*2.1)+vec3(.89,1.,1.)*(1.-smoothstep(.073,.17,d)),intensity);
    }`,
  })
  const points = new T.Points(sparks, pointMaterial)
  points.renderOrder = 4
  grove.add(points)
  const path = new T.CatmullRomCurve3(signal.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const taper = new T.SplineCurve(signal.map(([, , , r], i) => new T.Vector2(i, r)))
  const main = new T.TubeGeometry(path, 148, 1, 14)
  const attr = main.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const t = main.attributes.uv.getX(i),
      a = main.attributes.uv.getY(i) * Math.PI * 2
    const width =
      taper.getPoint(path.getUtoTmapping(t, 0)).y * (1 + 0.17 * Math.sin(a * 2 + t * 23))
    const v = path
      .getPointAt(t)
      .addScaledVector(new T.Vector3().fromBufferAttribute(main.attributes.normal, i), width)
    attr.setXYZ(i, v.x, v.y, v.z)
  }
  // Keep the growing path, the travelling signal and the junction at the same coordinates.
  const filament = crystal()
  filament.uniforms.phase = mat.uniforms.phase
  filament.uniforms.fade = mat.uniforms.fade
  const loop = new T.Mesh(main, filament)
  mesh.add(loop)
  const portal = new T.Mesh(new T.SphereGeometry(1, 26, 15), mat)
  portal.position.copy(origin)
  portal.position.z = 0.69
  mesh.add(portal)
  const tracks = [false, true].map((m) => {
    const home: [number, number, number] = m ? [1.24, -1.74, 9.7] : [0, 0, 7]
    return {
      emerge: rail([1.91, 0.46, 1.33], [1.22, 0.73, 2.14], [0.56, 0.91, 3.84], home),
      approach: rail(
        home,
        [m ? 1.55 : 0.48, m ? -0.55 : 0.16, m ? 7 : 5.6],
        [1.73, 0.86, 3.75],
        [1.52, 0.59, 2.05],
      ),
    }
  })
  let previous = -1
  const axis = new T.Vector3(),
    transform = new T.Matrix4()
  const focus = new T.Vector3()
  function apply({ s, p }: Pose, w: number, m: boolean, time: number) {
    const opening = s === 8 ? p : 0,
      thaw = s === 6 ? p : 1
    const pull = travel(opening, 0, 0.674, 0.13),
      reveal = travel(thaw, 0.263, 1, -0.12)
    const rig = tracks[+m],
      eye = s === 6 ? rig.emerge(reveal) : rig.approach(pull)
    const look = travel(opening, 0, 0.53, 0.38) + 1 - travel(thaw, 0.35, 1)
    focus.set(m ? 1.24 : 0, m ? -1.74 : 0, 0).lerp(origin, look)
    frameShot(
      camera,
      w,
      eye,
      focus,
      (m ? 54 : 45) + 4 * (1 - reveal) - 3 * pull,
      0.118 * (1 - reveal) - 0.077 * Math.sin(pull * Math.PI),
    )
    growth.value = 0.27 + 6.32 * travel(thaw, 0.27, 0.798, 0.18)
    if (previous !== growth.value) {
      previous = growth.value
      base.forEach((matrix, i) => {
        const amount = travel(growth.value, 4.88 - ranks[i], 5.42 - ranks[i])
        spheres.setMatrixAt(i, transform.copy(matrix).scale(axis.setScalar(amount)))
      })
      spheres.instanceMatrix.needsUpdate = true
    }
    tips.opacity = 0.54 * travel(thaw, 0.583, 0.81)
    const bloom = travel(thaw, 0.39, 0.81)
    const pinch = travel(opening, 0.07, 0.51)
    const stretch = 0.38 * (1 - bloom) + 0.31 * pinch
    // Contract around the live junction, never around world zero.
    loop.scale.set(1 - stretch, 1 - stretch * 0.84, 1 + 0.37 * stretch)
    loop.position.copy(origin).multiplyScalar(stretch)
    loop.position.y *= 0.84
    grove.scale.set(1 - 0.32 * (1 - reveal), 1 + 0.15 * (1 - reveal), 1 + 0.54 * pull)
    filament.uniforms.flow.value = 1.12 * (1 - bloom) + 0.22 * pinch
    portal.scale.setScalar(0.113 + travel(opening, 0.052, 0.55) * 0.73)
    grove.rotation.z = 0.31 * (1 - reveal) - 0.127 * pull + 0.021 * Math.sin(time * 0.47)
    grove.rotation.y = -0.29 * (1 - reveal) + 0.173 * pull
    mat.uniforms.phase.value = time * 2.7 + pull * 12 - 14 * (1 - reveal)
    mat.uniforms.fade.value = travel(thaw, 0.42, 0.79)
    pointMaterial.uniforms.resolution.value = innerHeight
  }
  function lens() {
    const point = portal.position.clone().project(camera)
    return new T.Vector3(
      0.5 + 0.5 * point.x,
      0.5 + 0.5 * point.y,
      (portal.scale.x * 0.5 * camera.projectionMatrix.elements[5]) /
        portal.position.distanceTo(camera.position),
    )
  }
  return { ...scene, apply, lens }
}
