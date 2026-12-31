import * as T from 'three'
import { travel } from '../motion'
import { key, mix } from '../timeline'
import { studioMap } from './crystal'

// Project the caustic onto a narrow strip under the two shoulders.
// The mask belongs to the same lettering as the front-wall refraction.
export function receiver(ink: T.Texture) {
  const u = {
    studioMap,
    ink: { value: ink },
    foot: { value: new T.Vector4() },
    reach: { value: new T.Vector4() },
    weight: { value: 0 },
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
    varying vec2 v,letter;
    uniform vec4 foot;
    void main(){
      v=vec2(position.x*.5+.5,position.y);
      gl_Position=vec4(position.x,foot.y+position.y*foot.z,.95,1.);
      letter=gl_Position.xy*.5+.5;
    }`,
      fragmentShader: `
    varying vec2 v,letter;
    uniform sampler2D ink,studioMap;
    uniform vec4 foot,reach;
    uniform float weight;
    void main(){
      float x=v.x-foot.x,y=v.y-x*.36;
      float distance=length(vec2(x/foot.w,y*1.68));
      float soft=exp(-distance*distance*1.4);
      float shadow=exp(-18.*y*y-pow(abs(2.*x/foot.w),2.));
      float pool=reach.x*exp(-2.6*y*y-6.*(x-.19)*(x-.19));
      vec2 p=vec2((v.x-.38)*(.984+.36*y)+.427+reach.y,y*.75+.45+.098*sin(x*8.+reach.y));
      vec3 light=texture2D(studioMap,vec2(clamp(p.x,.002,.997),.67+.325*clamp(p.y,.01,.99))).rgb;
      float edge=1.-smoothstep(.49,.985,abs(v.y));
      float swell=exp(-pow(abs(4.*(v.y-.29)),2.)-pow(abs((v.x-.77)*3.6),2.));
      float shade=.22*soft+.29*shadow+reach.x*(.26*swell+.16*pool);
      float glint=pool*(.73*light.r+.41*light.g+.18*light.b);
      vec3 c=mix(vec3(.33,.49,.59),vec3(.65,.8,.92),.35+v.y*.12);
      c=mix(c,vec3(.71,.932,1.),smoothstep(.045,.35,glint));
      c=mix(c,vec3(1.),smoothstep(.21,.83,glint));
      float mask=1.-texture2D(ink,letter).a*reach.z;
      mask*=smoothstep(.106,.139,letter.y);
      if(reach.w>0.){
        vec2 q=vec2(x*1.97,v.y*.847);
        float wave=length(q);
        float crest=cos(32.*wave+2.16*cos(4.71*x+reach.y*42.)+reach.y*62.);
        float shine=pow(max(.0,crest),5.);
        float glint=light.g*.592+light.b*.421;
        float pool=exp(-3.7*wave*wave);
        c=mix(vec3(.021,.096,.164),vec3(.437,.781,.972),glint);
        c+=vec3(.452,.917,1.)*shine*(.38+.62*glint);
        gl_FragColor=vec4(c,weight*edge*pool*(.263+.72*glint+.29*shine));
        return;
      }
      gl_FragColor=vec4(c,weight*mask*edge*clamp(shade+glint,0.,1.));
    }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -5
  function apply(t: number, o: number, m: boolean, clock: number) {
    const open = travel(t, 0.006, 0.222)
    const x = key(t, 0.5, 0.202, 0.177, 0.13, 0.162, m ? 0.163 : 0.193)
    const y = m
      ? key(t, 0.594, 0.65, 0.651, 0.681, 0.65, 0.646)
      : key(t, 0.655, 0.812, 0.879, 1.01, 0.861, 0.81)
    u.foot.value.set(
      x,
      1 - y * 2,
      mix(0.083, m ? 0.248 : 0.258, open),
      mix(m ? 0.106 : 0.078, m ? 0.442 : 0.299, open),
    )
    u.reach.value.set(open, 0.013 * Math.sin(clock * 0.62) + t * 0.082, travel(t, 0.58, 0.77), 0)
    u.weight.value =
      (1 - travel(o, 0.017, 0.22)) *
      (1 - 0.48 * travel(t, 0.1, 0.18) * (1 - travel(t, 0.246, 0.43)))
    mesh.visible = u.weight.value > 0
  }
  function night(strength: number, time: number) {
    u.foot.value.set(0.469, -0.382, 0.109, 0.846)
    u.weight.value = strength
    u.reach.value.set(1, 0.028 * Math.sin(0.718 * time), 0, 1)
    mesh.visible = strength > 0
  }
  return { mesh, apply, night }
}
