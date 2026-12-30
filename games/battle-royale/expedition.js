const Expedition=(()=>{
 const V=THREE.Vector3,G=THREE.Group,now=()=>performance.now()/1000;
 function rig(v){
  if(v.jet){
   v.gear=[];v.gearState=0;v.model.updateMatrixWorld(true);
   const groups=new Map();
   v.model.traverse(m=>{if(m.isMesh&&/^Landing/.test(m.name)){const k=m.name.match(/^Landing(?:Nose|Left|Right)/)?.[0]||m.name;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}});
   for(const [k,meshes] of groups){const b=new THREE.Box3();for(const m of meshes){const bb=new THREE.Box3().setFromObject(m);b.union(bb)}const q=new G(),mid=b.getCenter(new V());mid.y=b.max.y-.18;v.model.worldToLocal(mid);q.position.copy(mid);v.model.add(q);v.model.updateMatrixWorld(true);for(const m of meshes)q.attach(m);v.gear.push({node:q,base:mid.clone(),k})}
   return
  }
  if(v.train){
   v.railWheels=[];v.model.updateMatrixWorld(true);const groups=new Map();
   v.model.traverse(m=>{const k=m.name.match(/^RailWheel[0-3]/)?.[0];if(m.isMesh&&k){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}});
   for(const meshes of groups.values()){const b=new THREE.Box3();for(const m of meshes)b.union(new THREE.Box3().setFromObject(m));const axle=new G();axle.position.copy(v.model.worldToLocal(b.getCenter(new V())));v.model.add(axle);v.model.updateMatrixWorld(true);for(const m of meshes)axle.attach(m);v.railWheels.push(axle)}
   return
  }
  if(!v.tank)return;
  v.treads=[];v.trackTravel=[0,0];v.model.traverse(m=>{if(m.isMesh&&/^Tread[LR]/.test(m.name)&&m.morphTargetInfluences?.length)v.treads.push({mesh:m,side:m.name.startsWith('TreadL')?0:1})});
  const turret=v.turret=new G(),gun=v.gun=new G(),tip=v.tip=new G(),parts=[];
  v.model.traverse(o=>{if(o.isMesh&&/^(Turret|Gun)/.test(o.name))parts.push(o)});
  turret.position.set(0,1.82,-.92);gun.position.set(0,.37,2.12);tip.position.z=3.35;
  v.model.add(turret);turret.add(gun);gun.add(tip);v.model.updateMatrixWorld(true);
  for(const m of parts)(m.name.startsWith('Gun')?gun:turret).attach(m);
 }
 function aim(v,dt){
  const a=game.camYaw-v.yaw-v.turret.rotation.y;
  v.turret.rotation.y+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.4*dt,1.4*dt);
  v.gun.rotation.x+=clamp(-clamp(game.camPitch,-.16,.38)-v.gun.rotation.x,-dt,dt);
  v.recoil=Math.max(0,(v.recoil||0)-dt*.75);v.gun.position.z=2.12-v.recoil;
 }
 function motion(v,dt,travel=0,turn=0){
  if(v.train&&v.railWheels)for(const w of v.railWheels)w.rotation.x-=travel/.48;
  if(v.tank&&v.treads){for(let i=0;i<2;i++)v.trackTravel[i]=((v.trackTravel[i]+travel+(i?1:-1)*turn*1.3)%.14+.14)%.14;for(const {mesh,side} of v.treads)mesh.morphTargetInfluences[0]=v.trackTravel[side]/.14}
  if(v.jet&&v.gear){const target=v.airborne?1:0;v.gearState+=clamp(target-v.gearState,-dt*.72,dt*.72);const t=v.gearState*v.gearState*(3-2*v.gearState);
   for(const {node,k,base} of v.gear){node.visible=t<.999;node.position.copy(base);node.position.y+=.18*t;if(k==='LandingNose')node.rotation.set(-Math.PI*.52*t,0,0);else node.rotation.set(0,0,(k==='LandingLeft'?1:-1)*Math.PI*.48*t);}}
 }
 function engines(g,p){
  for(const v of g.vehicles){
   if(v.destroyed||!(v.jet||v.tank))continue;
   if(v.jet){const t=now(),dt=clamp(t-(v.gearClock||t),0,.1);v.gearClock=t;motion(v,dt)}
   if(!v.driver&&!v.airborne||p.distanceToSquared(v.group.position)>380000)continue;
   if(now()>(v.noise||0)){v.noise=now()+(v.jet?.27:.17);AudioSys.play(v.jet?'turbine':'tracks',v.group.position)}
   if(v.jet&&v.speed>9&&p.distanceToSquared(v.group.position)<40000){
    const q=v.group.localToWorld(new V(0,2,-7.45));FZ2FX.emit(FZ2FX.glow,q.x,q.y,q.z,-Math.sin(v.yaw)*6,0,-Math.cos(v.yaw)*6,.11,[.65,.76,1],.9,.47,.12)
   }
  }
 }
 function bounds(g,x,y,z,w,h,d,extra={}){
  const c={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,...extra};g.worldColliders.push(c);if(c.coastStatic)registerTreeCollider(g.worldColliders,c);return c
 }
 function track(g,points){
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
   bounds(g,(a.x+b.x)/2,Math.min(a.y,b.y)-.28,(a.z+b.z)/2,Math.abs(dx)+4,Math.abs(a.y-b.y)+.35,Math.abs(dz)+4,{coastStatic:true,supportOnly:true,rail:true,surfaceY(x,z){const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<2?a.y+(b.y-a.y)*t+.08:-Infinity}})
  }
 }
 function prop(g,k,x,y,z,solid=true,yaw=0){
  const o=FieldKit.model(k);o.position.set(x,y,z);o.rotation.y=yaw;g.scene.add(o);g.props.push(o);o.userData.range=Math.max(...FieldKit.dims[k])>10?750:130;
  if(solid){const [w,h,d]=FieldKit.dims[k],a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw));bounds(g,x,y,z,a*w+b*d,h,a*d+b*w,{coastStatic:true})}return o
 }
 function house(g,h,i){
  const {x,y,z}=h,at=(k,a,b,floor=0,yaw=0)=>prop(g,k,x+a,y+floor*2.73,z+b,true,yaw);
  // Leave the staircase on the right and entry/landing corridors clear.
  at(i%2?'sideboard':'counter',-2.6,-3.04);at(i%3?'sofa':'armchair',-2.48,.20,0,Math.PI/2);at('table',-.9,2.42);at('chair',-2.15,2.45,0,Math.PI/2);
  at('wardrobe',-2.75,-2.9,1);at(i%2?'cabinet':'nightstand',-2.83,1.7,1);
  const bed=FortzoneCoast.modelos.GothicBed_01,b=new G(),scale=Math.min(1.35/bed.size.x,2.05/bed.size.z,1.25/bed.size.y);
  for(const part of bed.parts){const m=new THREE.Mesh(part.geometry,part.material);part.transform.decompose(m.position,m.quaternion,m.scale);m.userData.sharedBattleGeometry=m.userData.sharedBattleMaterial=true;m.castShadow=m.receiveShadow=true;b.add(m)}
  b.scale.setScalar(scale);b.position.set(x-.95,y+2.73,z-1.86);g.scene.add(b);g.props.push(b);bounds(g,b.position.x,b.position.y,b.position.z,bed.size.x*scale,bed.size.y*scale,bed.size.z*scale,{coastStatic:true});at('armchair',-.9,2.42,1,Math.PI);
  const pivot=new G(),leaf=FieldKit.model(i%2?'door':'steel');leaf.position.x=.69;pivot.add(leaf);pivot.position.set(x+.34,y,z+3.83);g.scene.add(pivot);g.props.push(pivot);
  const c=bounds(g,x+1.03,y,z+3.83,1.38,2.28,.14),side=bounds(g,x+.34,y,z+4.52,.14,2.28,1.38,{removed:true});
  const door={x:x+1.03,y,z:z+3.83,open:false,angle:0,set(open){if(this.open===open)return;this.open=open;AudioSys.play(open?'doorOpen':'doorShut',this)},tick(dt){this.angle+=clamp(+this.open-this.angle,-dt*3,dt*3);pivot.rotation.y=-this.angle*Math.PI/2;c.removed=this.angle>.88;side.removed=this.angle<.12}};
  registerDestructibleDoor(door,[c,side],[],[],()=>{if(door.destroyed){pivot.visible=false;pivot.userData.dead=true}},null,'metal',150);
  g.extraDoors.push(door);h.door=door;
  for(const w of h.openings||[]){const X=w.axis==='x'?x+w.side*3.83:x+w.center,Z=w.axis==='z'?z+w.side*3.83:z+w.center,k=['wood','window','frame'][(i+Math.round(w.center*10)+60)%3],window=prop(g,k,X,w.y,Z,false,w.axis==='x'?w.side*Math.PI/2:w.side===1?0:Math.PI);
   const [W,H,D]=FieldKit.dims[k];window.scale.set(w.w/W,w.h/H,1);const glass=[];window.traverse(m=>{if(m.isMesh&&(/glass|_g_/i.test(m.material?.name+' '+m.name)||m.material?.transparent))glass.push(m)});
   const c=bounds(g,X,w.y,Z,w.axis==='x'?.12:w.w,w.h,w.axis==='z'?.12:w.w,{glass:true,coastStatic:true});c.refresh=()=>glass.forEach(m=>m.visible=!c.removed);
  }
 }
 function strip(g,a,b,width,color,route=[a,b]){
  const points=[];for(let j=0;j<route.length-1;j++){const a=route[j],b=route[j+1],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/3));for(let i=0;i<n;i++)points.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}points.push(route.at(-1));
  const verts=[],idx=[];for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],yaw=Math.atan2(b.x-a.x,b.z-a.z);
   for(const k of [-1,1]){const x=p.x+k*width/2*Math.cos(yaw),z=p.z-k*width/2*Math.sin(yaw);verts.push(x,terrainHeight(x,z)+.045,z)}const j=i*2;if(i)idx.push(j-2,j,j-1,j-1,j,j+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));m.receiveShadow=true;g.scene.add(m);
  for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];g.world.roads.push({a,b,dx:b.x-a.x,dz:b.z-a.z,len:Math.hypot(b.x-a.x,b.z-a.z),kind:'dirt',fieldAccess:true})}
 }
 function districtRoads(g){
  const plan=RailNetwork.planner(g),original=g.world.roads.filter(r=>r.a&&r.b);g.fieldRoadAudit=[];
  for(const d of g.fieldDistricts){
   const targets=original.map(r=>{const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=clamp(((d.x-r.a.x)*dx+(d.z-r.a.z)*dz)/(dx*dx+dz*dz||1),0,1);return {x:r.a.x+dx*t,z:r.a.z+dz*t}}).sort((a,b)=>Math.hypot(a.x-d.x,a.z-d.z)-Math.hypot(b.x-d.x,b.z-d.z));
   let route=null,road=null;for(const r of targets.slice(0,100)){if(Math.hypot(r.x-d.x,r.z-d.z)>3400||!plan.open(r.x,r.z))continue;route=plan.route(d,r,10,6000)||plan.route(d,r,5,8000);if(route){road=r;break}}
   let width=5,start=d;
   if(!route){width=4;const sites=[d,...Array.from({length:16},(_,i)=>({x:d.x+Math.cos(i*Math.PI/8)*12,z:d.z+Math.sin(i*Math.PI/8)*12}))].filter(p=>plan.open(p.x,p.z,2.45));
    outer:for(const r of targets.slice(0,200)){if(Math.hypot(r.x-d.x,r.z-d.z)>4600||!plan.open(r.x,r.z,2.45))continue;for(const point of sites){route=plan.route(point,r,12,9500,2.45)||plan.route(point,r,6,7500,2.45);if(route){road=r;start=point;break outer}}}}
   if(route){route=plan.refine(route,width===5?3.75:2.45);strip(g,start,road,width,0x907657,route);g.fieldRoadAudit.push({name:d.name,connected:true,points:route.length});const p=route[1],yaw=Math.atan2(p.x-start.x,p.z-start.z),x=start.x+Math.cos(yaw)*3.7,z=start.z-Math.sin(yaw)*3.7;prop(g,d.district%2?'sign':'bend',x,terrainHeight(x,z),z,false,yaw)}
   else g.fieldRoadAudit.push({name:d.name,connected:false,x:d.x,z:d.z,nearest:Math.hypot(targets[0].x-d.x,targets[0].z-d.z),centerClear:plan.open(d.x,d.z,2.45)});
  }
 }
 const species={fox:{speed:4.8,walk:1.35,hp:35,sound:'foxCall'},boar:{speed:4.2,walk:1.2,hp:70,sound:'boarCall'},bear:{speed:4.1,walk:.95,hp:180,sound:'bearCall'}};
 function animal(g,k,x,z){
  const rig=WildlifeRig.create(k),o=rig.o,meta=species[k];o.position.set(x,terrainHeight(x,z),z);g.scene.add(o);g.props.push(o);
  const a={o,rig,k,hp:meta.hp,angle:Math.random()*6.28,heading:0,t:0,next:0,phase:0,speed:0,home:o.position.clone()};
  const [w,h,d]=FieldKit.dims[k];a.collider=bounds(g,x,o.position.y,z,w,h,d,{animal:a});g.fauna.push(a);return a
 }
 function syncAnimal(a){const q=a.o.position,[w,h,l]=FieldKit.dims[a.k],c=a.collider,c0=Math.abs(Math.cos(a.heading)),s=Math.abs(Math.sin(a.heading));Object.assign(c,{minX:q.x-(w*c0+l*s)*.42,maxX:q.x+(w*c0+l*s)*.42,minZ:q.z-(l*c0+w*s)*.42,maxZ:q.z+(l*c0+w*s)*.42,bottom:q.y,top:q.y+h,removed:a.hp<=0});a.o.rotation.y=a.heading;a.o.rotation.z=a.hp<=0?Math.PI*.49:0;}
 function wildlife(g,a,dt){
  const q=a.o.position,p=(friendBattle?.humans||[g.player]).reduce((a,b)=>a.pos.distanceToSquared(q)<b.pos.distanceToSquared(q)?a:b).pos,d=q.distanceTo(p),meta=species[a.k];if(d>160||a.hp<=0)return;
  a.t+=dt;const shot=(g.botSounds||[]).find(s=>s.until>performance.now()&&Math.hypot(q.x-s.x,q.z-s.z)<85),fear=d<14||shot||a.scared>a.t;
  if(fear){const danger=shot||p;a.angle=Math.atan2(q.x-danger.x,q.z-danger.z);if(!a.flee)AudioSys.play(meta.sound,q)}
  else if(a.t>a.next){a.next=a.t+2+Math.random()*5;a.rest=Math.random()<.38;a.angle+=Math.random()*2-1;if(q.distanceTo(a.home)>38)a.angle=Math.atan2(a.home.x-q.x,a.home.z-q.z)}
  a.flee=!!fear;const target=fear?meta.speed:a.rest?0:meta.walk;a.speed+=(target-a.speed)*(1-Math.exp(-dt*4));a.heading+=clamp(Math.atan2(Math.sin(a.angle-a.heading),Math.cos(a.angle-a.heading)),-dt*3,dt*3);
  const x=q.x+Math.sin(a.heading)*a.speed*dt,z=q.z+Math.cos(a.heading)*a.speed*dt,y=terrainHeight(x,z);
  if(y<.2||Math.abs(y-q.y)>.6||nearbyColliders(g.worldColliders,x,z,.4).some(c=>c!==a.collider&&!c.removed&&!c.supportOnly&&c.top>y+.2&&(c.bottom??-Infinity)<y+1.2&&circleRectOverlapXZ(x,z,.42,c))){a.angle+=1.45;a.speed*=.4}else q.set(x,y,z);
  a.phase+=dt*(a.speed>.08?2*Math.PI*a.speed/(FieldKit.dims[a.k][2]*.55):1.5);syncAnimal(a);
  // Skeletal pose updates do not rewrite geometry; far animals sleep.
  if(d<95){a.rig.pose(a.phase,a.speed,a.rest&&!a.flee,dt)}
 }
 function hit(g,s,x,y,z){for(const a of g.fauna||[]){if(a.hp<=0)continue;const c=a.collider;if(x<c.minX||x>c.maxX||z<c.minZ||z>c.maxZ||y<c.bottom||y>c.top)continue;a.hp=Math.max(0,a.hp-s.damage);a.scared=a.t+5;syncAnimal(a);return true}return false}
 function animalState(g){return (g.fauna||[]).map(a=>[...a.o.position.toArray(),a.heading,a.speed,a.phase,a.hp,+!!a.rest])}
 function applyAnimals(g,state){if(!Array.isArray(state)||state.length!==g.fauna.length||!state.every(a=>Array.isArray(a)&&a.length===8&&a.every(Number.isFinite)))return false;state.forEach((s,i)=>{const a=g.fauna[i];a.o.position.fromArray(s);a.heading=s[3];a.speed=s[4];a.phase=s[5];a.hp=s[6];a.rest=!!s[7];syncAnimal(a);a.rig.pose(a.phase,a.speed,a.rest,.05)});return true}
 function setup(g){
  g.props=[];g.fauna=[];g.extraDoors=[];
  const homes=g.world.houses.filter(h=>h.fieldKit);homes.forEach((h,i)=>house(g,h,i));
  prepareWorldCollisionIndex(g.worldColliders);
  // Every residence gets at least one physically accessible pickup. Check
  // the real AABB and actual floor, not a district-wide random density.
  g.lootAudit={houses:g.world.houses.length,verified:0,added:0,relocated:0,blocked:0,missing:[]};
  const valid=(x,z,y)=>!nearbyColliders(g.worldColliders,x,z,.28).some(c=>!c.removed&&!c.supportOnly&&c.top>y+.12&&(c.bottom??-Infinity)<y+.65&&circleRectOverlapXZ(x,z,.28,c));
  for(const h of g.world.houses){
   const W=(h.width||8)/2-.4,D=(h.depth||8)/2-.4,H=h.height||7;
   const drops=PickupGrid.near(g,h.x,h.z,Math.hypot(W,D)).filter(p=>Math.abs(p.x-h.x)<W&&Math.abs(p.z-h.z)<D&&p.baseY>=h.y-.4&&p.baseY<h.y+H-.6);
   let validDrops=drops.filter(p=>valid(p.x,p.z,p.baseY));
   const good=(x,z,y)=>Math.abs(x-h.x)<W&&Math.abs(z-h.z)<D&&Math.abs(y-h.y)<.55&&valid(x,z,y);
   function floorSpot(p){const here=p||h;for(let i=0;i<32;i++){const a=i*2.399963,r=.4+Math.floor(i/8)*.55,x=here.x+Math.cos(a)*r,z=here.z+Math.sin(a)*r,y=groundAt(x,z,h.y+.25);if(good(x,z,y)&&!validDrops.some(v=>(v.x-x)**2+(v.z-z)**2<.12))return {x,z,y}}
    for(const [u,v] of [[0,0],[.25,0],[-.25,0],[0,.25],[0,-.25],[.45,.3],[-.45,.3],[.45,-.3],[-.45,-.3],[0,.65],[0,-.65],[.65,0],[-.65,0],[.7,.7],[-.7,-.7]]){const x=h.x+u*W,z=h.z+v*D,y=groundAt(x,z,h.y+.25);if(good(x,z,y))return {x,z,y}}return null}
   for(const p of drops)if(!validDrops.includes(p)){const q=floorSpot(p);if(q){PickupGrid.move(g,p,q.x,q.z,q.y);validDrops.push(p);g.lootAudit.relocated++}else g.lootAudit.blocked++}
   if(!validDrops.length){const q=floorSpot();if(q){validDrops.push(spawnPickup(g,q.x,q.z,randomLootItem(0),q.y));g.lootAudit.added++}}
   if(validDrops.length)g.lootAudit.verified++;else g.lootAudit.missing.push([h.x,h.z]);
  }
  for(const [i,d] of g.fieldDistricts.entries()){
   animal(g,['fox','boar','bear'][i%3],d.x+8,d.z+6);
   if(i%3===0)prop(g,'garage',d.x-9,terrainHeight(d.x-9,d.z),d.z);
   prop(g,'barrel',d.x-5,terrainHeight(d.x-5,d.z),d.z);
  }
  prepareWorldCollisionIndex(g.worldColliders);districtRoads(g);
  const industrial=CITIES.filter(c=>/shipyard|industrial|military|factory/.test(c.type));g.industrialProps=[];
  for(const [i,k] of ['factorywest','factorytower','factorymain','factoryeast'].entries()){const c=industrial[i%Math.max(1,industrial.length)]||CITIES[i],r=Math.hypot(FieldKit.dims[k][0],FieldKit.dims[k][2])*.5+3,s=FieldKit.find(g,c.x+c.r+100,c.z+70*i,r,0,280);if(s){g.industrialProps.push(prop(g,k,s.x,s.y,s.z,true,i%2*Math.PI/2));prepareWorldCollisionIndex(g.worldColliders)}}
  if(g.training){
   strip(g,{x:106,z:CAMP_NORTH-37},{x:106,z:CAMP_NORTH+94},16,0x494c50);
   for(const [i,k] of ['fox','boar','bear'].entries())animal(g,k,-36+i*6,CAMP_NORTH+20);
   for(let i=0;i<5;i++)prop(g,'barrel',-45+i*2,13,CAMP_NORTH+34);
   prop(g,'garage',-55,13,CAMP_NORTH+34);
  }
  prepareWorldCollisionIndex(g.worldColliders);g.installRail?.();if(g.training)dev(g);prepareWorldCollisionIndex(g.worldColliders)
 }
 function dev(g){
  const panel=document.createElement('div');panel.style.cssText='position:fixed;z-index:99999;right:14px;top:75px;background:#10191ff5;color:white;padding:16px;width:300px;font:14px system-ui;border-left:3px solid #edb64b;max-height:75vh;overflow:auto';panel.hidden=true;
  const d=g.dev={panel,enabled:false,fly:false,god:false,clip:true,speed:25,boxes:[],spawned:[],frames:0,time:0};document.body.append(panel);
  const button=(text,fn)=>{const b=document.createElement('button');b.style.cssText='margin:3px;padding:7px;background:#304454;color:white;border:0;cursor:pointer';b.textContent=text;b.onclick=fn;panel.append(b);return b};
  const line=t=>{const l=document.createElement('div');l.style.margin='9px 0';l.textContent=t;panel.append(l);return l};
  line('MODO DESENVOLVEDOR · F9');d.stats=line('');const p=g.player;
  const toggle=(k,label)=>{const b=button(label,()=>{if(k==='fly'&&p.vehicleId>=0)return;d[k]=!d[k];b.style.background=d[k]?'#147863':'#304454';if(k==='fly'){d.eye=p.pos.clone();p.vy=0;close()}});return b};
  function close(){panel.hidden=true;captureGameMouse()}
  toggle('fly','Voo livre');toggle('free','Câmera independente');toggle('noclip','Atravessar');toggle('god','Invencível');toggle('show','Colisões');
  line('WASD · Espaço sobe · Ctrl desce · F10 alterna voo');const slider=document.createElement('input');slider.type='range';slider.min=2;slider.max=240;slider.value=25;slider.oninput=()=>d.speed=+slider.value;panel.append(slider);
  line('Teletransporte');const go=(x,z)=>{if(p.vehicleId>=0)return;p.pos.set(x,terrainHeight(x,z)+1,z);p.vy=0;d.eye=p.pos.clone();close()};
  for(const [n,x,z] of [['Arsenal',0,CAMP_SOUTH],['Pista',92,CAMP_NORTH],['Garagem',0,CAMP_NORTH],['Estação',g.fieldRail?.points[0].x+5,g.fieldRail?.points[0].z]])button(n,()=>go(x,z));
  const select=document.createElement('select');select.style.cssText='color:black;background:white;max-width:100%';for(const c of CITIES)select.add(new Option(c.name));panel.append(select);button('Ir',()=>{const c=CITIES[select.selectedIndex];go(c.x,c.z)});
  line('Gerar no campo');const drop=i=>spawnPickup(g,p.pos.x,p.pos.z,i,terrainHeight(p.pos.x,p.pos.z));
  const weapon=document.createElement('select');weapon.style.cssText=select.style.cssText;for(const [id,w] of ARMORY)weapon.add(new Option(w.name||id,id));panel.append(weapon);
  button('Arma',()=>drop(makeWeapon(weapon.value,RARITIES[2])));button('Munição',()=>{if(ARMORY.get(weapon.value)?.cap)drop(makeAmmo(weapon.value))});
  for(const l of [1,2,3])button('Kit '+l,()=>[makeArmor('vest',l),makeArmor('helmet',l),makeBackpack(l)].forEach(drop));
  for(const [k,n] of [['tank','Tiger II'],['jet','Gripen'],['car','Carro'],['fox','Raposa'],['boar','Javali'],['bear','Urso']])button(n,()=>{const x=p.pos.x+Math.sin(g.camYaw)*13,z=p.pos.z+Math.cos(g.camYaw)*13;if(k==='car')g.spawnCar(x,z);else if(k==='tank'||k==='jet')g.spawnField(k,x,z);else animal(g,k,x,z)});
  button('Recuperar vida',()=>p.hp=100);button('Recarregar',()=>p.slots.forEach(w=>{if(w?.kind==='weapon'&&ARMORY.get(w.typeId)?.cap)w.ammo=magazineSize(w)}));
  const initial=g.vehicles.filter(v=>v.tank||v.jet||g.trainingCars?.includes(v)).map(v=>[v,v.group.position.clone(),v.yaw]);
  button('Reiniciar veículos',()=>{for(const [v,q,yaw] of initial){if(v.occupants.some(Boolean))continue;v.speed=0;v.airborne=false;v.destroyed=false;v.harvest.hp=v.maxHp||250;v.fuel=100;v.collider.removed=false;v.group.visible=true;v.wreckGroup?.removeFromParent();v.fzBurn=false;BattleVehicles.setPose(v,q.x,q.z,yaw,{y:q.y,pitch:0,roll:0})}});
  button('Voltar ao jogo',close);button('Desativar',()=>{d.enabled=d.fly=d.free=d.god=d.show=d.noclip=false;close()});
  d.key=e=>{if(game!==g||!g.training||e.repeat)return;if(e.code==='F9'){e.preventDefault();e.stopImmediatePropagation();if(!panel.hidden){close();return}d.enabled=true;panel.hidden=false;document.exitPointerLock?.();input.keys={};input.mouseDown=false}else if(e.code==='F10'&&d.enabled&&p.vehicleId<0){e.preventDefault();d.fly=!d.fly;d.eye=p.pos.clone();p.vy=0;close()}};
  window.addEventListener('keydown',d.key,true)
 }
 function step(g,dt){
  if(now()>(g.propTick||0)){g.propTick=now()+.22;for(const o of g.props||[]){o.visible=!o.userData.dead&&o.position.distanceToSquared(g.player.pos)<(o.userData.range||150)**2;o.matrixWorldAutoUpdate=o.visible}for(const o of g.fieldHouses||[]){const d=o.position.distanceToSquared(g.player.pos);o.visible=d<150**2;o.matrixWorldAutoUpdate=o.visible;if(o.lodModel){o.lodModel.visible=d>=150**2&&d<750**2;o.lodModel.matrixWorldAutoUpdate=o.lodModel.visible}}}
  for(const door of g.extraDoors||[])if(door.angle!==+door.open)door.tick(dt);
  if(friendBattle?.role!=='guest')for(const a of g.fauna||[])wildlife(g,a,dt);
  const d=g.dev;if(!d)return;const p=g.player;
  d.frames++;d.time+=dt;if(d.time>.5){d.stats.textContent=Math.round(d.frames/Math.max(.001,now()-(d.lastReport||now()-d.time)))+' FPS · '+renderer.info.render.calls+' chamadas · '+d.speed+' m/s';d.lastReport=now();d.frames=d.time=0}
  if(!d.panel.hidden){input.mouseDown=false;input.keys={}}
  if(d.fly){const k=input.keys,f=forwardVec(g.camYaw,g.camPitch),r=new V(-Math.cos(g.camYaw),0,Math.sin(g.camYaw)),q=d.free?d.eye:p.pos;
   const dest=q.clone().addScaledVector(f,dt*d.speed*(!!k.KeyW-!!k.KeyS)).addScaledVector(r,dt*d.speed*(!!k.KeyD-!!k.KeyA));dest.y+=dt*d.speed*(!!k.Space-!!k.ControlLeft);
   if(!d.noclip)dest.y=Math.max(dest.y,terrainHeight(dest.x,dest.z)+.15);
   if(d.noclip||!nearbyColliders(g.worldColliders,dest.x,dest.z,.4).some(c=>!c.removed&&!c.supportOnly&&c.top>dest.y&&(c.bottom??-Infinity)<dest.y+1.7&&circleRectOverlapXZ(dest.x,dest.z,.4,c)))q.copy(dest);
   p.mesh.position.copy(p.pos);p.vy=0;p.onGround=false
  }
  if(d.show||d.boxes.length){const list=d.show?nearbyColliders(g.worldColliders,p.pos.x,p.pos.z,20).filter(c=>!c.removed).slice(0,100):[];for(let i=0;i<Math.max(list.length,d.boxes.length);i++){const c=list[i];if(!d.boxes[i]){const o=new THREE.Box3Helper(new THREE.Box3(),0x45ffaf);d.boxes.push(o);g.scene.add(o)}const o=d.boxes[i];o.visible=!!c;if(c){o.box.min.set(c.minX,c.bottom??c.top-2,c.minZ);o.box.max.set(c.maxX,c.top,c.maxZ)}}}
 }
 function view(g){if(g.dev?.fly&&g.dev.free){camera.position.copy(g.dev.eye);camera.lookAt(g.dev.eye.clone().add(forwardVec(g.camYaw,g.camPitch)))}}
 function dispose(g){if(g.dev){window.removeEventListener('keydown',g.dev.key,true);g.dev.panel.remove()}}
 return {setup,step,dispose,camera:view,hit,rig,aim,motion,engines,track,animal,animalState,applyAnimals,house}
})();
