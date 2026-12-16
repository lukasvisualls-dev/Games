// Original low-poly settlements around the provided scans. Shared instance
// batches keep trees/buildings inexpensive even with 75 independently moving bots.
function buildArenaWorld(scene){
 const colliders=[],harvestables=[],chestSpots=[],lootSpots=[],houses=[],houseParts=[],batches=new Map(),roads=[],details={grass:0,shrubs:0,pebbles:0,cars:0};
 const lambert=options=>{const material=new THREE.MeshLambertMaterial(options);material.color.convertSRGBToLinear();return material;};
 const batch=(shape,color)=>{const key=shape+':'+color;if(!batches.has(key))batches.set(key,{shape,color,items:[],mesh:null});return batches.get(key);};
 const piece=(shape,color,x,y,z,w,h,d,rotation=0)=>{const b=batch(shape,color),i=b.items.length;const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rotation),new THREE.Vector3(w,h,d));b.items.push(matrix);return {batch:b,index:i};};
 const box=(color,x,y,z,w,h,d,rotation=0)=>piece('box',color,x,y,z,w,h,d,rotation);
 const removePieces=parts=>{const zero=new THREE.Matrix4().makeScale(0,0,0);for(const p of parts)if(p.batch.mesh){p.batch.mesh.setMatrixAt(p.index,zero);p.batch.mesh.instanceMatrix.needsUpdate=true;}};
 const collider=(x,z,w,d,bottom,top)=>{const a={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom,top};colliders.push(a);return a;};
 const geo=new THREE.PlaneGeometry(WORLD_SIZE,WORLD_SIZE,400,400);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),h=arenaBaseHeight(x,z);pos.setY(i,h);
  const desert=activeMapId==='serra'&&x>0,sand=h<4,rock=h>50,c=new THREE.Color(rock?0x737369:sand||desert?0xb7a27a:0x547957);
  c.convertSRGBToLinear().multiplyScalar(.94+Math.random()*.1);colors.push(c.r,c.g,c.b);
 }
 // Repeated low-resolution ground grain keeps bare land visibly grass/soil,
 // without loading another image or allocating one texture per patch.
 const pixels=new Uint8Array(64*64*4);for(let i=0;i<64*64;i++){const grain=166+((i*73^(i>>>6)*151)%78);pixels.set([grain,grain,grain,255],i*4);}
 const groundTexture=new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat);groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(WORLD_SIZE/10,WORLD_SIZE/10);groundTexture.generateMipmaps=true;groundTexture.minFilter=THREE.LinearMipmapLinearFilter;groundTexture.magFilter=THREE.LinearFilter;groundTexture.needsUpdate=true;
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();scene.add(new THREE.Mesh(geo,lambert({vertexColors:true,map:groundTexture})));
 const water=new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE*2,WORLD_SIZE*2),lambert({color:0x347e9b}));water.rotation.x=-Math.PI/2;water.position.y=0;scene.add(water);
 // Road surface follows the same height field used by walking and driving.
 const roadMaterial=lambert({color:0x4e5355,side:THREE.DoubleSide});
 const shoulderMaterial=lambert({color:0x77766a,side:THREE.DoubleSide});
 function roadStrip(a,b,half=5,shoulders=true){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.01)return;
  const nx=-dz/len,nz=dx/len,N=Math.ceil(len/1.5),points=[],banks=[];
  // A street is supported by the ground, never by the highest roof in a scan.
  const surface=(x,z)=>arenaRoadHeight(x,z);
  const sample=(t,side)=>{const x=a.x+dx*t+nx*side,z=a.z+dz*t+nz*side;return [x,surface(x,z),z];};
  const midpoint=(a,b)=>{const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;return [x,surface(x,z),z];};
  function face(arr,a,b,c,depth=0){
   const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
   const error=Math.max(Math.abs(ab[1]-(a[1]+b[1])/2),Math.abs(bc[1]-(b[1]+c[1])/2),Math.abs(ca[1]-(c[1]+a[1])/2));
   if(error>.045&&depth<3){face(arr,a,ab,ca,depth+1);face(arr,ab,b,bc,depth+1);face(arr,ca,bc,c,depth+1);face(arr,ab,bc,ca,depth+1);}
   else arr.push(...a,...b,...c);
  }
  const tri=(arr,a,b,c,d)=>{face(arr,a,b,c);face(arr,a,c,d);};
  for(let i=0;i<N;i++){
   const p=i/N,q=(i+1)/N;
   for(let j=0;j<8;j++){const l=-half+j*half/4,h=l+half/4;tri(points,sample(p,l),sample(q,l),sample(q,h),sample(p,h));}
   if(shoulders)for(const sign of [-1,1]){
    const innerP=sample(p,sign*half),innerQ=sample(q,sign*half);
    // Fill the visual gap on dry land. Open water is a bridge, not an embankment.
    if(arenaMeshHeight(innerP[0],innerP[2])>.35&&arenaMeshHeight(innerQ[0],innerQ[2])>.35){
     for(let j=0;j<7;j++){const l=sign*(half+j),h=sign*(half+j+1);tri(banks,sample(p,l),sample(q,l),sample(q,h),sample(p,h));}
    }else if(i%10===0&&arenaMeshHeight(innerP[0],innerP[2])<.35){
     const top=arenaRoadHeight(a.x+dx*p,a.z+dz*p),bottom=arenaMeshHeight(a.x+dx*p,a.z+dz*p);
     if(sign===1&&top>bottom)box(0x858b89,a.x+dx*p,(top+bottom)/2,a.z+dz*p,1.5,top-bottom,1.5);
    }
   }
  }
  for(const [verts,mat]of [[points,roadMaterial],[banks,shoulderMaterial]])if(verts.length){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,mat));
  }
 }
 for(const {a,b}of MAP_ROADS){roadStrip(a,b);roads.push({a:{x:a.x,z:a.z},b:{x:b.x,z:b.z}});}
 function house(x,z,variant,office=null){
  const w=office?Math.max(8,office.width-.8):10+(variant%5)*.95,d=office?Math.max(8,office.depth-.8):11+(Math.floor(variant/5)%5)*.9,h=office?4.8:4.0+(variant%3)*.4,y=battleFoundationTop(x,z,w,d,arenaGroundBase),color=office?0x315b52:[0xc8b5a0,0xb38b74,0x9caeac,0xe0cda5,0x9ba6b4][variant%5],parts=[],walls=[];
  const bottom=battleFoundationBottom(x,z,w,d,y,arenaMeshHeight);
  if(y-bottom>.12)parts.push(box(0x82776a,x,(y+bottom)/2,z,w,y-bottom,d));
  const houseOwned=[];const wall=(cx,cz,ww,dd,low=0,high=h)=>{parts.push(box(color,cx,y+(low+high)/2,cz,ww,high-low,dd));walls.push(collider(cx,cz,ww,dd,y+low,y+high));};
  const windowWall=cx=>{const gap=1.8,seg=(d-gap)/2;for(const side of [-1,1])wall(cx,z+side*(gap/2+seg/2),.32,seg);wall(cx,z,.32,gap,0,.85);wall(cx,z,.32,gap,2.5,h);houseOwned.push(BattleHouseParts.add(houseParts,scene,colliders,walls,'window',cx,z,y+.85,gap,1.65,'z'));};
  windowWall(x-w/2);windowWall(x+w/2);wall(x,z-d/2,w,.32);
  const gap=office?4:2.8,segment=(w-gap)/2;wall(x-gap/2-segment/2,z+d/2,segment,.32);wall(x+gap/2+segment/2,z+d/2,segment,.32);
  parts.push(box(color,x,y+h-.55,z+d/2,gap,1.1,.32));
  walls.push(collider(x,z+d/2,gap,.32,y+h-1.1,y+h));houseOwned.push(BattleHouseParts.add(houseParts,scene,colliders,walls,'door',x,z+d/2,y,gap,h-1.1));
  // A solid, unobstructed interior floor, with low furniture at the edges.
  parts.push(box(0x8d806b,x,y-.04,z,w-.32,.14,d-.32));
  const floor=collider(x,z,w-.32,d-.32,y-.11,y+.03);floor.supportOnly=true;walls.push(floor);
  const furniture=(cx,cz,ww,dd,hh,shade)=>{parts.push(box(shade,cx,y+hh/2,cz,ww,hh,dd));walls.push(collider(cx,cz,ww,dd,y,y+hh));};
  furniture(x-w/2+1.0,z-d/2+2,1.25,2.8,.9,0x61755a);
  furniture(x+w/2-1.0,z-d/2+1.2,1.2,1.8,1.45,0x665848);
  parts.push(box(0xe9d8a0,x,y+h-.07,z,2.3,.12,.8));
  const roof=box([0x755b4c,0x505c65,0x7c6c57][variant%3],x,y+h+.16,z,w+.8,.3,d+.8);parts.push(roof);
  const roofSurface=collider(x,z,w+.8,d+.8,y+h,y+h+.32);roofSurface.supportOnly=true;walls.push(roofSurface);
  if(variant%2)parts.push(box(0x765d43,x+w*.3,y+h+.9,z-d*.2,.9,1.5,.9));
  const approach=battleDoorApproach(scene,x,z+d/2,y+.03,arenaGroundBase,colliders,walls);
  houses.push({x,z,y,width:w,depth:d,height:h,variant,source:office?.id,door:{x,z:z+d/2}});
  harvestables.push({kind:'building',aabb:{minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top:y+h},meshes:[],hp:600,material:'stone',yield:10,cx:x,cz:z,cy:y+h/2,onDestroy(){for(const part of houseOwned)BattleHouseParts.remove(part,colliders);removePieces(parts);if(approach){scene.remove(approach);approach.geometry.dispose();approach.material.dispose();}for(const a of walls){const at=colliders.indexOf(a);if(at>=0)colliders.splice(at,1);}}});
  // The doorway is open, the interior is traversable and contains actual loot.
  chestSpots.push({x,z:z-1.5});lootSpots.push({x:x+1.5,z:z+1.5});if(office){chestSpots.push({x:x-w*.22,z:z-d*.22});lootSpots.push({x:x+w*.22,z:z-d*.22});}
 }
 function sign(text,x,z){const cv=document.createElement('canvas');cv.width=512;cv.height=96;const ctx=cv.getContext('2d');ctx.fillStyle='#081b25dd';ctx.fillRect(0,0,512,96);ctx.fillStyle='#d5e9db';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.fillText(text,256,60);const t=new THREE.CanvasTexture(cv),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));s.position.set(x,terrainHeight(x,z)+12,z);s.scale.set(20,3.75,1);scene.add(s);}
 for(const [index,c]of CITIES.entries()){
  const n=c.type==='town'?25:c.type==='village'?10:4;
  for(let i=0;i<n;i++){const col=i%5,row=Math.floor(i/5);house(c.x+[-60,-34,18,44,70][col],c.z-54+row*25,i);}
  // Additional compact houses outside established blocks, only on clear dry terrain.
  for(const dx of [-62,62]){const xx=c.x+dx,zz=c.z-90;if(Math.abs(xx)>HALF_WORLD-20||Math.abs(zz)>HALF_WORLD-20||arenaGroundBase(xx,zz)<2||colliders.some(a=>xx+9>a.minX&&xx-9<a.maxX&&zz+9>a.minZ&&zz-9<a.maxZ)||MAP_ROADS.some(({a,b})=>{const vx=b.x-a.x,vz=b.z-a.z,t=clamp01(((xx-a.x)*vx+(zz-a.z)*vz)/(vx*vx+vz*vz||1));return Math.hypot(xx-a.x-t*vx,zz-a.z-t*vz)<14;})||activeMapId==='serra'&&BattleAssets.scans.some(s=>Math.abs(xx-s.x)<s.width/2+12&&Math.abs(zz-s.z)<s.depth/2+12))continue;house(xx,zz,1);}
  // Central lanes and a readable, distinct landmark at every settlement.
  for(const axis of [0,1])roadStrip({x:c.x-(axis?80:0),z:c.z-(axis?0:80)},{x:c.x+(axis?80:0),z:c.z+(axis?0:80)},4,false);
  sign(c.name,c.x,c.z);
  const x=c.x,z=c.z,y=arenaHeight(x,z);
  if(c.type==='town'){
   box(0xc2b695,x,y+8,z,5,16,5);collider(x,z,5,5,y,y+16);
   piece('cone',0x5c695f,x,y+18,z,5,4,5,Math.PI/4);
   for(const s of [-1,1]){box(0xf2e4c3,x+s*2.55,y+13,z,.1,2.3,2.3);box(0x2d3b3b,x+s*2.62,y+13.4,z,.06,.8,.13);}
   for(let i=0;i<5;i++){box(0x977858,x-18+i*8,y+1,z+76,5,2,3);box(i%2?0xc99564:0x5e8c7a,x-18+i*8,y+3,z+76,6,.25,5);}
   box(0x8b9692,x+40,y+11,z+75,6,4,6);for(const sx of [-2,2])for(const sz of [-2,2])box(0x576668,x+40+sx,y+4.8,z+75+sz,.35,9.6,.35);
  }else if(['factory','dockyard','shipyard','harbor'].includes(c.type)){
   for(let i=0;i<5;i++)box(i%2?0x6f9191:0x9a6d4e,x-20+i*9,y+1.5,z+55,7,3,3.2);
   box(0x748184,x+35,y+9,z+55,1.3,18,1.3);box(0xb6a578,x+22,y+17,z+55,28,1.3,1.3);
   if(c.type==='factory')for(let i=0;i<3;i++){piece('trunk',0x8a8274,x-15+i*15,y+10,z+77,3,20,3);collider(x-15+i*15,z+77,3,3,y,y+20);}
  }else if(c.type==='observatory'){
   piece('trunk',0xb1b5ad,x,y+4,z,12,8,12);piece('sphere',0xd4dbce,x,y+9,z,12,8,12);collider(x,z,12,12,y,y+12);
  }else if(c.type==='military'){
   box(0x777c65,x,y+2.5,z+50,15,5,10);collider(x,z+50,15,10,y,y+5);piece('cone',0x9ba594,x,y+10,z+50,12,5,12);
  }else if(c.type==='mill'){
   box(0xa68b65,x,y+5,z+55,5,10,5);box(0xc5be9c,x,y+8,z+58,1,15,.35);box(0xc5be9c,x,y+8,z+58,15,1,.35);
   for(let i=0;i<8;i++)box(i%2?0x8f965f:0xa5a267,x-30+i*7,y+.15,z+76,4,.3,25);
  }
 }
 const onRoad=(x,z)=>MAP_ROADS.some(({a,b})=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp01(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<9;});
 for(let i=0;i<10000;i++){
  const centers=[[-.65,-.4],[-.6,.5],[-.25,-.65]],c=centers[i%3],angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*HALF_WORLD*.22,cluster=i%4!==0;
  const concentrated=cluster&&i%2===0;
  const x=concentrated?c[0]*HALF_WORLD+Math.cos(angle)*r:(Math.random()-.5)*WORLD_SIZE*.94,z=concentrated?c[1]*HALF_WORLD+Math.sin(angle)*r:(Math.random()-.5)*WORLD_SIZE*.94,y=arenaHeight(x,z);
  if(y<3||isInCity(x,z)||onRoad(x,z)||isBlockedAt(x,z,2,colliders))continue;
  if(activeMapId==='serra'&&((x>80&&Math.random()>.16)||BattleAssets.scans.some(s=>Math.abs(x-s.x)<s.width/2+12&&Math.abs(z-s.z)<s.depth/2+12)))continue;
  const s=.8+Math.random()*.9,palm=activeMapId==='tropical'&&(y<10||Math.abs(x)<100),parts=[];
  parts.push(piece('trunk',0x72614a,x,y+2.8*s-.15,z,.55*s,5.6*s+.3,.55*s));
  if(palm){for(let k=0;k<3;k++)parts.push(piece('sphere',0x537954,x,y+5.8*s,z,7*s,.8*s,1.3*s,k*Math.PI/3));}
  else {parts.push(piece('cone',0x3c6652,x,y+5*s,z,4.8*s,6*s,4.8*s));parts.push(piece('cone',0x62835a,x,y+6.5*s,z,3.6*s,4*s,3.6*s));}
  const solid={minX:x-.275*s,maxX:x+.275*s,minZ:z-.275*s,maxZ:z+.275*s,bottom:y-.3,top:y+5.6*s,tree:true};colliders.push(solid);harvestables.push({kind:'tree',x,z,r:1.2,collider:solid,meshes:[],hp:150,material:'wood',yield:10,cy:y+2.5,onDestroy(){removePieces(parts);}});
 }
 for(let i=0;i<450;i++){
  const x=(Math.random()-.5)*WORLD_SIZE*.9,z=(Math.random()-.5)*WORLD_SIZE*.9,y=arenaHeight(x,z);if(y<2||isInCity(x,z)||onRoad(x,z))continue;
  const s=1+Math.random()*2,part=piece('rock',0x918a79,x,y+s*.4,z,s*2,s*1.4,s*2,Math.random()*Math.PI);
  harvestables.push({kind:'rock',x,z,r:s+1,meshes:[],hp:200,material:'stone',yield:10,cy:y+s*.4,onDestroy(){removePieces([part]);}});
 }
 // A coverage grid distributes lightweight detail across the whole land,
 // including the spaces between the imported scenes. Keep roads, entrances,
 // water and scan interiors clear; tiny dressing is not a networked obstacle.
 const step=100;
 for(let gx=-HALF_WORLD+70;gx<HALF_WORLD-60;gx+=step)for(let gz=-HALF_WORLD+70;gz<HALF_WORLD-60;gz+=step){
  for(let n=0;n<12;n++){
   const x=gx+Math.random()*80,z=gz+Math.random()*80,y=arenaHeight(x,z);
   if(y<3||isInCity(x,z)||onRoad(x,z)||isBlockedAt(x,z,2,colliders))continue;
   if(activeMapId==='serra'&&BattleAssets.scans.some(s=>Math.abs(x-s.x)<s.width/2+6&&Math.abs(z-s.z)<s.depth/2+6))continue;
   const dry=activeMapId==='serra'&&x>80,w=1.4+Math.random()*2;
   piece('grass',dry?0x82794a:0x466b36,x,y+.35,z,w,.7,w,Math.random()*Math.PI);details.grass++;
   if(n===0){piece('sphere',dry?0x7d7654:0x3f6140,x+2,y+.65,z,2.8,1.3,2.4);details.shrubs++;}
   if(n%4===0){piece('rock',dry?0x958166:0x71796b,x-2,y+.2,z,1.1,.55,1.4,Math.random()*Math.PI);details.pebbles++;}
  }
 }
  for(const b of batches.values()){
  let geometry;
  if(b.shape==='grass'){geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,0,.5,0,0,-.5,-.5,0,-.5,.5,0,.5,0],3));geometry.computeVertexNormals();}
  else geometry=b.shape==='box'?new THREE.BoxGeometry(1,1,1):b.shape==='cone'?new THREE.ConeGeometry(.5,1,6):b.shape==='trunk'?new THREE.CylinderGeometry(.45,.5,1,6):b.shape==='rock'?new THREE.DodecahedronGeometry(.5):new THREE.SphereGeometry(.5,8,5);
  const mesh=new THREE.InstancedMesh(geometry,lambert({color:b.color,side:b.shape==='grass'?THREE.DoubleSide:THREE.FrontSide}),b.items.length);b.items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere?.();mesh.frustumCulled=false;b.mesh=mesh;scene.add(mesh);
 }
 if(activeMapId==='serra'){
  for(const scan of BattleAssets.scans){if(scan.rebuiltOffice){house(scan.x,scan.z,0,scan);sign('office',scan.x,scan.z);continue;}const copy=scan.root.clone(true);copy.userData.sceneryCenter={x:scan.x,z:scan.z};copy.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;}});scene.add(copy);sign(scan.id,scan.x,scan.z);lootSpots.push({x:scan.x+scan.width/2+4,z:scan.z});}
  // All imported urban zones: choose deterministic, level, unobstructed
  // positions for street/interior loot and rooftop supplies, with a fixed cap.
  for(const city of BattleAssets.scans.filter(s=>s.urban&&!s.rebuiltOffice)){
   const n=city.resolution,spots=[],stride=Math.max(1,Math.floor(4*n/Math.max(city.width,city.depth)));
   const atFloor=(i,y)=>city.floors[i]?.some(v=>Math.abs(city.base+v-y)<=.30);
   for(let iz=2;iz<n-2;iz+=stride)for(let ix=2;ix<n-2;ix+=stride){
    const at=iz*n+ix,f=city.floors[at];if(!f.length)continue;
    const x=city.x+((ix+.5)/n-.5)*city.width,z=city.z+((iz+.5)/n-.5)*city.depth;
    const ground=arenaGroundBase(x,z);
    for(const raw of f){
     const y=city.base+raw;
     if(y<ground-.10||BattleAssets.blockedAt(x,z,y,.8,2))continue;
     if(![at-1,at+1,at-n,at+n].every(i=>atFloor(i,y)))continue;
     spots.push({x,z,y,roof:y>city.groundBase+3});
    }
   }
   const large=Math.max(city.width,city.depth)>100;
   for(const roof of [false,true]){
    const chosen=[],pool=spots.filter(p=>p.roof===roof);
    const limit=roof?(large?18:3):(large?30:9),spacing=large?11:3;
    for(let i=0;i<pool.length&&chosen.length<limit;i++){
     const p=pool[(i+Math.floor(pool.length*.37))%pool.length];
     if(chosen.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<spacing&&Math.abs(p.y-q.y)<3))continue;
     chosen.push(p);
     (chosen.length%3===1?chestSpots:lootSpots).push({x:p.x,z:p.z,y:p.y,source:city.id});
    }
   }
  }
  for(const asset of BattleAssets.foliage||[]){
   const spots=[];for(let tries=0;spots.length<asset.count&&tries<asset.count*10;tries++){const x=-80-Math.random()*HALF_WORLD*.75,z=(Math.random()-.5)*WORLD_SIZE*.8;if(terrainHeight(x,z)<3||isInCity(x,z)||onRoad(x,z)||BattleAssets.scans.some(s=>Math.abs(x-s.x)<s.width/2+8&&Math.abs(z-s.z)<s.depth/2+8))continue;spots.push({x,z,y:terrainHeight(x,z),rotation:Math.random()*Math.PI*2});}
   const refs=spots.map(()=>[]);asset.root.traverse(o=>{if(!o.isMesh)return;const mesh=new THREE.InstancedMesh(o.geometry,o.material,spots.length);mesh.userData.sharedBattleGeometry=true;mesh.userData.sharedBattleMaterial=true;mesh.frustumCulled=false;
    spots.forEach((s,i)=>{const m=new THREE.Matrix4().compose(new THREE.Vector3(s.x,s.y,s.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),s.rotation),new THREE.Vector3(1,1,1)).multiply(o.matrixWorld);mesh.setMatrixAt(i,m);refs[i].push({batch:{mesh},index:i});});scene.add(mesh);
   });
   if(asset.file==='tree.glb')spots.forEach((s,i)=>{const solid={minX:s.x-.45,maxX:s.x+.45,minZ:s.z-.45,maxZ:s.z+.45,bottom:s.y-.2,top:s.y+6,tree:true};colliders.push(solid);harvestables.push({kind:'tree',x:s.x,z:s.z,r:1.2,collider:solid,meshes:[],hp:150,material:'wood',yield:10,cy:s.y+3,onDestroy(){removePieces(refs[i]);}});});
  }
 }
 return {colliders,harvestables,chestSpots,lootSpots,houses,houseParts,roads,details};
}
