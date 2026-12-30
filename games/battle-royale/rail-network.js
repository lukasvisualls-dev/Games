/* Deterministic rail alignment. The rendered ballast, vehicle pose and collision
 * deck use the same surveyed centreline. Bridges are supported above water. */
const RailNetwork=(()=>{
 const V=THREE.Vector3,span=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cell=(x,z)=>x+','+z;
 function planner(g){
  const indexed=treeColliderIndexes.get(g.worldColliders),extra=new Map();
  for(const c of treeColliderNonTrees.get(g.worldColliders)||[]){if(c.removed||c.supportOnly)continue;
   for(let x=Math.floor(c.minX/16);x<=Math.floor(c.maxX/16);x++)for(let z=Math.floor(c.minZ/16);z<=Math.floor(c.maxZ/16);z++){const k=cell(x,z);if(!extra.has(k))extra.set(k,[]);extra.get(k).push(c)}}
  const h=(x,z)=>Math.max(1.72,terrainHeight(x,z)+.19);
  function open(x,z,r=3.75){
   if(Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-20)return false;
   const y=h(x,z);
   for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){
    for(const list of [indexed?.get(cell(i,j)),extra.get(cell(i,j))])for(const c of list||[]){
     if(c.removed||c.supportOnly||c.glass||c.rail||c.bridgePier||c.top<y+.15||(c.bottom??-Infinity)>y+4.5)continue;
     if(circleRectOverlapXZ(x,z,r,c))return false;
    }
   }
   return true
  }
  function edge(a,b,r=3.75){const d=span(a,b),n=Math.max(1,Math.ceil(d/2.5));let last=h(a.x,a.z);
   for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=h(x,z);
    if(!open(x,z,r))return false;last=y}
   return true
  }
  // Search a narrow corridor first; widen only if a building or steep ridge
  // blocks it. Heap keeps the cost proportional to explored terrain.
  class Heap{constructor(){this.a=[]}push(v){const a=this.a;let i=a.length;a.push(v);while(i&&a[(i-1)>>1].f>v.f){a[i]=a[(i-1)>>1];i=(i-1)>>1}a[i]=v}pop(){const a=this.a,r=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].f<a[j].f)j++;if(a[j].f>=v.f)break;a[i]=a[j];i=j}a[i]=v}return r}}
  function route(a,b,step,maxNodes,radius=3.75,maxGrade=Infinity){
   const pass=(a,b)=>edge(a,b,radius)&&Math.abs(h(b.x,b.z)-h(a.x,a.z))<=span(a,b)*maxGrade+.25;
   if(pass(a,b))return [a,b];
   const distance=span(a,b),ux=(b.x-a.x)/distance,uz=(b.z-a.z)/distance,
    world=(i,j)=>({x:a.x+step*(ux*i-uz*j),z:a.z+step*(uz*i+ux*j)}),grid=new Map(),heap=new Heap();
   const target=distance/step,limit=g.training?Math.max(18,Math.ceil(distance/step)*2):Math.max(40,Math.ceil(distance/step*.55));
   const start={i:0,j:0,p:a,g:0,f:distance*1.18,from:null};grid.set('0,0',start);heap.push(start);
   let seen=0;
   while(heap.a.length&&seen++<maxNodes){
    const v=heap.pop();if(v.done||grid.get(cell(v.i,v.j))!==v)continue;v.done=true;
    if(span(v.p,b)<step*1.8&&pass(v.p,b)){
     const path=[b];for(let n=v;n;n=n.from)path.push(n.p);return path.reverse()
    }
    for(const [di,dj] of [[1,0],[1,1],[1,-1],[0,1],[0,-1],[-1,1],[-1,-1],[-1,0]]){
     const i=v.i+di,j=v.j+dj;if(i<-limit||i>target+limit||Math.abs(j)>limit)continue;
     const k=cell(i,j),p=world(i,j),d=span(v.p,p),dy=Math.abs(h(v.p.x,v.p.z)-h(p.x,p.z)),
      cost=v.g+d+dy*.75+Math.abs(j)*step*.007+(di<0?step*.25:0);
     if(grid.get(k)?.g<=cost||!pass(v.p,p))continue;
     const n={i,j,p,g:cost,f:cost+span(p,b)*1.18,from:v};grid.set(k,n);heap.push(n)
    }
   }
   return null
  }
  // Simplify checked segments, then round corners without leaving the
  // surveyed clear corridor. Stations themselves remain exact.
  function refine(path,radius=3.75){
   const out=[path[0]];let i=0;
   while(i<path.length-1){let j=Math.min(path.length-1,i+12);while(j>i+1&&!edge(path[i],path[j],radius))j--;out.push(path[j]);i=j}
   return out
  }
  return {h,edge,route,refine,open}
 }
 function build(g,stations){
  const plan=planner(g),paths=[],skipped=[],routes=new Map();let used=stations.slice();
  // Keep the longest connected station circuit that can actually be surveyed.
  for(let retry=0;retry<stations.length-2;retry++){
   paths.length=0;let failed=-1;
   for(let i=0;i<used.length;i++){
    const a=used[i],b=used[(i+1)%used.length];
    const key=a.x+','+a.z+'>'+b.x+','+b.z;if(!routes.has(key))routes.set(key,plan.route(a,b,g.training?5:30,g.training?12000:35000)||plan.route(a,b,g.training?3:18,g.training?14000:45000));const path=routes.get(key);
    if(!path){console.warn('Rail survey blocked',i,a.x,a.z,b.x,b.z);failed=(i+1)%used.length;break}paths.push(plan.refine(path))
   }
   if(failed<0)break;skipped.push(used[failed]);used.splice(failed,1)
  }
  if(paths.length!==used.length||used.length<3)return null;
  const knots=paths.flatMap(p=>p.slice(0,-1)),curved=[];
  // Circular corner fillets made with quadratic Bézier samples, each checked
  // against the exact same collision clearance as the initial survey.
  for(let i=0;i<knots.length;i++){
   const a=knots[(i+knots.length-1)%knots.length],b=knots[i],c=knots[(i+1)%knots.length],ab=span(a,b),bc=span(b,c);
   let inserted=false;
   for(const radius of [g.training?8:28,g.training?4:14,2]){
    const d=Math.min(radius,ab*.32,bc*.32),A={x:b.x+(a.x-b.x)*d/ab,z:b.z+(a.z-b.z)*d/ab},B={x:b.x+(c.x-b.x)*d/bc,z:b.z+(c.z-b.z)*d/bc},n=8,L=[A];
    for(let j=1;j<=n;j++){const t=j/n,u=1-t;L.push({x:u*u*A.x+2*u*t*b.x+t*t*B.x,z:u*u*A.z+2*u*t*b.z+t*t*B.z})}
    if(L.every((p,j)=>!j||plan.edge(L[j-1],p))){curved.push(...L);inserted=true;break}
   }
   if(!inserted)curved.push(b)
  }
  // Independently validate every fillet and connecting tangent at the
  // final sampling resolution; fall back to the original checked vertices.
  const safe=curve=>curve.every((a,i)=>{const b=curve[(i+1)%curve.length],n=Math.max(1,Math.ceil(span(a,b)/(g.training?1.5:4)));for(let k=0;k<n;k++){const u=k/n,v=(k+1)/n;if(!plan.edge({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u},{x:a.x+(b.x-a.x)*v,z:a.z+(b.z-a.z)*v}))return false}return true});
  const line=safe(curved)?curved:safe(knots)?knots:paths.flatMap(p=>p.slice(0,-1));
  const points=[],step=g.training?1.5:4;
  for(let i=0;i<line.length;i++){
   const a=line[i],b=line[(i+1)%line.length],n=Math.max(1,Math.ceil(span(a,b)/step));
   if(span(a,b)<.02)continue;
   for(let k=0;k<n;k++){let x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;points.push(new V(x,plan.h(x,z),z))}
  }
  // Railway engineering profile: raise low sections smoothly to cap the
  // grade at 12%, with supports installed by the same surveyed centerline.
  // Two circular passes propagate high points in each direction.
  const maxSlope=.12;
  for(let pass=0;pass<2;pass++){
   for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];b.y=Math.max(b.y,a.y-maxSlope*span(a,b))}
   for(let i=points.length-1;i>=0;i--){const a=points[i],b=points[(i+points.length-1)%points.length];b.y=Math.max(b.y,a.y-maxSlope*span(a,b))}
  }
  const distances=[0];let length=0;
  for(let i=0;i<points.length;i++){length+=points[i].distanceTo(points[(i+1)%points.length]);distances.push(length)}
  let blocked=0,maxGrade=0,bridge=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if(!plan.edge(a,b,2.65))blocked++;maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/Math.max(.1,span(a,b)));if(arenaMeshHeight(a.x,a.z)<1.4)bridge++}
  return {points,distances,length,stations:used,skipped,blocked,maxGrade,bridge}
 }
 function sample(r,d){d=((d%r.length)+r.length)%r.length;let lo=0,hi=r.points.length;while(hi-lo>1){const m=(lo+hi)>>1;if(r.distances[m]<=d)lo=m;else hi=m}const t=(d-r.distances[lo])/(r.distances[lo+1]-r.distances[lo]||1);return {q:r.points[lo].clone().lerp(r.points[(lo+1)%r.points.length],t),i:lo+t}}
 return {build,sample,planner}
})();
