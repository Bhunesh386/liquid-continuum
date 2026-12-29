import * as T from 'three'

// Eye rays intersect a cloud deck, with a second, finer layer close to the horizon.
export function sky(mesh: T.Scene, relief: T.Texture, warm = false, divide?: T.Texture) {
  const dome = new T.Mesh(
    new T.SphereGeometry(162, 24, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { relief: { value: relief }, divide: { value: divide ?? null } },
      defines: warm ? { SUNSET: 1 } : {},
      vertexShader: `varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D relief,divide;
   float field(vec2 p){return texture2D(relief,p).r;}
   void main(){
     vec3 d=normalize(ray);
     float h=abs(d.y);
     vec2 p=d.xz/(.16+h);
     float n=field(p*.086)*.72+field(p*.25)*.28;
     float density=smoothstep(.31,.75,n);
     #ifdef SUNSET
     float s=length(d-normalize(vec3(-.42,.23,-1.)));
     vec3 air=mix(vec3(1.,.861,.603),vec3(.13,.576,.778),smoothstep(-.08,.28,d.y));
     vec3 cloud=mix(vec3(.46,.635,.692),vec3(1.,.958,.803),smoothstep(.33,.64,n));
     vec3 c=mix(air,cloud,max(density,smoothstep(0.,.23,-d.y)));
     c+=vec3(1.,.67,.29)*(.31*exp(-s*2.8)+1.1*exp(-s*18.)+1.-smoothstep(.021,.024,s));
     #else
     float a=atan(d.x,d.z);
     vec3 c=mix(vec3(.91,.98,1.),vec3(.109,.331,.49),smoothstep(.052,.537,d.y));
     c=mix(c,vec3(.96,.984,1.),density*.71);
     float lift=(d.y+.046)/.357;
     // Explicit gradients avoid a vertical mip seam at the edge of the panorama.
     vec2 tc=vec2(.5+a*.15915494,1.-clamp(lift,.003,.997));
     vec2 ax=vec2(d.z,-d.x)*(.15915494/max(.003,dot(d.xz,d.xz)));
     vec4 summit=textureGrad(divide,tc,vec2(dot(ax,dFdx(d.xz)),dFdx(tc.y)),vec2(dot(ax,dFdy(d.xz)),dFdy(tc.y)));
     c=mix(c,summit.rgb*vec3(.859,.927,.971)*(.932+.105*n),smoothstep(.69,.993,summit.a));
     vec3 floorAir=mix(vec3(.742,.864,.935),vec3(.912,.963,.993),smoothstep(.27,.79,field(d.xz*1.58+d.y)));
     c=mix(c,floorAir,1.-smoothstep(-.147,.076,d.y));
     float sun=length(d-normalize(vec3(-.116,.341,-1.)));
     c+=vec3(1.,.905,.728)*(.25*exp(-sun*4.)+.55*exp(-sun*14.)+1.33*exp(-sun*77.));
     #endif
     gl_FragColor=vec4(c,1.);
   }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 10
  mesh.add(dome)
}

export function ice(
  relief: T.Texture,
  distance: { value: number },
  ground: boolean,
  fracture: T.Texture,
  ablation?: T.Texture,
) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      relief: { value: relief },
      fracture: { value: fracture },
      ablation: { value: ablation ?? null },
      distanceTravelled: distance,
    },
    defines: ground ? { FLOOR: 1 } : {},
    vertexShader: `varying vec3 P,N;varying vec2 coords;
  #ifdef FLOOR
   attribute float apron;
   varying float shoulder;
   uniform float distanceTravelled;
  #endif
   void main(){
     P=position;N=normal;coords=uv;
     #ifdef FLOOR
      shoulder=apron;
      float r=abs(abs(apron)-1.22);
      float lip=.047*(1.-smoothstep(.0,.157,abs(r-.392)))-.032*(1.-smoothstep(.25,.39,r));
      P.y+=lip*smoothstep(-1.867,-1.11,P.z+distanceTravelled);
     #endif
     gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
   }`,
    fragmentShader: `uniform sampler2D relief,fracture,ablation;uniform float distanceTravelled;varying vec3 P,N;varying vec2 coords;
   #ifdef FLOOR
   varying float shoulder;
   #endif
   float field(vec2 p){return texture2D(relief,p).r;}
   void main(){
    float depth=length(P-cameraPosition);
    vec3 n=normalize(N);
    vec3 air=vec3(.796,.917,.982);
    #ifdef FLOOR
    vec2 uv=P.xz;
    float slope=field(uv*.054);
    float grain=field(uv*.6);
    float ridge=field(uv*vec2(.12,.036)+grain*.012);
    vec3 col=mix(vec3(.346,.578,.725),vec3(.987,1.,1.),clamp(.13+slope*.66+ridge*.43+grain*.14+n.z*.38,.0,1.));
    float dz=P.z+distanceTravelled;
    float dx=P.x-1.7*(1.-cos(distanceTravelled/17.));
    vec2 local=mat2(1.,-.1*sin(distanceTravelled/17.),.1*sin(distanceTravelled/17.),1.)*vec2(dx,dz);
    float trail=smoothstep(-1.92,-1.35,dz);
    float scuff=field(uv*vec2(2.7,.8));
    float track=abs(shoulder)-1.22+(scuff-.5)*.083;
    float rut=1.-smoothstep(.254,.371,abs(track)+.032*(grain-.5));
    float berm=1.-smoothstep(.0,.127,abs(abs(track)-.358)+.048*(scuff-.41));
    // The pitch is the wheel circumference divided by the number of blocks.
    float stepAt=P.z*5.773+abs(track)*2.198+.16*grain;
    float edge=abs(fract(stepAt)-.5);
    float tread=1.-smoothstep(.124,.35,edge+.34*(scuff-.5));
    float detail=1.-smoothstep(.21,.591,fwidth(stepAt));
    vec2 grad=vec2(field(uv*.6+vec2(.009,0)),field(uv*.6+vec2(0,.009)))-grain;
    col*=1.+clamp(dot(grad,vec2(.817,-1.129)),-.25,.21)*(1.-smoothstep(6.,39.,depth));
    col*=1.-.233*max(0.,.67-slope);
    float compression=mix(.246,.116+.262*tread+.28*(scuff-.5)+.27*(grain-.5),detail);
    col*=1.-trail*compression*rut*vec3(1.19,.96,.734);
    float ridgeLight=clamp(.36+.97*sign(track)*(grain-.48)+1.17*(scuff-.5),-.26,.57);
    col+=trail*berm*vec3(.43,.53,.61)*ridgeLight;
    col+=smoothstep(.792,.974,grain)*.52;
    // Contact darkening under the drive train, individual tire shoulders
    // and a directional penumbra displaced away from the rim light.
    vec2 foot=abs(local)-vec2(1.22,1.568);
    float seat=exp(-dot(foot*vec2(7.7,5.3),foot));
    vec2 under=(local-vec2(-.24,.4))*vec2(.598,.347);
    float pen=1.-smoothstep(.62,1.295,length(under));
    float cabin=1.-smoothstep(.49,1.24,length(local*vec2(.673,.455)));
    col*=1.-vec3(.94,.893,.841)*max(.957*seat,min(.896,.476*pen+.446*cabin));
    float reflection=exp(-abs(abs(local.x)-.562)*4.3-abs(local.y+2.67)*2.48);
    col+=vec3(.027,.234,.35)*reflection;
    #else
    vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
    n=normalize(n+.214*facet);
    vec2 uv=vec2(P.z-P.x*.46-P.y*.167,P.y+.39*P.x);
    vec3 weights=pow(abs(n),vec3(3.));
    weights/=max(.01,weights.x+weights.y+weights.z);
    vec3 reliefN=texture2D(ablation,vec2(P.z*.064-.014*P.y,P.y*.056)).rgb*weights.x;
    reliefN+=texture2D(ablation,P.xz*.079).rgb*weights.y;
    reliefN+=texture2D(ablation,vec2(P.x*.071+.017*P.y,P.y*.061)).rgb*weights.z;
    vec3 flutes=texture2D(ablation,vec2(.147*uv.x,.169*uv.y)+.033*reliefN.b).rgb;
    flutes=mix(flutes,texture2D(ablation,P.xz*.21).rgb,.84*weights.y);
    vec2 incl=2.42*(reliefN.rg-.5)+1.12*(flutes.rg-.5);
    vec3 axis=normalize(vec3(.36,.0,1.));
    n=normalize(n+axis*incl.x+vec3(0.,incl.y,0.));
    float rough=field(uv*.162);
    float grit=field(uv*.689);
    vec3 face=texture2D(fracture,coords*vec2(2.86,.68)+vec2(.081,.034)*rough).rgb;
    vec3 chips=texture2D(fracture,uv*vec2(.063,.21)+.017*grit).rgb;
    float shelf=field(vec2(uv.x*.026,uv.y*.172+.64*coords.y)+.037*rough);
    float fold=field(uv*vec2(.187,.018)+.054*face.r);
    float groove=smoothstep(.17,.63,fold*.58+face.r*.67-.12);
    float key=clamp(dot(n,normalize(vec3(-.412,.716,-.538)))+.59*(rough-.36),0.,1.);
    float carve=clamp(.535*face.r+.334*fold+.181*shelf+.32*grit+.25*chips.r-.361,0.,1.);
    float ice=clamp(.122*groove+.53*carve+.43*key,0.,1.);
    vec3 col=mix(vec3(.006,.034,.063),vec3(.21,.462,.623),ice);
    col*=.37+.34*key+.61*reliefN.b+.174*flutes.b;
    float gritLine=face.g*groove+.42*chips.g+.225*smoothstep(.57,.95,fold);
    col+=vec3(.3,.52,.624)*gritLine;
    // A trapped band catches the sky under a lip of wind-packed snow.
    float seam=length((P.zy-vec2(5.6,5.26))*vec2(.9,.48));
    col+=vec3(.01,.478,.638)*exp(-seam*.37)*step(0.,P.x)*(.35+groove+face.g*3.);
    col+=vec3(.039,.19,.27)*exp(-abs(P.z+29.)*.31)*groove;
    float facing=smoothstep(-.043,.944,n.y);
    float layer=.514*facing+.154*rough+.18*shelf+.093*chips.r+.156*grit+.165*reliefN.b;
    float dust=smoothstep(.651,.877,layer)+.296*smoothstep(.53,.91,layer);
    vec3 snow=mix(vec3(.39,.583,.723),vec3(.977,.993,1.),clamp(.69*key+.59*face.r+.37*grit,0.,1.));
    col=mix(col,snow,min(1.,dust));
    // White spindrift gathers in the hollows, rather than veiling the whole face.
    float cloud=field(uv*vec2(.053,.129)+vec2(.004,.02)*grit);
    float skirt=1.-smoothstep(.06,1.13+cloud*4.2,P.y);
    col=mix(col,air,skirt*(.36+.396*cloud));
    #endif
    float haze=1.-exp(-.000193*depth*depth);
    gl_FragColor=vec4(mix(col,air,haze),1.);
   }`,
  })
}

// Wind strips powder off ledges with the strongest crosswind. These banks
// have a fixed depth in the gorge and can be passed, occluded and retraced.
export function spindrift(mesh: T.Scene, relief: T.Texture, distance: { value: number }) {
  const clock = { value: 0 }
  const cloud = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { relief: { value: relief }, clock, distance },
      transparent: true,
      depthWrite: false,
      vertexShader: `
   varying vec2 st;
   varying float layer,amount;
   void main(){
    layer=float(gl_InstanceID);
    vec3 anchor=instanceMatrix[3].xyz;
    vec4 eye=viewMatrix*vec4(anchor,1.);
    vec2 span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    st=uv;
    amount=smoothstep(3.,13.,-eye.z)*(1.-smoothstep(39.,67.,-eye.z));
    eye.xy+=position.xy*span;
    gl_Position=projectionMatrix*eye;
   }`,
      fragmentShader: `
   uniform float clock,distance;
   uniform sampler2D relief;
   varying vec2 st;
   varying float layer,amount;
   void main(){
    vec2 wind=vec2(.025,-.016)*(clock*.27+.086*distance);
    vec2 u=st*vec2(.89,.426)+.57*layer;
    float v=texture2D(relief,u*.48-wind).r;
    float f=.49*v+.34*texture2D(relief,u*1.32+v*.11-wind*2.).r+.17*texture2D(relief,u*3.91-wind*2.3).r;
    float t=length((st-.5)*vec2(1.78,1.91));
    float feather=1.-smoothstep(.256,.971,t+.479*(.5-f));
    gl_FragColor=vec4(mix(vec3(.554,.731,.841),vec3(.974,.995,1.),f*1.32),
     feather*amount*smoothstep(.341,.727,f)*.812);
   }`,
    }),
    26,
  )
  const matrix = new T.Matrix4()
  for (let i = 0; i < cloud.count; i++) {
    const z = (i >> 1) * 8.2 - 49 + 1.4 * Math.sin(i * 4.16)
    const side = i % 2 ? -1 : 1
    const h = 0.95 + 1.48 * Math.sin(4.481 * i)
    cloud.setMatrixAt(
      i,
      matrix
        .makeScale(16 + 5 * Math.cos(9 * i), 6.2 + 1.093 * h, 1)
        .setPosition((8.811 + 2.4 * Math.sin(z * 0.43)) * side, h + 1.194, z),
    )
  }
  cloud.frustumCulled = false
  cloud.renderOrder = 1
  mesh.add(cloud)
  return clock
}
