// Build-only implementation of the modeling operations used by the pilot's hard accessories.
// CSG uses millimetres, Z up. Transform to the author's metre Y-up convention at stamp time.
import init from 'manifold-3d';
import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
const mod=await init();mod.setup();
const {Manifold:M,CrossSection:C}=mod;
let n=16;
export function detail(k,f){const prev=n;n=k||16;if(f)try{return f()}finally{n=prev}}
export function units(u){if(u!=='m')throw Error(u)}
export function remove(p){p.solid?.delete();p.geom?.dispose()}
export class Profile{constructor(c){this.c=c}}
export class Path{constructor(pts,closed=false){this.pts=pts;this.closed=closed}}
class Part{
 constructor(name,solid,geom){Object.assign(this,{name,solid,geom,angle:38})}
 get mesh(){
 let g=this.geom;
 if(!g){const {triVerts:i,vertProperties:v}=this.solid.getMesh();
 if(!i.length)throw Error('empty '+this.name);
 g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(Array.from(i));g.scale(.001,.001,.001);g=toCreasedNormals(g,this.angle*Math.PI/180)}
 return new T.Mesh(g.rotateX(-Math.PI/2))
 }}
export function poly(p,r=0){
 let c=new C([p.map(v=>[v.x*1000,v.y*1000])],'EvenOdd');
 if(r){const b=c.offset(-r*1000,'Round',2,n);if(!b.isEmpty())c=b.offset(r*1000,'Round',2,n)}
 return new Profile(c)
}
export function rect(x,y,r){return poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector2(a*x/2,b*y/2)),r)}
export const circle=d=>new Profile(C.circle(d*500,Math.max(8,n))),ellipse=(w,h)=>new Profile(circle(w).c.scale([1,h/w]));
export const addProfiles=(a,b)=>new Profile(a.c.add(b.c)),subtractProfiles=(a,b)=>new Profile(a.c.subtract(b.c)),offset=(a,d)=>new Profile(a.c.offset(d*1000,'Round',2,n));
export const atProfile=(a,{x=0,y=0})=>new Profile(a.c.translate(x*1000,y*1000));
export function extrude(name,p,h,{both=false}={}){const z=both?-h*500:0;return Object.assign(new Part(name,p.c.extrude(h*1000).translate(0,0,z)),{profile:p.c,height:h*1000,z})}
export function at(p,{x=0,y=0,z=0,rx=0,ry=0,rz=0}){if(p.geom){const r=Math.PI/180;p.geom.rotateX(rx*r).rotateY(ry*r).rotateZ(rz*r).translate(x,y,z);return p}p.solid=p.solid.rotate([rx,ry,rz]).translate([1000*x,1000*y,1000*z]);p.z+=1000*z;return p}
export function cut(p,...parts){for(const b of parts)p.solid=p.solid.subtract(b.solid);return p}
export const intersect=(a,b)=>new Part(a.name,a.solid.intersect(b.solid));
export function box(name,x,y,z){return Object.assign(extrude(name,rect(x,y),z),{dims:[x,y,z]})}
export const cylinder=(name,d,h)=>extrude(name,circle(d),h),tube=(name,d,i,h)=>extrude(name,subtractProfiles(circle(d),circle(i)),h);
export function torus(name,d,t){return new Part(name,null,new T.TorusGeometry(d/2,t/2,8,Math.max(n,12)))}
export function revolve(name,pts){return new Part(name,poly(pts).c.revolve(24))}
export function hull(name,pts){return new Part(name,M.hull(pts.map(v=>v.toArray().map(x=>x*1000))))}
export function shade(p,d){p.angle=d;return p}
export function soften(p,d,a){p.angle=Math.max(36,a);p.solid=p.solid.smoothOut(50,.1).refine(2);return p}
export function fillet(p,r){const [x,y,z]=p.dims;return Object.assign(p,extrude(p.name,rect(x,y,r),z))}
export function chamfer(p,d,side){
 if(!p.profile||!d)return p;
 const h=p.height,b=Math.min(h*.45,d*1000),z=p.z,top=side!=='bottom',bottom=side!=='top';
 const levels=[0,...(bottom?[b]:[]),...(top?[h-b]:[]),h];
 const outline=p.profile.toPolygons(), move=new Map();
 for(const pts of outline)pts.forEach(([x,y],i)=>{
  const last=pts[(i+pts.length-1)%pts.length],next=pts[(i+1)%pts.length];
  const a=new T.Vector2(x-last[0],y-last[1]).normalize(),c=new T.Vector2(next[0]-x,next[1]-y).normalize();
  const k=Math.min(b/Math.max(.6,1+a.dot(c)),b);
  move.set([x.toFixed(4),y.toFixed(4)].join(),[-(a.y+c.y)*k,(a.x+c.x)*k])
 });
 const s=p.profile.extrude(h,levels.length-2).warp(v=>{
 const i=Math.round(v[2]/h*(levels.length-1));v[2]=levels[i]+z;
 if((i===0&&bottom)||(i===levels.length-1&&top)){const d=move.get([v[0].toFixed(4),v[1].toFixed(4)].join());if(d){v[0]+=d[0];v[1]+=d[1]}}
 });
 if(!s.isEmpty())p.solid=s;return p
}
export const chamferEdges=(p,d)=>chamfer(p,d,'all');
export function spline(pts,closed=false){const curve=new T.CatmullRomCurve3(pts,closed);return closed?poly(curve.getPoints(pts.length*4).slice(0,-1)):new Path(curve.getPoints((pts.length-1)*4))}
export function wire(name,path,{diameter,closed=path.closed}){const curve=new T.CatmullRomCurve3(path.pts,closed);return new Part(name,null,new T.TubeGeometry(curve,Math.max(12,path.pts.length*2),diameter/2,Math.max(6,n),closed))}
export function sweep(name,profile,path,{scale=1}){const pts=profile.c.toPolygons()[0],r=Math.max(...pts.map(p=>Math.abs(p[0])));return wire(name,path,{diameter:r*.002})}
