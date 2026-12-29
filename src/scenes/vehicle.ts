import * as T from 'three'
import { batch, model } from './common'
import { travel } from '../motion'

// Physical dimensions from the two compatible Blender lofts.
export const trackHalf = 1.22,
  wheelBase = 3.136,
  tireRadius = 0.662

// Distance along x(z)=1.7(1-cos(z/17)). The outside tire advances by
// half the track width times the accumulated change in heading.
export function traction(d: number, x: number) {
  const heading = -Math.atan(0.1 * Math.sin(d / 17))
  const length =
    d +
    0.0025 * (d - 8.5 * Math.sin((2 * d) / 17)) -
    0.0000125 * (0.375 * d - 4.25 * Math.sin((2 * d) / 17) + 0.53125 * Math.sin((4 * d) / 17))
  const curvature = ((-0.1 * Math.cos(d / 17)) / 17) * Math.cos(heading) ** 3
  return {
    heading,
    steer: Math.atan((wheelBase * curvature) / (1 + x * curvature)),
    roll: -(length + x * heading) / tireRadius,
  }
}

function finish(terrain: T.Texture, divide: T.Texture, tire = false) {
  return new T.ShaderMaterial({
    vertexColors: true,
    defines: tire ? { TIRE: 1 } : {},
    uniforms: { terrain: { value: terrain }, divide: { value: divide } },
    vertexShader: `
  varying vec3 P,N,local,tint;
  varying vec2 grain;
  void main(){
    vec4 p=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
       p=instanceMatrix*p;
       n=mat3(instanceMatrix)*normal;
    #endif
    P=(modelMatrix*p).xyz;
    N=mat3(modelMatrix)*n;
    local=position;
    grain=uv;
    tint=pow(max(vec3(.0001),color),vec3(.454545));
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,
    fragmentShader: `
  uniform sampler2D terrain,divide;
  varying vec3 P,N,local,tint;
  varying vec2 grain;
  vec3 environment(vec3 R){
    vec2 at=vec2(atan(R.x,R.z)*.159155+.5,clamp(1.-(R.y+.07)/.51,.005,.995));
    vec4 plate=texture2D(divide,at);
    vec3 snowSky=mix(vec3(.88,.97,1.),vec3(.069,.27,.415),smoothstep(.01,.77,R.y));
    vec3 sky=mix(snowSky,plate.rgb,plate.a);
    vec3 wall=mix(vec3(.041,.134,.205),vec3(.609,.846,.956),smoothstep(-.47,-.102,-R.y));
    return mix(wall,sky,smoothstep(-.08,.19,R.y-.181*abs(R.x)));
  }
  void main(){
    vec3 v=normalize(cameraPosition-P);
    vec3 n=normalize(N);
    vec3 sun=normalize(vec3(.61,.82,-.58));
    vec3 h=normalize(sun+v);
    float key=clamp(dot(sun,n),0.,1.);
    float nv=clamp(dot(v,n),0.,1.);
    float grazing=pow(1.-nv,4.);
    float dirt=texture2D(terrain,grain*vec2(.472,1.781)).r;
    float grit=texture2D(terrain,grain*4.139).r;
    vec3 ray=reflect(-v,n);
    vec3 sky=environment(ray);
    float wear=clamp(smoothstep(.74,.96,grit)*.49+.19*(dirt-.5),0.,1.);
    vec3 body=tint;
    float coat=.12;
    float gloss=42.;
    float shade=1.;
    #ifdef TIRE
     float r=length(local.yz);
     float a=atan(local.y,local.z);
     float bolt=length(vec2(r-.274,sin(5.*a)*.087));
     float nut=length(vec2(r-.147,sin(3.*a)*.091));
     float rim=1.-smoothstep(.36,.399,r);
     float rib=sin(157.*r+1.7*dirt);
     float side=smoothstep(.285,.333,local.x);
     float tooth=smoothstep(.474,.5,r);
     float bead=1.-smoothstep(.0,.007,abs(r-.448));
     body*=.689+.151*rib+.147*dirt+.1*grit;
     float inset=1.-smoothstep(.018,.024,bolt);
     body=mix(body,vec3(.022,.04,.047),side*inset);
     float cap=max(1.-smoothstep(.007,.015,bolt),1.-smoothstep(.009,.017,nut));
     body+=vec3(.391,.447,.463)*cap;
     body+=.078*side*bead;
     body*=1.-.38*smoothstep(.58,.81,sin(83.*a+46.*r))*tooth*side;
     float pack=smoothstep(.62,.88,.61*grit+.55*dirt)*tooth;
     body=mix(body,vec3(.63,.793,.864),pack*.71);
     body=mix(body,body*vec3(.48,.52,.57),side*rim*.82);
     coat=mix(.053,.092,rim);
     body+=side*(.078+.052*rib)*(1.-smoothstep(.0,.014,abs(r-.378)));
     gloss=mix(27.,68.,rim);
     shade=.172+.828*smoothstep(.0,.532,P.y);
     shade*=mix(1.,.53,smoothstep(1.03,1.34,P.y));
    #else
     // Material ids survive as original linear base colours in the GLB.
     bool glass=tint.b>.19&&tint.g>.12&&tint.r<.097&&tint.b-tint.r>.126;
     coat=tint.r<.27?.079:.157;
     if(glass){
       coat=.348;gloss=117.;body=vec3(.001,.014,.02);
       sky=sky*sky+vec3(.64,.807,.937)*exp(-75.*abs(ray.y+.17*ray.z+.014*dirt-.32));
     }
     float dust=smoothstep(.49,.856,dirt*.51+grit*.45+.23*n.y);
     body=mix(body,vec3(.83,.923,.951),dust*max(.0,n.y)*.48);
     body*=.91+.13*dirt+.094*grit;
     float chip=smoothstep(.73,.823,grit*.572+dirt*.437+.048)*smoothstep(.29,.51,tint.r);
     body*=1.-.564*chip;
     body*=1.-.17*(1.-smoothstep(1.1,1.63,P.y))*max(0.,n.x);
     shade=.41+.59*smoothstep(.574,1.244,P.y);
    #endif
    vec3 c=body*(vec3(.523,.593,.657)+.157*n.y+vec3(.53,.512,.498)*key);
    float spec=pow(clamp(dot(n,h),0.,1.),gloss);
    vec3 spill=vec3(.01,.451,.634)*max(0.,ray.x)*(.135+.48*smoothstep(-.86,.77,ray.y));
    c=mix(c,sky+spill,clamp(coat+wear*.21+grazing*.31,.0,.98));
    c+=vec3(1.,.972,.856)*spec*(.34+coat);
    c*=shade;
    if(tint.b>.94&&tint.g>.9)c=vec3(.49,.965,1.);
    if(tint.r>.954&&tint.g<.44)c=vec3(1.,.216,.137);
    float depth=length(cameraPosition-P);
    c=mix(c,vec3(.762,.882,.954),1.-exp(-.000219*depth*depth));
    gl_FragColor=vec4(c,1.);
  }`,
  })
}

export async function vehicle(signal: AbortSignal) {
  const [body, tire, arm, smallBody, smallTire] = await Promise.all(
    ['chassis', 'wheel', 'wishbone', 'carriage', 'snowtire'].map((name) => model(name, signal)),
  )
  return (terrain: T.Texture, divide: T.Texture) => {
    const rover = new T.Group(),
      suspension = new T.Group()
    const enamel = finish(terrain, divide),
      rubber = finish(terrain, divide, true)
    const complete = new T.Mesh(body, enamel),
      proxy = new T.Mesh(smallBody, enamel)
    suspension.add(complete, proxy)
    complete.position.y = proxy.position.y = 1.04
    rover.add(suspension)
    const axles = new T.InstancedMesh(arm, enamel, 4)
    const close = new T.InstancedMesh(tire, rubber, 4)
    const remote = new T.InstancedMesh(smallTire, rubber, 4)
    for (const part of [axles, close, remote]) {
      part.frustumCulled = false
      rover.add(part)
    }
    const beams = batch(
      suspension,
      new T.PlaneGeometry(1.48, 1.14),
      4,
      (o, i) => {
        o.position.set(
          (i % 2 ? 1 : -1) * (i < 2 ? 0.577 : 0.761),
          i < 2 ? 1.313 : 1.393,
          i < 2 ? -2.408 : 2.488,
        )
        o.rotation.y = i < 2 ? Math.PI : 0
        return 0xffffff
      },
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 v;varying float side;void main(){side=instanceMatrix[3].z;v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;varying float side;void main(){
          vec2 q=v-.5;
          float radius=length(q*vec2(.87,1.29));
          float streak=exp(-abs(q.y)*107.-abs(q.x)*7.);
          gl_FragColor=side<0.?vec4(.143,.812,1.,exp(-radius*10.4)*1.39+streak*.643):vec4(1.,.104,.042,exp(-radius*14.8)*.98+streak*.5);
        }`,
      }),
    )
    beams.renderOrder = 4
    const wheel = new T.Object3D()
    const foot = new T.Vector3()
    const rides = new Float32Array(4)
    function track(
      car: T.Vector3,
      d: number,
      t: number,
      enter: number,
      mobile: boolean,
      macro: number,
      height: (x: number, z: number) => number,
    ) {
      const reduced = macro > 0.13 || enter > 0.62 || (mobile && enter > 0.31)
      const wheels = reduced ? remote : close
      proxy.visible = remote.visible = reduced
      complete.visible = close.visible = axles.visible = !reduced
      rover.position.copy(car)
      rover.rotation.y = traction(d, 0).heading
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1,
          x = trackHalf * side,
          z = (i < 2 ? -1 : 1) * wheelBase * 0.5
        const { roll, steer } = traction(d, x)
        foot.set(x, 0, z).applyQuaternion(rover.quaternion).add(car)
        rides[i] = height(foot.x, foot.z)
        wheel.position.set(x, rides[i] + tireRadius - 0.021, z)
        wheel.rotation.set(roll * side, (i < 2 ? steer : 0) + (side === 1 ? 0 : Math.PI), 0, 'YXZ')
        wheel.updateMatrix()
        wheels.setMatrixAt(i, wheel.matrix)
      }
      wheels.instanceMatrix.needsUpdate = true
      // Sample all four contacts. The sprung cell follows a fraction of the
      // measured pitch and roll and the trailing dampers pivot independently.
      const pitch = (rides[0] + rides[1] - rides[2] - rides[3]) / (2 * wheelBase)
      const bank = (rides[1] + rides[3] - rides[0] - rides[2]) / (4 * trackHalf)
      const rise = (rides[0] + rides[1] + rides[2] + rides[3]) * 0.25
      suspension.position.y = rise + 0.013 * Math.sin(d * 2.6) * travel(t, 0, 0.123)
      suspension.rotation.set(0.73 * pitch, 0, 0.59 * bank)
      if (!reduced) {
        for (let i = 0; i < 4; i++) {
          const side = i % 2 ? 1 : -1
          const z = (i < 2 ? -1 : 1) * wheelBase * 0.5
          wheel.position.set(0.606 * side, 0.896, z).applyQuaternion(suspension.quaternion)
          wheel.position.y += suspension.position.y
          const drop = wheel.position.y - (rides[i] + tireRadius - 0.021)
          wheel.rotation.set(
            0,
            side > 0 ? 0 : Math.PI,
            Math.atan(0.235 / 0.61) - Math.atan(drop / 0.61),
            'YXZ',
          )
          wheel.updateMatrix()
          axles.setMatrixAt(i, wheel.matrix)
        }
        axles.instanceMatrix.needsUpdate = true
      }
    }
    return { rover, track }
  }
}
