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
  // Via Romana is a terrain patch, not a walled building. Use the upper
  // walkable surface rather than the underside of the photogrammetry slab.
  if(id==='via'){
   const tops=data.floors.filter(f=>f.length).map(f=>f.at(-1)).sort((a,b)=>a-b);
   if(tops.length){
    scan.floorAnchor=tops[Math.floor(tops.length*.5)];
    scan.base=data.base-scan.floorAnchor;
    scan.surfacePatch=true;
    scan.floors=data.floors.map(f=>f.length?[f.at(-1)]:[]);
    scan.walls=data.walls.map(()=>[]);
    // Flattened geometries are non-indexed; remove only the steep outer skirt,
    // leaving all original textured upper triangles intact.
    root.traverse(o=>{
     if(!o.isMesh)return;
     const g=o.geometry,p=g.attributes.position,keep=[],v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
     for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
      v.copy(a).add(b).add(c).multiplyScalar(1/3);
      n.crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();
      const edge=Math.max(Math.abs(v.x-data.center[0])*data.scale/(data.width/2),Math.abs(v.z-data.center[1])*data.scale/(data.depth/2));
      if(edge>.88&&Math.abs(n.y)<.55)continue;
      keep.push(i,i+1,i+2);
     }
     const next=new THREE.BufferGeometry();
     for(const [name,attr]of Object.entries(g.attributes)){
      const arr=new attr.array.constructor(keep.length*attr.itemSize);
      for(let i=0;i<keep.length;i++)for(let k=0;k<attr.itemSize;k++)arr[i*attr.itemSize+k]=attr.array[keep[i]*attr.itemSize+k];
      next.setAttribute(name,new THREE.BufferAttribute(arr,attr.itemSize,attr.normalized));
     }
     next.computeBoundingBox();next.computeBoundingSphere();o.geometry=next;g.dispose();
    });
   }
  }
  const scale=data.scale;root.scale.multiplyScalar(scale);root.position.set(data.x-data.center[0]*scale,scan.base-data.minY*scale,data.z-data.center[1]*scale);root.updateMatrixWorld(true);
  scans.push(scan);
 }BattleAssets.foliage=[];for(const [file,span,count]of [['tree.glb',8,160],['grass-pack.glb',3,90]]){const gltf=await new BattleGLTF.GLTFLoader().loadAsync('assets/'+file),root=flattenBattleScenery(gltf.scene),box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=span/(file==='tree.glb'?size.y:Math.max(size.x,size.z));root.scale.setScalar(scale);root.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);root.updateMatrixWorld(true);BattleAssets.foliage.push({file,root,count});}return scans;}).then(scans=>{BattleAssets.scans=scans;return scans;}).catch(e=>{BattleAssets.sceneryReady=null;throw e;});
 return BattleAssets.sceneryReady;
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
 return s.surfacePatch?s.base+h-.06:Math.max(s.groundBase,s.base+h-.18);
};
// Interpolate connected terrain layers rather than treating every baked cell
// as a rectangular stair. Do not interpolate across missing cells or roofs.
// Access ramps for raised urban scan slabs. Use the bottom connected floor
// near the perimeter, not the roofs or the tallest triangle of the model.
// Extend the sampled top/abutment into the surrounding ground. This is
// evaluated while generating the shared terrain mesh, not once per frame.
BattleAssets.edgeGroundAt=(s,x,z)=>{
 if(!s.surfacePatch&&s.id!=='bridge')return null;
 const dx=x-s.x,dz=z-s.z,ex=Math.abs(dx)-s.width/2,ez=Math.abs(dz)-s.depth/2;
 const outside=Math.hypot(Math.max(0,ex),Math.max(0,ez));
 if(outside>45)return null;
 if(s.id==='bridge'&&(s.width>=s.depth?Math.abs(dx)/s.width:Math.abs(dz)/s.depth)<.32)return null;
 const n=s.resolution,ix=Math.max(0,Math.min(n-1,Math.floor((dx/s.width+.5)*n))),iz=Math.max(0,Math.min(n-1,Math.floor((dz/s.depth+.5)*n)));
 let best=null;
 for(let radius=0;radius<=9&&!best;radius+=3){
  const values=[];
  for(let j=Math.max(0,iz-radius);j<=Math.min(n-1,iz+radius);j++)for(let i=Math.max(0,ix-radius);i<=Math.min(n-1,ix+radius);i++){
   const f=s.floors[j*n+i];if(f.length)values.push(f.at(-1));
  }
  if(values.length){values.sort((a,b)=>a-b);best={y:s.base+values[Math.floor((values.length-1)*.5)]-.08};}
 }
 if(!best)return null;
 const t=Math.max(0,Math.min(1,outside/45));return {floor:best.y,blend:1-t*t*(3-2*t)};
};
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
