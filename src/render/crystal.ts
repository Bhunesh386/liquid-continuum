import { Texture, TextureLoader } from 'three'

// One immutable probe for every glass surface in the WebGL renderer.
// Its final third holds the two scales of the projected caustic.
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
