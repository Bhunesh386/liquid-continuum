import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export function release(root: T.Object3D) {
  const seen = new Set<T.BufferGeometry | T.Material>()
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose()
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      seen.add(o.geometry)
      for (const mat of [o.material].flat()) seen.add(mat)
    }
  })
  seen.forEach((item) => item.dispose())
}
export async function model(name: string, signal: AbortSignal) {
  const res = await fetch('/assets/' + name + '.glb', { signal })
  if (!res.ok) throw Error(name)
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(await res.arrayBuffer(), '')
  scene.updateMatrixWorld()
  const parts: T.BufferGeometry[] = []
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry.toNonIndexed()
    for (const name of ['position', 'normal']) {
      const a = g.getAttribute(name)
      const floats = new T.BufferAttribute(new Float32Array(a.count * 3), 3)
      for (let i = 0; i < a.count; i++) floats.setXYZ(i, a.getX(i), a.getY(i), a.getZ(i))
      g.setAttribute(name, floats)
    }
    g.applyMatrix4(o.matrixWorld)
    const color = o.material.color as T.Color
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  })
  const geo = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  release(scene)
  return geo
}
export function environment(color: number, fog: number, range: number) {
  const mesh = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.04, 260)
  mesh.background = new T.Color(color)
  mesh.fog = new T.FogExp2(fog, range)
  const sun = new T.DirectionalLight(0xfff4da, 2.45)
  sun.position.set(-6, 10, -4)
  mesh.add(new T.HemisphereLight(0xe4f6ff, 0x7193ba, 1.83), sun)
  return {
    mesh,
    camera,
    dispose() {
      release(mesh)
    },
  }
}
export function batch(
  parent: T.Object3D,
  g: T.BufferGeometry,
  count: number,
  draw: (o: T.Object3D, i: number) => number,
  mat: T.Material = new T.MeshStandardMaterial({ flatShading: true }),
) {
  const obj = new T.InstancedMesh(g, mat, count)
  for (let i = 0; i < count; i++) {
    const o = new T.Object3D()
    obj.setColorAt(i, new T.Color(draw(o, i)))
    o.updateMatrix()
    obj.setMatrixAt(i, o.matrix)
  }
  parent.add(obj)
  return obj
}
export function thread(points: T.Vector3[], radius: number, segments = 64) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), segments, radius, 7)
}
export function crystal() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 N;varying vec3 P;void main(){
 vec3 n=normalize(N);float v=n.y*.7+n.x*.5+.055*sin(P.z*2.+P.x*2.);
 float f=.5+.5*cos(v*12.);
 vec3 c=mix(vec3(.0,.15,.26),vec3(.42,.86,1.),f);
 c+=pow(.5+.5*cos(v*23.),18.)+pow(.5+.5*cos(v*37.),23.);
 gl_FragColor=vec4(c,.63+.36*(1.-abs(n.z)));}`,
  })
}
