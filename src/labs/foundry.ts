import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { RigidBody } from '@dimforge/rapier2d-compat'
import { field } from './view'
import { release } from '../scenes/common'
import { studioMap, crystal } from '../render/crystal'
import type { Controls } from './catalog'

export type Piece = { body: RigidBody; kind: number; r: number }

// Each section corresponds to the collider in the simulation plane.
// The sloping view opens the machined edges without changing XY picking.
function casting() {
  const profile = new T.Shape()
  profile.moveTo(-0.908, -0.553)
  profile.lineTo(0.908, -0.553)
  profile.lineTo(0, 1.013)
  profile.closePath()
  const wedge = new T.ExtrudeGeometry(profile, {
    depth: 1.004,
    bevelEnabled: true,
    bevelThickness: 0.044,
    bevelSize: 0.035,
    bevelSegments: 3,
    steps: 1,
  })
  wedge.translate(0, 0, -0.502)
  const turned = new T.LatheGeometry(
    [
      new T.Vector2(0, -1),
      new T.Vector2(0.932, -1),
      new T.Vector2(0.978, -0.989),
      new T.Vector2(0.997, -0.967),
      new T.Vector2(1, -0.94),
      new T.Vector2(1, 0.94),
      new T.Vector2(0.997, 0.967),
      new T.Vector2(0.978, 0.989),
      new T.Vector2(0.932, 1),
      new T.Vector2(0, 1),
    ],
    36,
  )
  return [new T.SphereGeometry(1, 24, 16), new RoundedBoxGeometry(2, 2, 2, 2, 0.072), wedge, turned]
}

const table = `
 uniform float width;
 float grit(vec2 p){
   vec3 n=fract(vec3(p.xyx)*vec3(.1031,.1369,.1197));
   n+=dot(n,n.yzx+13.32);
   return fract((n.x+n.y)*n.z);
 }
 vec3 floorLight(vec2 p){
   float d=(p.x-.49*width)/min(width,16.);
   float spot=exp(-d*d*7.29);
   float fine=grit(floor(p*vec2(26.,167.)));
   float pool=.037+.123*spot+.026*fine;
   float shade=1.-smoothstep(.0,2.43,abs(p.y)*1.11);
   return vec3(.0118,.0275,.0392)+vec3(.479,.711,.831)*pool*shade*(.692+.308*sin(d*14.));
 }`

const castingLight = `
  varying vec3 P,N,local;
  varying vec3 control;
  varying vec2 plane;
  ${crystal}
  ${table}
  void main(){
    bool reflected=control.z>.5;
    if(reflected==gl_FrontFacing)discard;
    float polished=control.y;
    float brushed=smoothstep(.35,.5,polished)*(1.-smoothstep(.6,.75,polished));
    vec3 n=normalize(N);
    vec3 v=normalize(vec3(-.227-(P.x-width*.5)*.038,.203+.031*(4.7-P.y),1.));
    vec3 r=reflect(-v,n);
    float rim=1.-max(0.,dot(v,n));
    float line=grit(floor(local.xy*vec2(25.,391.)));
    float grain=grit(floor(local.zy*222.));
    vec3 lamp=studioLight(r,P*.326);
    float strip=exp(-abs(r.y-.448+.253*r.x+.012*line)*22.);
    float flag=1.-smoothstep(.012,.095,abs(r.y-.47*r.x-.104));
    float cut=1.-smoothstep(.04,.264,abs(r.x+.741));
    float head=pow(max(.0,dot(r,normalize(vec3(-.456,.774,.77)))),39.);
    float horizon=1.-smoothstep(.012,.162,abs(r.y-.045));
    float floorFlag=smoothstep(-.91,-.08,r.y);
    vec3 metal=mix(vec3(.094,.143,.173),vec3(.713,.751,.761),.19+.32*n.y+.128*n.x);
    metal*=.716+.11*line+.096*grain+.091*sin(local.x*6.3+local.y*4.);
    metal+=vec3(.832,.92,1.)*(.434*strip+.854*head+.241*horizon+.513*flag);
    metal+=lamp*mix(.233,.493,polished);
    float key=exp(-abs(.623*local.y+.337*local.x-.108+P.x*.039-.34*n.x)*4.13);
    float pin=pow(max(.0,dot(r,normalize(vec3(.121,-.337,.861)))),18.);
    float edge=smoothstep(.844,1.,max(abs(local.x),abs(local.y)));
    metal+=vec3(.884,.952,1.)*(.418*key+.161*edge)*(.92-.46*polished)*pin;
    float roll=.544+.27*n.y+.083*grain+.137*sin(7.*n.y)+.105*line;
    metal=mix(metal,vec3(.91,.949,.973)*roll*(.591+.31*n.z),brushed*.627);
    metal*=.751+.263*floorFlag-.324*cut;
    metal+=vec3(.469,.542,.585)*pow(rim,3.);
    metal+=vec3(.202,.323,.46)*pow(max(0.,n.y),3.);
    metal+=vec3(.223,.412,.514)*exp(-abs(P.x-width*.5-.794*P.y+2.)*3.)*.484;
    // The picked casting takes the light from the cobalt side flag.
    metal=mix(metal,metal*vec3(.293,.724,1.13)+vec3(.0,.076,.187),control.x*.719);
    metal+=control.x*vec3(.014,.327,.797)*(.09+.488*strip+.497*rim);
    metal*=.54+.46*smoothstep(-.02,.461,P.y);
    vec3 high=max(metal-.76,vec3(.0));
    metal=metal-high+.278*(1.-exp(-3.9*high));
    if(reflected){
      float grain=grit(floor(plane*vec2(41.,218.)));
      metal=mix(floorLight(plane),metal,(.272+.163*grain)*exp(-max(.0,P.y)*3.03));
    }
    gl_FragColor=vec4(metal,1.);
  }`

