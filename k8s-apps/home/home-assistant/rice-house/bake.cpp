// Offline diffuse visibility and bounced color. The mesh remains unmodified.
// clang++ -std=c++17 -O3 bake.cpp -o bake
#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V a) const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a) const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(float a)const{return {x*a,y*a,z*a};}
 float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
 float length()const{return sqrtf(dot(*this));}
 V unit()const{return *this*(1/max(.000001f,length()));}
};
struct Vertex{V p,n,c;};
struct Tri {int first,f,w,h;bool fixed;int i,j,k;float t;};
struct Sample{V p,n; int at;float weight=0,vis=0,bounce=0;};
constexpr int W=2048,S=896;
vector<unsigned char> lightmap(W*W*2,255);
vector<float> depth(S*S),color(S*S);
vector<Vertex> mesh;
vector<Tri> tris;
struct UV {unsigned short u,v;};
int main(){
 ifstream in("model/vertices.bin",ios::binary); Vertex a;
 while(in.read((char*)&a,sizeof a)){a.p=a.p*(1/.0254f);mesh.push_back(a);}
 vector<UV> coords(mesh.size());
 int f,first,count,fixed;
 while(cin>>f>>first>>count>>fixed)for(int b=first;b<first+count;b+=3){
  int i=b,j=b+1,k=b+2;
  for(int r=0;r<3;r++){
   float d=(mesh[j].p-mesh[i].p).length();
   if(d>=(mesh[k].p-mesh[i].p).length()&&d>=(mesh[k].p-mesh[j].p).length())break;
   int q=i;i=j;j=k;k=q;
  }
  V e=mesh[j].p-mesh[i].p,v=mesh[k].p-mesh[i].p;
  float t=clamp(v.dot(e)/max(.00001f,e.dot(e)),0.f,1.f);
  tris.push_back({b,f,max(1,int(ceil(e.length()*.64f))),max(1,int(ceil((v-e*t).length()*.64f))),bool(fixed),i,j,k,t});
 }
 if(tris.size()*3!=mesh.size())return 1;
 stable_sort(tris.begin(),tris.end(),[](Tri a,Tri b){return a.h>b.h;});
 vector<Sample> samples[2];
 int x=1,y=1,row=0;
 for(auto q:tris){
  if(x+q.w+2>=W){x=1;y+=row;row=0;}
  if(y+q.h+2>=W){cerr<<"atlas full";return 2;}
  row=max(row,q.h+3);
  auto uv=[](float x,float y){return UV{(unsigned short)round((x+.5)*32),(unsigned short)round((y+.5)*32)};};
  coords[q.i]=uv(x,y);coords[q.j]=uv(x+q.w,y);coords[q.k]=uv(x+q.t*q.w,y+q.h);
  auto A=mesh[q.i],B=mesh[q.j],C=mesh[q.k];
  for(int j=-1;j<=q.h+1;j++){
   float v=clamp(float(j)/q.h,.002f,.998f);
   for(int i=-1;i<=q.w+1;i++){
    float u=clamp(float(i)/q.w-q.t*v,0.f,1-v);
    V p=A.p*(1-u-v)+B.p*u+C.p*v;
    V n=(A.n*(1-u-v)+B.n*u+C.n*v).unit();
    int at=2*((y+j)*W+x+i);
    if(q.fixed)samples[q.f].push_back({p+n*.65f,n,at});
    else lightmap[at+1]=0;
   }
  }
  x+=q.w+3;
 }
 cerr<<"atlas height "<<y+row<<"\n";
 for(int floor=0;floor<2;floor++){
  // Fibonacci sphere of orthographic depth passes, cosine-weighted per texel.
  for(int d=0;d<128;d++){
   float h=(d+.5f)/64-1,r=sqrtf(1-h*h),angle=d*2.39996323f;
   V dir={r*cosf(angle),h,r*sinf(angle)};
   V right=dir.cross({0,1,0}).unit()*1.6f,up=dir.cross(right);
   auto project=[&](V p){p=p-V{122,20,-215};return V{right.dot(p)+S/2,up.dot(p)+S/2,dir.dot(p)};};
   fill(depth.begin(),depth.end(),-999.f);
   for(auto q:tris)if(q.f==floor&&q.fixed){
    V A=project(mesh[q.i].p),B=project(mesh[q.j].p),C=project(mesh[q.k].p);
    V E=B-A,F=C-A;
    float det=E.x*F.y-E.y*F.x;
    if(fabsf(det)<.001f)continue;
    V col=mesh[q.i].c;
    float warm=clamp(.35f*col.y+.6f*col.x-.3f*col.z,0.f,1.f);
    for(int j=ceil(min({A.y,B.y,C.y}));j<=max({A.y,B.y,C.y});j++)
    for(int i=ceil(min({A.x,B.x,C.x}));i<=max({A.x,B.x,C.x});i++){
     float u=((i-A.x)*F.y-(j-A.y)*F.x)/det,v=((j-A.y)*E.x-(i-A.x)*E.y)/det;
     if(u<0||v<0||u+v>1)continue;
     int at=j*S+i;float z=A.z+u*E.z+v*F.z;
     if(z>depth[at]){depth[at]=z;color[at]=warm;}
    }
   }
   for(auto &s:samples[floor]){
    float w=s.n.dot(dir);if(w<=0)continue;
    V t=project(s.p);int i=int(t.y+.5f)*S+int(t.x+.5f);
    float dist=depth[i]-t.z;
    float block=dist>.12f?1.f/(1+dist*.012f):0.f;
    s.weight+=w;s.vis+=w*(1-block);s.bounce+=w*block*color[i];
   }
  }
  for(auto &s:samples[floor]){
   lightmap[s.at]=roundf(255*s.vis/max(.0001f,s.weight));
   lightmap[s.at+1]=roundf(255*s.bounce/max(.0001f,s.weight));
  }
 }
 ofstream("maps/uv.bin",ios::binary).write((char*)coords.data(),coords.size()*sizeof(UV));
 ofstream("maps/ao.bin",ios::binary).write((char*)lightmap.data(),2*W*W);
}
