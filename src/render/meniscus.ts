import * as T from 'three'
import { mix } from '../timeline'
import { travel } from '../motion'
import { studioMap, crystal } from './crystal'

// All distances are in CSS pixels. One surface moves from the measured
// control to the measured dialog, including the bottom sheet on touch.
export function meniscus() {
  const u = {
    studioMap,
    viewMap: { value: null as T.Texture | null },
    size: { value: new T.Vector2() },
    box: { value: new T.Vector4() },
    attitude: { value: new T.Vector4() },
    light: { value: new T.Vector2(-200, -200) },
    progress: { value: 0 },
    ice: { value: 0 },
    motif: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 st;void main(){
 st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 st;
 uniform sampler2D viewMap;
 uniform vec2 size,light;
 uniform vec4 box,attitude;
 uniform float progress,ice,motif;
 ${crystal}
 vec3 room(vec2 uv,float radius){
   vec2 f=radius/size;
   vec3 c=texture2D(viewMap,uv).rgb*.20;
   c+=.13*(texture2D(viewMap,uv+f*vec2(.413,.77)).rgb+texture2D(viewMap,uv-f*vec2(.413,.77)).rgb);
   c+=.13*(texture2D(viewMap,uv+f*vec2(.776,-.396)).rgb+texture2D(viewMap,uv-f*vec2(.776,-.396)).rgb);
   c+=.07*(texture2D(viewMap,uv+f*vec2(1.4,.52)).rgb+texture2D(viewMap,uv-f*vec2(1.4,.52)).rgb);
   return c+.07*(texture2D(viewMap,uv+f*vec2(-.46,1.41)).rgb+texture2D(viewMap,uv-f*vec2(-.46,1.41)).rgb);
 }
 void main(){
   vec2 pixel=st*size;
   float p=progress, a=attitude.x;
   vec2 at=pixel-box.xy;
   vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*at;
   vec2 b=box.zw;
   vec2 k=q/b;
   float drop=attitude.z;
   float r=attitude.y;
   // Opposing walls lag the corners while the centre of mass travels.
   float tilt=k.x*.77+k.y;
   float phase=tilt*3.16-6.3*p;
   float nape=sin(phase+.44)*.54+.46*cos(2.62*k.x-2.1*k.y+1.8*p);
   vec2 squeeze=vec2(k.y*k.y,k.x*k.x);
   vec2 span=b*(1.+attitude.w*(squeeze-.54));
   vec2 h=abs(q)-span+r;
   float sd=length(max(h,0.))+min(max(h.x,h.y),0.)-r;
   float d=mix(sd,(length(k)-1.)*min(b.x,b.y),drop);
   d-=nape*min(b.x,b.y)*(.013+.076*drop);
   float thick=min(min(b.x,b.y)*.48,12.+18.*drop+12.*(.5+.5*nape)+17.*pow(min(1.,abs(k.x*k.y)),3.));
   vec2 g=vec2(dFdx(d),dFdy(d));
   float aa=max(.78,length(g));
   vec2 axis=g/max(.001,length(g));
   float depth=clamp(-d/thick,0.,1.);
   float bevel=1.-smoothstep(.51,1.,depth);
   float dark=smoothstep(.14,.73,p);
   vec3 back=room(st,4.83*dark)*(1.-.51*dark);
   float range=length(pixel-light);
   float caustic=exp(-range*range/18700.);
   float front=1.-smoothstep(-aa*.62,aa*.73,d);
   float slope=cos(depth*2.85)*(.77+.096*sin(phase*1.3))+.118*sin(depth*11.-phase);
   vec2 bend=axis*slope*bevel+.194*k*drop;
   vec3 N=normalize(vec3(bend,sqrt(max(.05,1.-dot(bend,bend)))));
   vec3 ray=refract(vec3(0.,0.,-1.),N,1./1.456);
   vec2 sampleAt=st+ray.xy*(thick*2.13+min(b.x,b.y)*drop)/size;
   sampleAt+=drop*(vec2(.558,.485)-box.xy/size)*.669;
   vec3 inside=texture2D(viewMap,clamp(sampleAt,.001,.999)).rgb;
   float seal=smoothstep(.482,.816,p);
   vec3 ink=mix(vec3(.013,.037,.052),vec3(.035,.089,.117),ice);
   vec3 body=mix(inside,mix(ink,inside,.048+.093*ice),seal);
   vec3 source=vec3(k,p);
   vec3 lamp=studioLight(reflect(vec3(0.,0.,-1.),N),source);
   vec3 echo=studioLight(reflect(ray,normalize(vec3(axis*.64,-.816))),source);
   vec3 rim=inside*vec3(.59,.846,.998)+vec3(.008,.041,.071);
   float line=pow(.5+.5*cos(depth*23.+.46*sin(phase)),9.);
   float hot=pow(.5+.5*cos(tilt*8.31+3.3*p),4.);
   rim*=.371+.47*line;
   rim+=lamp*(.251+.392*hot)+echo*.194;
   rim+=vec3(.305,.732,1.)*(line*(.133+.78*hot)+caustic*.38);
   rim+=vec3(.88,.956,.998)*pow(max(0.,1.-abs(depth-.079)*15.),2.)*(.231+.668*hot);
   vec3 col=mix(body,rim,bevel);
   col+=lamp*.18*drop+vec3(.073,.191,.241)*caustic*(.086+.27*bevel);
   // In the cold panel, secondary needles emerge at forty-five degrees
   // from the rim. The same optical lip remains under the ice.
   if(ice>.5 && d>-42.){
     float along=dot(q,vec2(-axis.y,axis.x))*.054+sin(phase*5.2)*.37;
     float seed=fract(sin(floor(along)*91.3)*427.1);
     float sprig=abs(fract(along+.53*d*.057)-.5);
     float lengthAt=max(0.,-d)/(10.+19.*seed*seed+16.*hot);
     float fern=abs(fract(lengthAt*6.+sprig*3.7)-.5);
     float tip=1.-smoothstep(.029,.088,sprig);
     tip+=.73*(1.-smoothstep(.045,.185,fern))*(1.-smoothstep(.10,.42,sprig+lengthAt*.24));
     col+=vec3(.686,.897,.995)*tip*(1.-smoothstep(.29,1.,lengthAt))*seal;
   }
   if(motif>1.5){
     float seam=abs(d+thick*(.93+.19*sin(phase*3.)));
     float tendril=exp(-seam*seam*.49)*seal;
     float shift=pow(max(0.,cos(tilt*11.)),8.);
     col+=tendril*(motif>2.5?vec3(.38,.73,.78):vec3(.06,.39,.64))*(.39+.61*shift);
   }
   back*=1.-.47*dark*exp(-max(0.,d)/24.);
   gl_FragColor=vec4(mix(back,col,front),1.);
 }`,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  surface.frustumCulled = false
  function shape(
    view: T.Texture,
    from: DOMRect,
    to: DOMRect,
    p: number,
    index: number,
    x: number,
    y: number,
  ) {
    const pull = travel(p, 0.017, 0.436),
      spread = travel(p, 0.306, 0.759)
    const sheet = innerWidth <= 700
    const dx = mix(from.left + from.width * 0.5, to.left + to.width * 0.5, travel(p, 0.119, 0.681))
    const dy = mix(from.top + from.height * 0.5, to.top + to.height * 0.5, travel(p, 0.128, 0.673))
    const drop = travel(p, 0.033, 0.377) * (1 - travel(p, 0.386, 0.608))
    const w = mix(from.width * 0.5 * (1 + 0.291 * pull), to.width * 0.5, spread)
    const h = mix(from.height * 0.53, Math.min(to.width * 0.337, to.height * 0.238), pull)
    const halfH = mix(h, to.height * 0.5, travel(p, 0.366, 0.732))
    const radius = mix(
      Math.min(w, halfH),
      Math.min(sheet ? 25 : 46, w * 0.23),
      travel(p, 0.406, 0.815),
    )
    const torque = 0.284 * drop + 0.119 * travel(p, 0.391, 0.59) * (1 - travel(p, 0.59, 0.764))
    const stretch = travel(p, 0.329, 0.548) * (1 - travel(p, 0.587, 0.839))
    u.viewMap.value = view
    u.size.value.set(innerWidth, innerHeight)
    u.light.value.set(x, innerHeight - y)
    u.box.value.set(dx, innerHeight - dy, w, halfH)
    u.attitude.value.set(
      (from.x > innerWidth * 0.5 ? 1 : -1) * torque,
      radius,
      drop,
      0.157 * stretch,
    )
    u.progress.value = p
    u.motif.value = index
    u.ice.value = index === 1 ? 1 : 0
  }
  return {
    shape,
    surface,
    dispose() {
      surface.geometry.dispose()
      mat.dispose()
    },
  }
}