export function foundry(c: Controls, gpu: T.WebGLRenderer, width: number, limit: number) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-0.275, width + 0.275, 10.48, -0.94, 0.01, 25)
  camera.position.z = 8
  const render = field(c, gpu)
  const uniforms = { studioMap, width: { value: width } }
  const floor = new T.Mesh(
    new T.PlaneGeometry(width + 0.55, 11.42),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      vertexShader: `varying vec2 plane;
  void main(){vec4 p=modelMatrix*vec4(position,1.);plane=p.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 plane;
  ${table}
  void main(){gl_FragColor=vec4(floorLight(plane),1.);}`,
    }),
  )
  floor.position.set(width * 0.5, 4.77, -2)
  floor.renderOrder = -2
  scene.add(floor)
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
     varying vec3 P,N,local,control;
     varying vec2 plane;
     uniform float width;
     void main(){
       vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
       N=mat3(instanceMatrix)*normal;
       local=position;
       control=instanceColor;
       P=p;
       if(control.z>.5)p.y=-p.y;
       p.xy-=vec2(-.227-(p.x-width*.5)*.038,.203+.031*(4.7-P.y))*p.z;
       plane=p.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    fragmentShader: castingLight,
  })
  const groups = casting().map((geo) => {
    const node = new T.InstancedMesh(geo, material, 2 * limit)
    node.setColorAt(0, new T.Color())
    node.frustumCulled = false
    scene.add(node)
    return node
  })
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;varying float depth;
     void main(){
       st=position.xy;depth=instanceColor.x;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
      fragmentShader: `varying vec2 st;varying float depth;
     void main(){
       float a=exp(-dot(st,st)*4.17)*depth;
       gl_FragColor=vec4(.0,.006,.011,.923*a);
     }`,
    }),
    limit,
  )
  shade.frustumCulled = false
  scene.add(shade)
  const transform = new T.Matrix4()
  const size = new T.Vector3()
  const value = new T.Color()
  return {
    draw(pieces: Piece[], selected: number) {
      for (const node of groups) node.count = 0
      shade.count = pieces.length
      for (const [i, piece] of pieces.entries()) {
        const { body, kind, r } = piece
        const p = body.translation()
        const mesh = groups[kind]
        transform.makeRotationZ(body.rotation()).scale(size.setScalar(r)).setPosition(p.x, p.y, 0)
        value.setRGB(i === selected ? 1 : 0, kind === 0 ? 1 : kind === 3 ? 0.51 : 0, 0)
        mesh.setMatrixAt(mesh.count, transform)
        mesh.setColorAt(mesh.count++, value)
        if (p.y - r * 1.42 < 1.22) {
          mesh.setMatrixAt(mesh.count, transform)
          value.b = 1
          mesh.setColorAt(mesh.count++, value)
        }
        const gap = Math.max(0, p.y - r)
        transform
          .makeScale(r * 1.94 + 0.08 * gap, r * 0.396 + 0.035 * gap, 1)
          .setPosition(p.x + 0.092 * gap, 0, -1.31)
        shade.setMatrixAt(i, transform)
        shade.setColorAt(i, value.setRGB(Math.exp(-0.631 * gap), 0, 0))
      }
      for (const node of [...groups, shade]) {
        node.instanceMatrix.needsUpdate = true
        if (node.instanceColor) node.instanceColor.needsUpdate = true
      }
      render(scene, camera)
    },
    dispose() {
      release(scene)
    },
  }
}
