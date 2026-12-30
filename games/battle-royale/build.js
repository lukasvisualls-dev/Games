// Broad phase: immutable tree bounds indexed once per world; dynamic objects stay live.
const treeColliderIndexes=new WeakMap(),treeColliderNonTrees=new WeakMap();
function registerTreeCollider(list,a){
 let grid=treeColliderIndexes.get(list);if(!grid){grid=new Map();treeColliderIndexes.set(list,grid);}
 for(let x=Math.floor(a.minX/16);x<=Math.floor(a.maxX/16);x++)for(let z=Math.floor(a.minZ/16);z<=Math.floor(a.maxZ/16);z++){const key=x+','+z;let cell=grid.get(key);if(!cell)grid.set(key,cell=[]);cell.push(a);}
}
function nearbyColliders(list,x,z,r=0){const lab=game?.lab;if(lab?.collision===false)return [];
 if(!list)return [];
 const grid=treeColliderIndexes.get(list);
 if(!grid)return list;
 // Reuse the floor grid for walls and stairs. Preserve insertion order for contacts.
 const extras=treeColliderNonTrees.get(list)||list;
 const source=frameSources309.get(list);
 const index=source&&source.length===extras.length?groundIndexFor(source):groundIndexFor(extras);
 const out=[],x0=x-r,x1=x+r,z0=z-r,z1=z+r;
 const i0=Math.floor(x0/16),i1=Math.floor(x1/16),j0=Math.floor(z0/16),j1=Math.floor(z1/16);
 const multi=i0!==i1||j0!==j1,seen=multi?new Set():null;
 const scan=bucket=>{
  if(!bucket)return;
  for(let i=0;i<bucket.length;i++){
   const a=bucket[i];
   if(a.minX<=x1&&a.maxX>=x0&&a.minZ<=z1&&a.maxZ>=z0&&
      !(lab?.homes===false&&a.labHome)&&!(lab?.cars===false&&a.vehicleId!=null)){
     if(seen){if(seen.has(a))continue;seen.add(a)}
     out.push(a);
   }
  }
 };
 // Vehicles and objects with mutable bounds are always tested at their current position.
 scan(index.live);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)scan(index.cells.get(i+','+j));
 if(out.length>1)out.sort((a,b)=>index.order.get(a)-index.order.get(b));
 seen?.clear();
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  const cell=grid.get(i+','+j);if(!cell)continue;
  for(const a of cell){
   if(a.removed||(lab?.homes===false&&a.labHome)||(lab?.cars===false&&a.vehicleId!=null))continue;
   if(seen){if(seen.has(a))continue;seen.add(a)}
   out.push(a);
  }
 }
 return out;
}
const frameSources309=new WeakMap();
function prepareWorldCollisionIndex(list){if(!treeColliderIndexes.has(list))for(const a of list)if(a.tree||a.rock||a.coastStatic)registerTreeCollider(list,a);treeColliderNonTrees.set(list,list.filter(a=>!a.tree&&!a.rock&&!a.coastStatic));}
function frameCollisionList(world){const source=treeColliderNonTrees.get(world)||world,list=source.slice();frameSources309.set(list,source);const grid=treeColliderIndexes.get(world);if(grid)treeColliderIndexes.set(list,grid);return list;}
// The ground support of a rock is its actual upper triangles, not the top
// of its bounding box. Bake once at creation; no raycaster per actor/frame.
function rockSurfaceCollider(geometry,matrix){
 const points=geometry.attributes.position,index=geometry.index,tri=[],v=new THREE.Vector3(),box=new THREE.Box3();
 const count=index?index.count:points.count;
 for(let i=0;i<count;i+=3){
  const a=[];for(let k=0;k<3;k++){v.fromBufferAttribute(points,index?index.getX(i+k):i+k).applyMatrix4(matrix);box.expandByPoint(v);a.push(v.clone());}
  const [p,q,r]=a,den=(q.z-r.z)*(p.x-r.x)+(r.x-q.x)*(p.z-r.z);
  if(Math.abs(den)>1e-8)tri.push({p,q,r,den});
 }
 return {rock:true,minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z,bottom:box.min.y,top:box.max.y,surfaceY(x,z){
  let y=-Infinity;for(const {p,q,r,den}of tri){
   const u=((q.z-r.z)*(x-r.x)+(r.x-q.x)*(z-r.z))/den,v=((r.z-p.z)*(x-r.x)+(p.x-r.x)*(z-r.z))/den,w=1-u-v;
   if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)y=Math.max(y,u*p.y+v*q.y+w*r.y);
  }return y;
 }};
}
// Narrow phase for irregular terrain. Sample the rendered surface inside the hull.
function coastContact(a,x,z,r=0){
 if(!a.surfaceY)return a.top;
 let h=-Infinity;
 const probe=(X,Z)=>{if(X>=a.minX&&X<=a.maxX&&Z>=a.minZ&&Z<=a.maxZ)h=Math.max(h,a.surfaceY(X,Z));};
 probe(x,z);
 if(r)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]])probe(x+r*u,z+r*v);
 return h;
}
// ---------- chão dinâmico: terreno + estruturas + telhados ----------
// retorna a altura do "chão" sob (x,z) considerando tudo em que dá para pisar
// prepareWorldCollisionIndex replaces the extras array on every world edit.
const groundIndexes=new WeakMap();
function groundIndexFor(extras){
 let index=groundIndexes.get(extras);
 if(index&&index.size===extras.length)return index;
 const cells=new Map(),live=[],order=new Map();
 for(const a of extras){order.set(a,order.size);
  const {minX,maxX,minZ,maxZ}=a;
  // Keep moving bodies, accessors and very large surfaces on the live path.
  if(a.vehicleId!=null||a.door||a.dynamic||a.moving||a.movable||
     !Number.isFinite(minX+maxX+minZ+maxZ)||maxX-minX>256||maxZ-minZ>256||
     ['minX','minZ','maxX','maxZ'].some(k=>Object.getOwnPropertyDescriptor(a,k)?.get)){
   live.push(a);continue;
  }
  for(let i=Math.floor(minX/16);i<=Math.floor(maxX/16);i++)
  for(let j=Math.floor(minZ/16);j<=Math.floor(maxZ/16);j++){
   const key=i+','+j;
   let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);
   bucket.push(a);
  }
 }
 index={cells,live,order,size:extras.length};groundIndexes.set(extras,index);return index;
}
function supportHeight(list,x,z,curY,g){
 if(!list)return g;
 for(let i=0;i<list.length;i++){
  const a=list[i];
  if((game.lab?.homes===false&&a.labHome)||(game.lab?.cars===false&&a.vehicleId!=null))continue;
  if(!(x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ)||a.removed||a.bridgeDeck)continue;
  const top=typeof a.surfaceY==='function'?a.surfaceY(x,z):a.top;
  if(top<=curY+.6&&top>g)g=top;
 }
 return g;
}
function groundAt(x, z, curY) {
  let g = activeMapId==='serra'?BattleAssets.groundAt(x,z,curY):activeMapId==='classic'?terrainHeight(x,z):arenaActorGround(x,z,curY);
  // The swimming capsule is supported by the waterline. Bridges and
  // player-built platforms still take precedence over buoyancy.
  if(true)g=Math.max(g,-1.12);
  if(game.lab?.collision===false)return g;
  const list=game.worldColliders;
  const grid=treeColliderIndexes.get(list);
  const extras=grid&&treeColliderNonTrees.get(list);
  if(!extras)return supportHeight(list,x,z,curY,g);
  const key=Math.floor(x/16)+','+Math.floor(z/16);
  const index=groundIndexFor(extras);
  g=supportHeight(index.live,x,z,curY,g);
  g=supportHeight(index.cells.get(key),x,z,curY,g);
  g=supportHeight(grid.get(key),x,z,curY,g);
  return g;
}

