import { silver } from '../render/silver'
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
    uniforms: { flow: { value: 0 }, fade: { value: 1 }, phase: { value: 0 }, night: { value: 1 } },
    vertexShader: `uniform float phase,flow;varying vec3 N,P;varying float along;
   void main(){
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #else
      float crest=exp(-abs(uv.x-.46)*9.);
      p.xyz+=normal*((.006+.054*flow)*sin(uv.x*27.-phase)*sin(3.14159*uv.x)+.11*flow*crest);
      p.y+=flow*(uv.x-.46)*.38*sin(uv.x*14.-phase*.32);
    #endif
    N=normalMatrix*normal;P=p.xyz;along=uv.x;
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
    fragmentShader: `varying vec3 N,P;varying float along;uniform float fade,phase,night;
   ${silver}
   void main(){
    vec3 n=normalize(N+.021*sin(4.*P.zxy+P.yzx*1.4+phase*.48));
    vec3 base=mix(vec3(.62,.834,.95),vec3(.018,.099,.154),night);
    vec3 col=silverGlass(n,base,P.xy*.32,night);
    float pulse=pow(max(0.,cos(along*19.-phase)),14.);
    col+=vec3(.083,.43,.64)*pulse*pow(1.-abs(n.z),.7);
    gl_FragColor=vec4(col*1.21,fade*(.74+.25*(1.-abs(n.z))));
   }`,
  })
}
