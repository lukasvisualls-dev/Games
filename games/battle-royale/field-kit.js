/* FORTZONE 2.9 — player-supplied field assets, cover, transport and railway.
   One cached GLB per asset. Shared geometry/materials are never disposed by pickups. */
const FieldKit=(()=>{
 const dims={frag:[.14,.19,.14],jet:[8.6,4.71,15.23],tank:[3.36,2.75,8.87],train:[3.6,4.2,18.5],house:[8.2,6.75,8.2]};
 for(let i=1;i<=3;i++){dims['helmet-'+i]=[.31,.31,.34];dims['vest-'+i]=[.53,.56,.36];dims['backpack-'+i]=[.40+i*.035,.47+i*.055,.27+i*.035];}
 Object.assign(dims,{chair:[.53,.94,.5],table:[1.3,.77,1.3],counter:[1.5,.92,.62],door:[1.38,2.28,.1],steel:[1.38,2.28,.12],wood:[1.12,1.8,.14],window:[1.12,1.8,.14],garage:[6,2.8,3.8],barrel:[.62,.93,.62],sign:[.85,2.45,.12],bend:[.85,2.45,.12],fox:[.4,.78,1.36],boar:[.74,1.12,1.95],bear:[1.43,1.79,2.97],frame:[1.1,1.45,.13],armchair:[.9,1.08,.9],cabinet:[.8,.82,.42],nightstand:[.85,.65,.42],sideboard:[1.3,.8,.47],wardrobe:[1.65,1.8,.6],sofa:[1.8,.95,.78],factorywest:[37,22,29],factorytower:[14,22,11.5],factorymain:[42,32,34],factoryeast:[36,13,35]});
 for(const k of ['tank','jet','train','house'])dims[k+'lod']=dims[k].slice();
 const cache=new Map(),skinCache=new Map(),keys=Object.keys(dims),shared=(o)=>{o.traverse(m=>{if(m.isMesh){m.userData.sharedBattleGeometry=true;m.userData.sharedBattleMaterial=true;m.castShadow=true;m.receiveShadow=true;}});return o;};
 let ready;
 function preload(){return ready??=(async()=>{const loader=new BattleGLTF.GLTFLoader();for(const k of keys){const gltf=await new Promise((resolve,reject)=>loader.load((k==='jet'||k==='tank'||!['house','frag','train'].includes(k)&&!k.includes('-')?'assets/expedition/':'assets/field-kit/')+({tank:'tiger-rig',jet:'gripen-rig',house:'house-open',train:'train-rig'}[k]||k)+'.glb',resolve,undefined,reject));const s=gltf.scene;if(k==='helmet-2')s.traverse(o=>{if(o.isMesh&&o.material?.name==='lambert8'){o.material.color.setHex(0x504a39);o.material.roughness=.85;o.material.metalness=0;}});if(['wood','window','frame'].includes(k))s.traverse(o=>{if(o.isMesh&&/glass|_g_/i.test(o.material?.name+' '+o.name)){o.material.transparent=true;o.material.opacity=.22;o.material.depthWrite=false;o.material.roughness=.12;}});const rot={'backpack-1':Math.PI,'backpack-2':Math.PI/2,'backpack-3':Math.PI,'vest-1':-Math.PI/2};s.rotation.y=rot[k]||0;const b=new THREE.Box3().setFromObject(s),size=b.getSize(new THREE.Vector3()),mid=b.getCenter(new THREE.Vector3()),d=new THREE.Vector3(...dims[k]);if(!k.includes('-'))mid.y=b.min.y;const wrapper=new THREE.Group(),pivot=new THREE.Group();s.position.sub(mid);pivot.scale.set(d.x/size.x,d.y/size.y,d.z/size.z);pivot.add(s);wrapper.add(pivot);if(k==='house'||k==='houselod')s.traverse(o=>{if(o.isMesh)for(const mat of [].concat(o.material))mat.side=THREE.DoubleSide;});cache.set(k,shared(wrapper));}})();}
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
 const clear=(g,x,z,r)=>Math.abs(x)<HALF_WORLD-r-10&&Math.abs(z)<HALF_WORLD-r-10&&!nearbyColliders(g.worldColliders,x,z,r).some(c=>!c.removed&&!c.supportOnly&&circleRectOverlapXZ(x,z,r,c));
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
  const cities=CITIES.slice(),names=['Vila do Vale','Vila Serrana','Residencial do Norte','Vila das Pedras','Bairro do Cedro','Vila da Estação','Vila do Horizonte','Bairro dos Pinhais','Vila da Colina','Bairro do Sol','Vila do Rio','Bairro do Campo'];
  g.fieldDistricts=[];
  if(g.training)for(const x of [-62,-44])addHouse(g,world,{x,y:13,z:CAMP_NORTH+66});
  for(let i=0;i<Math.min(12,cities.length);i++){
   const c=cities[Math.floor(i*cities.length/Math.min(12,cities.length))],a=i*2.39996;const center=find(g,c.x+Math.cos(a)*(c.r+130),c.z+Math.sin(a)*(c.r+130),13,0,240);if(!center)continue;
   let n=0;for(let j=0;j<5;j++){const ang=j*Math.PI*2/5+a,s=find(g,center.x+Math.cos(ang)*22,center.z+Math.sin(ang)*22,7,0,30);if(s){addHouse(g,world,s);world.houses.at(-1).district=i;n++;}}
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
  const [width,height,length]=dims[k],group=new THREE.Group(),body=model(k),lodModel=model(k+'lod');group.add(body,lodModel);lodModel.visible=false;
  const train=k==='train',jet=k==='jet',tank=k==='tank',seats=train?8:jet?1:2;
  const layout=Array.from({length:seats},(_,i)=>train?[(i%2?1:-1)*.75,1.5,-5+Math.floor(i/2)*3.1]:jet?[0,1.98,2.75]:[(i?1:-1)*.53,1.12,-.7]);
  return {id:'field-'+k,index,city,name:train?'Trem Expresso':jet?'Jato de combate':'Tiger II',group,model:body,lodModel,wheels:[],collider:{vehicleId:index},width,height,length,seats,layout,yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null,train,jet,tank,glider:jet,heavy:tank||train,maxHp:train?650:tank?650:450,max:jet?75:tank?18:52,accel:jet?15:6,hz:train?34:tank?45:90};
 }
 function spawnSpecial(g,vehicles,api){
  const {register,setPose,groundFit,footprint}=api;
  function spawn(k,center,city,limit){
   const v=makeVehicle(k,vehicles.length,city),r=k==='jet'?12:6;let s=null,f;
   for(let attempt=0;attempt<9&&!s;attempt++){const a=attempt*2.399,loc=find(g,center.x+Math.sin(a)*attempt*18,center.z+Math.cos(a)*attempt*18,r,0,limit);if(!loc)continue;f=groundFit(v,loc.x,loc.z,0,loc.y,true);if(f&&footprint(v,loc.x,loc.z,0,f.y,g.worldColliders,f))s=loc;}
   if(!s)return null;setPose(v,s.x,s.z,0,f);Expedition.rig(v);g.scene.add(v.group);vehicles.push(v);g.worldColliders.push(v.collider);register(v);prepareWorldCollisionIndex(g.worldColliders);
   if(k==='jet'){const apron=new THREE.Group();for(let i=0;i<7;i++){const z=s.z+6+i*5,y=height(s.x,z);if(Math.abs(y-s.y)<1.2&&clear(g,s.x,z,3)){ownMat(box(g,apron,s.x,y+.015,z,7,.025,4.9,floor,false));}}g.scene.add(apron);addBattleLocationLabel(g.scene,'PISTA DO JATO',s.x,s.z,7);}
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
  }else{
   for(let i=0;i<Math.min(3,CITIES.length);i++){
    const c=CITIES[Math.floor(i*CITIES.length/3)];spawn('tank',{x:c.x+c.r+80,z:c.z},i,220);
    const j=CITIES[Math.floor((i+.5)*CITIES.length/3)];spawn('jet',{x:j.x-j.r-120,z:j.z+80},i,320);
   }
  }
  g.installRail=()=>createRail(g,vehicles,api);g.spawnField=(k,x,z)=>spawn(k,{x,z},0,70);
 }
 function createRail(g,vehicles,{register,setPose}){
  let stations=[];
  if(g.training){
   for(const [x,z] of [[-117,CAMP_NORTH+10],[-109,CAMP_NORTH-70],[0,CAMP_NORTH-82],[61,CAMP_NORTH-63],[65,CAMP_NORTH+8],[0,CAMP_NORTH+12]]){const s=find(g,x,z,12,0,80);if(s)stations.push(s);}
  }else{
   // Select geographic sectors, with station entrances outside populated blocks.
   const pool=CITIES.slice(),used=new Set();for(let i=0;i<12;i++){const a=i*Math.PI/6,tx=Math.cos(a)*HALF_WORLD*.72,tz=Math.sin(a)*HALF_WORLD*.72;
    const city=pool.filter(c=>!used.has(c)).sort((a,b)=>Math.hypot(a.x-tx,a.z-tz)-Math.hypot(b.x-tx,b.z-tz))[0];if(!city)continue;used.add(city);
    const s=find(g,city.x+Math.cos(a)*(city.r+70),city.z+Math.sin(a)*(city.r+70),12,0,280);if(s)stations.push({...s,name:city.name});}
   // Return through the central region instead of only circling the outer rim.
   const inner=pool.filter(c=>Math.hypot(c.x,c.z)<HALF_WORLD*.28).sort((a,b)=>a.z-b.z);
   if(inner.length>2){for(const c of [inner[inner.length-1],inner[0]]){const s=find(g,c.x+c.r+95,c.z,12,0,240);if(s)stations.push({...s,name:c.name});}}
  }
  if(stations.length<3)return;
  const route=RailNetwork.build(g,stations);if(!route){console.error('Ferrovia: percurso inviável');return}
  stations=route.stations;const {points,length}=route,N=points.length,step=length/N;
  const railGeom=new THREE.BoxGeometry(.11,.12,1),tieGeom=new THREE.BoxGeometry(3.25,.16,.65),ballastGeom=new THREE.BoxGeometry(4,.22,1),railMat=new THREE.MeshStandardMaterial({color:0x929a9a,metalness:.8,roughness:.4}),tieMat=new THREE.MeshStandardMaterial({color:0x4c4036,roughness:1}),bedMat=new THREE.MeshStandardMaterial({color:0x77726c,roughness:1}),chunks=[];
  const temp=new THREE.Object3D(),pierGeom=new THREE.BoxGeometry(),pierMat=new THREE.MeshStandardMaterial({color:0x777670,roughness:.94});
  for(let start=0;start<N;start+=24){const end=Math.min(N,start+24),count=end-start,chunk=new THREE.Group();const rails=new THREE.InstancedMesh(railGeom,railMat,count*2),bed=new THREE.InstancedMesh(ballastGeom,bedMat,count),ties=new THREE.InstancedMesh(tieGeom,tieMat,count*(g.training?2:4));
   const put=(mesh,index,x,y,z,yaw,pitch,s)=>{temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,0,'YXZ');temp.scale.set(1,1,s);temp.updateMatrix();mesh.setMatrixAt(index,temp.matrix);};
   for(let i=start;i<end;i++){const a=points[i],b=points[(i+1)%N],dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,dist=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),pitch=-Math.atan2(dy,dist),x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(a.y+b.y)/2,j=i-start,L= Math.hypot(dist,dy)+.12;
    put(bed,j,x,y-.13,z,yaw,pitch,L);for(const side of [-1,1])put(rails,j*2+(side===1?1:0),x+side*Math.cos(yaw)*.76,y+.055,z-side*Math.sin(yaw)*.76,yaw,pitch,L);
    if(i%7===0&&y-arenaMeshHeight(x,z)>.75){const btm=arenaMeshHeight(x,z)-.1,pier=new THREE.Mesh(pierGeom,pierMat);pier.position.set(x,(y+btm)*.5-.13,z);pier.scale.set(2.6,y-btm,1.7);pier.rotation.y=yaw;pier.receiveShadow=true;chunk.add(pier);const c={minX:x-1.55,maxX:x+1.55,minZ:z-1.55,maxZ:z+1.55,bottom:btm,top:y-.12,bridgePier:true,coastStatic:true};g.worldColliders.push(c);registerTreeCollider(g.worldColliders,c)}
    const n=g.training?2:4;for(let k=0;k<n;k++){const f=(k+.5)/n;put(ties,j*n+k,a.x+dx*f,a.y+dy*f-.02,a.z+dz*f,yaw,pitch,1);}
   }
   for(const m of [rails,bed,ties]){m.frustumCulled=false;m.userData.sharedBattleGeometry=true;m.userData.sharedBattleMaterial=true;m.receiveShadow=true;chunk.add(m);}chunk.visible=false;g.scene.add(chunk);chunks.push({group:chunk,center:points[Math.floor((start+end)/2)],radius:step*24*.6});
  }
  Expedition.track(g,points);const stops=[];for(const s of stations){let best=0,d=Infinity;for(let i=0;i<N;i++){const dist=(points[i].x-s.x)**2+(points[i].z-s.z)**2;if(dist<d){d=dist;best=i;}}const p=points[best];if(Math.abs(p.y-height(p.x,p.z))>1.5)continue;stops.push(best);addBattleLocationLabel(g.scene,'ESTAÇÃO '+(s.name||'TREINAMENTO'),p.x,p.z,6);
   const nxt=points[(best+1)%N],yaw=Math.atan2(nxt.x-p.x,nxt.z-p.z),px=p.x+Math.cos(yaw)*3.7,pz=p.z-Math.sin(yaw)*3.7,py=height(px,pz);
   if(clear(g,px,pz,2.2)&&Math.abs(py-p.y)<1.3){const platform=ownMat(box(g,g.scene,px,py+.08,pz,3.3,.18,3.3,concrete,true,true));platform.rotation.y=yaw;ownMat(box(g,g.scene,px,py+1.0,pz,.15,1.8,.15,metal,false));}
  }
  if(!stops.length)stops.push(0);stops.sort((a,b)=>a-b);
  const v=makeVehicle('train',vehicles.length,0),i=stops[0],p=points[i],next=points[(i+1)%N],yaw=Math.atan2(next.x-p.x,next.z-p.z);
  Expedition.rig(v);setPose(v,p.x,p.z,yaw,{y:p.y+.10,pitch:0,roll:0});g.scene.add(v.group);vehicles.push(v);g.worldColliders.push(v.collider);register(v);
  g.fieldRail={...route,v,points,step:length/N,stops,at:i,nextStop:stops[1]??stops[0],distance:route.distances[i],wait:15,chunks,resources:[railGeom,tieGeom,ballastGeom,railMat,tieMat,bedMat,pierGeom,pierMat]};
 }
 function advance(g,dt,setPose,sync){
  const r=g.fieldRail;if(!r)return;const {v,points,stops,length}=r;
  if(r.wait>0){r.wait-=dt;v.speed=0}else{
   const remaining=(r.distances[r.nextStop]-r.distance+length)%length;
   const near=RailNetwork.sample(r,r.distance+15).q,far=RailNetwork.sample(r,r.distance+35).q,here=RailNetwork.sample(r,r.distance).q;
   const turn=Math.acos(clamp(near.clone().sub(here).normalize().dot(far.clone().sub(near).normalize()),-1,1)),limit=turn>.22?Math.max(4,10/(1+turn*3)):g.training?12:38,target=Math.min(limit,Math.sqrt(Math.max(0,remaining*2*2.8)));
   v.speed+=clamp(target-v.speed,-3.4*dt,3*dt);
   if(remaining<=Math.max(.4,v.speed*dt)){r.distance=r.distances[r.nextStop];r.nextStop=stops[(stops.indexOf(r.nextStop)+1)%stops.length];r.wait=10;v.speed=0}else r.distance=(r.distance+v.speed*dt)%length;
  }
  const {q,i}=RailNetwork.sample(r,r.distance),a=RailNetwork.sample(r,r.distance-5).q,b=RailNetwork.sample(r,r.distance+5).q;r.at=i;
  setPose(v,q.x,q.z,Math.atan2(b.x-a.x,b.z-a.z),{y:q.y+.12,pitch:-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),roll:0},v.speed*dt);for(const p of v.occupants)if(p)sync(p,v);
 }
 function animate(g,p){
  const r=g.fieldRail;if(!r)return;
  if(performance.now()>(r.cullAt||0)){r.cullAt=performance.now()+180;for(const c of r.chunks)c.group.visible=(c.center.x-p.x)**2+(c.center.z-p.z)**2<(c.radius+700)**2;}
  const d=r.v.group.position.distanceTo(p);if(d<750&&performance.now()>(r.soundAt||0)){r.soundAt=performance.now()+(r.v.speed>1?380:1800);AudioSys.play(r.v.speed>1?'trainRolling':'trainIdle',r.v.group.position);}
 }
 function drawRail(ctx,screen,g){
  const p=g.fieldRail?.points;if(!p)return;const line=g.fieldRail.mapLine??=(p.length<1200?p:p.filter((_,i)=>i%6===0));ctx.save();ctx.strokeStyle='#d1b48e';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.beginPath();line.forEach((q,i)=>{const s=screen(q.x,q.z);i?ctx.lineTo(s.x,s.y):ctx.moveTo(s.x,s.y);});ctx.closePath();ctx.stroke();ctx.setLineDash([]);for(const i of g.fieldRail.stops){const s=screen(p[i].x,p[i].z);ctx.fillStyle='#efc884';ctx.fillRect(s.x-2,s.y-2,4,4);}ctx.restore();
 }
 function dispose(g){Expedition.dispose(g);for(const r of g.fieldRail?.resources||[])r.dispose();}
 return {preload,model,parts,find,gear,mounts,expand,seedEquipment,spawnSpecial,advance,animate,drawRail,dispose,dims};
})();
