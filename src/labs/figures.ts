import * as T from 'three'
import { filament, type Section } from '../render/filament'
import type { Controls } from './catalog'

// The folds are deliberately different on either side of the crossing.
// The point selected on the original surface stays the anchor of a drag.
export function liquid(c: Controls, w: number) {
  const path: Section[] = [
    [-1.123, -0.181, 0.118, 0.112],
    [-1.087, 0.289, 0.173, 0.172],
    [-0.779, 0.487, 0.261, 0.219],
    [-0.493, 0.409, 0.329, 0.181],
    [-0.158, 0.134, 0.351, 0.113],
    [0.266, -0.267, 0.259, 0.092],
    [0.588, -0.482, 0.113, 0.138],
    [0.848, -0.452, -0.091, 0.179],
    [1.089, -0.148, -0.21, 0.153],
    [1.081, 0.162, -0.331, 0.132],
    [0.886, 0.392, -0.46, 0.102],
    [0.619, 0.419, -0.486, 0.074],
    [0.251, 0.206, -0.446, 0.078],
    [-0.144, -0.083, -0.314, 0.151],
    [-0.597, -0.416, -0.183, 0.188],
    [-0.873, -0.447, 0.037, 0.147],
  ]
  const lens = filament(path, true, c.mobile ? 192 : 288, c.mobile ? 20 : 28)
  const { mesh, u } = lens
  const scale = Math.min(w * 0.687, 1.047)
  mesh.scale.setScalar(scale)
  mesh.position.y = -0.046 * scale
  u.strength.value = 1.12
  u.squeeze.value = 0.236
  const origin = new T.Vector2()
  const press = new T.Vector2(),
    held = new T.Vector2(),
    delta = new T.Vector2(),
    motion = new T.Vector2()
  let clock = 1,
    down = false
  function coord() {
    return held
      .set(((2 * c.x - 1) * w) / scale, (1 - 2 * c.y - mesh.position.y) / scale)
      .rotateAround(origin, -mesh.rotation.z)
  }
  return {
    mesh,
    act(drag: boolean) {
      if (!drag) {
        press.copy(coord())
        down = c.down
        clock = 0
      }
      if (drag) coord()
    },
    reset() {
      down = false
      clock = 1
      press.set(0, 0)
      motion.set(0, 0)
      u.tension.value.set(0, 0)
    },
    step(dt: number) {
      clock = Math.min(1, clock + dt)
      if (c.down && down) delta.copy(coord()).sub(press).clampLength(0, 0.29)
      else delta.set(0, 0)
      const q = u.tension.value
      motion.addScaledVector(delta.sub(q), dt * 372).multiplyScalar(Math.exp(-dt * 21.1))
      q.addScaledVector(motion, dt).clampLength(0, 0.294)
    },
    draw(time: number) {
      mesh.rotation.y = 0.086 * Math.sin(time * 0.551)
      mesh.rotation.z = -0.18 + 0.028 * Math.sin(time * 0.692)
      u.phase.value = time * 1.577
      u.ripple.value.set(
        coord().x,
        held.y,
        (c.down ? 0.992 : c.hover ? 0.253 : 0.0) * c.values.Distortion * 0.0138,
      )
      u.pulse.value.set(press.x, press.y, clock, c.values.Distortion * 0.017)
      u.width.value = 0.672 + c.values.Thickness * 0.00851
    },
  }
}

