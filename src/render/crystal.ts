import { Texture, TextureLoader } from 'three'

// One immutable probe for every glass surface in the WebGL renderer.
// Its final third holds the two scales of the projected caustic.
export const cutGlass = { value: false }
export const studioMap = { value: null as Texture | null }
let pending: Promise<Texture> | undefined
export async function illuminate() {
  try {
    pending ??= new TextureLoader().loadAsync('/assets/studio.webp')
    studioMap.value = await pending
  } catch (e) {
    pending = undefined
    throw e
  }
}

export const crystal = `
uniform bool cutGlass;
uniform sampler2D studioMap;
vec3 studioLight(vec3 d,vec3 p){
 vec3 q=d+.108*p;
 q/=max(.001,dot(abs(q),vec3(1.)));
 vec2 uv=q.z<0.?(1.-abs(q.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),q.xy)):q.xy;
 // Derive roughness from the continuous direction, before folding the
 // octahedron. Hardware UV derivatives jump a full atlas at the seam.
 float lod=clamp(log2(max(.001,length(fwidth(q))*189.)),.32,4.5);
 vec3 l=textureLod(studioMap,uv*vec2(.497,.331)+vec2(.5,.333),lod).rgb;
 return 4.*l*l;
}
float fresnel(float cosine){
 float g=1.-clamp(cosine,0.,1.);
 return .037+.963*g*g*g*g*g;
}
// Reflect the visible environment into the convex face. The capture
// excludes this surface. Off the image the baked studio takes over,
// without stretching the last texel or reflecting UI controls.
vec3 surroundings(sampler2D image,vec2 uv,vec3 n,vec3 back,vec3 col,float strength){
 if(!cutGlass || strength<=0.) return col;
 vec3 R=reflect(vec3(0.,0.,-1.),n);
 vec2 size=vec2(textureSize(image,0));
 vec2 panel=vec2(size.y/size.x,1.);
 vec2 lookup=mix(uv,vec2(.5),.34)+panel*(.44*R.xy-.127*back.xy);
 vec2 inset=min(lookup,1.-lookup);
 float coverage=smoothstep(0.,.081,min(inset.x,inset.y));
 float shine=.22+.54*fresnel(n.z)+.36*smoothstep(.06,.82,abs(R.y));
 vec3 field=texture2D(image,clamp(lookup,.001,.999)).rgb;
 vec3 silver=mix(col,field,.85)+.39*max(col-.57,vec3(0.));
 return mix(col,silver,coverage*strength*shine);
}

// Keep the long rectangular flags in the reflected path, separated
// from the transmitted type and the return from the rear surface.
vec3 silverLight(vec3 d,vec3 energy){
 float l=dot(energy,vec3(.21,.72,.07));
 vec3 card=mix(vec3(l),energy,.54);
 float y=d.y+.217*d.x-.143*d.z;
 float aa=clamp(fwidth(y),.009,.13);
 float slot=1.-smoothstep(.016,.059+aa,abs(y-.366));
 float flag=1.-smoothstep(.082,.163+aa,abs(y-.534));
 return card*(1.-.86*flag)+vec3(.56,.68,.78)*slot;
}
vec3 crystal(vec3 n,vec3 inside,vec3 rearN,vec3 base,vec3 p,float night,float depth){
 float c=clamp(n.z,0.,1.);
 float b=clamp(dot(inside,rearN),0.,1.);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 vec3 returnRay=reflect(inside,rearN);
 vec3 lamp=studioLight(r,p);
 vec3 bounce=studioLight(returnRay,p);
 float critical=.727;
 float penumbra=clamp(.72*fwidth(b),.02,.08);
 float internal=1.-smoothstep(critical-penumbra,critical+penumbra,b);
 vec3 absorption=exp(-min(1.25,depth/max(.27,b))*vec3(.55,.244,.117));
 vec3 transmitted=1.456*(inside-b*rearN)+sqrt(max(.002,1.-2.12*(1.-b*b)))*rearN;
 float deflect=1.-smoothstep(.56,1.,-transmitted.z);
 vec3 wall=studioLight(transmitted,p)*.73;
 vec3 through=mix(base,wall,(.29+.70*deflect)*(1.-.63*night))*absorption;
 // An internally reflected ray meets the front wall a second time. Keep
 // that image slightly softer, with a longer path through the medium.
 vec3 second=studioLight(reflect(returnRay,n),p);
 vec3 back=mix(bounce,second,.42)*absorption*absorption;
 float band=1.-smoothstep(.026,.098+penumbra,abs(b-critical));
 float f=fresnel(c);
 vec3 col=mix(through,back*.84,internal*.95+(1.-internal)*fresnel(b));
 col=mix(col,lamp,f+.23*(1.-f)*(1.-c));
 float fill=smoothstep(.15,.99,c);
 // Alternating flags and overhead silks on the inner wall, with attenuation
 // from the longer path. Filter the angular extent at the pixel footprint.
 vec3 folded=reflect(r,normalize(rearN+.17*vec3(sin(3.7*p.x-.5*p.z),cos(5.*p.y+.8*p.x),0.)));
 vec3 silk=studioLight(folded,p);
 if(cutGlass){
   // Beer path along the measured chord. The rear wall's Fresnel
   // response reaches unity at the critical angle of the glass.
   vec3 tint=exp(-min(1.68,depth/max(.31,b))*vec3(.379,.176,.092));
   vec3 spec=silverLight(r,lamp);
   vec3 rear=mix(bounce,vec3(dot(bounce,vec3(.211,.713,.076))),.37);
   vec3 overhead=silverLight(folded,silk);
   float ct=sqrt(max(0.,1.-2.12*(1.-b*b)));
   float rearF=mix(fresnel(ct),1.,internal);
   vec3 clear=mix(base,mix(vec3(dot(wall,vec3(.21,.72,.07))),wall,.44),
     (.225+.65*deflect)*(1.-.7*night))*tint;
   vec3 inner=mix(rear,second,.29)*.804*tint*tint;
   vec3 body=mix(clear,inner,rearF);
   body=mix(body,overhead*tint,(.241+.184*fill)*(1.-.39*night));
   col=mix(body,spec,f+.19*(1.-c)*(1.-f));
   col+=max(vec3(0.),spec-.87)*(.23+.14*depth);
   col+=vec3(.008,.383,.55)*band*smoothstep(-.42,.72,r.x+.31*r.y);
   vec3 excess=max(vec3(0.),col-.78);
   return max(vec3(0.),(col-excess+.222*(1.-exp(-excess*4.1)))*1.098-.092);
 }
 col=mix(col,silk*absorption,(.385+.10*sin(4.2*p.x+p.y*4.1))*fill*(1.-.46*night));
 col+=max(vec3(0.),lamp-1.)*(.184+.116*(1.-c));
 col+=vec3(.025,.41,.67)*max(0.,silk.b-silk.r)*smoothstep(-.4,.71,r.x);
 // Compress only the white shoulder. Keep the flag inside the upper
 // fold visible even when the overhead and floor lights coincide.
 vec3 high=max(vec3(0.),col-.79);
 col=col-high+.26*(1.-exp(-high*3.85));
 col=.98*col+.105*(col-.5);
 col+=vec3(.018,.37,.59)*band*max(0.,r.x+.31*r.y);
 return col;
}`
