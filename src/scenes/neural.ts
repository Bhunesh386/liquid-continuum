import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ease, key, random, type Pose } from '../timeline'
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
    const tube = new T.TubeGeometry(curve, depth > 1 ? 6 : 3, radius, 4)
    const attr = tube.attributes.position
    for (let i = 0; i < attr.count; i++) {
      const t = tube.attributes.uv.getX(i)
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
  grove.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(twigs),
      new T.LineBasicMaterial({ color: 0x9bdaff, transparent: true, opacity: 0.42 }),
    ),
  )
  const mat = crystal()
  const branches = new T.Mesh(
    mergeGeometries(wires),
    new T.ShaderMaterial({
      uniforms: { phase: mat.uniforms.phase },
      vertexShader: `varying vec3 N,P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 N,P;uniform float phase;
    void main(){
      float light=pow(max(0.,cos(length(P)*4.-phase)),22.);
      float glint=pow(abs(normalize(N).y),3.);
      vec3 c=mix(vec3(.088,.34,.52),vec3(.87,.988,1.),glint);
      c+=vec3(.135,.59,.98)*light;
      gl_FragColor=vec4(c*(1.-smoothstep(.96,3.4,abs(P.z))*.75),1.);
    }`,
    }),
  )
  wires.forEach((g) => g.dispose())
  grove.add(branches)
  const beads = nodes.filter((_, i) => weights[i] >= 2)
  batch(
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
  const sparks = new T.BufferGeometry().setFromPoints(nodes)
  sparks.setAttribute('weight', new T.Float32BufferAttribute(weights, 1))
  const pointMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { phase: mat.uniforms.phase, resolution: { value: 1 } },
    vertexShader: `attribute float weight;uniform float phase,resolution;varying float intensity;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);
      intensity=.45+.55*pow(max(0.,cos(length(position)*4.-phase)),6.);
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
  const path = new T.CatmullRomCurve3(
    [
      [2.9, -4.3, 0],
      [-0.18, -2.33, 0.17],
      [-0.65, -0.05, 0.32],
      [0.37, 0.63, 0.18],
      [1.58, 0.26, 0.03],
      [3.04, 0.67, 0.35],
      [3.81, 2.14, 0.15],
      [3.32, 2.55, -0.23],
      [2.41, 2.03, -0.32],
      [1.55, 0.42, 0.4],
      [0.38, -0.48, 0.72],
      [0.42, -1.85, 0.4],
      [2.47, -3.4, 0.3],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  const main = new T.TubeGeometry(path, 148, 1, 14)
  const attr = main.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const t = main.attributes.uv.getX(i),
      a = main.attributes.uv.getY(i) * Math.PI * 2
    const width =
      (0.22 + 0.137 * Math.sin(5.1 * Math.PI * t - 0.98)) * (1 + 0.17 * Math.sin(a * 2 + t * 23))
    const v = path
      .getPointAt(t)
      .addScaledVector(new T.Vector3().fromBufferAttribute(main.attributes.normal, i), width)
    attr.setXYZ(i, v.x, v.y, v.z)
  }
  const loop = new T.Mesh(main, mat)
  mesh.add(loop)
  const portal = new T.Mesh(new T.SphereGeometry(1, 26, 15), mat)
  portal.position.copy(origin)
  portal.position.z = 0.69
  mesh.add(portal)
  function apply({ s, p }: Pose, w: number, m: boolean, time: number) {
    const opening = s === 8 ? p : 0,
      ice = s === 6 ? 1 - ease(p, 0.24, 0.98) : 0
    const pull = key(opening, 0, 0.36, 0.89, 1, 1, 1)
    camera.position.set(m ? 1.24 : 0, m ? -1.74 : 0, m ? 9.7 : 7)
    camera.position.lerp(new T.Vector3(origin.x, origin.y, 1.45), pull)
    camera.position.z -= ice * 3.4
    camera.aspect = w
    camera.fov = m ? 54 : 45
    camera.updateProjectionMatrix()
    portal.scale.setScalar(0.113 + ease(opening, 0.035, 0.52) * 0.73)
    grove.scale.setScalar(1 - ice * 0.62)
    grove.rotation.z = 0.35 * ice - 0.14 * pull
    mat.uniforms.phase.value = time * 2.7 + pull * 12
    pointMaterial.uniforms.resolution.value = innerHeight
  }
  return { ...scene, apply }
}
