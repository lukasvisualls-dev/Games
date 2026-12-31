const Expedition=(()=>{
 const V=THREE.Vector3,G=THREE.Group,now=()=>performance.now()/1000;
 function rig(v){
  if(v.helicopter){
   v.rotorRig=[];v.model.updateMatrixWorld(true);
   for(const [re,axis] of [[/^(rotorblade|rotorcrown|rotorhinges|rotorbolts|rotorring|rotorrods|rotorconnecting)/i,new V(0,1,0)],[/^tailrotor(?!stub)/i,new V(1,0,0)]]){
    const meshes=[];v.model.traverse(o=>{if(o.isMesh&&re.test(o.name))meshes.push(o);});
    if(!meshes.length)continue;
    const b=new THREE.Box3();for(const m of meshes)b.union(new THREE.Box3().setFromObject(m));
    const node=new G();node.position.copy(v.model.worldToLocal(b.getCenter(new V())));v.model.add(node);v.model.updateMatrixWorld(true);for(const m of meshes)node.attach(m);v.rotorRig.push({node,axis});
   }return;
  }
  if(v.jet){
   v.gear=[];v.gearState=0;v.model.updateMatrixWorld(true);
   const groups=new Map();
   v.model.traverse(m=>{if(m.isMesh&&/^Landing/.test(m.name)){const k=m.name.match(/^Landing(?:Nose|Left|Right)/)?.[0]||m.name;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}});
   for(const [k,meshes] of groups){const b=new THREE.Box3();for(const m of meshes){const bb=new THREE.Box3().setFromObject(m);b.union(bb)}const q=new G(),mid=b.getCenter(new V());mid.y=b.max.y-.18;v.model.worldToLocal(mid);q.position.copy(mid);v.model.add(q);v.model.updateMatrixWorld(true);for(const m of meshes)q.attach(m);v.gear.push({node:q,base:mid.clone(),k})}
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
 function aim(v,dt,p=game.player){
  const t=p!==game.player&&p.target?.alive?p.target.pos:null,origin=v.group.position;
  const yaw=t?Math.atan2(t.x-origin.x,t.z-origin.z):p===game.player?game.camYaw:v.yaw;
  const pitch=t?Math.atan2(t.y-origin.y,Math.hypot(t.x-origin.x,t.z-origin.z)):p===game.player?game.camPitch:0;
  const a=yaw-v.yaw-v.turret.rotation.y;
  v.turret.rotation.y+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.4*dt,1.4*dt);
  v.gun.rotation.x+=clamp(-clamp(pitch,-.16,.38)-v.gun.rotation.x,-dt,dt);
  v.recoil=Math.max(0,(v.recoil||0)-dt*.75);v.gun.position.z=2.12-v.recoil;
 }
 function motion(v,dt,travel=0,turn=0){
  if(v.tank&&v.treads){for(let i=0;i<2;i++)v.trackTravel[i]=((v.trackTravel[i]+travel+(i?1:-1)*turn*1.3)%.14+.14)%.14;for(const {mesh,side} of v.treads)mesh.morphTargetInfluences[0]=v.trackTravel[side]/.14}
  if(v.jet&&v.gear){const target=v.airborne?1:0;v.gearState+=clamp(target-v.gearState,-dt*.72,dt*.72);const t=v.gearState*v.gearState*(3-2*v.gearState);
   for(const {node,k,base} of v.gear){node.visible=t<.999;node.position.copy(base);node.position.y+=.18*t;if(k==='LandingNose')node.rotation.set(-Math.PI*.52*t,0,0);else node.rotation.set(0,0,(k==='LandingLeft'?1:-1)*Math.PI*.48*t);}}
 }
 function engines(g,p){
  for(const v of g.vehicles){
   if(v.destroyed||!(v.jet||v.tank||v.helicopter))continue;
   if(v.jet){const t=now(),dt=clamp(t-(v.gearClock||t),0,.1);v.gearClock=t;motion(v,dt)}
   if(!v.driver&&!v.airborne||p.distanceToSquared(v.group.position)>380000)continue;
   if(now()>(v.noise||0)){v.noise=now()+(v.jet?.27:.17);AudioSys.play(v.jet||v.helicopter?'turbine':'tracks',v.group.position)}
   if(v.jet&&v.speed>9&&p.distanceToSquared(v.group.position)<40000){
    const q=v.group.localToWorld(new V(0,2,-7.45));FZ2FX.emit(FZ2FX.glow,q.x,q.y,q.z,-Math.sin(v.yaw)*6,0,-Math.cos(v.yaw)*6,.11,[.65,.76,1],.9,.47,.12)
   }
  }
 }
 function bounds(g,x,y,z,w,h,d,extra={}){
  const c={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,...extra};g.worldColliders.push(c);if(c.coastStatic)registerTreeCollider(g.worldColliders,c);return c
 }
 function prop(g,k,x,y,z,solid=true,yaw=0){
  const o=FieldKit.model(k);if(g.lab)o.userData.labBuilding=k.startsWith("factory")||k==="garage";o.position.set(x,y,z);o.rotation.y=yaw;g.scene.add(o);g.props.push(o);o.userData.range=Math.max(...FieldKit.dims[k])>10?750:130;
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
   const [W,H]=FieldKit.dims[k];window.scale.set(w.w/W,w.h/H,1);
  }
 }
 function strip(g,a,b,width,color,route=[a,b]){
  const points=[];for(let j=0;j<route.length-1;j++){const a=route[j],b=route[j+1],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/3));for(let i=0;i<n;i++)points.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}points.push(route.at(-1));
  const verts=[],idx=[];for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],yaw=Math.atan2(b.x-a.x,b.z-a.z);
   for(const k of [-1,1]){const x=p.x+k*width/2*Math.cos(yaw),z=p.z-k*width/2*Math.sin(yaw);verts.push(x,terrainHeight(x,z)+.045,z)}const j=i*2;if(i)idx.push(j-2,j,j-1,j-1,j,j+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));m.receiveShadow=true;g.scene.add(m);
  for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];g.world.roads.push({a,b,dx:b.x-a.x,dz:b.z-a.z,len:Math.hypot(b.x-a.x,b.z-a.z),kind:'dirt',fieldAccess:true})}
 }
 const span=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cell=(x,z)=>x+','+z;
 function roadPlanner(g){
  const indexed=treeColliderIndexes.get(g.worldColliders),extra=new Map();
  for(const c of treeColliderNonTrees.get(g.worldColliders)||[]){if(c.removed||c.supportOnly)continue;
   for(let x=Math.floor(c.minX/16);x<=Math.floor(c.maxX/16);x++)for(let z=Math.floor(c.minZ/16);z<=Math.floor(c.maxZ/16);z++){const k=cell(x,z);if(!extra.has(k))extra.set(k,[]);extra.get(k).push(c)}}
  const h=(x,z)=>Math.max(1.72,terrainHeight(x,z)+.19);
  function open(x,z,r=3.75){
   if(Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-20)return false;
   const y=h(x,z);
   for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){
    for(const list of [indexed?.get(cell(i,j)),extra.get(cell(i,j))])for(const c of list||[]){
     if(c.removed||c.supportOnly||c.rail||c.bridgePier||c.top<y+.15||(c.bottom??-Infinity)>y+4.5)continue;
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
 function districtRoads(g){
  const plan=roadPlanner(g),original=g.world.roads.filter(r=>r.a&&r.b);g.fieldRoadAudit=[];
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
 // No expedition animals. Keep the wire format for empty fauna frames.
 function hit(){return false}
 function animalState(){return []}
 function applyAnimals(g,state){return Array.isArray(state)&&state.length===0}
 function setup(g){
  g.props=[];g.fauna=[];g.extraDoors=[];
  const homes=g.world.houses.filter(h=>h.fieldKit);homes.forEach((h,i)=>{const start308=g.scene.children.length,coll308=g.worldColliders.length;house(g,h,i);if(g.lab){for(const o of g.scene.children.slice(start308))o.userData.lab308="homes";for(const c of g.worldColliders.slice(coll308))c.labHome=true;}});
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
  if(FZ311War.isActive(g)){g.industrialProps=[];return;}
  for(const [i,d] of g.fieldDistricts.entries()){

   if(i%3===0)prop(g,'garage',d.x-9,terrainHeight(d.x-9,d.z),d.z);
   prop(g,'barrel',d.x-5,terrainHeight(d.x-5,d.z),d.z);
  }
  prepareWorldCollisionIndex(g.worldColliders);districtRoads(g);
  const industrial=CITIES.filter(c=>/shipyard|industrial|military|factory/.test(c.type));g.industrialProps=[];
  for(const [i,k] of ['factorywest','factorytower','factorymain','factoryeast'].entries()){const c=industrial[i%Math.max(1,industrial.length)]||CITIES[i],r=Math.hypot(FieldKit.dims[k][0],FieldKit.dims[k][2])*.5+3,s=FieldKit.find(g,c.x+c.r+100,c.z+70*i,r,0,280);if(s){g.industrialProps.push(prop(g,k,s.x,s.y,s.z,true,i%2*Math.PI/2));prepareWorldCollisionIndex(g.worldColliders)}}
  if(g.training){
   strip(g,{x:106,z:CAMP_NORTH-37},{x:106,z:CAMP_NORTH+94},16,0x494c50);

   for(let i=0;i<5;i++)prop(g,'barrel',-45+i*2,13,CAMP_NORTH+34);
   prop(g,'garage',-55,13,CAMP_NORTH+34);
  }
  if(g.training)dev(g);prepareWorldCollisionIndex(g.worldColliders)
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
  for(const [n,x,z] of [['Arsenal',0,CAMP_SOUTH],['Pista',92,CAMP_NORTH],['Garagem',0,CAMP_NORTH]])button(n,()=>go(x,z));
  const select=document.createElement('select');select.style.cssText='color:black;background:white;max-width:100%';for(const c of CITIES)select.add(new Option(c.name));panel.append(select);button('Ir',()=>{const c=CITIES[select.selectedIndex];go(c.x,c.z)});
  line('Gerar no campo');const drop=i=>spawnPickup(g,p.pos.x,p.pos.z,i,terrainHeight(p.pos.x,p.pos.z));
  const weapon=document.createElement('select');weapon.style.cssText=select.style.cssText;for(const [id,w] of ARMORY)weapon.add(new Option(w.name||id,id));panel.append(weapon);
  button('Arma',()=>drop(makeWeapon(weapon.value,RARITIES[2])));button('Munição',()=>{if(ARMORY.get(weapon.value)?.cap)drop(makeAmmo(weapon.value))});
  for(const l of [1,2,3])button('Kit '+l,()=>[makeArmor('vest',l),makeArmor('helmet',l),makeBackpack(l)].forEach(drop));
  for(const [k,n] of [['tank','Tiger II'],['jet','Gripen'],['car','Carro']])button(n,()=>{const x=p.pos.x+Math.sin(g.camYaw)*13,z=p.pos.z+Math.cos(g.camYaw)*13;if(k==='car')g.spawnCar(x,z);else g.spawnField(k,x,z)});
  button('Recuperar vida',()=>p.hp=100);button('Recarregar',()=>p.slots.forEach(w=>{if(w?.kind==='weapon'&&ARMORY.get(w.typeId)?.cap)w.ammo=magazineSize(w)}));
  const initial=g.vehicles.filter(v=>v.tank||v.jet||g.trainingCars?.includes(v)).map(v=>[v,v.group.position.clone(),v.yaw]);
  button('Reiniciar veículos',()=>{for(const [v,q,yaw] of initial){if(v.occupants.some(Boolean))continue;v.speed=0;v.airborne=false;v.destroyed=false;v.harvest.hp=v.maxHp||250;v.fuel=100;v.collider.removed=false;v.group.visible=true;v.wreckGroup?.removeFromParent();v.fzBurn=false;BattleVehicles.setPose(v,q.x,q.z,yaw,{y:q.y,pitch:0,roll:0})}});
  button('Voltar ao jogo',close);button('Desativar',()=>{d.enabled=d.fly=d.free=d.god=d.show=d.noclip=false;close()});
  d.key=e=>{if(game!==g||!g.training||e.repeat)return;if(e.code==='F9'){e.preventDefault();e.stopImmediatePropagation();if(!panel.hidden){close();return}d.enabled=true;panel.hidden=false;document.exitPointerLock?.();input.keys={};input.mouseDown=false}else if(e.code==='F10'&&d.enabled&&p.vehicleId<0){e.preventDefault();d.fly=!d.fly;d.eye=p.pos.clone();p.vy=0;close()}};
  window.addEventListener('keydown',d.key,true)
 }
 function step(g,dt){
  if(now()>(g.propTick||0)){g.propTick=now()+.22;for(const o of g.props||[]){o.visible=!o.userData.dead&&o.position.distanceToSquared(g.player.pos)<(o.userData.range||150)**2;o.matrixWorldAutoUpdate=o.visible}for(const o of g.fieldHouses||[]){const d=o.position.distanceToSquared(g.player.pos);o.visible=d<150**2;o.matrixWorldAutoUpdate=o.visible;if(o.lodModel){o.lodModel.visible=d>=150**2&&d<750**2;o.lodModel.matrixWorldAutoUpdate=o.lodModel.visible}}}
  if(g.lab?.homes!==false)for(const door of g.extraDoors||[])if(door.angle!==+door.open)door.tick(dt);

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
 return {setup,step,dispose,camera:view,hit,rig,aim,motion,engines,animalState,applyAnimals,house}
})();

