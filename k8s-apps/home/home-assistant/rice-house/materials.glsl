uniform sampler2D surfaces, studio, visibility;
uniform vec3 eye;
uniform float plinth,finish;
varying vec3 pigment;
varying vec2 lm;
const float PI=3.14159265;
vec3 environment(vec3 ray,float rough){
 vec2 st=vec2(atan(ray.z,ray.x)/6.283185+.5,acos(clamp(ray.y,-1.,1.))/PI);
 vec3 radiance=texture2D(studio,st,rough*3.).rgb;
 return radiance*radiance*mix(vec3(1.3,1.32,1.4),vec3(.72,.65,.58),night);
}
vec3 fresnel(vec3 f0,float cosine){
 return f0+(1.-f0)*pow(1.-clamp(cosine,0.,1.),5.);
}
// GGX normal distribution and Schlick-GGX masking.
vec3 direct(vec3 n,vec3 l,vec3 base,float rough,float metal){
 vec3 h=normalize(eye+l);
 float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,eye),.01);
 float a=rough*rough,a2=a*a,k=(rough+1.)*(rough+1.)*.125;
 float d=nh*nh*(a2-1.)+1.;
 float spec=a2/(4.*PI*d*d*mix(nv,1.,k)*mix(nl,1.,k)+.0001);
 vec3 F=fresnel(mix(vec3(.04),base,metal),dot(h,eye));
 return ((1.-F)*(1.-metal)*base/PI+F*spec)*nl;
}
vec3 shade(){
 vec3 n=normalize(surface);
 vec2 st=abs(n.y)>.55?vp.xz:vec2(abs(n.x)>.55?vp.z:vp.x,vp.y);
 vec3 albedo=pigment;
 float rough=.74,metal=0.;
 bool pane=glass>.5&&pigment.b>pigment.r+.07;
 bool steel=finish==4.&&abs(pigment.r-pigment.b)<.08&&pigment.r>.28&&pigment.r<.74;
 bool wall=finish==5.;
 bool car=finish==6.;
 bool timber=finish==1.||(finish==2.&&pigment.r-pigment.b>.22);
 if(timber){
  float grain=texture2D(surfaces,st/vec2(44.,90.)).r-.5;
  float board=floor(st.x/6.);
  float seam=min(fract(st.x/6.),1.-fract(st.x/6.));
  float joint=min(fract(st.y/56.+board*.378),1.-fract(st.y/56.+board*.378));
  float rim=.86+.14*smoothstep(0.,.028,min(seam,joint*9.));
  albedo*=vec3(.98,.902,.81)*rim*(1.+grain*.69);
  rough=.46+grain*.15;
 }else if(finish==2.){
  float fiber=texture2D(surfaces,st/54.).g-.5;
  albedo*=1.+fiber*.46;rough=.93;
 }else if(finish==3.){
  float vein=texture2D(surfaces,st/80.).b-.5;
  albedo*=1.+vein*.23;rough=.31;
 }else if(steel){
  albedo=vec3(.61,.63,.65)+.09*(texture2D(surfaces,st.yx/vec2(18.,210.)).r-.5);
  metal=.82;rough=.32;
 }else if(pane){albedo=vec3(.12,.23,.33);rough=.16;metal=.48;}
 else if(car){rough=.24;metal=pigment.r<.25?.54:.13;}
 if(wall&&n.y>.95)albedo=vec3(.285,.26,.23);
 vec2 baked=texture2D(visibility,lm).ra;
 float ao=pow(max(.03,baked.x),1.65);
 vec3 base=pow(albedo,vec3(2.2));
 float nv=max(.0,dot(n,eye));
 vec3 env=environment(reflect(-eye,n),rough);
 vec3 reflection=env*fresnel(mix(vec3(.04),base,metal),nv)*(1.-rough*.85);
 if(pane)reflection+=env*vec3(.22,.36,.55);
 vec3 bounce=vec3(.94,.56,.28)*baked.y;
 vec3 hemi=mix(vec3(.64,.66,.70),vec3(.21,.202,.22),night);
 hemi+=vec3(.53,.237,.06)*atmosphere.x;
 float band=exp(-abs(vp.z+39.)*.038)+exp(-abs(vp.z+420.)*.032);
 hemi+=band*mix(vec3(.35,.32,.25),vec3(.06,.10,.18),night);
 vec3 lighting=base*(1.-metal)*(hemi*(.18+.82*ao)+bounce*.23)
   +reflection*(.36+.64*ao);
 vec3 key=normalize(vec3(-.45,.84,.36));
 lighting+=direct(n,key,base,rough,metal)*mix(vec3(1.72,1.56,1.4),vec3(.52,.41,.34),night)*ao*(1.-.5*atmosphere.y);
 // Warm ceiling bounce and grazing light from the existing kitchen worktop.
 float worktop=upper<.5?exp(-length((vp.xz-vec2(227.,-310.))/vec2(41.,94.))):0.;
 lighting+=base*vec3(1.,.54,.195)*night*(.065+worktop*1.35)*(.14+.86*ao);
 for(int i=0;i<11;i++){
  vec4 lamp=lamps[i];if(lamp.z<=.001)continue;
  vec2 delta=lamp.xy-vp.xz;
  float ratio=dot(delta,delta)/(lamp.w*lamp.w);
  vec3 L=normalize(vec3(delta.x,40.-vp.y,delta.y)+vec3(0.,.01,0.));
  vec3 tint=pow(colors[i],vec3(1.55))*mix(vec3(1.),vec3(1.15,.88,.64),night);
  float power=lamp.z*(.63+night*1.43);
  vec3 diffuseBounce=base*(.14+.86*ao)*1.24/(1.+2.1*ratio);
  lighting+=tint*power*(diffuseBounce+direct(n,L,base,max(.34,rough),metal)*5.6*(.24+.76*ao)/(1.+6.*ratio));
  if(pigment.r>.87&&pigment.g>.64&&ratio<.026&&vp.y>20.)
   lighting+=tint*power*4.*(1.-smoothstep(.001,.026,ratio));
 }
 // Filmic shoulder keeps lamp details distinct from white plaster.
 vec3 x=max(vec3(0.),lighting*mix(.63,.37,night));
 return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(.454545));
}
