// Display-referred studio. Two large cards with black flags and a cobalt grazing strip.
// Use pixel derivatives to keep the reflected slivers continuous at a distance.
export const silver = `
float strip(float d,float w){
 float aa=min(.08,fwidth(d)*.55)+.003+w*.63;
 return 1.-smoothstep(w-aa,w+aa,abs(d));
}
vec3 studio(vec3 r,vec2 p){
 float h=r.y+.28*r.x+.23*r.z+.09*p.x;
 float panel=smoothstep(-.08,.83,h);
 vec3 c=mix(vec3(.009,.023,.05),vec3(.95,.99,1.),panel);
 c=mix(c,vec3(.004,.018,.036),strip(h-.32,.13)*.94);
 c+=vec3(1.16,1.24,1.3)*(strip(h-.54,.063)+strip(h+.53,.14));
 c+=vec3(.0,.47,1.15)*(strip(h+.28,.09)+strip(h-.17,.024));
 c+=vec3(.87,.98,1.)*strip(h+.1,.014);
 float side=r.x-.32*r.z;
 c=mix(c,vec3(.006,.048,.085),strip(side+.69,.09)*.88);
 c+=vec3(.6,.91,1.05)*strip(side+.8,.02);
 return c;
}
vec3 silverGlass(vec3 n,vec3 through,vec2 p,float night){
 float cosine=clamp(n.z,0.,1.);
 vec3 eye=vec3(0.,0.,-1.);
 vec3 r=reflect(eye,n);
 vec3 inner=refract(eye,n,.68493);
 vec3 back=normalize(inner*1.68+n);
 vec3 reflected=studio(r,p);
 vec3 secondary=studio(reflect(inner,back),p);
 float f=pow(1.-cosine,3.);
 float rim=1.-smoothstep(.12,.83,cosine);
 float caustic=strip(cosine-.58,.026)+strip(cosine-.285,.033);
 vec3 ice=mix(vec3(.79,.922,.986),vec3(.12,.55,.88),night);
 through=mix(through,ice,.085+.31*rim);
 vec3 col=mix(through,secondary,.10+.37*rim);
 col=mix(col,reflected,clamp(.23+f+.52*rim+night*.06,0.,1.));
 col*=1.-.26*pow(1.-abs(dot(r,normalize(vec3(.42,1.,.28)))),2.);
 float flag=strip(r.x*.62+r.y*.8-.36*r.z+.17*p.y,.116);
 col=mix(col,vec3(.012,.072,.12),flag*.5);
 col=mix(col,vec3(.032,.285,.49),strip(cosine-.725,.082)*.42);
 col+=vec3(.0,.30,.64)*strip(cosine-.78,.028);
 col+=max(vec3(0.),reflected-.97)*.53+max(vec3(0.),secondary-1.)*.24;
 col+=vec3(.08,.43,.74)*caustic;
 col=mix(col,vec3(.015,.10,.16),strip(cosine-.395,.046)*.74);
 return col+vec3(.85,1.,1.)*strip(cosine-.19,.035);
}`
