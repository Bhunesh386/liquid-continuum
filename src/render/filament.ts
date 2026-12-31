import * as T from 'three'
import { cutGlass, crystal, studioMap } from './crystal'

// Cubic capillary surface, in local space. A section is (centre,radius).
// The last two rings of an open section approach the pole with a common
// tangent. No new vertices or indices are needed as a meniscus pinches.
export type Section = [number, number, number, number]
export function filament(control: Section[], closed = false, rows = 128, sides = 16) {
  const size = control.length
  const cage = new Float32Array(control.flat())
  const u = {
    cutGlass,
    studioMap,
    cage: { value: cage },
    cycle: { value: closed ? 1 : 0 },
    knots: { value: size },
    ripple: { value: new T.Vector3(-8, -8, 0) },
    phase: { value: 0 },
    pulse: { value: new T.Vector4(0, 0, 1, 0) },
    tension: { value: new T.Vector2() },
    immersion: { value: 0 },
    windowMap: { value: null as T.Texture | null },
    open: { value: 0 },
    clarity: { value: 0 },
    strength: { value: 1 },
    width: { value: 1 },
    squeeze: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
   uniform vec4 cage[${size}];
   uniform int cycle,knots;
   uniform vec3 ripple;
   uniform vec4 pulse;
   uniform vec2 tension;
   uniform float phase,width,squeeze,clarity;
   varying vec3 N;
   varying vec4 clip;
   varying vec3 L;
   varying float radius;
   vec4 node(int i){
     return cage[cycle==1?(i+knots)%knots:clamp(i,0,knots-1)];
   }
   void main(){
     float f=float(knots-1+cycle)*uv.x;
     int i=int(floor(f));
     float t=fract(f),s=1.-t;
     vec4 a=node(i-1),b=node(i),c=node(i+1),d=node(i+2);
     vec4 p=(a*s*s*s+b*(4.-6.*t*t+3.*t*t*t)+c*(1.+3.*t+3.*t*t-3.*t*t*t)+d*t*t*t)/6.;
     vec4 du=.5*s*s*(b-a)+(.5+t*s)*(c-b)+.5*t*t*(d-c);
     vec3 along=normalize(du.xyz);
     vec3 side=normalize(vec3(-along.y,along.x,.0));
     vec3 up=cross(along,side);
     float q=uv.y*6.2831853;
     float v=uv.x*6.2831853;
     float wave=.054*sin(3.*v-phase)+.034*cos(2.*q+4.*v-phase*.68);
     float bend=.197*sin(v*2.+phase*.579);
     float x=cos(q);
     float y=sin(q);
     float broad=1.+squeeze*sin(v*2.-.37*phase);
     float calm=1.-clarity;
     float cap=cycle==1?1.:smoothstep(0.,.725,min(f,float(knots-1)-f));
     float r=p.w*width*(1.+calm*wave)*cap;
     vec3 section=(side*(x*broad+.061*x*y*calm)+up*(y/broad+x*bend*calm));
     vec3 point=p.xyz+r*section;
     // Account for the changing radius and the slope of the end caps.
     float dr=width*du.w/max(.0001,length(du.xyz));
     vec3 normal=side*(x/broad-y*bend*calm)+up*(y*broad)-along*dr;
     float dist=length(point.xy-ripple.xy);
     float force=ripple.z*exp(-4.2*dist);
     point+=section*r*(.31*force+.093*force*sin(21.*dist-2.67*phase));
     point.xy+=force*(ripple.xy-point.xy)*.5;
     normal+=along*force*sin(21.*dist-2.67*phase)*.177;
     if(pulse.w>0. || dot(tension,tension)>0.){
       vec2 r0=point.xy-pulse.xy;
       float d=length(r0),front=d-2.213*pulse.z;
       float kick=exp(-8.17*front*front)*(1.-smoothstep(.025,.705,pulse.z))*pulse.w;
       float phi=front*29.93;
       point+=section*kick*.043*sin(phi);
       point.xy+=tension*exp(-2.38*d*d);
       normal.xy+=.647*kick*cos(phi)*r0/max(.021,d);
       normal.z+=.293*kick*sin(phi);
       normal.xy-=tension*.461*exp(-2.38*d*d);
     }
     N=normalMatrix*normalize(normal);
     radius=r;
     L=vec3(v,q,wave);
     clip=projectionMatrix*modelViewMatrix*vec4(point,1.);
     gl_Position=clip;
   }`,
    fragmentShader: `
   uniform float phase,immersion,clarity,strength,open;
   uniform sampler2D windowMap;
   varying vec3 N,L;
   varying vec4 clip;
   varying float radius;
   ${crystal}
   void main(){
      vec3 n=normalize(N);
      n.z=abs(n.z);
      vec2 silk=vec2(sin(5.*L.x+2.*L.y-phase*.92),cos(3.*L.x-3.*L.y+phase*.64));
      n=normalize(n+vec3(silk,0.)*(cutGlass?.013:.041-.032*clarity));
      vec3 ray=refract(vec3(0.,0.,-1.),n,1./1.456);
      vec3 back=normalize(vec3(n.xy*.423+.193*silk*(1.-.846*clarity),-.962));
      vec2 addr=clip.xy/clip.w*.5+.5;
      vec3 empty=vec3(.009,.037,.054)+.025*max(.0,n.y);
      vec2 delta=ray.xy*min(.147,.022+radius*.282);
      vec3 field=texture2D(windowMap,clamp(addr+delta,.001,.999)).rgb;
      vec3 c=crystal(n,ray,back,mix(empty,field,immersion),vec3(silk,L.z),.459,.936);
      c=surroundings(windowMap,addr,n,back,c,.67*immersion);
      float edge=1.-n.z;
      vec3 outgoing=reflect(vec3(0.,0.,-1.),n);
      vec3 sun=normalize(vec3(-.719,.479,.813));
      float glint=pow(max(.0,dot(outgoing,sun)),mix(24.,77.,clarity));
      float vein=pow(max(.0,dot(outgoing,normalize(vec3(.493,-.644,.571)))),27.);
      float seam=pow(max(.0,sin(L.y*9.+L.x*4.-phase*.658)),17.);
      c+=.169*(1.-clarity)*seam*vec3(.683,.848,1.)*(.31+.69*edge);
      if(clarity>.001){
        vec3 straight=texture2D(windowMap,clamp(addr+delta*.354,.001,.999)).rgb;
        vec3 internal=mix(empty,straight,immersion);
        float border=smoothstep(.246,.928,edge);
        vec3 glass=internal*vec3(.919,.986,1.)*(1.124-.284*edge);
        glass+=vec3(.012,.068,.095)*(.251+1.4*edge);
        glass+=c*(.048+.774*border+.153*edge);
        float pool=pow(max(0.,outgoing.y*.912-outgoing.x*.371),4.);
        float flag=exp(-abs(n.z-.37-.139*silk.y)*41.);
        float rim=exp(-abs(n.z-.19)*28.);
        glass+=vec3(.62,.876,1.)*(flag*(.61+.34*silk.y)+rim*.658);
        glass+=vec3(1.,.82,.51)*pool*.439+vec3(.414,.62,.751)*seam*.134;
        glass+=vec3(.57,.812,1.)*exp(-abs(.293-n.z)*9.)*open;
        glass+=vec3(.721,.962,1.)*.632*pow(abs(outgoing.y),9.)*pow(edge,.65);
        c=mix(c,glass,clarity);
      }
      c+=vec3(.817,.979,1.)*glint*(1.-.29*clarity)+vec3(.362,.784,1.)*vein;
      c+=vec3(1.,.81,.616)*pow(max(0.,dot(outgoing,normalize(vec3(.831,.436,.221)))),64.);
      // The capillary opens from the hollow centre. Its expanding
      // contact line catches light until it reaches the outer wall.
      float clear=open*1.416-edge-.124+.028*silk.x+.027*silk.y;
      float thinning=smoothstep(-.201,.287,clear)*smoothstep(.008,.319,open);
      c+=vec3(.146,.422,.591)*exp(-abs(clear)*24.)*smoothstep(.0,.08,open);
      gl_FragColor=vec4(c*strength,(1.-thinning)*(1.-clarity*(1.-immersion)*(.927-.83*edge)));
   }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, rows, sides), material)
  mesh.frustumCulled = false
  function view(tex: T.Texture | null) {
    u.windowMap.value = tex
    u.immersion.value = tex ? 1 : 0
  }
  function morph(a: Section[], b: Section[], t: number) {
    for (let i = 0; i < size; i++)
      for (let j = 0; j < 4; j++) cage[i * 4 + j] = a[i][j] + t * (b[i][j] - a[i][j])
  }
  return { mesh, cage, u, morph, view }
}
