import * as T from 'three'
import { random } from '../timeline'
import { travel } from '../motion'

// The sheet crosses between the camera and the cliff. Drift turns to
// shear along its leading edge. The illuminated mist remains on the
// outside of the curve as the last grains sweep into the disc.
export function undertow(mesh: T.Group) {
  const u = {
    progress: { value: 0 },
    phase: { value: 0 },
    aspect: { value: 1 },
    size: { value: 1 },
  }
  const spray = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: u,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `
   uniform float progress,aspect,phase;
   varying vec2 v;
   float hash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1193,.0973));q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
   }
   float cloud(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
     float t=progress;
     vec2 p=vec2((v.x-.5)*aspect,v.y);
     float front=2.127*smoothstep(.396,.558,t)-.506;
     float angle=p.x+.419*p.y-.551*pow(max(.0,.76-p.y),2.);
     vec2 k=vec2(angle*15.,v.y*3.27+phase*1.64+t*13.1);
     float strand=cloud(k)+.41*cloud(k*3.6)+.24*cloud(k*11.7);
     float froth=cloud(k*vec2(.81,3.6)+strand)+.34*cloud(7.*k);
     float cut=v.x-.37*(1.-p.y)+.132*strand+.047*froth-front;
     float alpha=smoothstep(-.174,.189,-cut)*smoothstep(.357,.424,t);
     float fringe=exp(-abs(cut+.116)*8.6)*(1.-smoothstep(.523,.591,t));
     float depth=1.-smoothstep(.544,.728,t);
     float stream=exp(-abs(angle+.36+.423*smoothstep(.417,.546,t))*7.19);
     vec3 color=vec3(.003,.013,.022)+vec3(.009,.018,.023)*depth;
     float spume=depth*stream*(.41+.594*strand*strand);
     color+=vec3(.169,.384,.522)*spume+vec3(.891,.956,1.)*spume*pow(froth,4.);
     vec3 whitewater=mix(vec3(.139,.338,.469),vec3(.911,.98,1.),clamp(.31*froth+.64*strand,0.,1.));
     color+=whitewater*fringe*.937;
     float water=exp(-abs(cut-.053)*7.54)*froth*smoothstep(.371,.461,t);
     gl_FragColor=vec4(color+water*whitewater*.43,max(alpha,water*.683));
   }`,
    }),
  )
  spray.frustumCulled = false
  spray.renderOrder = -4
  mesh.add(spray)
  const rng = random(288)
  const seeds = new Float32Array(1500 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const trail = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
    uniform float progress,aspect,phase,size;
    varying float energy,defocus;
    void main(){
      float t=progress;
      float r=position.z;
      float u=fract(position.y+.053*phase);
      float seed=position.x;
      float curve=smoothstep(.389,.576,t);
      float gather=smoothstep(.562,.833,t);
      
      float bearing=seed*6.283;
      float release=sin(r*12.356)*.287;
      float start=1.432-2.829*u;
      vec2 drop=vec2((seed-.58)*.991+.27*start,start);
      float a=.986+u*2.77;
      float k=1.+(r-.51)*.149+release*(seed-.5);
      vec2 wake=vec2(-1.264*sin(a)-.001,.827*cos(a)+.19)*k;
      if(r<.259) wake=vec2((u-.52)*3.71,.374+.346*sin(4.86*u-.617)+release*.323);
      if(seed<.21)wake=vec2((seed/.21-.5)*3.71,1.4-3.*u);
      wake+=(r-.5)*vec2(cos(bearing),sin(bearing))*.336;
      vec2 p=mix(drop,wake,curve);
      float theta=u*5.23+5.1*gather;
      vec2 galaxy=vec2(.364*aspect,-.433)+vec2(cos(theta),.409*sin(theta))*(.379+.59*r);
      p=mix(p,galaxy,gather);
      if(aspect<.95)p.x*=aspect*.82;
      defocus=smoothstep(.823,.987,r);
      energy=(.695+.861*seed)*smoothstep(.336,.464,t)*(1.-smoothstep(.697,.837,t));
      gl_Position=vec4(p.x/aspect,p.y,0.,1.);
      gl_PointSize=clamp(size*(2.26+4.87*pow(seed,5.)+defocus*defocus*35.),1.,38.);
    }`,
      fragmentShader: `
    varying float energy,defocus;
    void main(){
      float r=length(gl_PointCoord-.5);
      float halo=.641*exp(-5.2*r);
      float light=mix(.97*(1.-smoothstep(.081,.48,r))+.51*halo,
        .131*exp(-abs(r-.357)*19.)+.394*halo,defocus);
      gl_FragColor=vec4(vec3(.749,.897,1.),light*energy);
    }`,
    }),
  )
  trail.frustumCulled = false
  trail.renderOrder = -1
  mesh.add(trail)
  return (t: number, w: number, m: boolean, time: number) => {
    u.progress.value = t
    u.aspect.value = w
    u.phase.value = time
    u.size.value = innerHeight / 685
    spray.visible = t > 0.36
    trail.visible = t < 0.832 && t > 0.325
    // As the wake curls into the disc, transfer its point budget to the
    // spiral. The same seeds reappear at the same progress in reverse.
    const count = m ? 492 - Math.round(313 * travel(t, 0.602, 0.825)) : 1260
    g.setDrawRange(0, count)
    return trail.visible ? count : 0
  }
}
