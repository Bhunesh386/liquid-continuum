import * as T from 'three'
import {key,ease,random,type Pose} from '../timeline'
import {batch,crystal,environment,model,thread} from './common'
const height=(x:number,z:number)=>.11*Math.sin(x*.6+z*.91)+.065*Math.cos(z*1.5+x)
const route=(s:number)=>new T.Vector3(1.7*(1-Math.cos(s/17)),0,-s)
export async function canyon(signal:AbortSignal){
 const [body,tire,prism]=await Promise.all(['chassis','wheel','crystal'].map(n=>model(n,signal)))
 const scene=environment(0x79b5d5,0xd4f3ff,.023)
 const {mesh,camera}=scene
 const rng=random(84)
 const rover=new T.Group()
 const paint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
 const hull=new T.Mesh(body,paint);hull.position.y=1.04;rover.add(hull)
 const wheels=new T.InstancedMesh(tire,paint,6)
 wheels.frustumCulled=false;rover.add(wheels);mesh.add(rover)
 const tread=batch(rover,new T.BoxGeometry(.61,.09,.13),96,()=>0x132431)
 tread.frustumCulled=false
 batch(rover,new T.BoxGeometry(.35,.12,.06),4,(o,i)=>{
 o.position.set(i%2?.68:-.68,1.1,i<2?-1.95:1.95)
 return i<2?0x36efff:0xff472e
 },new T.MeshBasicMaterial())
 batch(rover,new T.BoxGeometry(),8,(o,i)=>{
 if(i<6){o.position.set((i%2?1:-1)*1.03,.95,1.36*(Math.floor(i/2)-1));o.scale.set(.32,.25,.95)}
 else if(i===6){o.position.set(.52,2.66,.2);o.scale.set(.035,1.02,.035)}
 else {o.position.set(0,2.56,0);o.scale.set(.65,.26,.45)}
 return 0x16334a
 })
 const ground=new T.PlaneGeometry(42,116,64,144).rotateX(-Math.PI/2).translate(0,0,-24)
 const a=ground.attributes.position
 for(let i=0;i<a.count;i++){
 const x=a.getX(i),z=a.getZ(i)
 a.setY(i,height(x,z)+Math.max(0,Math.abs(x)-6)*(.2+rng()*.4))
 }
 ground.computeVertexNormals()
 mesh.add(new T.Mesh(ground,new T.MeshStandardMaterial({color:0xc4dded,flatShading:true})))
 const rock=new T.DodecahedronGeometry(1,0)
 batch(mesh,rock,300,(o,i)=>{
 const x=(i%2?1:-1)*(12+rng()*8),z=30-rng()*115
 o.position.set(x,0,z);o.scale.set(2+rng()*4,4+rng()*16,1+rng()*4)
 o.rotation.set(rng()*.3,rng(),(rng()-.5)*.45)
 return [0x4088ad,0xa8d7ef,0x287096,0x86acbf][i%4]
 })
 batch(mesh,rock,160,(o,i)=>{
 o.position.set((i%2?1:-1)*(6+rng()*12),.4,20-rng()*92)
 o.scale.setScalar(.15+rng()*1.8);o.scale.y*=.65
 return 0x66869d
 })
 batch(mesh,prism,64,(o,i)=>{
 o.position.set(i===0?6.4:7+rng()*4,0,i===0?-32:-32+(rng()-.5)*14)
 o.scale.setScalar(i===0?2.1:.4+rng()*1.8)
 o.rotation.z=i===0?0:(rng()-.5)*.7
 return i%2?0x249ede:0x92ecff
 })
 const jewel=new T.Mesh(prism,crystal())
 jewel.position.set(6.39,0,-32);jewel.scale.setScalar(2.16);mesh.add(jewel)
 const fissure=new T.ShaderMaterial({vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;void main(){
 vec2 p=vec2(v.z+v.x*.3,v.y)*2.;
 float veins=0.;
 for(int i=0;i<4;i++){p=mat2(1.36,1.1,-1.1,1.36)*p;
 float d=abs(sin(p.y*.91+p.x*.7+.12*sin(7.*p.x)+.032*sin(18.*p.y)));
 veins+=.017/(.017+d);}
 gl_FragColor=vec4(mix(vec3(.01,.23,.36),vec3(.56,1.,1.),veins*1.6+.22*sin(p.x)),1.);}`})
 jewel.material.dispose();jewel.material=fissure
 const ribbon=new T.Mesh(thread([new T.Vector3(-2,0,-5),new T.Vector3(-5,2,0),new T.Vector3(-7,8,-8),new T.Vector3(11,9,-13)],.46),crystal())
 mesh.add(ribbon);ribbon.frustumCulled=false
 const shade=new T.Mesh(new T.CircleGeometry(1,32),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.01,.085,.15,.85*(1.-smoothstep(.18,.5,length(v-.5))));}`}))
 shade.rotation.x=-Math.PI/2;shade.scale.set(2.3,2.9,1);shade.position.y=.18;rover.add(shade)
 const tracks=batch(mesh,new T.BoxGeometry(.58,.046,.14),400,(o,i)=>{
 const v=route(Math.floor(i/2)*.205)
 v.x+=i%2?1.22:-1.22;v.y=height(v.x,v.z)+.013
 o.position.copy(v);o.rotation.y=i%2?.22:-.22
 return 0x7196ac
 })
 const flakes=new T.BufferGeometry()
 flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2700},()=>rng()*24-12),3))
 const snow=new T.Points(flakes,new T.PointsMaterial({size:.042,color:0xffffff}))
 mesh.add(snow)
 function apply({s,p}:Pose,w:number,m:boolean,time:number,level:number){
 const enter=s===3?1-ease(p,.55,1):0
 const t=s<5?0:s===5?p:1
 ribbon.scale.setScalar(1-ease(t,0,.19));const distance=key(t,0,5,13,21,29,39)
 const car=route(distance)
 rover.position.copy(car);rover.rotation.y=-.1*Math.sin(distance/17)
 hull.position.y=1.04+height(car.x,car.z)*.78
 hull.rotation.x=(height(car.x,car.z+1)-height(car.x,car.z-1))*(-.36)
 for(let i=0;i<6;i++){
 const wheel=new T.Object3D(),x=i%2?1.22:-1.22,z=(Math.floor(i/2)-1)*1.36
 wheel.position.set(x,height(car.x+x,car.z+z)+.605,z)
 wheel.rotation.x=-distance/.605;wheel.updateMatrix();wheels.setMatrixAt(i,wheel.matrix)
 for(let j=0;j<16;j++){
 const angle=Math.PI*j/8
 const block=new T.Matrix4().makeRotationX(angle).multiply(new T.Matrix4().makeTranslation(0,.58,0))
 tread.setMatrixAt(i*16+j,block.premultiply(wheel.matrix))
 }
 }
 wheels.instanceMatrix.needsUpdate=true;tread.instanceMatrix.needsUpdate=true
 tracks.count=Math.floor(distance/.205)*2
 snow.position.set(car.x,5-time%4,car.z);flakes.setDrawRange(0,level?900:450)
 const phi=key(t,3.01,.88,.39,-1.57,-1.89,-1.9)
 const r=key(t,m?9:13,8,6.4,m?9:6.6,7,6)+enter*9
 const target=car.clone().add(new T.Vector3(0,1.7+enter*4,0))
 const peel=ease(t,.65,1)
 target.lerp(new T.Vector3(6.4,2.6,-32),peel)
 camera.position.copy(car).add(new T.Vector3(Math.sin(phi)*r,key(t,3.7,3,1.32,1.52,2.6,3)+enter*10,Math.cos(phi)*r))
 camera.position.lerp(new T.Vector3(4.2,2.75,-31.03),peel)
 camera.aspect=w;camera.fov=(m?56:45)-peel*9;camera.lookAt(target)
 camera.setViewOffset(1000,1000,(m?0:238)*(1-ease(t,0,.2)),m?170*(1-ease(t,0,.2)):0,1000,1000)
 camera.aspect=w;camera.updateProjectionMatrix()
 }
 return {...scene,apply}
}
