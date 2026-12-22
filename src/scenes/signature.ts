import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {crystal,thread} from './common'
import {ease,key,mix,type Pose} from '../timeline'
export async function signature(){
 const mesh=new T.Group(),mat=crystal()
 const ridges=new T.Mesh<T.BufferGeometry,T.ShaderMaterial>(new T.BufferGeometry(),mat)
 mesh.add(ridges)
 let last=''
 function apply({s,p}:Pose,w:number,m:boolean,time:number,level:number){
 const split=s<14?0:s===14?key(p,0,.05,.45,.92,1,1):1
 const assemble=s===12?ease(p,.46,.84):1
 const twist=s===16?ease(p,.1,.65):0
 const id=[w,m,split,assemble,twist,level].join()
 mat.opacity=assemble
 ridges.rotation.z=(1-split)*.003*Math.sin(time*.5)
 if(id===last)return
 last=id
 const all=[]
 for(let i=0;i<16;i++){
 const pts=[]
 for(let j=0;j<=38;j++){
 const t=j/38,r=.086+i*.052
 const a=t*Math.PI*1.89-.39*Math.PI+1.7*(1-r)
 const x=.8*r*Math.cos(a),y=r*Math.sin(a)
 const u=x+.21*y-.09*Math.exp(-5*r)*Math.sin(6*a),v=y+.09*Math.sin(a*2)
 const k=i%7
 const xx=mix(u*(m?.48:.9)-w*(m?0:.51),(t*1.03-.95)*w,split)
 const yy=mix(v*(m?.44:.89)+(m?.4:0),.52-k*.185+Math.sin(t*7)*twist*.3,split)
 pts.push(new T.Vector3(mix(xx,(t-.5)*w*1.52,twist),yy*assemble,.07*Math.cos(a+i)))
 }
 const thickness=mix(level?.016:.013,i<7?.003:.0001,split)+.012*twist
 if(thickness>.001)all.push(thread(pts,thickness,level?60:32))
 }
 ridges.geometry.dispose();ridges.geometry=mergeGeometries(all);all.forEach(g=>g.dispose())
 }
 return {mesh,apply,dispose(){ridges.geometry.dispose();mat.dispose()}}
}
