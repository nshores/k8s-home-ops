uniform sampler2D atlas;
uniform vec3 eye;
uniform float plinth;
uniform float finish;
varying vec3 pigment;

float grain(vec2 p){
 return texture2D(atlas,p/vec2(256.,512.)).b-.5;
}

vec3 material(vec3 paint,vec3 normal,float floorMask){
 vec2 xy=vp.xz;
 if(abs(normal.y)<.5)xy=vec2(abs(normal.x)>.5?vp.z:vp.x,vp.y);
 float fleck=grain(xy*1.45);
 if(finish==1.){
  // Grain bends along the existing boards. No new seams across the mesh.
  float ring=xy.x+.6*grain(xy*vec2(.25,.045))+.14*sin(xy.y*.18);
  float wood=grain(vec2(ring*2.,xy.y*.09))+.5*grain(vec2(ring*.7,xy.y*.025));
  paint*=vec3(1.02,.965,.90)*(.99+.235*wood+.06*fleck);
 }else if(finish==2.){
  float weave=grain(xy*2.8)+.45*grain(xy*.46);
  paint*=1.+.21*weave+.045*grain(xy*.11);
 }else if(finish==3.){
  float marble=grain(xy*.32)+.55*grain(xy*.085);
  paint*=1.+.095*marble+.04*fleck;
 }
 return paint;
}

vec3 sheen(vec3 normal){
 vec3 r=reflect(-eye,normal);
 float horizon=smoothstep(-.3,.55,r.y);
 float stripe=pow(max(0.,1.-abs(r.x+.28*r.z+vp.y*.013)),5.);
 vec3 sky=mix(vec3(.09,.16,.23),vec3(.60,.79,.93),horizon);
 sky*=1.-.48*night;
 // Preserve the pale window trim and colored appliance details.
 if(glass>.5&&pigment.b>pigment.r+.07)
  return sky*.5+stripe*vec3(.23,.30,.36);
 if(finish==4.&&abs(pigment.r-pigment.b)<.08&&pigment.r>.28&&pigment.r<.74){
  float brush=grain(vec2(vp.x*.04+vp.z*.04,vp.y*3.));
  return sky*.19+vec3(.29,.26,.22)*stripe+.052*brush;
 }
 if(finish==3.)return sky*(.032+.13*stripe);
 if(finish==1.)return sky*.035*stripe;
 return vec3(0.);
}