// Twisted ribbons follow a closed winding. Paired edges share
// one centre curve per strand and the fragment normal describes the
// rolled edge continuously even on the narrowest filaments.
export function rosette(c: Controls, w: number) {
  const count = c.mobile ? 36 : 54
  const geo = new T.PlaneGeometry(1, 1, c.mobile ? 136 : 216, 1)
  const u = { phase: { value: 0 }, shape: { value: new T.Vector4() }, seed: { value: 17 } }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
    uniform vec4 shape;
    uniform float phase,seed;
    varying vec3 side,tangent;
    varying vec2 st;
    varying float nearSide;
    vec3 curve(float f,float j){
      float loop=floor(j/shape.w);
      float lane=mod(j,shape.w)/(shape.w-1.)-.5;
      float phi=6.2831853*f;
      float beat=seed*2.399963+loop+.22*phase;
      float turn=3.141593*loop/shape.x+lane*.093+.145*seed;
      // Independent closed orbits. Twist the fan of cross-sections
      // about the orbit while carrying its crest over its neighbours.
      float fold=phi*shape.y+beat;
      float skew=.061*shape.z*sin(fold)+.742*phi;
      float v=.192*lane;

      vec3 p=vec3((1.024+.161*lane)*cos(phi),(.341+v)*sin(phi)+.012*shape.z*sin(fold)*sin(phi),.239*sin(2.*phi+.91)+.061*cos(fold));
      p.y+=.009*cos(phi*4.+seed);
      p.x+=.093*lane*cos(skew+phi*.258);
      p.z+=shape.z*.038*sin(phi*2.)+v*sin(fold);
      p.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xy;
      return p;
    }
    void main(){
      float j=float(gl_InstanceID);
      vec3 point=curve(uv.x,j);
      vec4 eye=modelViewMatrix*vec4(point,1.);
      tangent=normalize(normalMatrix*(curve(uv.x+.00047,j)-curve(uv.x-.00047,j)));
      side=normalize(vec3(-tangent.y,tangent.x,0.));
      float width=(.0076+.0061*pow(.5+.5*cos(.614*float(gl_InstanceID)),5.))*(1.+.395*point.z);
      eye.xy+=side.xy*width*(uv.y-.5);
      nearSide=point.z;
      st=vec2(uv.x,uv.y*2.-1.);
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    varying vec3 side,tangent;
    varying vec2 st;
    varying float nearSide;
    uniform float phase;
    void main(){
      vec3 n=normalize(st.y*side+sqrt(max(.0,1.-st.y*st.y))*cross(tangent,side));
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float window=pow(max(.0,-r.x*.38+r.y*.829+r.z*.44),5.);
      float strip=exp(-abs(r.x-.355*r.y-.21)*7.64);
      float sparkle=pow(max(.0,sin(37.699*st.x-phase*.6)),12.);
      vec3 c=mix(vec3(.061,.163,.214),vec3(.981,.993,1.),.21+.367*abs(n.y)+.381*window+.63*strip);
      c+=vec3(.381,.569,.661)*sparkle;
      float aa=1.-smoothstep(.411,1.,abs(st.y));
      gl_FragColor=vec4(c*(1.38+.753*nearSide),.456+.539*aa);
    }`,
    transparent: true,
  })
  // Vertex shader reads the strand number. Identity instance transforms
  // keep frustum bounds in one local coordinate system.
  const mesh = new T.InstancedMesh(geo, mat, count)
  mesh.frustumCulled = false
  mesh.scale.setScalar(Math.min(0.795, w * 0.791))
  return {
    mesh,
    draw(time: number, yaw: number, pitch: number) {
      const v = c.values
      u.phase.value = time
      u.seed.value = c.seed
      const orbits = 2 + Math.round(v.Symmetry * 0.04),
        lanes = Math.min(12, Math.floor(count / orbits))
      u.shape.value.set(
        orbits,
        2 + Math.round(v.Frequency * 0.082),
        0.152 + 0.0221 * v.Twist,
        lanes,
      )
      mesh.count = lanes * u.shape.value.x
      mesh.rotation.set(0.158 + pitch, 0.153 + yaw, 0.06283 * v.Rotation + 0.061 * time)
    },
  }
}

export function weft(c: Controls, w: number) {
  const u = {
    light: { value: new T.Vector3() },
    phase: { value: 0 },
    bend: { value: 0 },
    mode: { value: 0 },
    aspect: { value: w },
  }
  const cloth = new T.PlaneGeometry(w * 2.45, 2.11, c.mobile ? 63 : 127, c.mobile ? 63 : 127)
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
    uniform float bend,phase;
    varying vec3 P;
    varying vec2 v;
    void main(){
      float x=position.x;
      float y=position.y;
      float a=1.53*x+phase*.66;
      float b=2.134*y-.781*phase;
      vec3 p=position;
      float front=sin(a+.98*y);
      p.y=.614*y+.296*bend*front+.249*bend*cos(2.397*x-4.97*y+.63*phase);
      p.x+=.096*bend*sin(b+x);
      p.z=bend*(.431*cos(b+.71*a)+.46*sin(1.251*a-.674*b));
      P=p;v=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    uniform float phase,mode,aspect;
    uniform vec3 light;
    varying vec3 P;
    varying vec2 v;
    void main(){
      float band=v.y*39.;
      float d=abs(fract(band)-.5);
      float h=.142+.064*cos(v.x*9.316+phase+v.y*17.);
      float aa=clamp(.59*fwidth(band),.009,.156);
      float edge=1.-smoothstep(h-aa,h+aa,d);
      float fillet=clamp((fract(band)-.5)/h,-1.,1.);
      vec3 n=normalize(cross(dFdx(P),dFdy(P)))+vec3(.0,.198*fillet,.0);
      vec3 r=reflect(vec3(.0,.0,-1.),normalize(n));
      vec3 l=normalize(vec3(light.xy-P.xy,1.136));
      float spec=pow(max(.0,dot(l,r)),6.);
      float reflection=pow(.5+.5*sin(4.2*r.x+2.78*r.y+.469*phase),3.);
      float beam=exp(-length(P.xy-light.xy)*.731);
      vec3 base=mode<.5?vec3(.005,.513,1.):mode<1.5?vec3(.579,.661,.714):vec3(.0,.246,.994);
      float diffuse=.244+.533*max(.0,n.z)+.251*reflection+.367*beam;
      vec3 color=base*diffuse+vec3(.71,.956,1.)*(.792*spec+.219*reflection+.057)*light.z;
      if(edge<.004)discard;
      gl_FragColor=vec4(color,edge);
    }`,
    alphaTest: 0.001,
    transparent: true,
  })
  const mesh = new T.Mesh(cloth, mat)
  return {
    mesh,
    draw(time: number) {
      u.light.value.set((2 * c.x - 1) * w, 1 - 2 * c.y, 0.124 + 0.0227 * c.values.Light)
      u.phase.value = time * c.values.Speed * 0.038
      u.mode.value = c.mode
      u.bend.value = 0.037 + 0.0126 * c.values.Distortion
    },
  }
}
