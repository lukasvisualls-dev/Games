// Only bundled, user-supplied local files. No viewer scraping or external URLs.
const BattleAssets={template:null,scans:[],error:null};
window.BattleAssets=BattleAssets;
BattleAssets.ready=(async()=>{
 const loader=new BattleGLTF.GLTFLoader();
 try{const gltf=await loader.loadAsync('assets/jarvis-sentinel.glb');BattleAssets.template=gltf.scene;BattleAssets.template.updateMatrixWorld(true);const other=await loader.loadAsync('assets/swat-bl.glb');BattleAssets.staticTemplate=other.scene;}
 catch(e){BattleAssets.error='Não foi possível carregar o soldado. O explorador clássico continua disponível.';console.warn(BattleAssets.error,e);}
 // Scenery is deliberately loaded on demand when its map is selected.
})();
BattleAssets.prepareScenery=async()=>{
 if(BattleAssets.sceneryReady)return BattleAssets.sceneryReady;
 BattleAssets.sceneryReady=fetch('scenery-manifest.json').then(r=>{if(!r.ok)throw Error('Lista de cenários indisponível');return r.json();}).then(async manifest=>{const scans=[];for(const {id,file,decorative=false}of manifest){
  const r=await fetch('assets/'+id+'-collision.json');if(!r.ok)throw Error('Colisão do cenário indisponível');const data=await r.json();
  const gltf=await new BattleGLTF.GLTFLoader().loadAsync('assets/'+file);const root=flattenBattleScenery(gltf.scene);root.updateMatrixWorld(true);
  const scan={...data,root,id,decorative,terrainScan:['pedra','via','forest-road'].includes(id)};
  // Lowest vertex can be a stray fragment far below the usable ground. Use
  // the lower envelope of actual baked floor samples to anchor the model.
  const levels=data.floors.filter(f=>f.length).map(f=>f[0]).sort((a,b)=>a-b);
  const anchor=levels.length?levels[Math.floor((levels.length-1)*.10)]:0;
  scan.groundBase=data.base;
  scan.base=data.base-anchor;
  scan.floorAnchor=anchor;
  const scale=data.scale;root.scale.multiplyScalar(scale);root.position.set(data.x-data.center[0]*scale,scan.base-data.minY*scale,data.z-data.center[1]*scale);root.updateMatrixWorld(true);
  BattleAssets.prepareAccess(scan);
  scans.push(scan);
 }BattleAssets.foliage=[];for(const [file,span,count]of [['tree.glb',8,160],['grass-pack.glb',3,90]]){const gltf=await new BattleGLTF.GLTFLoader().loadAsync('assets/'+file),root=flattenBattleScenery(gltf.scene),box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=span/(file==='tree.glb'?size.y:Math.max(size.x,size.z));root.scale.setScalar(scale);root.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);root.updateMatrixWorld(true);BattleAssets.foliage.push({file,root,count});}return scans;}).then(scans=>{BattleAssets.scans=scans;return scans;}).catch(e=>{BattleAssets.sceneryReady=null;throw e;});
 return BattleAssets.sceneryReady;
};
// Local ground support and access planning from the same baked collision cells.
BattleAssets.prepareAccess=s=>{
 if(s.decorative)return;
 const n=s.resolution,w=s.width/n,d=s.depth/n,len=n*n,at=(i,j)=>j*n+i;
 const floor=new Float32Array(len).fill(NaN),clear=new Uint8Array(len);
 const xy=k=>({x:s.x+((k%n+.5)/n-.5)*s.width,z:s.z+((Math.floor(k/n)+.5)/n-.5)*s.depth});
 const adjacent=k=>{const i=k%n,j=Math.floor(k/n);return [i>0?k-1:-1,i<n-1?k+1:-1,j>0?k-n:-1,j<n-1?k+n:-1].filter(k=>k>=0);};
 for(let k=0;k<len;k++){
  const f=s.floors[k];if(!f.length)continue;
  const low=f[0],y=s.terrainScan?low:Math.max(...f.filter(v=>v<=low+1.8));
  floor[k]=s.base+y;
  if(!s.walls[k].some(([a,b])=>b>y+.45&&a<y+2.1)&&!f.some(v=>v>y+.6&&v<y+2.1))clear[k]=1;
 }
 // Fill only under terrain scans, never below a bridge or ship.
 if(s.id!=='bridge'&&s.id!=='wreck'){
  const grid=new Float32Array(len).fill(NaN);
  for(let k=0;k<len;k++){
   const lows=s.floors[k].length?[s.floors[k][0]+s.base]:[];
   // Cliff faces also need support, even where the bake has no horizontal floor.
   if(s.terrainScan||s.id.startsWith('complex'))for(const [lo]of s.walls[k])lows.push(s.base+lo);
   if(lows.length){const low=Math.min(...lows);if(s.terrainScan||s.id.startsWith('complex')||low<=s.groundBase+8)grid[k]=Math.max(s.groundBase-.1,low-.12);}
  }
  for(let pass=0;pass<12;pass++){const next=grid.slice();for(let k=0;k<len;k++)if(!Number.isFinite(grid[k])){const v=adjacent(k).map(i=>grid[i]).filter(Number.isFinite);if(v.length)next[k]=Math.min(...v);}grid.set(next);}
  for(let k=0;k<len;k++){
   const i=k%n,j=Math.floor(k/n),edge=Math.min(i,j,n-1-i,n-1-j);
   grid[k]=Number.isFinite(grid[k])?grid[k]:s.groundBase;
  }
  s.foundation=grid;s.foundationMargin=Math.max(12,Math.ceil((grid.reduce((a,b)=>Math.max(a,b),s.groundBase)-s.groundBase)/.38)+4);
 }
 // Flood from real exterior cells, then through walkable contiguous floor.
 const outside=new Uint8Array(len),queue=[];
 const exterior=k=>!s.walls[k].some(([a,b])=>b+s.base>s.groundBase+.4&&a+s.base<s.groundBase+2.05)&&(!Number.isFinite(floor[k])||floor[k]>s.groundBase+2.15);
 for(let k=0;k<len;k++){const i=k%n,j=Math.floor(k/n);if((i===0||j===0||i===n-1||j===n-1)&&exterior(k)){outside[k]=1;queue.push(k);}}
 for(let q=0;q<queue.length;q++)for(const k of adjacent(queue[q]))if(!outside[k]&&exterior(k)){outside[k]=1;queue.push(k);}
 const reached=new Uint8Array(len),walk=[],entries=[];
 for(let k=0;k<len;k++)if(clear[k]){
  const i=k%n,j=Math.floor(k/n),border=i===0||j===0||i===n-1||j===n-1;
  if(border||adjacent(k).some(i=>outside[i])){
   if(!s.terrainScan&&s.id!=='bridge'&&s.id!=='wreck'&&Math.abs(floor[k]-s.groundBase)>8)continue;
   reached[k]=1;walk.push(k);entries.push(k);
  }
 }
 const step=Math.min(1.5,Math.max(.6,Math.hypot(w,d)*.65));
 const directAccess=(k,dx,dz)=>{const y=floor[k];let i=k%n+dx,j=Math.floor(k/n)+dz,steps=0;while(i>=0&&i<n&&j>=0&&j<n){const q=at(i,j);if(s.walls[q].some(([a,b])=>b+s.base>y+.4&&a+s.base<y+2.05)||s.floors[q].some(v=>v+s.base>y+.6&&v+s.base<y+2.05))return false;i+=dx;j+=dz;steps++;}return steps*(dx?w:d)<=Math.max(15,Math.min(s.width,s.depth)*.3);};
 if(!entries.length)for(let k=0;k<len;k++)if(clear[k]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>directAccess(k,dx,dz))){if(s.id!=='wreck'&&Math.abs(floor[k]-s.groundBase)>8)continue;reached[k]=1;walk.push(k);entries.push(k);}
 for(let q=0;q<walk.length;q++)for(const k of adjacent(walk[q]))if(clear[k]&&!reached[k]&&Math.abs(floor[k]-floor[walk[q]])<=step){reached[k]=1;walk.push(k);}
 const spacing=Math.max(4,Math.min(15,Math.min(s.width,s.depth)/7)),sites=[];
 // Pick spatially distributed interior floors, with headroom and free adjacent cells.
 const candidates=walk.filter(k=>adjacent(k).filter(i=>clear[i]&&Math.abs(floor[i]-floor[k])<.65).length>=2);
 const max=Math.min(22,Math.max(3,Math.ceil(s.width*s.depth/1800)));
 for(const k of candidates.sort((a,b)=>((a*7919)%len)-((b*7919)%len))){
  const p=xy(k);if(sites.some(v=>Math.hypot(v.x-p.x,v.z-p.z)<spacing))continue;
  if(BattleAssets.visitCells(s,p.x,p.z,.28,i=>s.walls[i].some(([a,b])=>b+s.base>floor[k]+.45&&a+s.base<floor[k]+1.65)||s.floors[i].some(v=>v+s.base>floor[k]+.6&&v+s.base<floor[k]+1.65)))continue;
  sites.push({...p,y:floor[k],scan:s.id});if(sites.length>=max)break;
 }
 // Prioritize each connected roofed interior, not just random points around a city.
 // Use actual reachable cells, headroom and wall clearance. A sealed model is
 // not given imaginary interior loot: it must have a real accessible floor.
 const covered=new Uint8Array(len),visited=new Uint8Array(len),rooms=[];
 if(!s.terrainScan&&s.id!=='bridge'&&s.id!=='wreck'&&s.id!=='stone-wall'){
  for(const k of walk){
   const p=xy(k),y=floor[k];
   if(s.floors[k].some(v=>v+s.base>=y+2.15&&v+s.base<=y+14)&&!BattleAssets.visitCells(s,p.x,p.z,.42,i=>s.walls[i].some(([a,b])=>b+s.base>y+.45&&a+s.base<y+2.05)))covered[k]=1;
  }
  for(const seed of walk)if(covered[seed]&&!visited[seed]){
   const cells=[seed];visited[seed]=1;
   for(let q=0;q<cells.length;q++)for(const k of adjacent(cells[q]))if(covered[k]&&!visited[k]&&Math.abs(floor[k]-floor[cells[q]])<=.6){visited[k]=1;cells.push(k);}
   if(cells.length<3||rooms.length>=48)continue;
   const cx=cells.reduce((sum,k)=>sum+xy(k).x,0)/cells.length,cz=cells.reduce((sum,k)=>sum+xy(k).z,0)/cells.length;
   cells.sort((a,b)=>Math.hypot(xy(a).x-cx,xy(a).z-cz)-Math.hypot(xy(b).x-cx,xy(b).z-cz));
   const k=cells[0],p=xy(k),y=floor[k];
   const ceiling=Math.min(...s.floors[k].map(v=>v+s.base).filter(v=>v>=y+2.15));
   if(rooms.some(q=>!q.extra&&Math.hypot(q.x-p.x,q.z-p.z)<2.5))continue;
   rooms.push({...p,y,ceiling,scan:s.id,room:rooms.length,lootType:'weapon'});
   // Additional equipment in spacious rooms, on separate free floor cells.
   const extra=cells.find(i=>Math.hypot(xy(i).x-p.x,xy(i).z-p.z)>=2.5);
   if(extra!==undefined)rooms.push({...xy(extra),y:floor[extra],scan:s.id,room:rooms.at(-1).room,lootType:'heal',extra:true});
  }
 }
 s.interiorSites=rooms;
 s.lootSites=sites;s.accessCells=entries.length;s.reachableCells=walk.length;s.entryPoints=entries.map(k=>({...xy(k),y:floor[k],k}));
 // Entrance strips connect to a real clear floor cell, not a roof.
 // Only traverse empty exterior space. No cutting through existing walls.
 s.accessRamps=[];
 if(s.id!=='stone-wall'){
  for(const k of entries){
   const p=xy(k),y=floor[k];
   if(s.accessRamps.some(r=>Math.hypot(r.x-p.x,r.z-p.z)<12))continue;
   if(s.id==='bridge'&&Math.abs(p.x-s.x)/s.width<.30&&Math.abs(p.z-s.z)/s.depth<.30)continue;
   const ix=k%n,iz=Math.floor(k/n);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    let i=ix+dx,j=iz+dz,steps=0,valid=true;
    while(i>=0&&i<n&&j>=0&&j<n){const q=at(i,j);if(!outside[q]&&!directAccess(k,dx,dz)){valid=false;break;}i+=dx;j+=dz;steps++;}
    if(!valid)continue;
    const dist=Math.max(18,steps*(dx?w:d)+12,Math.abs(y-s.groundBase)*8);
    s.accessRamps.push({x:p.x,z:p.z,y,dx,dz,length:dist,half:Math.max(1.1,Math.min(4,(dx?d:w)*1.5))});break;
   }
   if(s.accessRamps.length>=8)break;
  }
 }

};
BattleAssets.foundationAt=(s,x,z)=>{
 if(!s.foundation)return -Infinity;
 const n=s.resolution,rawX=(x-s.x)/s.width*n+n/2-.5,rawZ=(z-s.z)/s.depth*n+n/2-.5,gx=Math.max(0,Math.min(n-1,rawX)),gz=Math.max(0,Math.min(n-1,rawZ));
 const outside=Math.hypot((gx-rawX)*s.width/n,(gz-rawZ)*s.depth/n);
 if(outside>Math.max(12,s.foundationMargin||0))return -Infinity;
 const i=Math.min(n-2,Math.floor(gx)),j=Math.min(n-2,Math.floor(gz)),u=gx-i,v=gz-j,f=s.foundation;
 const a=f[j*n+i],b=f[j*n+i+1],c=f[(j+1)*n+i],d=f[(j+1)*n+i+1];
 const height=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 return Math.max(s.groundBase-.1,height-outside*.38);
};
// Add a visible fine-resolution terrain patch, and use its triangles for collision.
BattleAssets.patchHeight=(s,x,z)=>{
 const p=s.groundPatch;if(!p)return -Infinity;
 let u=(x-p.left)/p.w*p.nx,v=(z-p.back)/p.d*p.nz;
 if(u<-.0002||v<-.0002||u>p.nx+.0002||v>p.nz+.0002)return -Infinity;
 u=Math.max(0,Math.min(p.nx,u));v=Math.max(0,Math.min(p.nz,v));
 const i=Math.min(p.nx-1,Math.floor(u)),j=Math.min(p.nz-1,Math.floor(v)),a=u-i,b=v-j,k=j*(p.nx+1)+i;
 const h=p.h,A=h[k],B=h[k+1],C=h[k+p.nx+1],D=h[k+p.nx+2];
 return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
};
BattleAssets.addGroundPatches=scene=>{
 for(const s of BattleAssets.scans){
  s.groundPatch=null;if(!s.foundation&&!s.accessRamps?.length)continue;
  const margin=Math.max(4,s.foundationMargin||0,...(s.accessRamps||[]).map(r=>r.length+3));
  const w=s.width+margin*2,d=s.depth+margin*2,nx=Math.min(440,Math.max(2,Math.ceil(w/1.4))),nz=Math.min(440,Math.max(2,Math.ceil(d/1.4))),left=s.x-w/2,back=s.z-d/2,h=new Float32Array((nx+1)*(nz+1));
  const vertices=[],indices=[],changed=new Uint8Array(h.length);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=left+i*w/nx,z=back+j*d/nz,k=j*(nx+1)+i,base=arenaMeshHeight(x,z);let y=Math.max(base,BattleAssets.foundationAt(s,x,z));
   for(const r of s.accessRamps||[]){
    const along=(x-r.x)*r.dx+(z-r.z)*r.dz,side=Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx);
    if(along< -1||along>r.length||side>r.half+2)continue;
    const t=Math.max(0,Math.min(1,along/r.length)),blend=Math.max(0,Math.min(1,(r.half+2-side)/2));
    y=Math.max(y,base+(r.y-.07-base)*(1-t)*blend);
   }
   h[k]=y;changed[k]=y>base+.025?1:0;vertices.push(x,y+.012,z);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;if(changed[a]||changed[b]||changed[c]||changed[d])indices.push(a,c,b,b,c,d);}
  s.groundPatch={left,back,w,d,nx,nz,h,raised:changed.reduce((a,b)=>a+b,0)};
  if(indices.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();const m=new THREE.MeshLambertMaterial({color:s.terrainScan?0x797565:0x8e8875,side:THREE.DoubleSide});const mesh=new THREE.Mesh(g,m);mesh.name='ground-support-'+s.id;scene.add(mesh);}
 }
};
BattleAssets.heightAt=(s,x,z)=>{
 const u=(x-s.x)/s.width+.5,v=(z-s.z)/s.depth+.5;if(u<0||u>1||v<0||v>1)return null;
 const value=s.heights[Math.min(s.resolution-1,Math.floor(v*s.resolution))*s.resolution+Math.min(s.resolution-1,Math.floor(u*s.resolution))];
 return value===null?null:value+s.base;
};
BattleAssets.cell=(s,x,z)=>{const u=(x-s.x)/s.width+.5,v=(z-s.z)/s.depth+.5;if(u<0||u>=1||v<0||v>=1)return -1;return Math.floor(v*s.resolution)*s.resolution+Math.floor(u*s.resolution);};
// Terrain scans contain their own ground; fill below their lowest sampled
// surface, not below roofs or the bridge deck. The same surface feeds the
// rendered terrain and physics. Decorations are deliberately non-solid.
BattleAssets.supportAt=(s,x,z)=>{
 if(!s.terrainScan&&s.id!=='bridge')return null;
 // The bridge ends include scanned terrain; preserve the open central span.
 if(s.id==='bridge'){
  const along=s.width>=s.depth?Math.abs(x-s.x)/s.width:Math.abs(z-s.z)/s.depth;
  if(along<.32)return null;
 }
 const at=BattleAssets.cell(s,x,z);
 if(at<0||!s.floors[at].length)return null;
 const n=s.resolution,w=s.width/n,d=s.depth/n,gx=(x-s.x)/w+n/2-.5,gz=(z-s.z)/d+n/2-.5,ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
 const raw=s.floors[at][0];
 let h=raw;
 if(ix>=0&&iz>=0&&ix+1<n&&iz+1<n){
  const levels=[iz*n+ix,iz*n+ix+1,(iz+1)*n+ix,(iz+1)*n+ix+1].map(i=>s.floors[i][0]);
  if(levels.every(Number.isFinite)&&Math.max(...levels)-Math.min(...levels)<=Math.hypot(w,d)*.85+.15){
   const [a,b,c,e]=levels;h=u+v<=1?a+(b-a)*u+(c-a)*v:e+(c-e)*(1-u)+(b-e)*(1-v);
  }
 }
 return Math.max(s.groundBase,s.base+h-.18);
};
// Interpolate connected terrain layers rather than treating every baked cell
// as a rectangular stair. Do not interpolate across missing cells or roofs.
// Access ramps for raised urban scan slabs. Use the bottom connected floor
// near the perimeter, not the roofs or the tallest triangle of the model.
BattleAssets.approachAt=(s,x,z)=>{
 if(s.decorative||s.terrainScan||!['city','abandoned','alley','factory','complex','complex-73','office','store','classroom'].includes(s.id))return null;
 const n=s.resolution,w=s.width/n,d=s.depth/n;
 const dx=x-s.x,dz=z-s.z,ex=Math.abs(dx)-s.width/2,ez=Math.abs(dz)-s.depth/2;
 const outside=Math.hypot(Math.max(0,ex),Math.max(0,ez));
 if(outside>32||Math.max(ex,ez)<-12)return null;
 const ix=Math.max(0,Math.min(n-1,Math.floor(dx/w+n/2))),iz=Math.max(0,Math.min(n-1,Math.floor(dz/d+n/2)));
 const levels=[];
 for(let j=Math.max(0,iz-2);j<=Math.min(n-1,iz+2);j++)for(let i=Math.max(0,ix-2);i<=Math.min(n-1,ix+2);i++){
  const f=s.floors[j*n+i];if(!f?.length)continue;
  const low=f[0]+s.base;
  if(low<s.groundBase-1||low>s.groundBase+4)continue;
  // Slab thickness (including curb) may be represented by two horizontal layers.
  const floor=Math.max(...f.filter(h=>h+s.base<=Math.min(low+1.8,s.groundBase+4)))+s.base;
  levels.push(floor);
 }
 if(!levels.length)return null;
 levels.sort((a,b)=>a-b);
 const floor=levels[Math.floor((levels.length-1)*.4)];
 const t=Math.max(0,Math.min(1,(outside-6)/26)),blend=1-t*t*(3-2*t);
 return {floor,blend};
};
BattleAssets.walkSurface=(s,x,z,curY)=>{
 const at=BattleAssets.cell(s,x,z);if(at<0)return -Infinity;
 let floor=-Infinity;for(const h of s.floors[at])if(h+s.base<=curY+.6)floor=Math.max(floor,h+s.base);
 if(!s.terrainScan||!Number.isFinite(curY))return floor;
 const n=s.resolution,w=s.width/n,d=s.depth/n,gx=(x-s.x)/w+n/2-.5,gz=(z-s.z)/d+n/2-.5,ix=Math.floor(gx),iz=Math.floor(gz),fx=gx-ix,fz=gz-iz;
 if(ix<0||iz<0||ix+1>=n||iz+1>=n)return floor;
 const maxSlope=Math.hypot(w,d)*.85+.15,ref=Number.isFinite(floor)?floor:curY;
 const levels=[iz*n+ix,iz*n+ix+1,(iz+1)*n+ix,(iz+1)*n+ix+1].map(i=>{
  let best=NaN;for(const raw of s.floors[i]){const h=raw+s.base;if(!Number.isFinite(best)||Math.abs(h-ref)<Math.abs(best-ref))best=h;}return best;
 });
 if(levels.some(h=>!Number.isFinite(h)||Math.abs(h-ref)>maxSlope+.6)||Math.max(...levels)-Math.min(...levels)>maxSlope)return floor;
 const [a,b,c,e]=levels,smooth=fx+fz<=1?a+(b-a)*fx+(c-a)*fz:e+(c-e)*(1-fx)+(b-e)*(1-fz);
 return smooth<=curY+.6?smooth:floor;
};
BattleAssets.groundAt=(x,z,curY)=>{let y=arenaGroundBase(x,z);if(activeMapId!=='serra')return y;for(const s of BattleAssets.scans){if(s.decorative)continue;y=Math.max(y,BattleAssets.walkSurface(s,x,z,curY));}return y;};
BattleAssets.visitCells=(s,x,z,r,visit)=>{
 const n=s.resolution,w=s.width/n,d=s.depth/n,left=s.x-s.width/2,back=s.z-s.depth/2;
 if(x+r<left||x-r>left+s.width||z+r<back||z-r>back+s.depth)return false;
 const minX=Math.max(0,Math.floor((x-r-left)/w)),maxX=Math.min(n-1,Math.floor((x+r-left)/w)),minZ=Math.max(0,Math.floor((z-r-back)/d)),maxZ=Math.min(n-1,Math.floor((z+r-back)/d));
 for(let iz=minZ;iz<=maxZ;iz++)for(let ix=minX;ix<=maxX;ix++){
  const nx=Math.max(left+ix*w,Math.min(x,left+(ix+1)*w)),nz=Math.max(back+iz*d,Math.min(z,back+(iz+1)*d));
  if((x-nx)**2+(z-nz)**2<=r*r+1e-8&&visit(iz*n+ix))return true;
 }return false;
};
BattleAssets.blockedAt=(x,z,y,r,h)=>{if(activeMapId!=='serra')return false;for(const s of BattleAssets.scans){if(s.decorative)continue;if(BattleAssets.visitCells(s,x,z,r,at=>s.walls[at].some(([lo,hi])=>hi+s.base>y+.45&&lo+s.base<y+h-.08)||s.floors[at].some(v=>v+s.base>y+.6&&v+s.base<y+h-.08)))return true;}return false;};
// A coarse cell may overlap a character already standing on the model.
 // Permit movement out of an existing overlap, never into a new obstruction.
