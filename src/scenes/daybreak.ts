import * as T from 'three'
import { random } from '../timeline'
import { batch } from './common'

export const air = `
 uniform float age;
 uniform sampler2D stone;
 uniform vec3 sun;
 float heightAt(vec2 p){return texture2D(stone,p).r;}
 float corona(vec3 ray){
   vec3 d=ray-sun;
   return exp(-length(d)*8.)+.39*exp(-dot(d,d)*9.7);
 }
 vec3 golden(vec3 ray){
   vec3 d=ray-sun;
   float r=length(d);
   float a=atan(d.x,d.y);
   float k=sin(a*31.)*.313+.433*sin(a*17.+.4)+.067*sin(a*118.);
   float glare=exp(-r*16.)+.971*exp(-r*51.);
   return vec3(1.,.686,.291)*((.292+.125*k)*corona(ray)+glare);
 }
 vec3 haze(vec3 c,vec3 p){
   vec3 delta=p-cameraPosition;
   float d=length(delta);
   vec3 ray=delta/d;
   float low=1.-smoothstep(-4.34,.89,p.y);
   float dust=1.-exp(-max(.0,d-4.)*(.00784+low*.116)-smoothstep(28.,61.,d)*.59);
   float west=corona(ray);
   vec3 blue=mix(vec3(.442,.657,.799),vec3(.646,.762,.848),low);
   return mix(c,blue,clamp(dust,.0,.934))+vec3(1.,.806,.423)*west*(.079+.408*dust);
 }
`
export function illumination(stone: T.Texture, nimbus: T.Texture, bough: T.Texture) {
  return {
    stone: { value: stone },
    nimbus: { value: nimbus },
    bough: { value: bough },
    sun: { value: new T.Vector3(-0.419, 0.337, -1).normalize() },
    age: { value: 0 },
    plunge: { value: 0 },
  }
}
type Light = ReturnType<typeof illumination>

