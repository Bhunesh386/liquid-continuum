import * as T from 'three'
import { random } from '../timeline'

// A single rotating disc of streams and a thin emission bed. The core
// stays coherent even when only the brightest stars can cover a pixel.
export function whirlpool() {
  const rng = random(913)
  const mesh = new T.Group()
  const u = {
    phase: { value: 0 },
    scatter: { value: 0 },
    alpha: { value: 1 },
    cursor: { value: new T.Vector3() },
    size: { value: 1 },
    turn: { value: 0 },
  }
  const ink = new T.Mesh(
    new T.PlaneGeometry(2.64, 2.64),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 p;uniform float phase,alpha,scatter,turn;
    float noise(vec2 q){
      vec3 a=fract(q.xyx*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      float r=length(p);
      float theta=atan(p.y,p.x)+5.96*sqrt(r+.031)-phase*.087-turn;
      float grain=noise(floor(p*336.));
      float arm=pow(.5+.5*cos(4.*theta),8.);
      float narrow=pow(.5+.5*cos(8.*theta+1.24+r),32.);
      float vapor=exp(-4.6*r)*(.389+.89*arm)+.145*arm+.076*narrow;
      float light=(1.-smoothstep(.29,.983,r))*vapor*(.136+grain*grain*1.38)+.981*exp(-r*29.);
      gl_FragColor=vec4(mix(vec3(.369,.656,.879),vec3(.957,.98,1.),arm),alpha*light*(1.-scatter*.73));
    }`,
    }),
  )
  ink.renderOrder = 1
  const points = new T.BufferGeometry()
  const seeds = new Float32Array(2120 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng()
  points.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const stars = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   uniform float phase,alpha,size,scatter,turn;
   uniform vec3 cursor;
   varying float hot,weight;
   void main(){
      float r=.014+.977*pow(position.x,1.521);
      float branch=mod(float(gl_VertexID),4.)*1.5707963;
      float f=position.y-.5;
      float a=branch-5.96*sqrt(r+.031)+phase*.087+turn+(r*.496+.356)*f;
      float k=position.z;
      a+=step(.811,k)*(k-.811)*22.;
      vec3 p=vec3(r*cos(a),r*sin(a),r*(k-.5)*.077);
      p.xy+=vec2(f,k-.5)*r*.159;
      p+=scatter*vec3(f*r*.808,r*(k-.5),k*.816);
      hot=.097+pow(fract(k*19.124),5.);
      weight=(.398+.721*hot)*alpha;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      vec2 delta=cursor.xy-gl_Position.xy;
      float dist=length(delta);
      float lift=cursor.z*exp(-3.16*dist);
      float pull=step(.663,k)*smoothstep(.04,.923,r);
      float s=clamp(lift*.516+cursor.z*pull,0.,1.);
      gl_Position.xy+=s*delta+vec2(-delta.y,delta.x)*s*(1.-s)*(.849+.371*f);
      gl_Position.y+=.126*pull*cursor.z*sin(s*3.14159);
      gl_PointSize=clamp(size*(.601+hot*2.19)*(1.+.4*lift),1.,7.);
   }`,
      fragmentShader: `
    varying float hot,weight;
    void main(){
      float r=length(gl_PointCoord-.5);
      vec3 c=mix(vec3(.529,.769,1.),vec3(1.),min(1.,hot*2.64));
      gl_FragColor=vec4(c,(1.-smoothstep(.076,.491,r))*weight);
    }`,
    }),
  )
  stars.frustumCulled = false
  stars.renderOrder = 2
  ink.frustumCulled = false
  mesh.add(ink, stars)
  return {
    mesh,
    u,
    range(n: number) {
      points.setDrawRange(0, n)
    },
  }
}