BattleAssets.walkContacts=(x,z,y,r,h)=>{
 const contacts=new Map();if(activeMapId!=='serra')return contacts;
 for(const s of BattleAssets.scans){if(s.decorative)continue;
  const n=s.resolution,w=s.width/n,d=s.depth/n,left=s.x-s.width/2,back=s.z-s.depth/2;
  BattleAssets.visitCells(s,x,z,r,at=>{
   const loX=left+(at%n)*w,loZ=back+Math.floor(at/n)*d,hiX=loX+w,hiZ=loZ+d;
   const nx=Math.max(loX,Math.min(x,hiX)),nz=Math.max(loZ,Math.min(z,hiZ));
   const inside=x>=loX&&x<=hiX&&z>=loZ&&z<=hiZ;
   const depth=inside?r+Math.min(x-loX,hiX-x,z-loZ,hiZ-z):r-Math.hypot(x-nx,z-nz);
   if(depth<=1e-6)return false;
   const localFloor=s.terrainScan?BattleAssets.walkSurface(s,x,z,y):-Infinity;
   for(const [i,[lo,hi]] of s.walls[at].entries()){
    const bottom=lo+s.base,top=hi+s.base;
    if(top>y+.45&&bottom<y+h-.08)contacts.set(s.id+':'+at+':w'+i,depth);
   }
   for(const [i,v]of s.floors[at].entries()){
    const floor=v+s.base;
    // Adjacent samples of the same gentle surface are not vertical walls.
    if(s.terrainScan&&Number.isFinite(localFloor)&&Math.abs(floor-localFloor)<=Math.hypot(w,d)*.85+.15&&floor<=y+.6+Math.hypot(w,d)*.85)continue;
    if(floor>y+.6&&floor<y+h-.08)contacts.set(s.id+':'+at+':f'+i,depth);
   }
   return false;
  });
 }
 return contacts;
};
BattleAssets.canWalk=(from,to)=>{
 for(const [key,depth]of to){const prior=from.get(key);if(prior===undefined||depth>prior+1e-5)return false;}return true;
};
BattleAssets.solidAt=(x,z,y,r=.08)=>{if(activeMapId!=='serra')return false;for(const s of BattleAssets.scans){if(s.decorative)continue;if(BattleAssets.visitCells(s,x,z,r,at=>s.floors[at].some(h=>Math.abs(h+s.base-y)<r+.12)||s.walls[at].some(([lo,hi])=>lo+s.base-r<y&&hi+s.base+r>y)))return true;}return false;};
BattleAssets.ceilingAt=(x,z,feet,head,nextHead,r)=>{
 let ceiling=Infinity;if(activeMapId!=='serra')return ceiling;
 for(const s of BattleAssets.scans){if(s.decorative)continue;BattleAssets.visitCells(s,x,z,r,at=>{for(const h of s.floors[at]){const y=h+s.base;if(y>=head-.06&&y>feet+.6&&y<=nextHead+.08)ceiling=Math.min(ceiling,y);}return false;});}return ceiling;
};
function flattenBattleScenery(source){
 source.updateMatrixWorld(true);const groups=new Map(),textures=new Set();
 source.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);const material=o.material,key=material.uuid+':'+Object.keys(geometry.attributes).sort().join(',');if(!groups.has(key))groups.set(key,{material,geometries:[]});groups.get(key).geometries.push(geometry);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);});
 for(const t of textures){const image=t.image;if(!image||Math.max(image.width,image.height)<=1024)continue;const k=1024/Math.max(image.width,image.height),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(image.width*k));cv.height=Math.max(1,Math.round(image.height*k));cv.getContext('2d').drawImage(image,0,0,cv.width,cv.height);t.image=cv;t.needsUpdate=true;}
 const root=new THREE.Group();for(const {material,geometries}of groups.values()){const merged=geometries.length===1?geometries[0]:BattleGLTF.mergeBufferGeometries(geometries,false);if(!merged)throw Error('Não foi possível combinar a geometria do cenário');root.add(new THREE.Mesh(merged,material));if(geometries.length>1)geometries.forEach(g=>g.dispose());}
 source.traverse(o=>o.geometry?.dispose());return root;
}
function buildImportedCharacter(id){
 if(id==='swat-bl')return buildSegmentedSWAT();
 if(id==='classic'||!BattleAssets.template)return null;
 const group=new THREE.Group(),model=BattleGLTF.clone(BattleAssets.template);group.add(model);
 model.updateMatrixWorld(true);
 if(!BattleAssets.normalization){const box=new THREE.Box3();model.traverse(o=>{if(!o.isMesh)return;const positions=o.geometry.attributes.position;for(let i=0;i<positions.count;i++){const p=new THREE.Vector3().fromBufferAttribute(positions,i);if(o.isSkinnedMesh)o.boneTransform(i,p);box.expandByPoint(p.applyMatrix4(o.matrixWorld));}});const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());BattleAssets.normalization={scale:2.15/size.y,offset:[-center.x,-box.min.y,-center.z]};}
 const n=BattleAssets.normalization;model.scale.multiplyScalar(n.scale);model.position.fromArray(n.offset).multiplyScalar(n.scale);model.updateMatrixWorld(true);
 const mats=[],skeletons=new Map();model.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.frustumCulled=false;o.material=o.material.clone();o.material.color.multiply(new THREE.Color(BATTLE_CHARACTERS[id]?.tint||0xffffff));mats.push(o.material);if(o.isSkinnedMesh){const key=o.skeleton.bones.map(b=>b.uuid).join(',');if(skeletons.has(key))o.skeleton=skeletons.get(key);else skeletons.set(key,o.skeleton);}}});
 const bones=[];model.traverse(b=>{if(b.isBone)bones.push(b);});
 const find=n=>bones.find(b=>b.name.includes(n));
 const rig={head:find('Head1'),spine:find('Spine2'),L:{thigh:find('L_Thigh'),calf:find('L_Calf'),foot:find('L_Foot'),upper:find('L_UpperArm'),fore:find('L_Forearm'),hand:find('L_Hand')},R:{thigh:find('R_Thigh'),calf:find('R_Calf'),foot:find('R_Foot'),upper:find('R_UpperArm'),fore:find('R_Forearm'),hand:find('R_Hand')}};
 group.updateMatrixWorld(true);
 const rest=new Map(bones.map(b=>[b,{q:b.quaternion.clone(),x:new THREE.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()),y:new THREE.Vector3(0,1,0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert())}]));
 const turn=(b,axis,angle)=>{if(b)b.quaternion.copy(rest.get(b).q).multiply(new THREE.Quaternion().setFromAxisAngle(rest.get(b)[axis],angle));};
 const gunMount=new THREE.Group();group.add(gunMount);
 const orient=(bone,child,target)=>{if(!bone||!child)return;group.updateMatrixWorld(true);const origin=bone.getWorldPosition(new THREE.Vector3()),dir=child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize(),wanted=target.clone().sub(origin).normalize();const q=new THREE.Quaternion().setFromUnitVectors(dir,wanted).multiply(bone.getWorldQuaternion(new THREE.Quaternion()));bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));};
 const armIK=(a,target)=>{
  if(!a.upper||!a.fore||!a.hand)return;group.updateMatrixWorld(true);
  const s=a.upper.getWorldPosition(new THREE.Vector3()),e=a.fore.getWorldPosition(new THREE.Vector3()),w=a.hand.getWorldPosition(new THREE.Vector3());
  const l1=s.distanceTo(e),l2=e.distanceTo(w),t=group.localToWorld(target.clone()),dir=t.clone().sub(s),d=Math.max(.001,Math.min(dir.length(),l1+l2-.001));dir.normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d),bend=new THREE.Vector3(0,-1,0).addScaledVector(dir,dir.y).normalize();
  const elbow=s.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  orient(a.upper,a.fore,elbow);orient(a.fore,a.hand,t);
 };
 const dummy=()=>new THREE.Group();const motion={},baseModelY=model.position.y;
 const result={group,model,rig,bones,mats,gunMount,legL:dummy(),legR:dummy(),armL:dummy(),armR:dummy(),characterId:id,animate({moving=false,dt=0,phase='playing',pitch=0,crouch=false,swing=0,weapon=false,seated=false,steer=0,running=false,grounded=true,vy=0}={}){
  const prior=new Map(bones.map(b=>[b,b.quaternion.clone()]));for(const [b,r]of rest)b.quaternion.copy(r.q);
  if(seated){model.position.y=baseModelY;
   for(const side of ['L','R']){turn(rig[side].thigh,'x',-1.34);turn(rig[side].calf,'x',1.55);turn(rig[side].foot,'x',-.20);}
   turn(rig.spine,'x',.10);group.updateMatrixWorld(true);
   const angle=steer*.45,center=new THREE.Vector3(0,1.32,.63);
   for(const [side,sign] of [['L',1],['R',-1]])armIK(rig[side],center.clone().add(new THREE.Vector3(sign*.29*Math.cos(angle),sign*.29*Math.sin(angle),0)));
   result.animationState='seated';return;
  }
  const p=BattleMotion.pose(motion,{moving,dt,phase,pitch,crouch,swing,weapon,running,grounded,vy});
  model.position.y=baseModelY-p.drop+p.bob;
  for(const side of ['L','R']){turn(rig[side].thigh,'x',p[side].hip);turn(rig[side].calf,'x',p[side].knee);turn(rig[side].foot,'x',p[side].foot);}
  turn(rig.head,'x',p.head);turn(rig.spine,'x',p.spine);
  group.updateMatrixWorld(true);
  armIK(rig.R,new THREE.Vector3(-.32,1.35-p.drop+pitch*.3+p.strike,.57-p.strike*.2));
  if(weapon)armIK(rig.L,new THREE.Vector3(.06,1.34-p.drop+pitch*.3,.87));else turn(rig.L.upper,'x',-p.stride*.7);
  const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*20):1;for(const b of bones)b.quaternion.copy(prior.get(b).slerp(b.quaternion,alpha));
  group.updateMatrixWorld(true);if(rig.R.hand)gunMount.position.copy(group.worldToLocal(rig.R.hand.getWorldPosition(new THREE.Vector3())));else gunMount.position.set(.35,1.35,.55);
  gunMount.rotation.x=-pitch;result.animationState=p.state;
 }};
 result.animate();return result;
}