export function daybreak(mesh: T.Scene, camera: T.PerspectiveCamera, u: Light) {
  const dome = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...u, unproject: { value: camera.projectionMatrixInverse } },
      depthWrite: false,
      vertexShader: `uniform mat4 unproject;varying vec3 line;
   void main(){
     vec4 ray=unproject*vec4(position.xy,1.,1.);
     line=ray.xyz*mat3(viewMatrix);
     gl_Position=vec4(position.xy,1.,1.);
   }`,
      fragmentShader: `
    varying vec3 line;
    ${air}
    void main(){
     vec3 v=normalize(line);
     float grad=smoothstep(-.115,.496,v.y);
     vec3 c=mix(vec3(.934,.957,.964),vec3(.058,.366,.629),pow(grad,.732));
     c=mix(c,vec3(.237,.434,.571),smoothstep(.097,.52,-v.y));
     vec2 u=v.xz/(.16+abs(v.y));
     u+=vec2(.00092*age,0.);
     float ice=heightAt(u*.811)*.34+heightAt(u*.331)*.5+heightAt(u*2.7)*.16;
     float flecks=smoothstep(.594,.799,ice+.02-v.y*.079);
     c=mix(c,vec3(.971,.983,1.),.784*flecks);
     c+=vec3(.073,.131,.169)*smoothstep(.08,.22,v.y)*(1.-smoothstep(.241,.433,v.y));
     gl_FragColor=vec4(c+golden(v),1.);
    }`,
    }),
  )
  dome.renderOrder = -3
  dome.frustumCulled = false
  mesh.add(dome)
  // Low cloud sea, horizon, then separate billows crossing the buttresses.
  // They share a light direction and move in the same wind as the oak.
  const seeds = random(8143)
  const fields: number[][] = []
  for (const [z, y, w, count] of [
    [-74, 2, 27, 10],
    [-49, -3, 28, 9],
    [-36, -5, 20, 9],
    [-25, -4, 16, 7],
    [-18, -4.32, 12, 8],
    [-13, -4.38, 10.3, 8],
    [-8, -4.27, 8.4, 8],
    [-4.62, -5.29, 7.49, 6],
  ]) {
    for (let j = 0; j < count; j++) {
      const r = w * (0.834 + seeds() * 0.502)
      fields.push([
        (0.971 * (j / (count - 1) - 0.5) + 0.081 * seeds()) * w * count * 0.591,
        y + (seeds() - 0.5) * r * 0.256,
        z + seeds() * 1.21,
        r,
        r * (0.659 + seeds() * 0.29),
        seeds(),
      ])
    }
  }
  fields.push(
    [-4.1, -0.77, -12.45, 6.81, 3.23, 0.413],
    [6.98, -0.543, -13.01, 6.13, 3.64, 0.847],
    [2.2, -2.98, -13.51, 5.39, 3.291, 0.284],
    [-27, 15, -64, 24, 12, 0.96],
    [28, 11, -55, 24, 8, 0.391],
  )
  for (let j = 0; j < 14; j++) {
    fields.push([
      9 + seeds() * 16,
      -5.4 - seeds() * 3.23,
      -20 + seeds() * 14.7,
      11 + seeds() * 9,
      10.3 + seeds() * 4,
      seeds(),
    ])
  }
  fields.sort((a, b) => a[2] - b[2])
  const clouds = batch(
    mesh,
    new T.PlaneGeometry(),
    fields.length,
    (o, i) => {
      const [x, y, z, a, b] = fields[i]
      o.position.set(x, y, z)
      o.scale.set(a, b, 1)
      return 0xffffff
    },
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `
    uniform float age;varying vec2 tile;varying vec3 P;
    void main(){
      vec4 eye=instanceMatrix[3];
      eye.xyz+=vec3(position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y),.0)*mat3(viewMatrix);
      float k=instanceMatrix[3].x;
      eye.x+=.121*sin(.139*age+k*.711);
      P=eye.xyz;
      tile=vec2(.5*(.012+.976*uv.x+step(.0,sin(k*6.742))),.987-uv.y*.974);
      gl_Position=projectionMatrix*modelViewMatrix*eye;
    }`,
      fragmentShader: `
    uniform sampler2D nimbus;uniform float plunge;
    varying vec2 tile;varying vec3 P;
    ${air}
    void main(){
      vec2 q=tile;
      q.x+=.00193*sin(age*.296+P.x*.236+P.y*.879);
      vec3 layer=texture2D(nimbus,q).rgb;
      float a=smoothstep(.05,.992,layer.b);
      vec3 line=normalize(P-cameraPosition);
      float fog=smoothstep(17.,74.,length(P-cameraPosition));
      vec3 tint=mix(vec3(.219,.363,.489),vec3(.362,.557,.687),fog);
      vec3 c=mix(tint,vec3(.982,.989,1.),smoothstep(.083,1.027,layer.r));
      c+=vec3(.098,.059,.016)*layer.g+golden(line)*(.61+.357*layer.g);
      gl_FragColor=vec4(c,a*mix(.934,.658,fog)*(1.-plunge*(1.-smoothstep(2.31,6.61,length(P-cameraPosition)))));
    }`,
    }),
  )
  clouds.renderOrder = 3
  clouds.frustumCulled = false
}