// ---------- colisão no plano XZ ----------
function circleRectOverlapXZ(x, z, r, aabb) {
  if(aabb.bridgeBox){const b=aabb.bridgeBox,dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.l))<r;}
  const nx = Math.max(aabb.minX, Math.min(x, aabb.maxX));
  const nz = Math.max(aabb.minZ, Math.min(z, aabb.maxZ));
  const dx = x - nx;
  const dz = z - nz;
  return dx * dx + dz * dz < r * r;
}

// move uma entidade resolvendo colisão eixo a eixo (permite deslizar)
function resolveMovement3D(ent, dx, dz, colliders) {if(game?.lab?.collision===false){const edge=HALF_WORLD-1;ent.pos.x=clamp(ent.pos.x+dx,-edge,edge);ent.pos.z=clamp(ent.pos.z+dz,-edge,edge);return}
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24)),sx=dx/steps,sz=dz/steps;
  const edge=HALF_WORLD-1;
  // One conservative sweep per move instead of scanning for every axis of every substep.
  const span=Math.max(Math.abs(dx),Math.abs(dz));
  const sweep=span<=10?nearbyColliders(colliders,ent.pos.x,ent.pos.z,ent.radius+span+.00001):null;
  const tryMove=(x,z)=>{
    const p=ent.pos,oldY=p.y;
    const playing=ent.phase==='playing';
    const grounded=playing&&Math.abs(oldY-groundAt(p.x,p.z,oldY))<.24&&!(ent.vy>.1);
    let nextGround=playing?groundAt(x,z,oldY):oldY;
    if(playing&&oldY<-1.12&&nextGround<=-1.12)nextGround=Math.max(oldY,Math.min(-1.12,arenaMeshHeight(x,z)+.38));
    if(ent.phase==='playing'&&nextGround>oldY+.6+1e-6)return;
    const feet=grounded?Math.max(oldY,nextGround):oldY;
    if(activeMapId==='serra'){
      const before=BattleAssets.walkContacts(p.x,p.z,oldY,ent.radius,ent.height);
      const after=BattleAssets.walkContacts(x,z,feet,ent.radius,ent.height);
      if(!BattleAssets.canWalk(before,after))return;
    }
    // Allow an already overlapping capsule to escape, never enter a new solid.
    const penetration=(px,pz,py,a)=>{
      if(a.removed||a.supportOnly||px<a.minX-ent.radius||px>a.maxX+ent.radius||pz<a.minZ-ent.radius||pz>a.maxZ+ent.radius)return 0;
      let top=a.mineRoof?coastContact(a,px,pz,ent.radius):a.rock&&a.surfaceY?a.surfaceY(Math.max(a.minX,Math.min(px,a.maxX)),Math.max(a.minZ,Math.min(pz,a.maxZ))):a.top;if(!Number.isFinite(top)){
       if(a.coastRock)top=coastContact(a,px,pz,ent.radius);
       if(a.mineRoof)return 0;
       top=a.top;
      }
      if(a.coastRock)top=coastContact(a,px,pz,ent.radius);
      if(a.removed||a.supportOnly||(a.stair&&top-py<=.61)||py>=top-.2||(Number.isFinite(a.bottom)&&py+ent.height<a.bottom))return 0;
      if(a.bridgeBox){const b=a.bridgeBox,dx=px-b.x,dz=pz-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.l;return u>0||v>0?Math.max(0,ent.radius-Math.hypot(Math.max(0,u),Math.max(0,v))):ent.radius+Math.min(-u,-v);}
      const ex=Math.max(a.minX-px,0,px-a.maxX),ez=Math.max(a.minZ-pz,0,pz-a.maxZ);
      if(a.coastRock||a.mineRoof)return Math.max(0,top-py-.2);
      if(ex||ez)return Math.max(0,ent.radius-Math.hypot(ex,ez));
      return ent.radius+Math.min(px-a.minX,a.maxX-px,pz-a.minZ,a.maxZ-pz);
    };
    for(const a of sweep||nearbyColliders(colliders,x,z,ent.radius)){
      const after=penetration(x,z,feet,a);
      if(after>0&&after>penetration(p.x,p.z,oldY,a)+1e-7)return;
    }
    p.x=x;p.z=z;
    // Step onto accessible surfaces before testing the following substep.
    // Track continuous downhill contact, but do not magnetize actors to ledges.
    if(grounded&&oldY-nextGround<=.29)p.y=nextGround;
  };
  for(let i=0;i<steps;i++){
    const x=Math.max(-edge,Math.min(edge,ent.pos.x+sx)),z=Math.max(-edge,Math.min(edge,ent.pos.z+sz));
    if(sx)tryMove(x,ent.pos.z);
    if(sz)tryMove(ent.pos.x,z);
  }
}

 
// Recover a landing capsule only if it is already overlapping solid geometry.
function recoverLandingOverlap(ent,colliders){
 const p=ent.pos,r=ent.radius,h=ent.height,edge=HALF_WORLD-1;
 const blocked=(x,z,y)=>BattleAssets.blockedAt(x,z,y,r,h)||nearbyColliders(colliders,x,z,r).some(a=>!a.removed&&!a.supportOnly&&y<a.top-.2&&(!Number.isFinite(a.bottom)||y+h>=a.bottom)&&circleRectOverlapXZ(x,z,r,a));
 if(!blocked(p.x,p.z,p.y))return false;
 const ox=p.x,oz=p.z,oy=p.y;
 for(let d=.15;d<=4.2+1e-6;d+=.15){
  for(let i=0;i<32;i++){
   const angle=i*Math.PI/16,x=ox+Math.cos(angle)*d,z=oz+Math.sin(angle)*d;
   if(Math.abs(x)>edge||Math.abs(z)>edge)continue;
   const y=groundAt(x,z,oy);
   if(Math.abs(y-oy)>.8||blocked(x,z,y))continue;
   p.x=x;p.z=z;p.y=y;return true;
  }
 }
 return false;
}