// The other supplied SWAT has no skin. Rigid segmentation is deliberately
// labelled simplified: it is not presented as an original 84-joint skeleton.
function buildSegmentedSWAT(){
 if(!BattleAssets.staticTemplate)return null;const template=BattleAssets.staticTemplate;template.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(template),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=2.15/size.y;
 const group=new THREE.Group(),parts=Object.fromEntries(['torso','head','legL','legR','calfL','calfR','armL','armR','foreL','foreR'].map(k=>[k,new THREE.Group()]));
 const pivots={torso:[0,0,0],head:[0,1.75,0],legL:[-.16,.95,0],legR:[.16,.95,0],calfL:[-.16,.47,0],calfR:[.16,.47,0],armL:[-.36,1.55,0],armR:[.36,1.55,0],foreL:[-.36,1.26,0],foreR:[.36,1.26,0]};for(const [key,p]of Object.entries(parts)){p.position.fromArray(pivots[key]);const parent=key.startsWith('calf')?'leg'+key.at(-1):key.startsWith('fore')?'arm'+key.at(-1):null;if(parent){p.position.sub(new THREE.Vector3(...pivots[parent]));parts[parent].add(p);}else group.add(p);}
 const mats=[];template.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry,a=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv,indices=g.index,buckets={};
  for(let i=0;i<(indices?.count||a.count);i+=3){const ids=[0,1,2].map(k=>indices?indices.getX(i+k):i+k),p=ids.map(i=>new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(new THREE.Vector3(center.x,bounds.min.y,center.z)).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI)),c=p.reduce((v,p)=>v.add(p),new THREE.Vector3()).multiplyScalar(1/3);
   const side=c.x<0?'L':'R',key=c.y>1.77?'head':c.y<.93?(c.y<.47?'calf':'leg')+side:Math.abs(c.x)>.37?(c.y<1.26?'fore':'arm')+side:'torso',data=buckets[key]||={p:[],n:[],uv:[]};
   for(let k=0;k<3;k++){data.p.push(...p[k].sub(new THREE.Vector3(...pivots[key])).toArray());if(normal)data.n.push(...new THREE.Vector3().fromBufferAttribute(normal,ids[k]).transformDirection(mesh.matrixWorld).applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI).toArray());if(uv)data.uv.push(uv.getX(ids[k]),uv.getY(ids[k]));}
  }
  for(const [key,data]of Object.entries(buckets)){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));if(data.n.length)geo.setAttribute('normal',new THREE.Float32BufferAttribute(data.n,3));else geo.computeVertexNormals();if(data.uv.length)geo.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));const mat=mesh.material.clone();mats.push(mat);parts[key].add(new THREE.Mesh(geo,mat));}
 });
 const gunMount=new THREE.Group();gunMount.position.set(.4,1.4,.5);group.add(gunMount);
 return BattleMotion.wrap({group,...parts,gunMount,mats,characterId:'swat-bl',animate({pitch=0}={}){parts.head.rotation.x=-pitch*.3;},seatPose(steer=0){for(const side of ['L','R']){parts['leg'+side].rotation.x=-1.3;parts['calf'+side].rotation.x=1.5;parts['arm'+side].rotation.x=-1.05;parts['fore'+side].rotation.x=-.45;parts['arm'+side].rotation.z=steer*.18;}},resetSeatPose(){for(const side of ['L','R']){parts['calf'+side].rotation.x=0;parts['fore'+side].rotation.x=0;parts['arm'+side].rotation.z=0;}}});
}
