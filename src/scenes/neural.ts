import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {ease,key,random,type Pose} from '../timeline'
import {batch,environment,crystal,thread} from './common'
export async function neural(){
 const scene=environment(0x02080d,0x001528,.055)
 const {mesh,camera}=scene,rng=random(132),wires:T.BufferGeometry[]=[],nodes:T.Vector3[]=[]
 function split(start:T.Vector3,direction:number,len:number,depth:number){
 const end=start.clone().add(new T.Vector3(Math.cos(direction)*len,Math.sin(direction)*len,(rng()-.5)*len))
 const mid=start.clone().lerp(end,.5).addScalar((rng()-.5)*len*.4)
 wires.push(thread([start,mid,end],.009+depth**3*.002,depth>2?14:4))
 nodes.push(end)
 if(depth)for(const sign of [-1,1])split(end,direction+sign*(.17+rng()*.71),len*.67,depth-1)
 }
 for(let i=0;i<9;i++)split(new T.Vector3(1.6,.45,0),i*.7,1+rng()*.86,4)
 const mat=crystal()
 const branches=new T.Mesh(mergeGeometries(wires),mat);wires.forEach(g=>g.dispose());mesh.add(branches)
 const dots=batch(mesh,new T.IcosahedronGeometry(.035),nodes.length,(o,i)=>{
 o.position.copy(nodes[i]);o.scale.setScalar(i%9===0?2:1)
 return i%4?0xc4faff:0x00a6ff
 },new T.MeshBasicMaterial())
 const path=new T.CatmullRomCurve3([new T.Vector3(-2,-4,1),new T.Vector3(-.4,-.45,.3),new T.Vector3(2,.2,.75),new T.Vector3(4,2.5,0),new T.Vector3(2,1,-.7),new T.Vector3(1,-1.2,.2),new T.Vector3(3,-1.5,2)])
 mesh.add(new T.Mesh(new T.TubeGeometry(path,112,.215,18),mat))
 const signal=batch(mesh,new T.SphereGeometry(.064,10,6),16,()=>0x77eeff,new T.MeshBasicMaterial())
 signal.frustumCulled=false
 const portal=new T.Mesh(new T.SphereGeometry(1,48,24),mat)
 mesh.add(portal)
 function apply({s,p}:Pose,w:number,m:boolean,time:number){
 const opening=s===8?p:0,ice=s===6?1-ease(p,.4,.98):0
 const pull=key(opening,0,.27,.82,1,1,1)
 camera.position.set(m?.85:0,0,key(opening,m?9:7,5,3,1.3,.9,.6)-ice*4)
 camera.position.x+=(1.6-camera.position.x)*pull
 camera.position.y=.45*pull+(m?-.95:0)*(1-pull)
 camera.aspect=w;camera.fov=m?56:45;camera.updateProjectionMatrix()
 portal.position.set(1.6,.45,.14);portal.scale.setScalar(.2+ease(opening,.08,.51)*1.18)
 branches.scale.setScalar(1-ice*.48);dots.scale.copy(branches.scale)
 for(let i=0;i<16;i++){
 const pos=path.getPointAt((i/16+time*.08)%1)
 signal.setMatrixAt(i,new T.Matrix4().makeTranslation(...pos.toArray()))
 }
 signal.instanceMatrix.needsUpdate=true
 }
 return {...scene,apply}
}
