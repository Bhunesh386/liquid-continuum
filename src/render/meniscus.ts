import * as T from 'three'
import { mix } from '../timeline'
import { travel } from '../motion'
import { cutGlass, studioMap, crystal } from './crystal'

// All distances are in CSS pixels. One surface moves from the measured
// control to the measured dialog, including the bottom sheet on touch.
export function meniscus() {
  const u = {
    cutGlass,
    studioMap,
    lightTime: { value: 0 },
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
 uniform float progress,ice,motif,lightTime;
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
   // The lower return folds back on itself near the pouring corner.
   // Bend the measured surface before taking the distance gradient so
   // the specular image follows the lifted lip as well as its outline.
   float settle=cutGlass?smoothstep(.51,.86,p):0.;
   float t=lightTime*.39;
   float scale=min(1.,min(b.x/421.,b.y/264.));
   float heel=smoothstep(.04,1.,k.x)*smoothstep(.15,.92,-k.y);
   float crown=exp(-11.*(k.x-.67)*(k.x-.67))*smoothstep(.29,.97,k.y);
   float lip=settle*scale;
   r+=lip*(21.+53.*heel+26.*crown);
   span+=lip*vec2(4.*cos(k.y*3.7+.3*sin(t))+.84*sin(7.*k.y-t),
       3.7*sin(3.9*k.x-.3*cos(t))+1.27*sin(7.1*k.x+t)+10.*crown-4.*heel);
   vec2 h=abs(q)-span+r;
   float sd=length(max(h,0.))+min(max(h.x,h.y),0.)-r;
   float d=mix(sd,(length(k)-1.)*min(b.x,b.y),drop);
   d-=nape*min(b.x,b.y)*(.013+.076*drop);
   float thick=min(min(b.x,b.y)*.48,12.+18.*drop+12.*(.5+.5*nape)+17.*pow(min(1.,abs(k.x*k.y)),3.));
   float fold=sin(phase*.923-.56*t+motif*.63);
   thick+=lip*(8.+3.7*fold+39.*heel+14.*crown);
   vec2 g=vec2(dFdx(d),dFdy(d));
   float aa=max(.78,length(g));
   vec2 axis=g/max(.001,length(g));
   float depth=clamp(-d/thick,0.,1.);
   float bevel=1.-smoothstep(.51,1.,depth);
   float dark=smoothstep(.14,.73,p);
   vec2 gliding=vec2(sin(tilt*2.9+t),cos(k.x*6.2-t*.73));
   vec2 shift=gliding*lip*vec2(.58,.91)/size;
   vec3 back=room(st+shift,4.83*dark)*(1.-.51*dark);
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
   if(settle>0.){
     // Transmitted scene, a broad flattened face and a curved return.
     // Keep the central reading field quiet. The same horizon bends and
     // brightens through the increased chord at the shoulders.
     float shoulder=exp(-abs(d)/max(1.,thick*2.13));
     float sweep=sin(tilt*2.7+.38*t+.69*motif);
     vec2 tangent=vec2(-axis.y,axis.x);
     float neck=.64+.097*sweep+.058*fold;
     float lobe=exp(-pow(abs(depth-neck)*6.,2.));
     float arc=.977*pow(1.-depth,1.82)-lobe*(.457+.34*heel);
     vec2 incline=axis*arc+tangent*(.119+.167*heel)*sweep*bevel;
     vec3 face=normalize(vec3(incline,sqrt(max(.016,1.-dot(incline,incline)))));
     vec3 inner=refract(vec3(0.,0.,-1.),face,1./1.5);
     vec3 rear=normalize(vec3(axis*(.72-.46*depth)+.19*tangent*fold,-.856));
     vec3 returning=reflect(inner,rear);
     vec3 refl=reflect(vec3(0.,0.,-1.),face);
     vec2 point=st-.033*k+shift*4.+inner.xy*(thick*3.8+71.)/size;
     vec3 behind=room(point,2.9+3.4*shoulder);
     vec2 reflected=.5+.27*k+refl.xy*vec2(.24,.37)+.04*gliding;
     vec3 image=texture2D(viewMap,clamp(reflected,.001,.999)).rgb;
     vec3 sourcePoint=vec3(.78*k+.15*gliding, .4+.19*sweep);
     vec3 upper=silverLight(refl,studioLight(refl,sourcePoint));
     vec3 lower=silverLight(returning,studioLight(returning,sourcePoint));
     float grazing=fresnel(face.z);
     float fres=1.-smoothstep(.68,.79,dot(inner,rear));
     float foldLight=pow(.5+.5*cos(7.8*tilt+1.11*t+.68*motif),6.);
     float filament=exp(-abs(depth-.093-.042*fold)*39.);
     float returnLine=exp(-abs(depth-neck-.053*fold)*18.);
     float lightBox=pow(max(0.,dot(refl,normalize(vec3(.513,.381,.723)))),23.);
     vec3 silver=vec3(.755,.903,1.);
     vec3 transmission=behind*vec3(.72,.90,.985);
     vec3 reflectedLight=image*.875+upper*.53;
     vec3 edge=mix(transmission,lower*.51+image*.435,.67*fres);
     edge=mix(edge,reflectedLight,.15+.79*grazing);
     edge*=.36+.28*lobe+.42*foldLight+.33*hot;
     float strip=pow(max(0.,cos(10.7*tilt+2.*fold+.516*t)),16.);
     float flare=exp(-abs(depth-.17-.11*sweep)*8.);
     edge+=silver*(filament*(.78+foldLight)+returnLine*(.39+.86*hot)+lightBox*.8);
     edge+=vec3(.686,.881,1.)*flare*(.17+.27*foldLight+strip);
     edge+=silver*exp(-abs(depth-.42)*9.)*heel*.69;
     edge+=vec3(.43,.75,.95)*caustic*.23;
     // Directional attenuation follows the text column, not a solid fill.
     float quiet=smoothstep(-.29,.22,k.x)*(1.-smoothstep(.65,.96,abs(k.y)));
     float clarity=.145+.247*shoulder+.076*sweep-.061*quiet;
     float title=smoothstep(.41,.74,k.y)*(1.-smoothstep(.72,1.,k.y));
     vec3 field=ink*.52+behind*clarity*(1.-.59*quiet)*(1.-.53*title);
     field+=image*(.023+.113*shoulder)+silver*.036*caustic;
     field+=vec3(.14,.26,.41)*shoulder*(.29+.327*foldLight);
     float width=1.-smoothstep(.39,.996,depth);
     col=mix(col,mix(field,edge,width),settle);
   }
   // In the cold panel, secondary needles emerge at forty-five degrees
   // from the rim. The same optical lip remains under the ice.
   if(ice>.5 && d>-53. && d<1.){
     if(cutGlass){
       // Grow branching ice from isolated cold patches. Use panel
       // coordinates, avoiding the discontinuity of arclength at corners.
       vec2 frost=abs(k.y)>abs(k.x)?vec2(q.x,-d):vec2(q.y,-d);
       float cluster=exp(-pow(abs(k.x-.674)*3.5,2.))*smoothstep(.66,.979,k.y)
         +exp(-pow(abs(k.x-.73)*3.9,2.))*smoothstep(.52,.943,-k.y)
         +exp(-pow(abs(k.x+.75)*4.,2.))*smoothstep(.71,.98,k.y);
       float u=frost.x+frost.y*(.29+.43*sin(frost.x*.039));
       float seed=fract(sin(floor(u/21.7)*107.32)*932.419);
       float x=mod(u,21.7)-5.-10.*seed;
       float len=(9.+36.*seed)*cluster;
       float v=max(.0,frost.y-3.)/max(len,1.);
       float spine=1.-smoothstep(.25,1.27,abs(x));
       float tip=abs(mod(frost.y-.85*abs(x)+seed,4.76)-2.38);
       float branches=(1.-smoothstep(.08,.93,tip))*(1.-smoothstep(.0,9.3,abs(x)+5.*v));
       float dust=texture2D(studioMap,vec2(fract(u*.0091),.68+frost.y*.0054)).b;
       col+=vec3(.707,.902,1.)*seal*cluster*((spine+branches)*(1.-smoothstep(.23,1.,v))
         +dust*(1.-smoothstep(2.,24.,frost.y))*.78);
     }else{
     float along=dot(q,vec2(-axis.y,axis.x))*.054+sin(phase*5.2)*.37;
     float seed=fract(sin(floor(along)*91.3)*427.1);
     float sprig=abs(fract(along+.53*d*.057)-.5);
     float lengthAt=max(0.,-d)/(10.+19.*seed*seed+16.*hot);
     float fern=abs(fract(lengthAt*6.+sprig*3.7)-.5);
     float tip=1.-smoothstep(.029,.088,sprig);
     tip+=.73*(1.-smoothstep(.045,.185,fern))*(1.-smoothstep(.10,.42,sprig+lengthAt*.24));
     col+=vec3(.686,.897,.995)*tip*(1.-smoothstep(.29,1.,lengthAt))*seal;
     }
   }
   if(motif>1.5 && settle<1.){
     float seam=abs(d+thick*(.93+.19*sin(phase*3.)));
     float tendril=exp(-seam*seam*.49)*seal*(1.-settle);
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
    clock: number,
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
    u.lightTime.value = clock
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
