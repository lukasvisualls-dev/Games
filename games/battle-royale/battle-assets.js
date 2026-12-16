// Bundled licensed models only. Downloads and checksums are resolved at build time.
const BattleAssets={scans:[],error:null,realism:{},normalizations:{},weaponPreviews:[],weaponPreviewCache:new Map(),playableWeapons:new Map()};
window.BattleAssets=BattleAssets;
BattleAssets.ready=(async()=>{
 const loader=new BattleGLTF.GLTFLoader();
 for(const [id,file] of [['soldier-male','soldier-rigged.glb'],['soldier-female','female-soldier-rigged.glb'],['backpack-1','hiking-backpack.glb'],["helmet-alternative","military-combat-helmet.glb"],["vest-alternative","black-tactical-vest.glb"],["backpack-2","military-tactical-backpack.glb"],["backpack-3","green-hiking-backpack.glb"]]){
  try{const gltf=await loader.loadAsync('assets/realism/'+file);gltf.scene.updateMatrixWorld(true);if(id.startsWith('soldier-')&&(!gltf.animations.some(c=>c.name==='walk')||!gltf.animations.some(c=>c.name==='run')))throw Error('Clipes ausentes');BattleAssets.realism[id]=gltf;}
  catch(e){console.warn('Modelo realista indisponível:',id,e);}
 }
 try{const r=await fetch('assets/weapon-previews/catalog.json');if(r.ok){const rows=await r.json();if(Array.isArray(rows))BattleAssets.weaponPreviews=rows.filter(a=>/^28[0-9]{3}$/.test(a.id)&&a.file===a.id+'.glb'&&a.previewOnly===true&&a.license==='CC0-1.0');}}catch(e){console.warn('Prévia alternativa indisponível',e);}
 // Scenery is deliberately loaded on demand when its map is selected.
})();
BattleAssets.createWeaponPreview=async id=>{
 const entry=BattleAssets.weaponPreviews.find(a=>a.id===id);if(!entry)throw Error('Prévia não encontrada');
 let task=BattleAssets.weaponPreviewCache.get(id);if(!task){task=new BattleGLTF.GLTFLoader().loadAsync('assets/weapon-previews/'+entry.file);BattleAssets.weaponPreviewCache.set(id,task);}
 let gltf;try{gltf=await task;}catch(e){BattleAssets.weaponPreviewCache.delete(id);throw e;}
 const group=gltf.scene.clone(true);
 group.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});
 return {group,mixer:new THREE.AnimationMixer(group),clips:gltf.animations.slice(),entry};
};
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
  // Keep the generated terrain below the actual low floors of urban models.
  // The mesh and baked collision coordinates remain on the same transform.
  scan.urban=['city','abandoned','alley','factory','complex','complex-73','office','store','classroom'].includes(id);
  if(scan.urban){
   // An urban scan often has a thick black plinth underneath the real floor.
   // Find the next widespread low horizontal layer above the underside.
   const bins=new Map(),lowest=anchor;
   for(const f of data.floors){for(const v of f){if(v<lowest+.2||v>lowest+8)continue;const key=Math.round(v*5)/5;bins.set(key,(bins.get(key)||0)+1);}}
   const candidates=[...bins].filter(([v,count])=>count>=Math.max(12,levels.length*.025)).sort((a,b)=>a[0]-b[0]);
   const walking=candidates.length?candidates[0][0]:anchor;
   scan.floorAnchor=walking;
   scan.base=data.base-walking;
   scan.urbanTerrainY=data.base-.045;
   scan.urbanFloorRaw=walking;
  }
  // Ground-like photogrammetry is not a floating platform. Build a continuous
  // low-relief field, then fit the original textured mesh to the same field.
  if(['via','pedra','forest-road','bridge'].includes(id))BattleAssets.fitTerrainPatch(scan,data,root);
  const scale=data.scale;root.scale.multiplyScalar(scale);root.position.set(data.x-data.center[0]*scale,scan.base-data.minY*scale,data.z-data.center[1]*scale);root.updateMatrixWorld(true);
  scan.rebuiltOffice=id==='office';
  scans.push(scan);
 }BattleAssets.foliage=[];for(const [file,span,count]of [['tree.glb',8,160]]){const gltf=await new BattleGLTF.GLTFLoader().loadAsync('assets/'+file),root=flattenBattleScenery(gltf.scene),box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=span/(file==='tree.glb'?size.y:Math.max(size.x,size.z));root.scale.setScalar(scale);root.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);root.updateMatrixWorld(true);BattleAssets.foliage.push({file,root,count});}return scans;}).then(scans=>{BattleAssets.scans=scans;return scans;}).catch(e=>{BattleAssets.sceneryReady=null;throw e;});
 return BattleAssets.sceneryReady;
};
// A filled grid eliminates missing scan cells and abrupt slab borders.
BattleAssets.fitTerrainPatch=(s,data,root)=>{
 const n=data.resolution,total=n*n,raw=new Float32Array(total),distance=new Int32Array(total).fill(-1),queue=new Int32Array(total);
 let read=0,write=0;
 for(let i=0;i<total;i++){const f=data.floors[i];if(f.length){raw[i]=f.at(-1);distance[i]=0;queue[write++]=i;}}
 if(!write)return;
 while(read<write){const i=queue[read++],x=i%n,z=Math.floor(i/n);
  for(const j of [x>0?i-1:-1,x<n-1?i+1:-1,z>0?i-n:-1,z<n-1?i+n:-1])if(j>=0&&distance[j]<0){distance[j]=distance[i]+1;raw[j]=raw[i];queue[write++]=j;}
 }
 const heights=Array.from(raw).sort((a,b)=>a-b),median=heights[Math.floor(heights.length/2)];
 const relief=s.id==='via'?1.1:s.id==='bridge'?2.0:4.0;
 let target=Float32Array.from(raw,v=>Math.max(-relief,Math.min(relief,(v-median)*.25)));
 // Smooth the fitted terrain before sampling. The boundary fades into flat
 // ground, rather than forming a tall vertical plinth.
 for(let pass=0;pass<4;pass++){const next=target.slice();for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++){const i=z*n+x;next[i]=(target[i]*4+target[i-1]+target[i+1]+target[i-n]+target[i+n])/8;}target=next;}
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){const edge=Math.min((x+.5)*data.width/n,(n-x-.5)*data.width/n,(z+.5)*data.depth/n,(n-z-.5)*data.depth/n);target[z*n+x]*=smooth(edge/18);}
 const sample=(field,x,z)=>{
  const u=Math.max(0,Math.min(n-1,(x/data.width+.5)*n-.5)),v=Math.max(0,Math.min(n-1,(z/data.depth+.5)*n-.5)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=Math.min(n-1,i+1),m=Math.min(n-1,j+1);
  return (field[j*n+i]*(1-a)+field[j*n+k]*a)*(1-b)+(field[m*n+i]*(1-a)+field[m*n+k]*a)*b;
 };
 s.surfacePatch=true;s.terrainScan=true;s.floorAnchor=median;s.base=data.base-median;
 s.patchTarget=(x,z)=>data.base+sample(target,x-s.x,z-s.z);
 // Store original relief once. Final fitting must happen after map selection,
 // when the actual world size, roads, settlement and scan blends are known.
 root.traverse(o=>{
  if(!o.isMesh)return;
  const p=o.geometry.attributes.position,detail=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
   const lx=(p.getX(i)-data.center[0])*data.scale,lz=(p.getZ(i)-data.center[1])*data.scale,old=(p.getY(i)-data.minY)*data.scale;
   detail[i]=Math.max(-25,Math.min(.12,(old-sample(raw,lx,lz))*.25));
  }
  o.userData.terrainDetail=detail;
 });
 s.floors=Array.from({length:total},(_,i)=>[data.base+target[i]-s.base]);
 s.heights=s.floors.map(f=>f[0]);s.walls=s.floors.map(()=>[]);

};
// Once per map layout, use the actual terrain mesh, not an approximation
// from the loading screen. Physics and rendering share the final height.
BattleAssets.alignTerrainPatches=()=>{
 for(const s of BattleAssets.scans){
  if(!s.surfacePatch||s.finalAligned)continue;
  const v=new THREE.Vector3();
  s.root.updateMatrixWorld(true);
  s.root.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,p=g.attributes.position,detail=o.userData.terrainDetail;
   const inv=o.matrixWorld.clone().invert();
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    v.y=arenaMeshHeight(v.x,v.z)+.07+(detail?.[i]??0);
    v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);
   }
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
   delete o.userData.terrainDetail;
  });
  const n=s.resolution;
  s.floors=Array.from({length:n*n},(_,i)=>{const x=s.x+((i%n+.5)/n-.5)*s.width,z=s.z+((Math.floor(i/n)+.5)/n-.5)*s.depth;return [arenaMeshHeight(x,z)+.07-s.base];});
  s.heights=s.floors.map(f=>f[0]);s.finalAligned=true;
 }
};
BattleAssets.heightAt=(s,x,z)=>{
 if(s.rebuiltOffice)return null;
 const u=(x-s.x)/s.width+.5,v=(z-s.z)/s.depth+.5;if(u<0||u>1||v<0||v>1)return null;
 const value=s.heights[Math.min(s.resolution-1,Math.floor(v*s.resolution))*s.resolution+Math.min(s.resolution-1,Math.floor(u*s.resolution))];
 return value===null?null:value+s.base;
};
BattleAssets.cell=(s,x,z)=>{const u=(x-s.x)/s.width+.5,v=(z-s.z)/s.depth+.5;if(u<0||u>=1||v<0||v>=1)return -1;return Math.floor(v*s.resolution)*s.resolution+Math.floor(u*s.resolution);};
// Terrain scans contain their own ground; fill below their lowest sampled
// surface, not below roofs or the bridge deck. The same surface feeds the
// rendered terrain and physics. Decorations are deliberately non-solid.
BattleAssets.supportAt=(s,x,z)=>{
 if(s.surfacePatch)return BattleAssets.cell(s,x,z)>=0?s.patchTarget(x,z):null;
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
 return s.surfacePatch?s.base+h-.06:Math.max(s.groundBase,s.base+h-.18);
};
// Interpolate connected terrain layers rather than treating every baked cell
// as a rectangular stair. Do not interpolate across missing cells or roofs.
// Access ramps for raised urban scan slabs. Use the bottom connected floor
// near the perimeter, not the roofs or the tallest triangle of the model.
// Extend the sampled top/abutment into the surrounding ground. This is
// evaluated while generating the shared terrain mesh, not once per frame.
BattleAssets.edgeGroundAt=(s,x,z)=>{
 if(!s.surfacePatch)return null;
 const edge=Math.max(Math.abs(x-s.x)-s.width/2,Math.abs(z-s.z)-s.depth/2),pad=2*WORLD_SIZE/400;
 if(edge>pad+45)return null;
 const t=Math.max(0,Math.min(1,(edge-pad)/45));return {floor:s.patchTarget(x,z),blend:1-t*t*(3-2*t)};
};
BattleAssets.approachAt=(s,x,z)=>{
 if(s.rebuiltOffice||s.decorative||s.terrainScan||!['city','abandoned','alley','factory','complex','complex-73','office','store','classroom'].includes(s.id))return null;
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
 if(s.rebuiltOffice)return -Infinity;
 const at=BattleAssets.cell(s,x,z);if(at<0)return -Infinity;
 if(s.surfacePatch&&s.patchTarget)return arenaMeshHeight(x,z)+.07;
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
 if(s.rebuiltOffice)return false;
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
// Modular uniform candidate using the original imported skeleton and locomotion clips.
// Original GLB remains untouched. All equipment is attached to separate animated sockets.
function buildModularUniform(group,model,rig,by,id,mats){
 const female=id==='soldier-female';
 const cloth=new THREE.MeshLambertMaterial({map:makeClothTexture(female?0x77775b:0x656c50)});
 const trousers=new THREE.MeshLambertMaterial({map:makeClothTexture(0x69684d)});
 const seam=new THREE.MeshLambertMaterial({color:0x454a36});
 const boot=new THREE.MeshLambertMaterial({color:0x7d6c51});
 const sole=new THREE.MeshLambertMaterial({color:0x30332b});
 const skin=new THREE.MeshLambertMaterial({color:female?0xc79c80:0xbe9378});
 const hair=new THREE.MeshLambertMaterial({color:female?0x594232:0x3d3027});
 const white=new THREE.MeshLambertMaterial({color:0xe8ddd1});
 const eye=new THREE.MeshLambertMaterial({color:0x51483c});
 const lip=new THREE.MeshLambertMaterial({color:0x916652});
 mats.push(cloth,trousers,seam,boot,sole,skin,hair,white,eye,lip);
 const at=b=>group.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
 const attach=(mesh,bone)=>{group.add(mesh);group.updateMatrixWorld(true);bone.attach(mesh);return mesh;};
 const ell=(bone,center,radii,mat,top=Math.PI)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14,0,Math.PI*2,0,top),mat);m.position.copy(center);m.scale.set(...radii);return attach(m,bone);};
 const box=(bone,center,dims,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...dims),mat);m.position.copy(center);return attach(m,bone);};
 const segment=(bone,a,b,ra,rb,mat,depth=1)=>{
  const delta=b.clone().sub(a),len=delta.length();
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rb,ra,len,16,3),mat);
  mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.scale.z=depth;return attach(mesh,bone);
 };
 const hips=by('Hips'),neck=by('neck'),head=rig.head;
 if(!hips||!neck||!head||!rig.spine||!rig.L.hand||!rig.R.hand)throw Error('Esqueleto incompleto para uniforme modular');
 const hp=at(hips),np=at(neck),h=at(head),sp=at(rig.spine),shoulders=[at(rig.L.upper),at(rig.R.upper)];
 const width=shoulders[0].distanceTo(shoulders[1]),tw=Math.max(.29,width*.48),height=np.y-hp.y,depth=female?.165:.185;
 const midpoint=hp.clone().lerp(np,.50);midpoint.z=(hp.z+np.z)/2;
 // Rounded fabric torso and pelvis; independent shirt, collar, pockets and belt.
 ell(rig.spine,midpoint,[tw,height*.57,depth],cloth);
 ell(hips,hp.clone().add(new THREE.Vector3(0,-.045,0)),[tw*.88,.16,depth*.9],trousers);
 box(hips,hp.clone().add(new THREE.Vector3(0,.025,0)),[tw*1.65,.055,depth*1.76],seam);
 box(hips,hp.clone().add(new THREE.Vector3(0,.025,depth*.94)),[.075,.048,.023],boot);
 box(rig.spine,midpoint.clone().add(new THREE.Vector3(0,.015,depth)),[.012,height*.78,.016],seam);
 for(const side of [-1,1]){
  box(rig.spine,midpoint.clone().add(new THREE.Vector3(side*tw*.45,height*.12,depth*.91)),[tw*.64,.13,.035],cloth);
  box(rig.spine,midpoint.clone().add(new THREE.Vector3(side*tw*.45,height*.22,depth*.99)),[tw*.66,.035,.025],seam);
 }
 segment(neck,np.clone().add(new THREE.Vector3(0,-.075,0)),h.clone().add(new THREE.Vector3(0,.03,0)),.075,.067,skin);
 ell(rig.spine,np.clone().add(new THREE.Vector3(0,-.065,0)),[.11,.075,.102],cloth);
 // Original skeleton proportions, upper/lower limbs bend with the native clips.
 for(const side of ['L','R']){
  const r=rig[side],u=at(r.upper),e=at(r.fore),w=at(r.hand),t=at(r.thigh),k=at(r.calf),f=at(r.foot);
  ell(r.upper,u,[.12,.12,.125],cloth);
  segment(r.upper,u,e,.105,.083,cloth);
  ell(r.fore,e,[.085,.085,.085],cloth);
  segment(r.fore,e,w,.083,.061,cloth);
  ell(r.hand,w.clone().add(new THREE.Vector3(0,-.035,.005)),[.071,.106,.052],skin);
  segment(r.thigh,t,k,.135,.101,trousers,.96);
  ell(r.calf,k,[.10,.10,.10],trousers);
  segment(r.calf,k,f.clone().add(new THREE.Vector3(0,.08,0)),.102,.077,trousers);
  const toe=by(side==='L'?'LeftToeBase':'RightToeBase'),tip=toe?at(toe):f.clone().add(new THREE.Vector3(0,0,.12));
  const footCenter=f.clone().lerp(tip,.55);footCenter.y=Math.max(.09,footCenter.y-.045);
  ell(r.foot,footCenter,[.103,.095,.18],boot);
  ell(r.foot,footCenter.clone().add(new THREE.Vector3(0,-.065,.015)),[.11,.035,.19],sole);
 }
 // The bare head is reconstructed because the original helmet is part of the same connected surface.
 const headCenter=h.clone().add(new THREE.Vector3(0,.11,.012));
 ell(head,headCenter,[.125,.165,.123],skin);
 ell(head,headCenter.clone().add(new THREE.Vector3(0,.045,-.025)),[.131,.132,.127],hair,Math.PI*.60);
 if(female)ell(head,headCenter.clone().add(new THREE.Vector3(0,-.02,-.12)),[.10,.12,.07],hair);
 for(const x of [-1,1]){
  ell(head,headCenter.clone().add(new THREE.Vector3(x*.125,-.012,0)),[.027,.047,.025],skin);
  ell(head,headCenter.clone().add(new THREE.Vector3(x*.045,.022,.111)),[.032,.015,.014],white);
  ell(head,headCenter.clone().add(new THREE.Vector3(x*.045,.022,.124)),[.012,.012,.009],eye);
  box(head,headCenter.clone().add(new THREE.Vector3(x*.045,.052,.112)),[.056,.010,.010],hair);
 }
 ell(head,headCenter.clone().add(new THREE.Vector3(0,-.012,.125)),[.025,.041,.031],skin);
 ell(head,headCenter.clone().add(new THREE.Vector3(0,-.065,.115)),[.043,.009,.009],lip);
 // Remove the original fused surface from rendering; retain its rig and animations.
 model.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});
 const helmetMount=new THREE.Group(),vestMount=new THREE.Group();
 helmetMount.position.copy(headCenter).add(new THREE.Vector3(0,.075,0));
 vestMount.position.copy(midpoint).add(new THREE.Vector3(0,.025,.015));
 attach(helmetMount,head);attach(vestMount,rig.spine);
 return {helmetMount,vestMount};
}
function buildImportedCharacter(id){
 const realistic=id==='soldier-male'||id==='soldier-female',asset=realistic?BattleAssets.realism[id]:null;
 if(!realistic)return null;
 if(!asset)throw Error('Modelo original não carregado: '+id);
 const group=new THREE.Group(),model=BattleGLTF.clone(asset.scene);group.add(model);
 if(realistic){model.updateMatrixWorld(true);const toe=model.getObjectByName('LeftToeBase'),foot=model.getObjectByName('LeftFoot');if(toe&&foot&&toe.getWorldPosition(new THREE.Vector3()).z<foot.getWorldPosition(new THREE.Vector3()).z)model.rotateY(Math.PI);}
 model.updateMatrixWorld(true);
 const normKey=id;
 if(!BattleAssets.normalizations[normKey]){const box=new THREE.Box3();model.traverse(o=>{if(!o.isMesh)return;const positions=o.geometry.attributes.position;for(let i=0;i<positions.count;i++){const p=new THREE.Vector3().fromBufferAttribute(positions,i);if(o.isSkinnedMesh)o.boneTransform(i,p);box.expandByPoint(p.applyMatrix4(o.matrixWorld));}});const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());BattleAssets.normalizations[normKey]={scale:2.15/size.y,offset:[-center.x,-box.min.y,-center.z]};}
 const n=BattleAssets.normalizations[normKey];model.scale.multiplyScalar(n.scale);model.position.fromArray(n.offset).multiplyScalar(n.scale);model.updateMatrixWorld(true);
 const mats=[],skeletons=new Map();model.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.frustumCulled=false;o.material=o.material.clone();o.material.color.multiply(new THREE.Color(BATTLE_CHARACTERS[id]?.tint||0xffffff));mats.push(o.material);if(o.isSkinnedMesh){const key=o.skeleton.bones.map(b=>b.uuid).join(',');if(skeletons.has(key))o.skeleton=skeletons.get(key);else skeletons.set(key,o.skeleton);}}});
 const bones=[];model.traverse(b=>{if(b.isBone)bones.push(b);});
 const by=n=>bones.find(b=>b.name===n),side=n=>({thigh:by(n+'UpLeg'),calf:by(n+'Leg'),foot:by(n+'Foot'),upper:by(n+'Arm'),fore:by(n+'ForeArm'),hand:by(n+'Hand')});
 const rig={head:by('Head'),spine:by('Spine02')||by('Spine'),L:side('Left'),R:side('Right')};
 group.updateMatrixWorld(true);
 const rest=new Map(bones.map(b=>[b,{q:b.quaternion.clone(),x:new THREE.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()),y:new THREE.Vector3(0,1,0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert())}]));
 const turn=(b,axis,angle)=>{if(b)b.quaternion.copy(rest.get(b).q).multiply(new THREE.Quaternion().setFromAxisAngle(rest.get(b)[axis],angle));};
 const {helmetMount,vestMount}=buildModularUniform(group,model,rig,by,id,mats);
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
 const packMount=realistic?new THREE.Group():null;if(packMount)group.add(packMount);
 const mixer=realistic?new THREE.AnimationMixer(model):null;let nativeAction=null,nativeName='';const actions={};
 if(realistic)for(const clip of asset.animations){if(!['walk','run'].includes(clip.name))continue;const tracks=clip.tracks.filter(t=>/^(Hips|Spine\d*|Left(UpLeg|Leg|Foot|ToeBase)|Right(UpLeg|Leg|Foot|ToeBase))\.quaternion$/.test(t.name));if(!tracks.length)throw Error('Clipes incompatíveis: '+clip.name);actions[clip.name]=mixer.clipAction(new THREE.AnimationClip(clip.name,clip.duration,tracks));}
 function packSocket(){if(!packMount)return;group.updateMatrixWorld(true);packMount.position.copy(group.worldToLocal(rig.spine.getWorldPosition(new THREE.Vector3())));packMount.position.y+=.08;packMount.position.z-=.19;}
 function stopNative(){if(nativeAction){nativeAction.stop();nativeAction=null;nativeName='';}}
 const result={group,model,rig,bones,mats,gunMount,packMount,helmetMount,vestMount,bakedArmor:false,nativeClips:Object.keys(actions),legL:dummy(),legR:dummy(),armL:dummy(),armR:dummy(),characterId:id,animate({moving=false,dt=0,phase='playing',pitch=0,crouch=false,swing=0,weapon=false,seated=false,steer=0,running=false,grounded=true,vy=0,emote=null}={}){
  const prior=new Map(bones.map(b=>[b,b.quaternion.clone()]));const useNative=realistic&&moving&&grounded&&!crouch&&!seated&&phase==='playing';if(!useNative)stopNative();for(const [b,r]of rest)b.quaternion.copy(r.q);
  if(seated){model.position.y=baseModelY;
   for(const side of ['L','R']){turn(rig[side].thigh,'x',-1.34);turn(rig[side].calf,'x',1.55);turn(rig[side].foot,'x',-.20);}
   turn(rig.spine,'x',.10);group.updateMatrixWorld(true);
   const angle=steer*.45,center=new THREE.Vector3(0,1.32,.63);
   for(const [side,sign] of [['L',1],['R',-1]])armIK(rig[side],center.clone().add(new THREE.Vector3(sign*.29*Math.cos(angle),sign*.29*Math.sin(angle),0)));
   packSocket();result.animationState='seated';return;
  }
  const p=BattleMotion.pose(motion,{moving,dt,phase,pitch,crouch,swing,weapon,running,grounded,vy});
  model.position.y=baseModelY-p.drop+p.bob;
  for(const side of ['L','R']){turn(rig[side].thigh,'x',p[side].hip);turn(rig[side].calf,'x',p[side].knee);turn(rig[side].foot,'x',p[side].foot);}
  turn(rig.head,'x',p.head);turn(rig.spine,'x',p.spine);
  if(useNative){const name=running?'run':'walk';if(nativeName!==name){stopNative();nativeName=name;nativeAction=actions[name];nativeAction.reset().play();}mixer.update(Math.max(0,Math.min(.1,dt)));}
  group.updateMatrixWorld(true);
  const gesture=['wave','hands','dance'].includes(emote);
  if(gesture){const t=motion.t||0;if(emote==='hands'){armIK(rig.R,new THREE.Vector3(-.62,1.94,.24));armIK(rig.L,new THREE.Vector3(.62,1.94,.24));}else if(emote==='wave'){armIK(rig.R,new THREE.Vector3(-.62+Math.sin(t*1.8)*.16,1.93,.25));armIK(rig.L,new THREE.Vector3(.35,1.08,.12));}else{armIK(rig.R,new THREE.Vector3(-.65,1.48+Math.sin(t)*.27,.32));armIK(rig.L,new THREE.Vector3(.65,1.48-Math.sin(t)*.27,.32));}}
  else{armIK(rig.R,new THREE.Vector3(-.32,1.35-p.drop+pitch*.3+p.strike,.57-p.strike*.2));if(weapon)armIK(rig.L,new THREE.Vector3(.06,1.34-p.drop+pitch*.3,.87));else turn(rig.L.upper,'x',-p.stride*.7);}
  const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*20):1;for(const b of bones)b.quaternion.copy(prior.get(b).slerp(b.quaternion,alpha));
  group.updateMatrixWorld(true);if(rig.R.hand)gunMount.position.copy(group.worldToLocal(rig.R.hand.getWorldPosition(new THREE.Vector3())));else gunMount.position.set(.35,1.35,.55);
  gunMount.rotation.x=-pitch;packSocket();result.animationState=gesture?emote:p.state;
 }};
 result.animate();return result;
}

