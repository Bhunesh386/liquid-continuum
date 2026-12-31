// Rest coordinates are (cos polar angle, sin polar angle, row). Both faces
// are evaluated on the same curved section, including taper and flute.
export const glassVertex = `
uniform sampler2D sections;
uniform bool loose,cutGlass;
uniform float beadSize;
uniform vec2 size,origin;
uniform vec4 touch,drag;
uniform float wave,stretch,clock;
varying vec3 world,norm;
varying float thickness;
varying vec2 wall;
varying vec4 rear;
struct Slice{vec4 c;vec4 a;};
Slice readAt(int i){
  return Slice(texelFetch(sections,ivec2(0,i),0),texelFetch(sections,ivec2(1,i),0));
}
vec3 point(Slice s,vec2 q){
  float x=q.x,y=q.y;
  float z=y*(1.-.09*x*x+.11*x)+s.a.z*x+s.a.w*(1.-x*x)*(1.-3.4*x*x);
  return s.c.xyz+vec3(s.a.xy*x,s.c.w*z);
}
vec3 across(Slice s,vec2 q){
  float x=q.x,y=q.y;
  float dz=x*(1.-.09*x*x+.11*x)-y*(y*(.11-.18*x)+s.a.z+s.a.w*x*(13.6*x*x-8.8));
  return vec3(-s.a.xy*y,s.c.w*dz);
}
vec3 safe(vec3 n,vec3 fallback){
  return dot(n,n)>1e-17?normalize(n):fallback;
}
void main(){
 vec3 v;wall=vec2(0.);
 if(loose){
   v=(modelMatrix*vec4(position,1.)).xyz;
   norm=normalMatrix*normal;
   rear=vec4(normalize(norm)*vec3(1.,1.,-1.),beadSize*2.*abs(normal.z));
   thickness=beadSize;
 }else{
   int k=int(position.z),rows=textureSize(sections,0).y;
   Slice s=readAt(k),p=readAt((k+rows-1)%rows),n=readAt((k+1)%rows);
   vec2 q=position.xy,b=q*vec2(1.,-1.);
   v=point(s,q);
   vec3 other=point(s,b);
   vec3 pole=vec3(sign(s.c.x),0.,0.);
   norm=safe(cross(across(s,q),point(n,q)-point(p,q)),pole);
   rear=vec4(safe(cross(across(s,b),point(n,b)-point(p,b)),pole),abs(v.z-other.z));
   thickness=s.c.w;
   float arc=position.z/float(rows);
   wall=vec2(q.x,sin(arc*6.2831853));
   vec2 flow=sin(vec2(18.84956,31.41593)*arc+clock*vec2(-1.4,.9));
   v+=norm*thickness*dot(flow,vec2(.027,.017))*(cutGlass?.51:1.);
   v.y+=(cutGlass?.0016:.0035)*sin(v.x*4.5+clock);
   v=(modelMatrix*vec4(v,1.)).xyz;
 }
 vec2 delta=touch.xy-v.xy;
 float r=length(delta),reach=min(.46,size.x*.154);
 float hover=(1.-smoothstep(0.,reach,r))*touch.z;
 vec2 seat=v.xy-drag.xy;
 float radius=max(.112,reach*.61);
 float charge=exp(-dot(seat,seat)/(radius*radius));
 float height=dot(drag.zw,drag.zw);
 vec2 pull=drag.zw*charge;
 v.xy+=pull+delta*hover*(.296+.145*touch.w);
 v.z+=.27*charge*sqrt(height);
 norm.xy+=seat*charge*(dot(drag.zw,norm.xy)+.27*sqrt(height))*1.4/(radius*radius);
 vec2 ripple=origin-v.xy;
 r=length(ripple);
 float pulse=exp(-pow(abs(r-wave*.885)*13.,2.))*(1.-smoothstep(.06,.68,wave));
 v.xy+=ripple/(r+.01)*sin(r*51.-wave*40.)*pulse*.009;
 v.z+=pulse*.012*cos(51.*r-wave*40.);
 v.y+=stretch*.39*v.x/size.x;
 norm=normalize(norm)+vec3(delta*hover*.82+ripple*pulse*.45,0.);
 world=v;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`
