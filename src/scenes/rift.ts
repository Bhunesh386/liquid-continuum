import * as T from 'three'
import { cutGlass, crystal, studioMap } from '../render/crystal'
import { travel } from '../motion'

// The crest has its own depth in the road scene. Only on the close sweep
// do we need a copy of the surrounding valley through the walls of ice.
export function calvingFace(
  geo: T.BufferGeometry,
  fracture: T.Texture,
  rock: T.Texture,
  fault: T.Texture,
) {
  const u = {
    cutGlass,
    studioMap,
    plates: { value: fracture },
    inclusion: { value: rock },
    fault: { value: fault },
    image: { value: null as T.Texture | null },
    transmit: { value: 0 },
    advance: { value: 0 },
    enter: { value: 0 },
    erode: { value: 0 },
  }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      vertexShader: `
    varying vec3 P,N;
    varying vec2 basin;
    varying vec4 projected;
    void main(){
      P=position;
      N=normal;
      basin=uv;
      projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position=projected;
    }`,
      fragmentShader: `
    uniform sampler2D plates,inclusion,fault,image;
    uniform float transmit,advance,enter,erode;
    varying vec3 P,N;
    varying vec2 basin;
    varying vec4 projected;
    ${crystal}
    float air(vec2 local){
      vec2 a=floor(local);
      vec3 h=fract(vec3(a.xyx)*vec3(.1693,.1487,.1679));
      h+=dot(h,h.yzx+32.16);
      h=fract((h.xxy+h.yzz)*h.zyx);
      vec2 q=fract(local)-.164-.672*h.xy;
      float r=.016+.077*h.z*h.z;
      float d=length(q)-r;
      float aa=clamp(fwidth(d),.008,.1);
      float ring=(1.-smoothstep(.0,.023+aa,abs(d)))*(.47+.51*q.y/r);
      float light=1.-smoothstep(.0,.028+aa,length(q-vec2(-.51,.37)*r));
      return step(.756,h.z)*(ring*.764+light-.047*(1.-smoothstep(-.03,.0,d)));
    }
    void main(){
      vec2 uv=projected.xy/projected.w*.5+.5;
      vec3 ray=normalize(P-cameraPosition);
      vec3 n=normalize(N);
      vec3 side=normalize(cross(dFdx(P),dFdy(P)));
      vec2 p=vec2(P.x+.27*P.z,P.y-.536*P.x-.447*P.z);
      vec3 flow=texture2D(inclusion,p*.387).rgb;
      vec3 flake=texture2D(plates,p*.27+.018*flow.bg).rgb;
      vec3 chip=texture2D(plates,mat2(.53,.34,-.34,.53)*p+flake.r*.019).rgb;
      vec3 column=texture2D(inclusion,p*vec2(1.11,1.66)).rgb;
      vec2 uvFault=basin+.001*(flow.gb-.5);
      vec3 seam=texture2D(fault,clamp(uvFault,vec2(.002),vec2(.998))).rgb;
      vec3 distortion=vec3(flake.r-.5,chip.r-.5,column.b-.5);
      vec3 realN=normalize(n+.28*side+.613*distortion+vec3(flow.rg-.5,0.)*.041);
      if(dot(realN,ray)>0.)realN=-realN;
      float thickness=.34+.479*flake.b+.336*column.b;
      vec3 front=normalize(mat3(viewMatrix)*realN);
      front.z=abs(front.z);
      vec3 back=normalize(vec3(front.xy*.61,-1.)+vec3(chip.b-.57,flake.g,-.1)*.38);
      vec3 through=refract(vec3(0.,0.,-1.),front,1./1.31);
      // An undercut has a blue return and a longer internal reflection.
      float trough=.5+.5*sin(6.4*p.y+4.57*flake.r+1.28*flow.b);
      float rim=pow(1.-abs(dot(realN,ray)),3.);
      vec3 water=mix(vec3(.01,.063,.102),vec3(.113,.351,.46),.43*chip.b+.31*trough);
      vec2 lookup=uv+vec2(.117,.159)*through.xy*thickness;
      vec3 valley=texture2D(image,clamp(lookup,vec2(.01),vec2(.99))).rgb;
      vec3 base=mix(water,water*.971+valley*vec3(.091,.169,.2),transmit*(.81-.45*flake.b));
      vec3 col=crystal(front,through,back,base,P*.088,.487,thickness);
      col=surroundings(image,uv,front,back,col,.81*transmit);
      float shadow=smoothstep(.004,.064,seam.g);
      float glare=smoothstep(.43,.83,col.g);
      float troughDepth=1.-smoothstep(.116,.71,abs(1.-basin.y*2.+.069*flake.r));
      col=mix(col,base,clamp(.55+.34*troughDepth-.61*glare+.125*shadow,.0,.895));
      col*=1.-.298*troughDepth;
      col+=.267*vec3(.778,.931,1.)*smoothstep(.122,.254,abs(front.y)*flake.g+chip.g*.29);
      float bubbles=.573*air(p*4.3+through.xy*.082)+.32*air(p*12.128+through.xy*.14);
      col+=vec3(.684,.852,.969)*bubbles*(1.-smoothstep(3.32,8.,length(cameraPosition-P)));
      float limb=.171+rim*.842+.331*trough;
      float sheen=flake.g+.472*chip.g;
      col+=vec3(.561,.833,.924)*sheen*limb;
      col+=vec3(.319,.57,.64)*smoothstep(.651,.98,column.b+chip.g*.24)*.45;
      col=mix(col,vec3(.004,.034,.061),.59*enter);
      // Each side of the buried fracture has a long split face catching
      // sky light. Cuts are steep across the grain and shallow along it.
      float crest=abs(basin.y-.513+.032*(flake.r-.5)+.008*(chip.b-.5));
      float ledge=smoothstep(.051,.217,crest);
      float slice=1.-smoothstep(.006,.048,abs(crest-.148-.048*flake.r));
      float facetLight=smoothstep(.49,.76,flake.r*.67+chip.r*.29+.38*front.y);
      vec3 silver=mix(vec3(.157,.381,.56),vec3(.787,.891,.934),facetLight);
      float strength=clamp(ledge*(.106+facetLight*.3)+slice*.347,0.,.882);
      col=mix(col,silver,strength*(1.-enter));
      vec3 drift=mix(vec3(.517,.742,.841),vec3(.968,.986,1.),clamp(.51*flow.b+column.r,.0,1.));
      // Frosted outwash over the foot of the face obscures the edge of the
      // tessellated shelf before the lens rises above it.
      float outwash=1.-smoothstep(31.05,33.49,-P.z+.469*(flow.b-.47)+.28*(column.b-.47));
      float toe=smoothstep(-.117,.323,P.y+.29*(flow.b-.361)-outwash*.539)*(1.-.867*outwash);
      drift=mix(drift,vec3(.853,.914,.957)+.31*(column.b-.467),outwash*.897);
      col=mix(drift,col,toe);
      float time=abs(advance-seam.b);
      float wave=1.-smoothstep(.0,.114,time);
      float signal=.82+.739*wave;
      col+=vec3(.031,.519,.756)*seam.g*(.335+.582*wave);
      col+=vec3(.857,1.,1.)*smoothstep(.4,.825,seam.r)*signal;
      vec3 sun=normalize(vec3(.61,.82,-.58));
      float shiver=pow(max(0.,dot(reflect(ray,realN),sun)),42.);
      col+=vec3(1.,.96,.874)*(shiver+slice*smoothstep(.65,.8,chip.r+.47*flake.g))*(1.-enter);
      float fog=1.-exp(-.000224*dot(P-cameraPosition,P-cameraPosition));
      float skirt=smoothstep(-.054,.239,P.y+.173*(flow.b-.489))*smoothstep(30.134,32.797,-P.z+.473*(chip.b-.37));
      col=mix(col,vec3(.813,.929,.981),fog);
      if(erode>0.){
        // Glass veins emerge along the real split. The moving liquid
        // interface refracts the approaching forks before it lets go.
        vec2 q=basin-.5;
        float depth=dot(q,vec2(.94,.036))+.747*length(q)+.484*(uv.x-.411)+.221*(.5-uv.y);
        float split=clamp(.244+.861*depth-.211*seam.g+.075*(flow.r-.5)+.116*(chip.r-.52),.061,.758);
        float travel=4.*erode*(1.-erode);
        vec2 st=clamp(uv+travel*(.038*through.xy+.016*realN.xy),.002,.998);
        vec3 arbor=texture2D(image,st).rgb;
        float signalFront=smoothstep(.111,.44,arbor.b);
        float edge=erode-.122-split+.103*signalFront;
        float opening=smoothstep(-.119,.159,edge);
        float coat=exp(-abs(edge)*13.)*travel;
        col*=1.-.527*smoothstep(.02,.574,erode);
        col+=vec3(.063,.518,.747)*coat*(.29*seam.g+.71*sheen);
        col=mix(col,arbor+col*.111,signalFront*travel*.936);
        col+=vec3(.472,.711,.831)*travel*(.047+.61*sheen+.114*seam.g);
        col*=1.-.155*coat;
        skirt*=1.-max(opening,smoothstep(.786,.999,erode));
      }
      gl_FragColor=vec4(col,skirt);
    }`,
    }),
  )
  return {
    mesh,
    view(image: T.Texture | null) {
      u.image.value = image
      if (!image) u.transmit.value = 0
    },
    apply(t: number, macro: number, p: number) {
      u.advance.value = travel(p, 0.187, 0.527, 0.184)
      u.enter.value = 0.811 * travel(p, 0.231, 0.599, 0.071)
      u.erode.value =
        0.614 * travel(p, 0.27, 0.61, -0.351) + 0.386 * travel(p, 0.508, 0.675, -0.081)
      u.transmit.value = travel(t, 0.587, 0.75) * (1 - travel(macro, 0, 0.379))
    },
  }
}