const world = `
 varying vec3 P,N,Tint;
 varying vec2 v;
 uniform float age;
 void main(){
  vec4 pt=vec4(position,1.);
  v=uv;
  vec3 n=normal;
  #ifdef USE_INSTANCING
    pt=instanceMatrix*pt;
    n=mat3(instanceMatrix)*normal;
  #endif
  vec4 world=modelMatrix*pt;
  P=world.xyz; N=normalize(mat3(modelMatrix)*n);
  #ifdef CANOPY
    float wind=sin(P.x*2.02+P.y*1.19+age*1.38)+.37*sin(P.z*5.7+age*1.67);
    P.x+=.021*wind*(1.-fract(uv.y*2.));
    P.y+=.011*wind;
  #endif
  Tint=sqrt(color.rgb);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
export function landscape(u: Light, leaves = false) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    side: T.DoubleSide,
    defines: leaves ? { CANOPY: 1 } : {},
    vertexShader: world,
    fragmentShader: `
    varying vec2 v;
    varying vec3 P,N,Tint;
    uniform sampler2D bough;
    ${air}
    vec3 moss(vec3 n,float sunlit){
      float cap=smoothstep(.34,.846,n.y);
      vec2 planar=vec2(P.x+.715*P.z,P.y-.052*P.z);
      float d=heightAt(planar*vec2(.382,.047));
      float veil=heightAt(planar*vec2(.847,.163)+d*.086);
      float chips=heightAt(planar*vec2(1.246,1.652)+d*.14);
      float spall=heightAt(planar*3.24+chips*.034);
      float stain=mix(.49*veil+.327*chips+.222*spall,heightAt(P.xz*.51)+.07*chips,cap);
      float ledge=clamp(v.x+.59*(stain-.43)+.23*n.y,.0,1.);
      vec3 shale=mix(vec3(.091,.143,.155),vec3(.726,.689,.584),smoothstep(.261,.834,.147*stain+.643*d+.304*chips));
      float notch=smoothstep(.23,.75,stain+.21*(d-.52));
      vec3 turf=mix(vec3(.061,.143,.042),vec3(.784,.873,.126),notch);
      float growth=smoothstep(.307,.731,ledge+.184*veil);
      vec3 color=mix(shale,turf,growth);
      color*=.849+.351*smoothstep(.26,.793,spall);
      color*=vec3(.269,.388,.496)+vec3(.907,.936,.873)*clamp(.19*cap+.924*sunlit+.24*chips,0.,1.);
      color*=.613+.538*v.y;
      color+=vec3(.298,.234,.062)*growth*pow(clamp(n.y,0.,1.),.73)*(.21+.774*stain);
      return color;
    }
    vec3 wall(vec3 n,float sunlit){
      float wet=smoothstep(-.2,1.,-P.y);
      float copper=step(Tint.r,Tint.b);
      vec2 q=vec2(P.z*.835-P.x,P.y)*vec2(2.623,5.72);
      float grain=heightAt(q*.187);
      vec2 bond=q+vec2(.5*mod(floor(q.y),2.),.0)+.093*grain;
      vec2 joint=abs(fract(bond)-.5);
      float mortar=smoothstep(.409,.531,max(joint.x,joint.y));
      float scale=clamp(1.-length(fwidth(q))*.631,0.,1.);
      vec3 c=Tint*mix(vec3(.419,.563,.688),vec3(1.468,1.261,1.05),clamp(1.616*sunlit,0.,1.));
      c*=.77+.426*grain-.231*mortar*scale;
      c*=1.-.387*wet;
      if(P.y>2.45&&Tint.r>.69&&Tint.r<.876&&abs(n.y)<.41){
        vec2 pane=vec2(fract(v.x*10.)-.5,fract(P.y*2.51)-.519);
        float arch=max(abs(pane.x)*2.51,max(-pane.y,2.*length(vec2(pane.x,max(.0,pane.y-.097)))));
        c*=.197+.803*smoothstep(.288,.386,arch);
      }
      return c+vec3(.12,.154,.158)*copper*max(.0,n.x);
    }
    void main(){
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 ray=normalize(P-cameraPosition);
      float direct=max(.0,dot(n,normalize(vec3(-.739,.611,.278))));
      vec3 c;
      #ifdef CANOPY
        vec4 leaf=texture2D(bough,v);
        if(leaf.a<.425) discard;
        float shadow=heightAt(P.xz*.42+.061*P.y+age*.0026);
        c=leaf.rgb*(.587+.872*shadow)*Tint;
        float ivy=step(v.x,.333)*step(.501,v.y);
        if(ivy>.0){
          float edge=abs(fract(v.x*3.)-.5);
          if(edge>.169+.292*shadow-.066*(v.y-.55)) discard;
          c*=.736;
        }
        c+=vec3(.304,.209,.035)*leaf.g*max(.0,shadow-.431);
        c+=golden(ray)*(.121+.472*leaf.g);
      #else
        if(Tint.r<.359&&Tint.b<.191){
          vec2 bark=vec2(v.x+.051*sin(v.y*22.),v.y);
          float fib=heightAt(bark*vec2(1.28,.323));
          c=vec3(.314,.195,.074)*(.279+1.32*fib)*(.184+direct*.714);
          c+=vec3(.244,.267,.036)*smoothstep(.41,.749,fib)*max(.0,n.y);
        }else if(Tint.r<.556&&Tint.r>.441&&Tint.b<.398) c=moss(n,direct);
        else c=wall(n,direct);
      #endif
      gl_FragColor=vec4(haze(c,P),1.);
    }`,
  })
}
