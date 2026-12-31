/* FORTZONE 2.9 — player-supplied field assets, cover and transport.
   One cached GLB per asset. Shared geometry/materials are never disposed by pickups. */
const FieldKit=(()=>{
 const dims={frag:[.14,.19,.14],jet:[8.6,4.71,15.23],tank:[3.36,2.75,8.87],house:[8.2,6.75,8.2]};
 for(let i=1;i<=3;i++){dims['helmet-'+i]=[.31,.31,.34];dims['vest-'+i]=[.53,.56,.36];dims['backpack-'+i]=[.40+i*.035,.47+i*.055,.27+i*.035];}
 Object.assign(dims,{chair:[.53,.94,.5],table:[1.3,.77,1.3],counter:[1.5,.92,.62],door:[1.38,2.28,.1],steel:[1.38,2.28,.12],wood:[1.12,1.8,.14],window:[1.12,1.8,.14],garage:[6,2.8,3.8],barrel:[.62,.93,.62],sign:[.85,2.45,.12],bend:[.85,2.45,.12],frame:[1.1,1.45,.13],armchair:[.9,1.08,.9],cabinet:[.8,.82,.42],nightstand:[.85,.65,.42],sideboard:[1.3,.8,.47],wardrobe:[1.65,1.8,.6],sofa:[1.8,.95,.78],factorywest:[37,22,29],factorytower:[14,22,11.5],factorymain:[42,32,34],factoryeast:[36,13,35]});
 for(const k of ['tank','jet','house'])dims[k+'lod']=dims[k].slice();
 const cache=new Map(),skinCache=new Map(),keys=Object.keys(dims),shared=(o)=>{o.traverse(m=>{if(m.isMesh){m.userData.sharedBattleGeometry=true;m.userData.sharedBattleMaterial=true;m.castShadow=true;m.receiveShadow=true;}});return o;};
 let ready;
 function preload(){return ready??=(async()=>{const loader=new BattleGLTF.GLTFLoader();for(const k of keys){const gltf=await new Promise((resolve,reject)=>loader.load((k==='jet'||k==='tank'||!['house','frag'].includes(k)&&!k.includes('-')?'assets/expedition/':'assets/field-kit/')+({tank:'tiger-rig',jet:'gripen-rig',house:'house-open'}[k]||k)+'.glb',resolve,undefined,reject));const s=gltf.scene;if(k==='helmet-2')s.traverse(o=>{if(o.isMesh&&o.material?.name==='lambert8'){o.material.color.setHex(0x504a39);o.material.roughness=.85;o.material.metalness=0;}});const rot={'backpack-1':Math.PI,'backpack-2':Math.PI/2,'backpack-3':Math.PI,'vest-1':-Math.PI/2};s.rotation.y=rot[k]||0;const b=new THREE.Box3().setFromObject(s),size=b.getSize(new THREE.Vector3()),mid=b.getCenter(new THREE.Vector3()),d=new THREE.Vector3(...dims[k]);if(!k.includes('-'))mid.y=b.min.y;const wrapper=new THREE.Group(),pivot=new THREE.Group();s.position.sub(mid);pivot.scale.set(d.x/size.x,d.y/size.y,d.z/size.z);pivot.add(s);wrapper.add(pivot);if(k==='house'||k==='houselod')s.traverse(o=>{if(o.isMesh)for(const mat of [].concat(o.material))mat.side=THREE.DoubleSide;});cache.set(k,shared(wrapper));}})();}
 function model(k){return cache.get(k)?.clone(true)||null;}
 // Coast's existing sector/instance renderer can use the same supplied
 // normalized models without cloning thousands of scene nodes.
 const partsCache=new Map();
 function parts(k){if(partsCache.has(k))return partsCache.get(k);const o=cache.get(k);if(!o)return null;o.updateMatrixWorld(true);const parts=[];o.traverse(m=>{if(m.isMesh)parts.push({geometry:m.geometry,material:m.material,transform:m.matrixWorld.clone(),name:m.name});});const v={size:new THREE.Vector3(...dims[k]),parts};partsCache.set(k,v);return v;}

 function gear(kind,level,skin,center){let o=model(kind+'-'+level);if(!o)return null;
  if(skin&&skin!=='original'){const key=kind+'-'+level+'-'+skin,entry=fortzoneSkin(kind,skin);if(!skinCache.has(key)){o.traverse(m=>{if(!m.isMesh)return;const recolor=mat=>{const c=mat.clone();if(c.color&&entry.colors?.[0]!=null)c.color.lerp(new THREE.Color(entry.colors[0]),.52);return c;};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});skinCache.set(key,o);}o=skinCache.get(key).clone(true);}
  if(!center)o.position.y=dims[kind+'-'+level][1]/2;o.userData.equipmentKind=kind;o.userData.equipmentLevel=level;o.userData.equipmentSkin=skin||'original';return o;
 }
 function mounts(group,head,spine){
  group.updateMatrixWorld(true);
  const socket=(bone,x,y,z)=>{const w=bone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(x,y,z)),s=new THREE.Group(),q=bone.getWorldQuaternion(new THREE.Quaternion()).invert(),scale=bone.getWorldScale(new THREE.Vector3());s.position.copy(bone.worldToLocal(w));s.quaternion.copy(q);s.scale.set(1/scale.x,1/scale.y,1/scale.z);bone.add(s);return s;};
  return {helmetMount:socket(head,0,.14,.017),vestMount:socket(spine,0,-.065,.025),packMount:socket(spine,0,-.10,-.245),gearFit:{helmet:[1.12,1.13,1.12],vest:[.92,.94,1.02],backpack:[.88,.92,.94]}};
 }
 // Reserve each real takeoff / landing corridor for all later scenery
 // generation (including Expedition's post-vehicle factories).
 function airstripFree(g,x,z,r=0){
  return !(g.airfields||[]).some(a=>{const dx=a.endX-a.x,dz=a.endZ-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<r+a.halfWidth;});
 }
 const clear=(g,x,z,r)=>Math.abs(x)<HALF_WORLD-r-10&&Math.abs(z)<HALF_WORLD-r-10&&airstripFree(g,x,z,r)&&!nearbyColliders(g.worldColliders,x,z,r).some(c=>!c.removed&&!c.supportOnly&&circleRectOverlapXZ(x,z,r,c));
 const height=(x,z)=>terrainHeight(x,z);
 const flat=(x,z,r=5)=>{const y=height(x,z);return y>1&&[-1,1].every(a=>[-1,1].every(b=>Math.abs(height(x+a*r,z+b*r)-y)<.65));};
 function find(g,x,z,r,start=0,limit=220){for(let d=start;d<=limit;d+=8)for(let j=0;j<(d===0?1:16);j++){const a=(j+d/8)*Math.PI/8,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(clear(g,X,Z,r)&&flat(X,Z,Math.min(r,6)))return {x:X,z:Z,y:height(X,Z)};}return null;}
 function box(g,parent,x,y,z,w,h,d,mat,collide=false,support=false){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);
  if(collide)g.worldColliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y-h/2,top:y+h/2,supportOnly:support,material:'stone'});return mesh;
 }
 const concrete=new THREE.MeshStandardMaterial({color:0x8b8981,roughness:.95}),metal=new THREE.MeshStandardMaterial({color:0x5f686b,roughness:.65,metalness:.65}),floor=new THREE.MeshStandardMaterial({color:0x77716a,roughness:.94});
 // Shared materials, individual house floors/wall bounds.
 function ownMat(mesh){mesh.userData.sharedBattleMaterial=true;return mesh;}
 function addHouse(g,world,s){
  const {x,y,z}=s,o=model('house');o.position.set(x,y-.04,z);g.scene.add(o);const lod=model('houselod');lod.position.copy(o.position);lod.visible=false;g.scene.add(lod);o.lodModel=lod;
  const wall=(X,Y,Z,w,h,d)=>g.worldColliders.push({minX:X-w/2,maxX:X+w/2,minZ:Z-d/2,maxZ:Z+d/2,bottom:Y-h/2,top:Y+h/2,material:'stone'});
  // Front opening cut in source GLB (at x~1, +Z). Wall collision has same gap.
  const base=y+.12;ownMat(box(g,g.scene,x,y+.04,z,7.65,.16,7.65,floor,true,true));
  // Solid perimeter with the same apertures as the amended source GLB.
  const openings=[];
  for(const side of [-1,1])for(const axis of ['x','z']){
   const at=side*3.83,pan=(center,lo,hi,width)=>axis==='x'?wall(x+at,y+(lo+hi)/2,z+center,.23,hi-lo,width):wall(x+center,y+(lo+hi)/2,z+at,width,hi-lo,.23);
   for(const floor of [0,1]){
    const low=floor?2.83:0,high=floor?5.48:2.83,sill=floor?3.55:.70,top=floor?5.34:2.50;
    for(const c of [-2.72,-.91,.91,2.72]){
     const door=axis==='z'&&side===1&&!floor&&c===.91,w=door?1.40:1.14,X=door?1.03:c;
     if(!door){pan(X,low,sill,w);openings.push({axis,side,center:X,y:y+sill,h:top-sill,w})}
     pan(X,door?2.46:top,high,w);
    }
    const bays=[...[-2.72,-.91,.91,2.72].map(c=>({c,w:1.14}))];
    if(axis==='z'&&side===1&&!floor)bays[2]={c:1.03,w:1.40};let from=-3.94;
    for(const q of bays){const left=q.c-q.w/2;if(left>from)pan((from+left)/2,low,high,left-from);from=q.c+q.w/2}if(from<3.94)pan((from+3.94)/2,low,high,3.94-from)
   }
  }
  wall(x,y+5.55,z,8,.18,8);
  // Upstairs bedroom, with a full-height stair opening and walkable treads.
  const ox=x+2.67;ownMat(box(g,g.scene,x-1.0,y+2.77,z,5.64,.16,7.62,floor,true,true));
  ownMat(box(g,g.scene,ox,y+2.77,z-2.70,1.98,.16,2.3,floor,true,true));
  for(let j=0;j<14;j++){const yy=y+(j+1)*.203,Z=z+2.61-j*.325;ownMat(box(g,g.scene,ox,yy-.10,Z,1.78,.20,.36,floor,true,true));}
  const home={x,z,y:base,f:1,width:8,depth:8,fieldKit:true,storeys:2,openings};world.houses.push(home);
  world.lootSpots.push({x:x-.9,z:z-1.1,y:base},{x:x+1.3,z:z-1.3,y:base},{x:x-2,z:z+1.6,y:base},{x:x-.8,z:z-1.1,y:y+2.85});
  (g.fieldHouses??=[]).push(o);prepareWorldCollisionIndex(g.worldColliders);
 }
 function expand(g,world){
  const cities=CITIES.filter(c=>Math.abs(c.x)<HALF_WORLD-15&&Math.abs(c.z)<HALF_WORLD-15),names=['Vila do Vale','Vila Serrana','Residencial do Norte','Vila das Pedras','Bairro do Cedro','Vila do Mirante','Vila do Horizonte','Bairro dos Pinhais','Vila da Colina','Bairro do Sol','Vila do Rio','Bairro do Campo'];
  g.fieldDistricts=[];
  if(FZ311War.isActive(g))return;
  if(g.training)for(const x of [-62,-44])addHouse(g,world,{x,y:13,z:CAMP_NORTH+66});
  for(let i=0;i<Math.min(12,cities.length);i++){
   const c=cities[Math.floor(i*cities.length/Math.min(12,cities.length))],a=i*2.39996;const center=find(g,c.x+Math.cos(a)*(c.r+130),c.z+Math.sin(a)*(c.r+130),13,0,240);if(!center)continue;
   let n=0;for(let j=0;j<5;j++){const ang=j*Math.PI*2/5+a,s=find(g,center.x+Math.cos(ang)*22,center.z+Math.sin(ang)*22,7,0,30);if(s&&!(g.mapId==='industrial'&&s.x>216&&s.z>-265&&s.z<10)){addHouse(g,world,s);world.houses.at(-1).district=i;n++;}}
   if(n){const d={district:i,name:names[i],x:center.x,z:center.z,r:50};g.fieldDistricts.push(d);addBattleLocationLabel(g.scene,d.name,d.x,d.z);}
  }
 }
 function seedEquipment(g){
  const spots=g.world.lootSpots;let n=0;
  for(let i=0;i<spots.length;i+=9){const s=spots[i],kind=['vest','helmet','backpack'][n%3],r=((Math.imul(n+17,0x9e3779b1)>>>0)%100),level=r<12?3:r<43?2:1;let x=s.x,z=s.z;const y=Number.isFinite(s.y)?s.y:height(x,z);for(const [dx,dz] of [[.75,0],[-.75,0],[0,.75],[0,-.75]]){const X=x+dx,Z=z+dz;if(Math.abs(groundAt(X,Z,y+.25)-y)<.35&&!nearbyColliders(g.worldColliders,X,Z,.18).some(c=>!c.supportOnly&&c.top>y+.45&&(c.bottom??-Infinity)<y+.45&&circleRectOverlapXZ(X,Z,.18,c))){x=X;z=Z;break;}}spawnPickup(g,x,z,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),y);n++;}
  for(const [i,h] of g.world.houses.filter(h=>h.fieldKit).entries()){const kind=['vest','helmet','backpack'][i%3],level=Math.random()<.13?3:Math.random()<.38?2:1;spawnPickup(g,h.x+2.3,h.z+2.3,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),h.y);}
  if(g.training&&g.fieldPractice){const s=g.fieldPractice;for(let i=0;i<9;i++){const kind=['vest','helmet','backpack'][Math.floor(i/3)],level=i%3+1,x=s.x-5+(i%3)*5,z=s.z-4+Math.floor(i/3)*4;spawnPickup(g,x,z,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),groundAt(x,z,s.y+.45));}}
 }
 function makeVehicle(k,index,city){
  if(k==='helicopter'||k==='airplane'){
   const body=FZ311Assets.model(k),group=new THREE.Group(),dim=FZ311Assets.dimensions(k);if(!body||!dim)throw Error('Helicóptero não carregado');group.add(body);
   const heli=k==='helicopter';return {id:'field-'+k,index,city,name:heli?'Helicóptero de guerra':'Avião de transporte',group,model:body,wheels:[],collider:{vehicleId:index},width:heli?3.8:dim.x,height:dim.y,length:dim.z,seats:2,layout:[[0,1.85,3.4],[0,1.5,1.8]],yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null,helicopter:heli,airplane:!heli,jet:!heli,glider:!heli,heavy:heli,maxHp:heli?500:400,max:heli?32:58,accel:heli?11:10,hz:80};
  }
  const [width,height,length]=dims[k],group=new THREE.Group(),body=model(k),lodModel=model(k+'lod');group.add(body,lodModel);lodModel.visible=false;
  const jet=k==='jet',tank=k==='tank',seats=jet?1:2;
  const layout=Array.from({length:seats},(_,i)=>jet?[0,1.98,2.75]:[(i?1:-1)*.53,1.12,-.7]);
  return {id:'field-'+k,index,city,name:jet?'Jato de combate':'Tiger II',group,model:body,lodModel,wheels:[],collider:{vehicleId:index},width,height,length,seats,layout,yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null,jet,tank,glider:jet,heavy:tank,maxHp:tank?650:450,max:jet?75:18,accel:jet?15:6,hz:tank?45:90};
 }
 function spawnSpecial(g,vehicles,api){
  const {register,setPose,groundFit,footprint}=api;
  if(FZ311War.isActive(g)){
   g.spawnMilitarySlot=s=>{
    const old=s.vehicle,index=old?.index??vehicles.length,p=FZ311War.slotPose(s),v=makeVehicle(s.kind,index,s.team);
    const y=height(p.x,p.z),fit=groundFit(v,p.x,p.z,p.yaw,y,true)||{y,pitch:0,roll:0};
    if(!footprint(v,p.x,p.z,p.yaw,fit.y,g.worldColliders,fit))return null;
    v.warTeam=s.team;v.warSlot=s.id;setPose(v,p.x,p.z,p.yaw,fit);Expedition.rig(v);g.scene.add(v.group);
    if(old)vehicles[index]=v;else vehicles.push(v);
    g.worldColliders.push(v.collider);register(v);prepareWorldCollisionIndex(g.worldColliders);return v;
   };return;
  }
  function spawn(k,center,city,limit){
   const v=makeVehicle(k,vehicles.length,city),fixedWing=k==='jet'||k==='airplane',r=fixedWing?14:k==='helicopter'?10:6;let s=null,f,yaw=0;
   function candidate(loc,heading){
    if(!loc||g.mapId==='industrial'&&k!=='airplane'&&loc.x>219&&loc.z>-265&&loc.z<10||!clear(g,loc.x,loc.z,r)||!flat(loc.x,loc.z,Math.min(r,6)))return false;
    const fit=groundFit(v,loc.x,loc.z,heading,loc.y,true);
    if(!fit||!footprint(v,loc.x,loc.z,heading,fit.y,g.worldColliders,fit))return false;
    if(fixedWing){for(let d=8;d<=(g.mapId==='industrial'&&k==='airplane'&&loc.x===245?128:55);d+=8){const x=loc.x+Math.sin(heading)*d,z=loc.z+Math.cos(heading)*d,y=height(x,z);
     if(Math.abs(y-loc.y)>1.5||!airstripFree(g,x,z,v.width*.5)||!footprint(v,x,z,heading,y,g.worldColliders,{pitch:0,roll:0}))return false;}}
    s=loc;f=fit;yaw=heading;return true;
   }
   if(fixedWing&&center.yaw!=null)candidate({...center,y:height(center.x,center.z)},center.yaw);
   for(let attempt=0;attempt<25&&!s;attempt++){
    const a=attempt*2.399,loc=find(g,center.x+Math.sin(a)*attempt*18,center.z+Math.cos(a)*attempt*18,r,0,limit);
    if(!loc)continue;for(const head of fixedWing?[0,Math.PI,Math.PI/2,-Math.PI/2]:[0])if(candidate(loc,head))break;
   }
   if(!s&&k==='airplane'){
    // Deterministic map-local search as a fallback. Never materialize an
    // aircraft inside structures just to satisfy a count.
    const step=Math.max(38,HALF_WORLD/24);
    for(let z=-HALF_WORLD+35;z<HALF_WORLD-35&&!s;z+=step)for(let x=-HALF_WORLD+35;x<HALF_WORLD-35&&!s;x+=step){const loc={x,z,y:height(x,z)};for(const head of [0,Math.PI,Math.PI/2,-Math.PI/2])if(candidate(loc,head))break;}
   }
   if(!s)return null;setPose(v,s.x,s.z,yaw,f);Expedition.rig(v);g.scene.add(v.group);vehicles.push(v);g.worldColliders.push(v.collider);register(v);prepareWorldCollisionIndex(g.worldColliders);
   if(fixedWing&&!(g.mapId==='industrial'&&k==='airplane'&&s.x===245)){const apron=new THREE.Group();for(let i=0;i<11;i++){const d=6+i*5,x=s.x+Math.sin(yaw)*d,z=s.z+Math.cos(yaw)*d,y=height(x,z);if(Math.abs(y-s.y)<1.2&&clear(g,x,z,3)){const tile=ownMat(box(g,apron,x,y+.022,z,9,.025,4.9,floor,false));tile.rotation.y=yaw;}}g.scene.add(apron);addBattleLocationLabel(g.scene,k==='airplane'?'PISTA DO AVIÃO':'PISTA DO JATO',s.x,s.z,7);}
   if(fixedWing){
    const length=g.mapId==='industrial'&&k==='airplane'&&s.x===245?165:105;
    (g.airfields??=[]).push({x:s.x-Math.sin(yaw)*10,z:s.z-Math.cos(yaw)*10,endX:s.x+Math.sin(yaw)*length,endZ:s.z+Math.cos(yaw)*length,halfWidth:Math.max(12,v.width*.6)});
   }
   return v;
  }
  if(g.training){
   const s=find(g,64,CAMP_NORTH+33,15,0,70)||{x:65,z:CAMP_NORTH+30,y:height(65,CAMP_NORTH+30)};g.fieldPractice=s;
   // Covered open-sided field equipment bay beside the vehicle testing apron.
   ownMat(box(g,g.scene,s.x,s.y+.03,s.z,16,.12,13,concrete,true,true));
   for(const x of [-7.5,7.5])for(const z of [-6,6])ownMat(box(g,g.scene,s.x+x,s.y+2.1,s.z+z,.28,4.2,.28,metal,true));
   ownMat(box(g,g.scene,s.x,s.y+4.25,s.z,16.5,.24,13.5,metal,true));
   addBattleLocationLabel(g.scene,'EQUIPAMENTOS NÍVEIS 1–3',s.x,s.z,5.5);
   const t=spawn('tank',{x:s.x+24,z:s.z},0,70),j=spawn('jet',{x:s.x+42,z:s.z-20},0,110);
   if(t)addBattleLocationLabel(g.scene,'TESTE · TANQUE',t.group.position.x,t.group.position.z,5);
   if(j)addBattleLocationLabel(g.scene,'TESTE · JATO',j.group.position.x,j.group.position.z,8);
   spawn('helicopter',{x:s.x-42,z:s.z-30},0,130);spawn('airplane',{x:s.x-55,z:s.z+35},0,160);
  }else{
   const cities=CITIES.filter(c=>Math.abs(c.x)<HALF_WORLD-15&&Math.abs(c.z)<HALF_WORLD-15);
   if(g.mapId==='industrial')spawn('airplane',{x:245,z:-210,yaw:0},0,80);
   for(let i=0;i<Math.min(3,cities.length);i++){
    const c=cities[Math.floor(i*cities.length/3)];spawn('tank',{x:c.x+c.r+80,z:c.z},i,220);
    const j=cities[Math.floor((i+.5)*cities.length/3)];spawn('jet',{x:j.x-j.r-120,z:j.z+80},i,320);if(i===0)spawn('helicopter',{x:c.x+c.r+100,z:c.z+95},i,320);
   }
   if(!vehicles.some(v=>v.airplane)){const c=cities[Math.floor(cities.length/2)]||{x:0,z:0,r:45};spawn('airplane',{x:c.x+c.r+95,z:c.z-100},0,400);}
  }
  g.spawnField=(k,x,z)=>spawn(k,{x,z},0,70);
 }
 return {preload,model,parts,find,airstripFree,gear,mounts,expand,seedEquipment,spawnSpecial,dims};
})();
