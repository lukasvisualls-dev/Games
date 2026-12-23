// Battle Royale events. Host owns resources and timing; guests render snapshots.
const BattleEvents=(()=>{
 const colors={destino:0x58ddff,inimigo:0xff6575,loot:0xffd367,veiculo:0x8ff0a5};
 const types=Object.keys(colors),grenades=['Smoke','Flashbang','Distração','Explosiva'];
 const ui=id=>document.getElementById(id);
 const missions=[
 ['Busca por suprimentos','Abra 3 baús durante a partida.',3,'baús','chest'],
 ['Eliminação','Elimine 3 adversários.',3,'eliminações','kill'],
 ['Sobrevivência','Sobreviva 90 segundos após aceitar.',90,'s','survive'],
 ['Exploração','Percorra 300 m a pé.',300,'m','walk'],
 ['Caminhada','Percorra 500 m a pé.',500,'m','walk'],
 ['Busca de recursos','Abra 2 baús para receber materiais.',2,'baús','chest'],
 ['Piloto','Percorra 300 m em um veículo.',300,'m','drive']
 ];
 const playerState=p=>p.events??={contract:0,mission:0,progress:0,key:0,grenades:0,grenade:0,counts:[0,0,0,0],equipped:false,throwSeq:0,ping:null};
 function credit(p,kind,amount){
  if(!p?.alive||game.training||game.matchEnded||game.victory||p.phase!=='playing'||friendBattle?.role==='guest'||!Number.isFinite(amount)||amount<=0)return;
  const s=playerState(p),m=missions[s.mission];if(!s.contract||s.contract===4||m[4]!==kind)return;
  s.progress=Math.min(m[2],s.progress+amount);
  if(s.progress>=m[2]){s.contract=4;s.key=Math.min(3,s.key+1);const materials=friendBattle?.role==='host'&&p===friendBattle.humans[1]?friendBattle.materials:game.materials;materials.wood=Math.min(MAT_MAX,materials.wood+100);}
  else if(s.mission===0)s.contract=1+s.progress;
 }
 function trackContracts(dt){for(const p of friendBattle?.humans||[game.player]){if(!p?.alive||p.phase!=='playing')continue;const prior=p.contractPos;p.contractPos={x:p.pos.x,z:p.pos.z};credit(p,'survive',dt);if(prior){const d=Math.hypot(prior.x-p.pos.x,prior.z-p.pos.z);if(d<=Math.max(2,dt*100))credit(p,p.vehicleId>=0?'drive':'walk',d);}}}

 function equipped(p){return !!p?.events?.equipped;}
 function heldItem(p){return equipped(p)?makeGrenade(p.events.grenade):null;}
 function grant(p,i,n=1){const s=playerState(p);if(!Number.isInteger(i)||i<0||i>3||s.grenades>=12)return false;const k=Math.min(n,12-s.grenades);s.counts[i]+=k;s.grenades+=k;return k>0;}
 function stow(p){if(!equipped(p))return false;p.events.equipped=false;if(p===game?.player)aim(false);return true;}
 function target(p,yaw,pitch){const d=clamp(14+pitch*12,4,24),x=clamp(p.pos.x+Math.sin(yaw)*d,-HALF_WORLD+1,HALF_WORLD-1),z=clamp(p.pos.z+Math.cos(yaw)*d,-HALF_WORLD+1,HALF_WORLD-1);return [x,groundAt(x,z,p.pos.y)+.2,z];}
 function arc(f,t){return new THREE.Vector3(f.from[0]+(f.x-f.from[0])*t,f.from[1]+(f.y-f.from[1])*t+Math.sin(Math.PI*t)*4,f.from[2]+(f.z-f.from[2])*t);}
 function throwGrenade(p,yaw,pitch){const s=playerState(p),e=state();if(!s.equipped||!s.counts[s.grenade]||e.effects.length>=12||p.vehicleId>=0||e.time<(p.throwReady||0))return false;
  const [x,y,z]=target(p,yaw,pitch);s.counts[s.grenade]--;s.grenades--;s.throwSeq++;p.throwReady=e.time+.45;p.swingT=.4;
  e.effects.push({id:++e.serial,kind:s.grenade,x,z,y,left:1,flight:true,from:[p.pos.x,p.pos.y+1.4,p.pos.z],owner:(friendBattle?.humans||[game.player]).indexOf(p)});return true;}
 function botThrow(p,kind,yaw,distance){const e=state();if(![1,2,3].includes(kind)||!e||e.effects.length>=12||e.time<(p.throwReady||0))return false;const [x,y,z]=target(p,yaw,clamp((distance-14)/12,-1,1));p.throwReady=e.time+4;e.effects.push({id:++e.serial,kind,x,z,y,left:1,flight:true,from:[p.pos.x,p.pos.y+1.4,p.pos.z],owner:-(p.index+2)});return true;}
 function tickEffects(dt){const e=state();for(const f of e.effects){if(!f.flight){f.left-=dt;continue;}const prev=arc(f,clamp(1-f.left,0,1));f.left-=dt;const v=arc(f,clamp(1-f.left,0,1));const hit=BattleAssets.solidAt(v.x,v.z,v.y,.1)||nearbyColliders(game.worldColliders,v.x,v.z,.1).some(a=>!a.supportOnly&&v.x>=a.minX&&v.x<=a.maxX&&v.z>=a.minZ&&v.z<=a.maxZ&&v.y<a.top&&v.y>=(a.bottom??-Infinity));if(hit||f.left<=0){const q=hit?prev:v;f.flight=false;f.x=q.x;f.y=q.y;f.z=q.z;f.left=[10,3,7,.65][f.kind];if(f.kind===3){const owner=f.owner<=-2?game.bots[-f.owner-2]:(friendBattle?.humans||[game.player])[f.owner];if(owner)for(const ent of livingEntities()){if(ent===owner||ent.phase!=='playing')continue;const d=ent.pos.distanceTo(q);if(d<7)damageEntity(ent,Math.max(0,85*(1-d/7)),owner,true,'frag',false,q);}}}}e.effects=e.effects.filter(f=>f.left>0);}
 let aiming=false;
 function aim(active){aiming=active;if(!active){const e=state();if(e?.aimGuide)e.aimGuide.root.visible=false;ui('throwableImpact').hidden=true;}}
 function makeAimGuide(scene){
  const root=new THREE.Group(),material=new THREE.MeshBasicMaterial({color:0xff303d,transparent:true,opacity:.93}),tube=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.045,1,8),material,24);tube.frustumCulled=false;root.add(tube);
  const marker=new THREE.Group(),ring=new THREE.Mesh(new THREE.RingGeometry(.79,.88,48),new THREE.MeshBasicMaterial({color:0xff303d,side:THREE.DoubleSide,transparent:true,opacity:.95,depthWrite:false})),disc=new THREE.Mesh(new THREE.CircleGeometry(.79,48),new THREE.MeshBasicMaterial({color:0xff303d,side:THREE.DoubleSide,transparent:true,opacity:.13,depthWrite:false}));ring.rotation.x=disc.rotation.x=-Math.PI/2;ring.position.y=.014;marker.add(disc,ring);root.add(marker);root.visible=false;root.name='throwable-visual-guide';scene.add(root);return {root,tube,marker};
 }
 function drawAimGuide(guide,points){
  const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),mid=new THREE.Vector3(),scale=new THREE.Vector3();
  for(let i=0;i<24;i++){const a=points[i],b=points[i+1];dir.subVectors(b,a);const length=dir.length();mid.copy(a).lerp(b,.5);q.setFromUnitVectors(up,dir.normalize());matrix.compose(mid,q,scale.set(1,length+.005,1));guide.tube.setMatrixAt(i,matrix);}
  guide.tube.instanceMatrix.needsUpdate=true;guide.marker.position.copy(points[24]);guide.marker.position.y+=.035;guide.root.visible=true;
 }
 function renderAim(){
  const e=state(),p=game.player,label=ui('throwableImpact');if(invOpen||bigMapOpen||!equipped(p)||!p.alive)aiming=false;
  const show=aiming&&equipped(p)&&p.alive&&p.phase==='playing'&&!invOpen&&!bigMapOpen&&!game.victory&&!game.matchEnded&&document.pointerLockElement===canvas&&!BattleVehicles.current(p);
  if(!show){if(e.aimGuide)e.aimGuide.root.visible=false;label.hidden=true;return;}
  if(!e.aimGuide)e.aimGuide=makeAimGuide(game.scene);
  const [x,y,z]=target(p,game.camYaw,game.camPitch),f={x,y,z,from:[p.pos.x,p.pos.y+1.4,p.pos.z]};
  drawAimGuide(e.aimGuide,Array.from({length:25},(_,i)=>arc(f,i/24)));
  const screen=e.aimGuide.marker.position.clone().project(camera);label.hidden=!(screen.z>=-1&&screen.z<=1&&Math.abs(screen.x)<.85&&Math.abs(screen.y)<.85);
  if(!label.hidden){label.style.left=(screen.x*.5+.5)*100+'%';label.style.top=(-screen.y*.5+.5)*100+'%';}
 }

 const validPoint=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=HALF_WORLD&&Math.abs(z)<=HALF_WORLD;
 const state=()=>game?.events;
 function init(g){aiming=false;
  g.events={time:0,drops:[],signals:[null,null],vaults:[],effects:[],serial:0,spectator:false,target:null,hudAt:0};
  const e=g.events;playerState(g.player);
  e.hemi=g.scene.children.find(o=>o.isHemisphereLight);e.sun=g.scene.children.find(o=>o.isDirectionalLight);
  e.day=new THREE.Color(0x9fd6f2);e.night=new THREE.Color(0x344b72);
  // Reuse proven chest positions; no extra random map geometry or collision costs.
  if(!g.training){
   const pool=g.chests.filter(c=>Math.abs(c.x)<HALF_WORLD*.75&&Math.abs(c.z)<HALF_WORLD*.75);
   const rotated=pool.slice(Math.floor(pool.length*.33)).concat(pool.slice(0,Math.floor(pool.length*.33)));
   const vaults=[...new Set([...rotated,...g.chests])].slice(0,3);
   vaults.forEach((c,i)=>{c.eventKind='vault';c.eventIndex=i;c.mat.color.setHex(0x8560b3);e.vaults.push(c);});
   e.flights=[];const plan=airdropPlan();
   plan.forEach((slots,phase)=>{
    const plane=makeBus(g.scene,true);plane.visible=false;
    const flight={phase,slots,plane,route:null,drops:[],scheduled:false};e.flights.push(flight);
    for(const slot of slots){
     const c=makeDrop(g,e,e.drops.length);g.chests.push(c);
     c.dropPhase=phase;c.slot=slot;c.plane=plane;
     e.drops.push(c);flight.drops.push(c);
    }
   });

  }
  if(!g.training)prepareDrops();
  ui('eventCompass').hidden=false;ui('eventInfo').hidden=false;ui('eventDropStatus').hidden=g.training;ui('eventPingStatus').hidden=false;ui('eventWorldMarkers').replaceChildren();ui('eventSpectate').hidden=true;ui('eventSpectateBar').hidden=true;
 }
 function makeDrop(g,e,index){
     const c=new Chest(g.scene,0,0,0);c.eventKind='drop';c.eventIndex=index;c.eventAt=Infinity;
     c.mat.color.setHex(0x43a9de);c.group.visible=false;c.site=null;c.skipped=false;
     c.lootSeed=Math.floor(Math.random()*4294967296);c.canopy=makeGlider(0xf6c451);c.canopy.position.y=3;c.group.add(c.canopy);
     c.supplySmoke=new THREE.Group();c.supplySmoke.visible=false;
     for(let n=0;n<6;n++){const puff=new THREE.Mesh(e.smokeGeometry??=new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:n%2?0xe83b35:0xc51e26,transparent:true,opacity:0,depthWrite:false}));c.supplySmoke.add(puff);}
     c.group.add(c.supplySmoke);return c;
 }
 // Sinalizadora. Cada jogador pode ter uma entrega pendente. As cinco
 // rotas da zona continuam usando seu próprio relógio e sequência de loot.
 const SIGNAL_DELAY=7;
 function signalOwner(p){return friendBattle?.humans?.indexOf(p)??(p===game.player?0:-1);}
 function signalSite(p,e){
  // Busca em espiral do lado de fora de prédios, sem encostar em outra caixa.
  for(let i=0;i<256;i++){
   const angle=i*2.39996323,r=9+5*Math.sqrt(i),x=p.pos.x+Math.cos(angle)*r,z=p.pos.z+Math.sin(angle)*r;
   if(!validPoint(x,z)||Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-5)continue;
   if(e.drops.some(c=>c.site&&!c.skipped&&Math.hypot(c.x-x,c.z-z)<9)||
      e.signals.some(c=>c&&!c.opened&&Math.hypot(c.x-x,c.z-z)<9))continue;
   const y=supplyGround(x,z);
   if(y!==null&&!game.chests.some(c=>!c.eventKind&&Math.hypot(c.x-x,c.z-z)<4))return {x,y,z};
  }
  return null;
 }
 function makeBeacon(){
  const size=64,data=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
   const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32;
   const core=Math.max(0,1-r*7);
   data.set([255,18+220*core,6+190*core,255*Math.max(0,Math.min(1,(1-r)**2*1.45+core))*(r<1)],i*4);
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
  const o=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));
  o.visible=false;game.scene.add(o);return o;
 }
 function setSignal(slot,site,from,at,opened){
  const e=state();
  let c=e.signals[slot];
  if(!c){
   c=makeDrop(game,e,8+slot);
   c.signal=slot;c.beacon=makeBeacon();c.plane=makeBus(game.scene,true);c.plane.visible=false;
   e.signals[slot]=c;
   // Estas caixas são replicadas pelo evento, sem alterar os índices dos baús do mapa.
   e.signalChests=game.chests.concat(e.signals.filter(Boolean));
  }
  if(c.eventAt!==at){
   c.eventAt=at;setSite(c,{x:site.x,y:site.y,z:site.z});
   c.from={x:from.x,y:from.y,z:from.z};c.lid.rotation.x=0;c.group.visible=false;c.supplySmoke.visible=false;
   c.route={start:at,end:at+7,travel:42*SIGNAL_DELAY,speed:42,x:site.x,z:site.z,dx:slot?-1:1,dz:0,alt:Math.max(site.y,from.y)+86};
   c.lootSeed=(Math.floor(1000*at)+slot)>>>0;
  }
  c.opened=opened;
  return c;
 }
 function requestSupply(p,from,aim){
  const e=state(),slot=signalOwner(p),w=p.weapon;
  if(!e||slot<0||slot>1||friendBattle?.role==='guest'||game.matchEnded||game.victory||!p.alive||p.phase!=='playing'||
     w?.typeId!=='flare'||w.ammo!==1||w.reload>0||p.fireCooldown>0)return false;
  const s=playerState(p),fail=code=>{s.signalError=code;s.signalUntil=e.time+2;return false;};
  if(e.signals[slot]&&!e.signals[slot].opened)return fail(3);
  if(!(game.camPitch>=Math.PI/4&&aim.y-from.y>18&&validPoint(from.x,from.z)))return fail(1);
  // Check the character's firing line as well as the camera in third person.
  const overhead=nearbyColliders(game.worldColliders,from.x,from.z,1);
  for(let y=from.y+.2;y<from.y+18;y+=.2){
   if(BattleAssets.solidAt(from.x,from.z,y)||
      overhead.some(a=>!a.supportOnly&&from.x>=a.minX&&from.x<=a.maxX&&from.z>=a.minZ&&from.z<=a.maxZ&&y<=a.top&&y>=(a.bottom??-Infinity)))return fail(1);
  }
  const site=signalSite(p,e);
  if(!site)return fail(2);
  setSignal(slot,site,from,e.time+SIGNAL_DELAY,false);
  s.signalError=0;s.signalUntil=0;return true;
 }
 function signalLoot(seed){
  const items=dropLoot(7,seed);
  const rifles=['akm','fuzil','m16','sniper','m24','mk14','aug'];
  items.push(makeWeapon(rifles[seed%rifles.length],RARITIES[3+(seed>>>4)%2]));
  return items;
 }
 function interactionChests(){return state()?.signalChests||game.chests;}
 function allDrops(e){return e.signals?.some(Boolean)?e.drops.concat(e.signals.filter(Boolean)):e.drops;}
 function drawPlane(plane,r,time){
  plane.visible=!!r&&time>=r.start-r.travel/r.speed&&time<=r.end;
  if(!plane.visible)return;
  const distance=(time-r.start)*r.speed;
  plane.position.set(r.x+r.dx*distance,r.alt,r.z+r.dz*distance);
  plane.rotation.y=Math.atan2(r.dx,r.dz);
 }
 function drawSignal(c,time,dt){
  drawPlane(c.plane,c.route,time);
  const age=time-c.eventAt+SIGNAL_DELAY;
  c.beacon.visible=age>=0&&time<c.eventAt;
  if(c.beacon.visible){
   const f=1-(1-Math.min(1,age/1.25))**2;
   c.beacon.position.set(c.from.x+(c.x-c.from.x)*f,c.from.y+(c.route.alt-24-c.from.y)*f,c.from.z+(c.z-c.from.z)*f);
   c.beacon.scale.setScalar(3+f*(6+Math.sin(age*6)*.7));
  }
  if(time>=c.eventAt)c.update(dt,time);
 }
 function validSignals(v){
  return Array.isArray(v)&&v.length===2&&v.every(c=>c===null||
    c&&typeof c.opened==='boolean'&&Number.isFinite(c.at)&&c.at>=SIGNAL_DELAY&&c.at<=36000+SIGNAL_DELAY&&
    [c.site,c.from].every(q=>q&&validPoint(q.x,q.z)&&Number.isFinite(q.y)&&Math.abs(q.y)<10000));
 }


 function active(c){return c.eventKind!=='drop'||!!c.site&&!c.skipped&&(state()?.time??0)>=c.eventAt+12;}
 function visible(c){return c.eventKind!=='drop'||!!c.site&&!c.skipped&&(state()?.time??0)>=c.eventAt;}
 function setSite(c,v){c.site=v;c.x=v.x;c.z=v.z;c.baseY=v.y;c.group.position.set(v.x,v.y,v.z);}
 function supplyGround(x,z){
  const r=4;
  if(activeMapId==='serra'&&BattleAssets.scans.some(s=>!s.decorative&&!s.terrainScan&&Math.abs(x-s.x)<=s.width/2+r&&Math.abs(z-s.z)<=s.depth/2+r))return null;
  const base=(px,pz)=>activeMapId==='serra'?arenaGroundBase(px,pz):terrainHeight(px,pz);
  const y=base(x,z);if(!Number.isFinite(y)||y<.5)return null;
  const overlap=a=>x>=a.minX-r&&x<=a.maxX+r&&z>=a.minZ-r&&z<=a.maxZ+r;
  if(nearbyColliders(game.worldColliders,x,z,r).some(a=>overlap(a)&&a.top>y+.25))return null;
  for(const [dx,dz]of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]]){
   const px=x+dx,pz=z+dz,g=base(px,pz);if(!Number.isFinite(g)||g<.5||Math.abs(g-y)>1.2||Math.abs(groundAt(px,pz,g+2)-g)>.25||BattleAssets.blockedAt(px,pz,g,.65,2.2))return null;
  }
  return y;
 }
 function airdropPlan(random=Math.random){
  const two=()=>random()<.5,pair=()=>[[0,1],[0,2],[1,2]][Math.floor(random()*3)],one=()=>[Math.floor(random()*3)];
  const second=two();
  return [two()?pair():one(),second?pair():one(),!second||two()?pair():one(),one(),[1]];
 }
 function dropLoot(ordinal,seed){
  let n=seed>>>0;const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const gear=[['helmet',makeArmor],['vest',makeArmor],['backpack',(_,l)=>makeBackpack(l)]],mask=1+Math.floor(rand()*7),level=()=>{const x=rand();return x<.3?1:x<.7?2:3;};
  const out=[makeHeal('bandagem'),makeHeal('medkit'),makeHeal('escudo')];
  gear.forEach(([k,make],i)=>{if(mask&(1<<i))out.push(make(k,level()));});
  let weapon=null;
  if(ordinal<=2&&rand()<.65)weapon='fuzil';
  if(ordinal>=3&&ordinal<=4&&rand()<.65)weapon=rand()<.5?'fuzil':'sniper';
  if(ordinal===6||ordinal===5&&rand()<.5)weapon='sniper';
  if(weapon)out.push(makeWeapon(weapon,RARITIES[rand()<.5?3:4]));
  return out;
 }
 function scheduleFlight(f,e,z){
  const final=f.phase===4,center={x:z.targetX,z:z.targetZ},radius=final?Math.max(8,z.radius*.35):z.targetRadius;
  const previous=e.drops.filter(c=>c.site&&c.dropPhase<f.phase&&!c.skipped);
  const slots=f.slots,offsets=[-.72,0,.72], candidates=[];
  const desired=[200,150,100,60,30][f.phase]*WORLD_SIZE/800;
  for(let i=0;i<480;i++){
   const angle=Math.random()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle),off=final?0:(Math.random()-.5)*radius*.70;
   const cx=center.x-dz*off,cz=center.z+dx*off,span=Math.sqrt(Math.max(0,radius*radius-off*off))*.94;
   const points=slots.map(slot=>({x:cx+dx*span*offsets[slot],z:cz+dz*span*offsets[slot]}));
   if(final&&i>0){const a=i*2.3999632297,dist=Math.min(radius,1+Math.floor(i/12)*2);points[0]={x:center.x+Math.cos(a)*dist,z:center.z+Math.sin(a)*dist};}
   if(points.some(p=>!validPoint(p.x,p.z)||Math.abs(p.x)>HALF_WORLD-5||Math.abs(p.z)>HALF_WORLD-5||!z.contains(p.x,p.z)))continue;
   const ds=points.flatMap(p=>previous.map(c=>Math.hypot(c.x-p.x,c.z-p.z)));
   if(points.length===2)ds.push(Math.hypot(points[0].x-points[1].x,points[0].z-points[1].z));
   const score=final?-Math.hypot(points[0].x-center.x,points[0].z-center.z):ds.length?Math.min(...ds)+Math.random()*Math.min(10,desired*.02):Math.random();
   candidates.push({points,dx,dz,span,score});
  }
  candidates.sort((a,b)=>b.score-a.score);
  let selected=null;
  for(const c of candidates){const sites=c.points.map(p=>({...p,y:supplyGround(p.x,p.z)}));if(sites.every(p=>p.y!==null)){selected={...c,sites};break;}}
  if(!selected){
   const sites=[];
   for(let i=0;i<1200;i++){const a=i*2.3999632297,r=radius*.94*Math.sqrt(i/1200),x=center.x+Math.cos(a)*r,zp=center.z+Math.sin(a)*r;
    if(!validPoint(x,zp)||Math.abs(x)>HALF_WORLD-5||Math.abs(zp)>HALF_WORLD-5||!z.contains(x,zp))continue;
    const y=supplyGround(x,zp);if(y!==null)sites.push({x,z:zp,y});if(sites.length>=100)break;
   }
   if(sites.length>=slots.length){const first=sites[0],last=slots.length===2?sites.reduce((best,p)=>Math.hypot(p.x-first.x,p.z-first.z)>Math.hypot(best.x-first.x,best.z-first.z)?p:best,first):first;
    const d=Math.hypot(last.x-first.x,last.z-first.z);selected={sites:slots.length===2?[first,last]:[first],dx:d?(last.x-first.x)/d:1,dz:d?(last.z-first.z)/d:0,span:radius*.94};
   }else{f.scheduled=true;f.drops.forEach(c=>{c.skipped=true;});return;}
  }
  const first=selected.sites[0],last=selected.sites.at(-1),speed=Math.max(20,WORLD_SIZE/800*25);
  const start=e.time+(f.phase===0?45:Math.min(5,Math.max(1,z.timer*.18))),gap=selected.sites.length>1?Math.hypot(last.x-first.x,last.z-first.z)/speed:0;
  const travel=Math.max(speed*8,selected.span*(1+offsets[slots[0]])+speed*2),after=Math.max(8,(selected.span*(1-offsets[slots.at(-1)]))/speed+2),alt=Math.max(...selected.sites.map(p=>p.y))+72;
  f.route={x:first.x,z:first.z,dx:selected.dx,dz:selected.dz,speed,start,end:start+gap+after,alt,travel};
  f.scheduled=true;f.drops.forEach((c,i)=>{setSite(c,selected.sites[i]);c.eventAt=start+(i?gap:0);});
 }
 function prepareDrops(){
  const e=state();if(!e||friendBattle?.role==='guest'||game.training||game.customRules?.storm===false)return;
  const z=game.zone,f=e.flights?.[z.phaseIndex];if(f&&!f.scheduled&&z.state!=='done')scheduleFlight(f,e,z);
  for(const c of e.drops){
   if(!c.site||c.opened||c.skipped||c.landed)continue;
   if(!c.released&&e.time>=c.eventAt){
    if(!z.contains(c.x,c.z)||supplyGround(c.x,c.z)===null){c.skipped=true;continue;}
    c.released=true;c.ordinal=(e.releasedCount=(e.releasedCount||0)+1);
   }
   if(c.released&&e.time>=c.eventAt+12)c.landed=true;
  }
 }
 function advance(dt){const e=state();if(!e)return;e.time=Math.min(36000,e.time+dt);prepareDrops();trackContracts(dt);tickEffects(dt);}
 function supplySound(){let best=0;for(const f of [...(state()?.flights||[]),...(state()?.signals||[])])if(f?.plane.visible)best=Math.max(best,AudioSys.spatial('airplane',f.plane.position)?.gain||0);return best;}

 // Small bounded red plume, driven by the same authoritative clock on both peers.
 const smokeFrustum=new THREE.Frustum(),smokeMatrix=new THREE.Matrix4(),smokeBounds=new THREE.Sphere(new THREE.Vector3(),10);
 function supplySmoke(c,t){
  if(!c.supplySmoke)return;
  const plume=c.supplySmoke,p=game?.player?.pos;
  const d2=p?(p.x-c.x)**2+(p.z-c.z)**2:Infinity;
  plume.visible=t>=12&&!c.opened&&d2<=22500;
  if(!plume.visible)return;
  smokeBounds.center.set(c.x,c.baseY+7,c.z);
  plume.visible=smokeFrustum.intersectsSphere(smokeBounds);
  if(!plume.visible)return;
  const count=d2<=900?6:3;
  for(let i=0;i<plume.children.length;i++){
   const puff=plume.children[i];
   puff.visible=i<count;
   if(!puff.visible)continue;
   const f=((t-12)*.23+i/count)%1;
   const size=.8+f*2.0;
   puff.position.set(Math.sin(f*5+i)*f*.7,1.2+f*12,Math.cos(f*4+i)*f*.7);
   puff.scale.set(size,size*1.35,size);
   puff.material.opacity=.62*Math.sin(Math.PI*Math.min(.99,f+.08));
  }
 }
 function weatherAt(seconds){
 const time=Math.max(0,seconds),phase=Math.floor(time/120)%4,blend=Math.min(1,time%120/12),prev=(phase+3)%4;
 const mix=a=>a[prev]+(a[phase]-a[prev])*blend;
 return {name:['Céu limpo','Nublado','Chuva','Neblina'][phase],strength:time<12?0:mix([0,.4,1,.75]),rain:mix([0,0,1,0]),fog:time<12?0:mix([0,.04,.28,1])};
 }
 function weatherParticles(e,w,dt){
 if(w.rain<.01){if(e.rainMesh)e.rainMesh.visible=false;return;}
 const count=480;
 if(!e.rainMesh){const geom=new THREE.BufferGeometry(),positions=new Float32Array(count*6);geom.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));e.rainMesh=new THREE.LineSegments(geom,new THREE.LineBasicMaterial({color:0xb9d5e2,transparent:true,opacity:.22,depthWrite:false}));e.rainMesh.frustumCulled=false;game.scene.add(e.rainMesh);e.rainSeeds=Array.from({length:count},(_,i)=>[(i*0.61803398875%1), (i*0.754877666%1),(i*0.56984029%1)]); }
 const mesh=e.rainMesh,origin=camera.position,positions=mesh.geometry.attributes.position,step=e.time*15;
 mesh.visible=true;mesh.material.opacity=.12+w.rain*.28;
 for(let i=0;i<count;i++){const seed=e.rainSeeds[i],x=origin.x+(seed[0]-.5)*46,z=origin.z+(seed[1]-.5)*46,y=origin.y-8+((seed[2]*30-step)%30+30)%30;
 const ground=activeMapId==='serra'?arenaGroundBase(x,z):terrainHeight(x,z);
 let covered=y<ground+.12; if(!covered){for(const c of nearbyColliders(game.worldColliders,x,z,.05)){if(Number.isFinite(c.top)&&c.top>y&&c.top<ground+30&&circleRectOverlapXZ(x,z,.05,c)){covered=true;break;}}}
 const h=covered?0:.45+w.rain*.5;positions.setXYZ(i*2,x,y,z);positions.setXYZ(i*2+1,x+h*.16,y+h,z+h*.06);
 }
 positions.needsUpdate=true;
 }
 function cloudLayer(e,weather,dark){
  if(!e.clouds){
   const bytes=new Uint8Array(256*256*4);
   let seed=2091;
   for(let i=0;i<bytes.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    bytes[i]=bytes[i+1]=bytes[i+2]=seed>>>24;bytes[i+3]=255;
   }
   const noiseMap=new THREE.DataTexture(bytes,256,256);
   noiseMap.wrapS=noiseMap.wrapT=THREE.RepeatWrapping;
   noiseMap.magFilter=THREE.LinearFilter;noiseMap.minFilter=THREE.LinearMipMapLinearFilter;
   noiseMap.generateMipmaps=true;noiseMap.needsUpdate=true;
   const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
    uniforms:{field:{value:noiseMap},sky:{value:e.sky},clock:{value:0},storm:{value:0},density:{value:0},night:{value:0},mist:{value:0}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D field;uniform vec3 sky;uniform float clock,storm,density,night,mist;
    float clouds(vec2 p){
      float f=0.,a=.51;
      for(int i=0;i<6;i++){
        f+=a*texture2D(field,p/256.).r;
        p=mat2(1.64,-1.23,1.23,1.64)*p+vec2(18.,3.);a*=.5;
      }
      return f;
    }
    void main(){
     vec3 d=normalize(ray);float elevation=max(0.,d.y);
     vec2 uv=d.xz*3.9/(elevation+.105)+vec2(clock*.031,clock*.009);
     float n=clouds(uv);
     float amount=smoothstep(.46-.21*density,.64-.21*density,n)*smoothstep(.01,.19,elevation)*(1.-mist*.87);
     vec3 base=mix(sky,sky*vec3(.57,.74,.93),elevation*.74);
     vec3 light=mix(vec3(.98,.98,.99),vec3(.54,.63,.73),smoothstep(.49,.78,n));
     light=mix(light,vec3(.19,.24,.31)*(.97-n*.56),storm);
     light=mix(light,light*.12+sky*.44,night*.91);
     gl_FragColor=vec4(mix(base,light,amount),1.);
     #include <encodings_fragment>
    }`
   });
   material.map=noiseMap;
   e.clouds=new THREE.Mesh(new THREE.SphereGeometry(1,32,18),material);
   e.clouds.name='Céu Boreal';e.clouds.frustumCulled=false;e.clouds.renderOrder=-10000;
   game.scene.add(e.clouds);
  }
  e.clouds.visible=!(game.mapId==='costa'&&camera.position.y<-.16);
  const u=e.clouds.material.uniforms;
  u.clock.value=e.time;u.storm.value=weather.rain;u.density.value=weather.strength;u.night.value=dark;u.mist.value=weather.fog;
 }
 function render(dt){
 const e=state();if(!e)return;
 const dark=game.training?0:(1-Math.cos(e.time/480*Math.PI*2))*.5;
 if(e.hemi)e.hemi.intensity=.85-dark*.40;if(e.sun)e.sun.intensity=.9-dark*.72;
 e.sky??=new THREE.Color();e.sky.copy(e.day).lerp(e.night,dark);
 const weather=game.training?{name:'Céu limpo',strength:0,rain:0,fog:0}:weatherAt(e.time);
 e.weatherColor??=new THREE.Color(0xa1b1b8);e.sky.lerp(e.weatherColor,Math.max(weather.strength*.42,weather.fog*.88));
 if(e.hemi)e.hemi.intensity*=(1-weather.strength*.22)*(typeof FortzoneSettings==='undefined'?1:FortzoneSettings.get('ambientLight')/100);if(e.sun)e.sun.intensity*=1-weather.strength*.35;
 renderer.setClearColor(e.sky);cloudLayer(e,weather,dark);
 if(game.scene.fog){const a=weather.fog,near=activeMapId==='classic'?260:900,far=activeMapId==='classic'?780:4600;game.scene.fog.color.copy(e.sky);game.scene.fog.near=near*(1-a)+12*a;game.scene.fog.far=far*(1-a)+105*a;}
 weatherParticles(e,weather,dt);const status=ui('weatherStatus');status.hidden=game.training;status.textContent=weather.name;
  camera.updateMatrixWorld();smokeFrustum.setFromProjectionMatrix(smokeMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const f of e.flights||[])drawPlane(f.plane,f.route,e.time);
  for(const c of e.signals)if(c)drawSignal(c,e.time,dt);
  for(const c of allDrops(e)){
   // Use a mesma transição para colisão, abertura, paraquedas e fumaça.
   // Subtrair dois instantes fracionários pode dar 11.999999999999998 no pouso.
   const released=visible(c),airborne=released&&!active(c);
   c.group.visible=released;
   const alt=c.route?.alt??e.flights?.[c.dropPhase]?.route?.alt??c.baseY+72;
   c.group.position.y=airborne?c.baseY+Math.max(0,1-(e.time-c.eventAt)/12)*(alt-c.baseY):c.baseY;
   if(c.canopy)c.canopy.visible=airborne&&!c.opened;
   supplySmoke(c,released&&!airborne?12+Math.max(0,e.time-(c.eventAt+12)):-1);
  }

  e.visuals??=new Map();for(const f of e.effects){let o=e.visuals.get(f.id);if(o&&o.userData.flight!==f.flight){game.scene.remove(o);disposeScene(o);e.visuals.delete(f.id);o=null;}if(!o){o=f.flight?buildItemMesh(makeGrenade(f.kind)):new THREE.Mesh(new THREE.SphereGeometry(f.kind===0?6:f.kind===3?4:1.1,10,6),new THREE.MeshBasicMaterial({color:[0xb5c5ca,0xfff4bd,0xffb04f,0xff7722][f.kind],transparent:true,opacity:.72,depthWrite:false}));o.userData.flight=f.flight;game.scene.add(o);e.visuals.set(f.id,o);if(!f.flight)AudioSys.play(f.kind===3?'grenadeBlast':f.kind===1?'grenadeBang':'grenadeSmoke',f);}
  if(f.flight){o.position.copy(arc(f,clamp(1-f.left,0,1)));o.rotation.x=e.time*8;}else{o.position.set(f.x,f.y+1,f.z);o.material.opacity=(f.kind===0?.52:.72)*Math.min(1,f.left/1.5);if(f.kind===2)o.scale.setScalar(1+.5*Math.sin(e.time*8));if(f.kind===3)o.scale.setScalar(1+(1-f.left)*.7);}}
  const ids=new Set(e.effects.map(f=>f.id));for(const [id,o]of e.visuals)if(!ids.has(id)){game.scene.remove(o);disposeScene(o);e.visuals.delete(id);}
  const p=game.player,flash=ui('grenadeFlash');let alpha=0;if(p.alive)for(const f of e.effects)if(!f.flight&&f.kind===1&&Math.hypot(f.x-p.pos.x,f.z-p.pos.z)<8)alpha=Math.max(alpha,Math.min(.85,f.left/3));flash.style.opacity=String(alpha);renderAim();
 }
 function chest(p,c){
  if(!active(c)||c.opened)return false;
  if(c.signal!==undefined&&(friendBattle?.role==='guest'||!p.alive||p.phase!=='playing'||Math.hypot(p.pos.x-c.x,p.pos.z-c.z)>3||Math.abs(p.pos.y-c.baseY)>2.2))return false;
  const s=playerState(p);
  if(c.eventKind==='vault'&&!s.key)return false;
  if(c.eventKind==='vault')s.key--;
  if(c.eventKind){
   c.opened=true;c.mat.emissiveIntensity=.1;if(c.supplySmoke)c.supplySmoke.visible=false;
   const list=c.signal!==undefined?signalLoot(c.lootSeed):c.eventKind==='drop'?dropLoot(c.ordinal||c.eventIndex+1,c.lootSeed):[makeWeapon('fuzil',RARITIES[3]),makeHeal('medkit'),makeHeal('escudo'),makeBackpack(3)];
   list.forEach((it,i)=>{const a=i*Math.PI*2/list.length,x=c.x+Math.cos(a)*1.6,z=c.z+Math.sin(a)*1.6;spawnLoot(game,x,z,it,groundAt(x,z,c.baseY),c.eventKind==='drop'?c.eventIndex+1:0);});
   if(p instanceof Bot){if(p.grenade===null)p.grenade=3;}else for(const i of [0,1,3])grant(p,i);const part=makeAttachment(c.eventKind==='vault'?'magazine':'optic');spawnPickup(game,c.x,c.z+2,part,groundAt(c.x,c.z+2,c.baseY));
  }else{c.open(game);credit(p,'chest',1);}
  return true;
 }
 function label(c,p){if(c.eventKind==='vault')return playerState(p).key?'Abrir cofre secreto':'Cofre trancado · complete um contrato';return c.eventKind==='drop'?'Abrir suprimento aéreo':'Abrir baú 🎁';}
 function action(p,a,yaw=game.camYaw,pitch=game.camPitch){
  if(!state()||!p?.alive||game.victory||game.matchEnded||!a||typeof a!=='object')return false;
  const s=playerState(p);
  // Map waypoints are valid even before landing; other event actions remain ground-only.
  if(a.kind==='ping'){if(a.clear===true){s.ping=null;return true;}if(!types.includes(a.type)||!validPoint(a.x,a.z))return false;s.ping={type:a.type,x:a.x,z:a.z};return true;}
  if(p.phase!=='playing')return false;
  if(a.kind==='contract'){if(game.training||s.contract>0&&s.contract<4)return false;if(s.contract===4)s.mission=(s.mission+1)%missions.length;s.contract=1;s.progress=0;p.contractPos={x:p.pos.x,z:p.pos.z};return true;}
  if(a.kind==='reload'){const w=p.weapon;if(!w||w.reload>0||w.ammo>=magazineSize(w)||!reserveAmmo(p,w))return false;w.reload=1.3;return true;}
  if(a.kind==='cycle'){if(!s.equipped||p.vehicleId>=0)return false;s.grenade=(s.grenade+1)%4;p.refreshHeld?.();return true;}
  if(a.kind==='equip'){if(p.vehicleId>=0)return false;if(s.equipped)s.grenade=(s.grenade+1)%4;s.equipped=true;p.healing=null;p.refreshHeld?.();return true;}
  if(a.kind==='grenade')return throwGrenade(p,yaw,pitch);
  return false;
 }
 function request(a){if(friendBattle?.role==='guest'){friendBattle.sendEvent(a);return true;}return action(game.player,a);}
 function bAvailable(){return !Object.entries(binds).some(([act,code])=>act!=='ping'&&code==='KeyB');}
 function pingHint(){return [...new Set([keyName(binds.ping),'clique da roda',...(bAvailable()?['B']:[])])].join(' / ');}
 function keys(e){if(!game?.player?.alive||invOpen||bigMapOpen||e.repeat)return false;
  if(bindMatches('ping',e.code)||e.code==='Mouse1'||(e.code==='KeyB'&&bAvailable())){let v;if(game.player.phase==='playing')v=aimRaycast();else{const d=camera.getWorldDirection(new THREE.Vector3()),o=camera.position;const ground=terrainHeight(o.x,o.z),length=d.y<-.03?clamp((ground-o.y)/d.y,0,WORLD_SIZE):WORLD_SIZE*.2;v=o.clone().addScaledVector(d,length);}request({kind:'ping',type:types[Number(ui('eventPingType').value)||0],x:clamp(v.x,-HALF_WORLD,HALF_WORLD),z:clamp(v.z,-HALF_WORLD,HALF_WORLD)});}
  else if(game.player.phase!=='playing')return false;
  else if(bindMatches('contract',e.code))request({kind:'contract'});
  else if(bindMatches('reload',e.code))request({kind:'reload'});
  else if(bindMatches('grenadeCycle',e.code)){if(equipped(game.player))request({kind:'cycle'});}
  else if(bindMatches('grenade',e.code)){releaseSniper();input.mouseDown=false;request({kind:'equip'});}
  else return false;return true;
 }
 function wirePlayer(p){return playerState(p);}
 function readPlayer(p,v){if(!v||![v.contract,v.key,v.grenades,v.grenade].every(Number.isInteger)||v.contract<0||v.contract>4||v.key<0||v.key>3||v.grenades<0||v.grenades>12||v.grenade<0||v.grenade>3||!Array.isArray(v.counts)||v.counts.length!==4||!v.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=12)||v.counts.reduce((a,b)=>a+b,0)!==v.grenades||typeof v.equipped!=='boolean'||!Number.isSafeInteger(v.throwSeq)||v.throwSeq<0)return false;
  if(v.ping!==null&&(!v.ping||!types.includes(v.ping.type)||!validPoint(v.ping.x,v.ping.z)))return false;
  if(!Number.isInteger(v.mission??0)||(v.mission??0)<0||(v.mission??0)>=missions.length||!Number.isFinite(v.progress??Math.max(0,v.contract-1))||(v.progress??0)<0||(v.progress??0)>missions[v.mission??0][2])return false;if(![0,1,2,3].includes(v.signalError??0)||!Number.isFinite(v.signalUntil??0))return false;
  p.events={signalError:v.signalError??0,signalUntil:v.signalUntil??0,contract:v.contract,mission:v.mission??0,progress:v.progress??Math.max(0,v.contract-1),key:v.key,grenades:v.grenades,grenade:v.grenade,counts:[...v.counts],equipped:v.equipped,throwSeq:v.throwSeq,ping:v.ping?{...v.ping}:null};return true;}
 function wire(){const e=state();return {time:e.time,effects:e.effects,signals:e.signals.map(c=>c&&({site:c.site,from:c.from,at:c.eventAt,opened:c.opened})),drops:e.drops.map(c=>({site:c.site,skipped:c.skipped,at:Number.isFinite(c.eventAt)?c.eventAt:null,ordinal:c.ordinal||0,opened:c.opened})),flights:e.flights?.map(f=>f.route)||[]};}
 function receive(v){if(!v||!Number.isFinite(v.time)||v.time<0||v.time>36000||!Array.isArray(v.effects)||v.effects.length>12||!v.effects.every(f=>f&&Number.isSafeInteger(f.id)&&[0,1,2,3].includes(f.kind)&&typeof f.flight==='boolean'&&(!f.flight||Array.isArray(f.from)&&f.from.length===3&&f.from.every(Number.isFinite)&&f.left<=1)&&validPoint(f.x,f.z)&&Number.isFinite(f.y)&&Math.abs(f.y)<10000&&Number.isFinite(f.left)&&f.left>0&&f.left<=10))return false;if(v.drops!==undefined&&(!Array.isArray(v.drops)||v.drops.length!==state().drops.length||!v.drops.every(d=>d&&typeof d.skipped==='boolean'&&(d.site===null||d.site&&validPoint(d.site.x,d.site.z)&&Number.isFinite(d.site.y)&&Math.abs(d.site.y)<10000))))return false;if(v.drops&&v.drops.some(d=>d.at!==null&&(!Number.isFinite(d.at)||d.at<0||d.at>36000)||!Number.isInteger(d.ordinal)||d.ordinal<0||d.ordinal>8||typeof d.opened!=='boolean'))return false;if(!Array.isArray(v.flights)||v.flights.length!==(state().flights?.length||0)||v.flights.some(r=>r!==null&&(!['x','z','dx','dz','speed','start','end','alt','travel'].every(k=>Number.isFinite(r[k]))||!validPoint(r.x,r.z)||r.speed<0||r.speed>300||r.end<r.start||r.end>36000)))return false;
 if(!validSignals(v.signals))return false;
 v.signals.forEach((c,i)=>{if(c)setSignal(i,c.site,c.from,c.at,c.opened);});
 if(v.drops)v.drops.forEach((d,i)=>{const c=state().drops[i];if(d.site)setSite(c,d.site);else c.site=null;c.skipped=d.skipped;c.eventAt=d.at===null?Infinity:d.at;c.ordinal=d.ordinal;c.opened=d.opened;});v.flights.forEach((r,i)=>{state().flights[i].route=r;});state().time=v.time;state().effects=v.effects;return true;}
 function botEffect(b){const e=state();if(!e)return null;return e.effects.find(f=>!f.flight&&f.kind!==3&&Math.hypot(f.x-b.pos.x,f.z-b.pos.z)<(f.kind===2?18:7));}
 function obscured(b,target){return state()?.effects.some(f=>!f.flight&&f.kind===0&&(Math.hypot(f.x-target.pos.x,f.z-target.pos.z)<6||Math.hypot(f.x-b.pos.x,f.z-b.pos.z)<6));}
 function markers(){const e=state();if(!e)return [];
  const out=allDrops(e).filter(c=>c.site&&!c.skipped&&!c.opened&&e.time>=c.eventAt-45).map(c=>({id:'drop'+c.eventIndex,x:c.x,z:c.z,y:c.group.position.y+5,signal:c.signal,color:c.signal!==undefined?'#ff705c':'#ffd367',label:c.signal!==undefined?'SUPRIMENTO DA SINALIZADORA':e.time<c.eventAt?'SUPRIMENTO PREVISTO':active(c)?'SUPRIMENTO':'SUPRIMENTO DESCENDO',drop:true,arrived:visible(c)}));
  if(game.training)out.push(...(game.practiceMarks||[]));
  const m=playerState(game.player).ping;if(m){
   const key=m.x+':'+m.z;
   if(e.pingGround?.key!==key)e.pingGround={key,y:groundAt(m.x,m.z,activeMapId==='serra'?arenaMeshHeight(m.x,m.z):terrainHeight(m.x,m.z))+3};
   out.push({...m,id:'ping',y:e.pingGround.y,color:'#'+colors[m.type].toString(16).padStart(6,'0'),label:m.type.toUpperCase()});
  }return out;}
 function mapDraw(ctx,project,k){for(const m of markers()){const x=project(m.x),z=project(m.z),r=Math.max(5,7*k);ctx.save();ctx.translate(x,z);ctx.fillStyle=m.color;ctx.strokeStyle='#09161e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.fill();ctx.stroke();if(m.drop){ctx.fillStyle='#fff';ctx.fillRect(-2,-2,4,4);}ctx.restore();}}
 function markerHud(e,p,s){
  const active=p.alive&&!game.victory&&!game.matchEnded&&!invOpen&&!bigMapOpen;
  const root=ui('eventWorldMarkers'),dropStatus=ui('eventDropStatus'),pingStatus=ui('eventPingStatus');
  root.hidden=!active;dropStatus.hidden=!active||game.training;pingStatus.hidden=!active;
  if(!active)return;
  const distance=m=>Math.round(Math.hypot(m.x-p.pos.x,m.z-p.pos.z));
  const mine=e.signals[signalOwner(p)],pending=mine&&!mine.opened;
  const next=pending?mine:allDrops(e).filter(c=>c.site&&!c.skipped&&!c.opened).sort((a,b)=>{const phase=c=>visible(c)?0:1;return phase(a)-phase(b)||(visible(a)?distance(a)-distance(b):a.eventAt-b.eventAt);})[0];
  if(next){const eta=Math.max(0,Math.ceil(next.eventAt-e.time)),landing=Math.max(0,Math.ceil(next.eventAt+12-e.time));dropStatus.textContent=(eta?'SUPRIMENTO AÉREO · chegada em '+eta+'s':landing?'SUPRIMENTO AÉREO · descendo '+landing+'s':'SUPRIMENTO AÉREO · disponível')+' · '+distance(next).toLocaleString('pt-BR')+' m · mapa ['+keyName(binds.map)+']';}
  else dropStatus.textContent='Sem suprimento disponível na safe';
  dropStatus.hidden=!next||(!pending&&(game.training||distance(next)>50));
  if(p.weapon?.typeId==='flare'&&!pending){
   const warning=['','Mire para cima em céu aberto','Sem espaço de pouso por perto. Mude de posição.'][s.signalError];
   dropStatus.hidden=false;
   dropStatus.textContent='SINALIZADORA · '+(warning&&s.signalUntil>e.time?warning:p.weapon.ammo?'Mire para o céu e dispare para chamar suprimentos':p.weapon.reload?'Carregando sinal…':reserveAmmo(p,p.weapon)?'Carregar sinal ['+keyName(binds.reload)+']':'Procure um sinal');
  }
  if(pending&&s.signalError===3&&s.signalUntil>e.time)dropStatus.textContent='Abra a entrega anterior · '+distance(mine)+' m · mapa ['+keyName(binds.map)+']';
  const tip=ui('eventPingText'),detail=ui('eventPingDetail');
  const message=s.ping?s.ping.type.toUpperCase()+' · '+distance(s.ping).toLocaleString('pt-BR')+' m':'Aponte e clique na bolinha do mouse';
  if(tip.textContent!==message)tip.textContent=message;
  const controls='Pressione a roda (não gire) · mapa ['+keyName(binds.map)+']'+(bAvailable()?' · B alternativo':'');
  if(detail.textContent!==controls)detail.textContent=controls;
  pingStatus.dataset.marked=String(!!s.ping);
  const update=(id,value)=>{const node=ui(id);if(node.textContent!==value)node.textContent=value;};
  for(let i=0;i<4;i++){const node=ui('throwableCount'+i),card=node.parentElement;update('throwableCount'+i,'×'+s.counts[i]);card.dataset.empty=String(!s.counts[i]);card.dataset.equipped=String(s.equipped&&s.grenade===i);}update('grenadeMode',s.equipped?'NA MÃO · direito mira · esquerdo lança':keyName(binds.grenade)+' equipa · '+keyName(binds.grenadeCycle)+' troca');
  update('grenadeThrowKey',keyName(binds.grenade));update('grenadeCycleKey',keyName(binds.grenadeCycle));
  const list=markers().filter(m=>!m.drop||m.signal===signalOwner(p)||m.arrived&&Math.hypot(m.x-p.pos.x,m.z-p.pos.z)<=50);const ids=new Set(list.map(m=>m.id));
  for(const node of Array.from(root.children))if(!ids.has(node.dataset.marker))node.remove();
  camera.updateMatrixWorld();
  for(const m of list){
   let node=root.querySelector('[data-marker="'+m.id+'"]');if(!node){node=document.createElement('div');node.dataset.marker=m.id;node.className='eventWorldMarker';root.append(node);}
   const projected=new THREE.Vector3(m.x,m.y,m.z).project(camera);
   const onScreen=Number.isFinite(projected.x)&&Number.isFinite(projected.y)&&projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1;
   node.hidden=!onScreen;if(onScreen){node.style.left=(projected.x*.5+.5)*100+'%';node.style.top=(-projected.y*.5+.5)*100+'%';node.style.setProperty('--marker-color',m.color);node.textContent='◆ '+m.label+' · '+distance(m).toLocaleString('pt-BR')+' m';}
  }
 }
 // North follows the tactical map: -Z = N, +X = L, +Z = S.
 const compassVector=new THREE.Vector3();
 const compassDirs=['N','NE','L','SE','S','SO','O','NO'];
 const wrapHeading=n=>((n%360)+360)%360;
 const signedHeading=n=>wrapHeading(n+180)-180;
 function compassHud(e,p,s){
  const root=ui('eventCompass'),cv=ui('eventCompassScale'),ctx=cv.getContext('2d');
  root.hidden=invOpen||bigMapOpen||game.victory||game.matchEnded||(!p.alive&&!e.spectator);
  if(root.hidden)return;
  camera.getWorldDirection(compassVector);
  const horizontal=Math.hypot(compassVector.x,compassVector.z);
  const heading=horizontal>.00001?wrapHeading(Math.atan2(compassVector.x,-compassVector.z)*180/Math.PI):(e.compassHeading??wrapHeading(180-game.camYaw*180/Math.PI));
  e.compassHeading=heading;
  const origin=p.phase==='bus'?game.bus.group.position:e.spectator&&e.target?.alive?e.target.pos:p.pos;
  const rounded=Math.round(heading)%360;
  root.dataset.heading=String(rounded);
  const width=Math.max(1,Math.round(cv.clientWidth||360)),height=48,dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(width*dpr)||cv.height!==Math.round(height*dpr)){cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);}
  const marks=markers().filter(m=>!m.drop||m.signal===signalOwner(p)||Math.hypot(m.x-origin.x,m.z-origin.z)<=50).map(m=>({...m})); // only actual event/own ping positions
  if(s.key>0&&!game.training)for(const c of e.vaults){if(!c.opened)marks.push({id:'vault'+c.eventIndex,x:c.x,z:c.z,color:'#c8a5ff',label:'COFRE',vault:true});}
  const projected=marks.map(m=>({...m,distance:Math.round(Math.hypot(m.x-origin.x,m.z-origin.z)),offset:signedHeading(Math.atan2(m.x-origin.x,-(m.z-origin.z))*180/Math.PI-heading)})).filter(m=>m.distance>0&&Math.abs(m.offset)<=60);
  const stamp=[width,dpr,Math.round(heading*10),...projected.map(m=>[m.id,m.label,m.distance,Math.round(m.offset*10)].join(':'))].join('|');
  if(e.compassStamp===stamp)return;e.compassStamp=stamp;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#07111d';ctx.shadowBlur=3;
  const center=width/2,scale=width/126,xFor=d=>center+d*scale;
  const opacity=x=>Math.max(.15,Math.min(1,(1-Math.abs(x-center)/center)*2.5));
  for(let tick=Math.floor((heading-63)/5)*5;tick<=heading+63;tick+=5){
   const x=xFor(tick-heading),n=wrapHeading(tick),major=n%45===0,label=major||n%15===0;
   ctx.globalAlpha=opacity(x);ctx.fillStyle='#f5f9ff';
   if(label){ctx.font=(major?'700 13px':'600 10px')+' system-ui';ctx.fillText(major?compassDirs[n/45]:String(n),x,10);}
   ctx.fillRect(Math.round(x),20,major?1.5:1,major?10:label?7:4);
  }
  ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(center-4,0);ctx.lineTo(center+4,0);ctx.lineTo(center,5);ctx.closePath();ctx.fill();
  const used=[];const visibleMarks=[];
  for(const m of projected.sort((a,b)=>(a.id==='ping'?0:1)-(b.id==='ping'?0:1)||a.distance-b.distance)){
   const x=xFor(m.offset);ctx.fillStyle=m.color;ctx.beginPath();ctx.moveTo(x,28);ctx.lineTo(x+4,32);ctx.lineTo(x,36);ctx.lineTo(x-4,32);ctx.closePath();ctx.fill();visibleMarks.push(m.id);
   if(used.some(v=>Math.abs(v-x)<48))continue;used.push(x);ctx.font='700 10px system-ui';ctx.fillText(m.distance.toLocaleString('pt-BR')+' m',Math.max(23,Math.min(width-23,x)),43);
  }
  root.dataset.markers=visibleMarks.join(',');
 }
 function contractHud(p,s){
  const root=ui('eventInfo'),training=game.training,complete=s.contract===4,started=s.contract>0,m=missions[s.mission],progress=Math.floor(s.progress);
  root.hidden=!!(invOpen||bigMapOpen||game.victory||game.matchEnded||!p.alive);
  if(root.hidden)return;
  const set=(id,value)=>{const el=ui(id);if(el.textContent!==value)el.textContent=value;};
  root.dataset.state=training?'training':complete?'complete':started?'active':'available';
  set('contractState',training?'TREINO':complete?'CONCLUÍDO':started?'ATIVO':'DISPONÍVEL');
  set('contractTitle',training?'Campo de treinamento':m[0]);
  set('contractDescription',training?'Pratique sem recompensas de classificação.':complete?'Missão cumprida.':m[1]);
  ui('contractProgress').max=m[2];ui('contractProgress').value=training?0:progress;ui('contractProgress').parentElement.hidden=!!training;
  set('contractCount',progress+'/'+m[2]);
  set('contractReward',training?'Sem recompensa competitiva':complete?'Recebido: chave de cofre + 100 madeira':'Recompensa: chave de cofre + 100 madeira');
  ui('contractAction').hidden=!!training;
  const keyButton=ui('contractKey');keyButton.hidden=!!(started&&!complete);keyButton.disabled=p.phase!=='playing'||training;keyButton.setAttribute('aria-label',complete?'Novo contrato':'Aceitar contrato');keyButton.title=p.phase!=='playing'?'Disponível após pousar':'Clique ou pressione '+keyName(binds.contract);
  set('contractKeyLetter',keyName(binds.contract));
  set('contractButtonLabel',complete?'NOVO CONTRATO':'ACEITAR CONTRATO');
  ui('contractActionText').hidden=!started||complete;
  set('contractActionText',started&&!complete?'Faltam '+(m[2]-progress)+' '+m[3]:'');
  ui('contractKeyReward').hidden=!complete||training;
  set('contractKeyReward',complete?(s.key?'Chaves: '+s.key+' · abra um cofre com ['+keyName(binds.interact)+']':'Chave utilizada ou indisponível'):'');
 }
 function hud(){const e=state();if(!e)return;const p=game.player,s=playerState(p);
  compassHud(e,p,s);
  contractHud(p,s);
  markerHud(e,p,s);
  ui('eventSpectate').hidden=p.alive||game.victory||game.training||!livingEntities().some(a=>a!==p);
  if(e.spectator&&!livingEntities().some(a=>a!==p&&a.phase!=='bus'))e.spectator=false;ui('eventSpectateBar').hidden=!e.spectator||game.victory;
 }
 function spectatorNext(){const e=state();if(!e||game.player.alive||game.victory)return;const list=livingEntities().filter(p=>p!==game.player&&p.phase!=='bus');if(!list.length){e.spectator=false;return;}const i=list.indexOf(e.target);e.target=list[(i+1)%list.length];e.spectator=true;ui('eventSpectateName').textContent='Assistindo: '+e.target.name;}
 function spectatorCamera(){const e=state();if(!e?.spectator||game.player.friendRemote||game.player.alive||game.victory)return false;if(!e.target?.alive)spectatorNext();if(!e.target?.alive)return false;const p=e.target,yaw=p.yaw??game.camYaw;camera.position.set(p.pos.x-Math.sin(yaw)*7,p.pos.y+4,p.pos.z-Math.cos(yaw)*7);camera.lookAt(p.pos.x,p.pos.y+1,p.pos.z);return true;}
 function rank(){try{return Math.max(0,Number(JSON.parse(localStorage.getItem('br3d_stats')||'{}').rankPoints)||0);}catch{return 0;}}
 const ranks=[[0,'Bronze','#b98362'],[700,'Prata','#bac8d4'],[1500,'Ouro','#eac260'],[2500,'Platina','#79c8d5'],[4000,'Diamante','#b7a3f5'],[6000,'Coroa','#e6b851'],[8500,'Ás','#ffd679'],[12000,'Conquistador','#ffe58f']];function rankTier(n){return ranks.reduce((a,b,i)=>n>=b[0]?i:a,0);}function rankName(n){return ranks[rankTier(n)][1];}function rankBadge(n){const i=rankTier(n),r=ranks[i],el=ui('lobbyRankBadge');if(!el)return;el.style.setProperty('--rank-color',r[2]);el.dataset.tier=String(i);ui('lobbyRankName').textContent=r[1]+' · '+n+' RP';el.setAttribute('aria-label','Patente local '+r[1]);}
 function training(g){
  const site={x:0,z:0,baseY:terrainHeight(0,0)},p=g.player;
  p.pos.set(0,site.baseY,0);g.camYaw=0;g.camPitch=-.07;
  stockCostaCamp(g);
  p.land();p.onGround=true;g.bus.done=true;g.bus.group.visible=false;g.materials={wood:300,stone:300,metal:300};p.pickupItem(makeBackpack(3));p.pickupItem(makeWeapon('fuzil',RARITIES[2]));p.pickupItem(makeWeapon('sniper',RARITIES[2]));for(const i of [0,1,2,3])grant(p,i,3);p.pickupItem(makeAttachment('optic'));p.pickupItem(makeAttachment('magazine'));p.pickupItem(makeAttachment('grip'));for(const id of partIDs.slice(3))p.pickupItem(makeAttachment(id));for(const id of ['fuzil','sniper'])p.pickupItem(makeAmmo(id));
  g.bots.forEach((b,i)=>{const x=-34+(i%4)*5,z=44+Math.floor(i/4)*7;b.pos.set(x,groundAt(x,z,site.baseY+10),z);b.phase='playing';b.onGround=true;b.vy=0;b.syncMesh(false,.05);});
 }
 ui('contractKey').addEventListener('click',ev=>{ev.stopPropagation();const p=game?.player;if(!p?.alive||game.training||invOpen||bigMapOpen||p.phase!=='playing'||game.matchEnded||game.victory)return;request({kind:'contract'});ui('contractKey').blur();hud();});
 ui('eventSpectate').onclick=spectatorNext;ui('eventSpectateNext').onclick=spectatorNext;ui('eventSpectateBack').onclick=()=>{if(state())state().spectator=false;};

 return {airdropPlan,dropLoot,requestSupply,interactionChests,botThrow,makeAimGuide,drawAimGuide,weatherAt,init,advance,render,active,visible,chest,label,action,request,keys,wirePlayer,readPlayer,wire,receive,botEffect,obscured,markers,mapDraw,hud,spectatorCamera,rank,rankName,rankBadge,training,credit,supplySound,supplyGround,equipped,heldItem,grant,stow,aim};
})();


