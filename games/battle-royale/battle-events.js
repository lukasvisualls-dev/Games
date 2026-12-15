// Battle Royale events. Host owns resources and timing; guests render snapshots.
const BattleEvents=(()=>{
 const colors={destino:0x58ddff,inimigo:0xff6575,loot:0xffd367,veiculo:0x8ff0a5};
 const types=Object.keys(colors),grenades=['fumaça','luz','distração'];
 const ui=id=>document.getElementById(id);
 const playerState=p=>p.events??={contract:0,key:0,grenades:0,grenade:0,ping:null,optic:0};
 const validPoint=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=HALF_WORLD&&Math.abs(z)<=HALF_WORLD;
 const state=()=>game?.events;
 function init(g){
  g.events={time:0,drops:[],vaults:[],effects:[],serial:0,spectator:false,target:null,hudAt:0};
  const e=g.events;playerState(g.player);
  e.hemi=g.scene.children.find(o=>o.isHemisphereLight);e.sun=g.scene.children.find(o=>o.isDirectionalLight);
  e.day=new THREE.Color(0x9fd6f2);e.night=new THREE.Color(0x344b72);
  // Reuse proven chest positions; no extra random map geometry or collision costs.
  if(!g.training){
   const pool=g.chests.filter(c=>Math.abs(c.x)<HALF_WORLD*.75&&Math.abs(c.z)<HALF_WORLD*.75);
   const chosen=[];
   for(let i=0;i<pool.length&&chosen.length<5;i++){
    const c=pool[(i+Math.floor(pool.length*.33))%pool.length];
    if(chosen.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<HALF_WORLD*.17))continue;
    chosen.push(c);
   }
   chosen.forEach((c,i)=>{
    c.eventKind=i<2?'drop':'vault';c.eventIndex=i;c.eventAt=70+i*115;
    c.mat.color.setHex(i<2?0x43a9de:0x8560b3);
    if(i<2){e.drops.push(c);c.group.visible=false;c.canopy=makeGlider(0xf6c451);c.canopy.position.y=3;c.group.add(c.canopy);}
    else e.vaults.push(c);
   });
  }
  ui('eventCompass').hidden=false;ui('eventInfo').hidden=false;ui('eventSpectate').hidden=true;ui('eventTrainingExit').hidden=!g.training;ui('eventSpectateBar').hidden=true;
 }
 function active(c){return c.eventKind!=='drop'||(state()?.time??0)>=c.eventAt+12;}
 function visible(c){return c.eventKind!=='drop'||(state()?.time??0)>=c.eventAt;}
 function advance(dt){const e=state();if(!e)return;e.time=Math.min(36000,e.time+dt);for(const f of e.effects)f.left-=dt;e.effects=e.effects.filter(f=>f.left>0);}
 function render(dt){
  const e=state();if(!e)return;
  const dark=game.training?0:(1-Math.cos(e.time/480*Math.PI*2))*.5;
  if(e.hemi)e.hemi.intensity=.85-dark*.40;if(e.sun)e.sun.intensity=.9-dark*.72;
  e.sky??=new THREE.Color();e.sky.copy(e.day).lerp(e.night,dark);renderer.setClearColor(e.sky);if(game.scene.fog)game.scene.fog.color.copy(e.sky);
  for(const c of e.drops){const t=e.time-c.eventAt;c.group.visible=t>=0;c.group.position.y=c.baseY+(t>=0?Math.max(0,12-t)*6:0);if(c.canopy)c.canopy.visible=t>=0&&t<12&&!c.opened;}
  // Bounded effects, no per-frame allocation of geometry.
  e.visuals??=new Map();
  for(const f of e.effects){
   let o=e.visuals.get(f.id);
   if(!o){o=new THREE.Mesh(new THREE.SphereGeometry(f.kind===0?6:1.1,10,6),new THREE.MeshBasicMaterial({color:[0xb5c5ca,0xfff4bd,0xffb04f][f.kind],transparent:true,opacity:f.kind===0?.52:.72,depthWrite:false}));o.position.set(f.x,f.y+1,f.z);game.scene.add(o);e.visuals.set(f.id,o);}
   o.material.opacity=(f.kind===0?.52:.72)*Math.min(1,f.left/1.5);
   if(f.kind===2)o.scale.setScalar(1+.5*Math.sin(e.time*8));
  }
  const ids=new Set(e.effects.map(f=>f.id));for(const [id,o]of e.visuals)if(!ids.has(id)){game.scene.remove(o);o.geometry.dispose();o.material.dispose();e.visuals.delete(id);}
 }
 function chest(p,c){
  if(!active(c)||c.opened)return false;
  const s=playerState(p);
  if(c.eventKind==='vault'&&!s.key)return false;
  if(c.eventKind==='vault')s.key--;
  if(c.eventKind){
   c.opened=true;c.mat.emissiveIntensity=.1;
   const list=[makeWeapon('fuzil',RARITIES[3]),makeHeal('medkit'),makeHeal('escudo'),makeBackpack(c.eventKind==='vault'?3:2)];
   list.forEach((it,i)=>{const a=i*Math.PI/2,x=c.x+Math.cos(a)*1.6,z=c.z+Math.sin(a)*1.6;spawnPickup(game,x,z,it,groundAt(x,z,c.baseY));});
   s.grenades=Math.min(6,s.grenades+3);const part=makeAttachment(c.eventKind==='vault'?'magazine':'optic');spawnPickup(game,c.x,c.z+2,part,groundAt(c.x,c.z+2,c.baseY));
  }else{c.open(game);if(s.contract>0&&s.contract<4){s.contract++;if(s.contract===4){s.key=Math.min(3,s.key+1);addMaterial('wood',100);}}}
  return true;
 }
 function label(c,p){if(c.eventKind==='vault')return playerState(p).key?'Abrir cofre secreto':'Cofre trancado · complete um contrato';return c.eventKind==='drop'?'Abrir suprimento aéreo':'Abrir baú 🎁';}
 function action(p,a,yaw=game.camYaw){
  if(!state()||!p?.alive||p.phase!=='playing'||game.victory||!a||typeof a!=='object')return false;
  const s=playerState(p);
  if(a.kind==='contract'){if(s.contract>0&&s.contract<4)return false;s.contract=1;return true;}
  if(a.kind==='ping'){if(a.clear===true){s.ping=null;return true;}if(!types.includes(a.type)||!validPoint(a.x,a.z))return false;s.ping={type:a.type,x:a.x,z:a.z};return true;}
  if(a.kind==='reload'){const w=p.weapon;if(!w||w.reload>0||w.ammo>=magazineSize(w))return false;w.reload=1.3;return true;}
  if(a.kind==='cycle'){s.grenade=(s.grenade+1)%3;return true;}
  if(a.kind==='grenade'){if(!s.grenades||state().effects.length>=12||p.vehicleId>=0)return false;
   const x=clamp(p.pos.x+Math.sin(yaw)*12,-HALF_WORLD+1,HALF_WORLD-1),z=clamp(p.pos.z+Math.cos(yaw)*12,-HALF_WORLD+1,HALF_WORLD-1);
   s.grenades--;state().effects.push({id:++state().serial,kind:s.grenade,x,z,y:groundAt(x,z,p.pos.y),left:[10,3,7][s.grenade]});return true;}
  return false;
 }
 function request(a){if(friendBattle?.role==='guest')friendBattle.sendEvent(a);else action(game.player,a);}
 function keys(e){if(!game?.player?.alive||game.player.phase!=='playing'||invOpen||bigMapOpen||e.repeat)return false;
  if(bindMatches('contract',e.code))request({kind:'contract'});
  else if(bindMatches('ping',e.code)){const v=aimRaycast();request({kind:'ping',type:types[Number(ui('eventPingType').value)||0],x:clamp(v.x,-HALF_WORLD,HALF_WORLD),z:clamp(v.z,-HALF_WORLD,HALF_WORLD)});}
  else if(bindMatches('reload',e.code))request({kind:'reload'});
  else if(bindMatches('grenadeCycle',e.code))request({kind:'cycle'});
  else if(bindMatches('grenade',e.code))request({kind:'grenade'});
  else return false;return true;
 }
 function wirePlayer(p){return playerState(p);}
 function readPlayer(p,v){if(!v||![v.contract,v.key,v.grenades,v.grenade,v.optic].every(Number.isInteger)||v.contract<0||v.contract>4||v.key<0||v.key>3||v.grenades<0||v.grenades>6||v.grenade<0||v.grenade>2||v.optic<0||v.optic>2)return false;
  if(v.ping!==null&&(!v.ping||!types.includes(v.ping.type)||!validPoint(v.ping.x,v.ping.z)))return false;
  p.events={contract:v.contract,key:v.key,grenades:v.grenades,grenade:v.grenade,optic:v.optic,ping:v.ping?{...v.ping}:null};return true;}
 function wire(){const e=state();return {time:e.time,effects:e.effects};}
 function receive(v){if(!v||!Number.isFinite(v.time)||v.time<0||v.time>36000||!Array.isArray(v.effects)||v.effects.length>12||!v.effects.every(f=>f&&Number.isSafeInteger(f.id)&&[0,1,2].includes(f.kind)&&validPoint(f.x,f.z)&&Number.isFinite(f.y)&&Math.abs(f.y)<10000&&Number.isFinite(f.left)&&f.left>0&&f.left<=10))return false;state().time=v.time;state().effects=v.effects;return true;}
 function botEffect(b){const e=state();if(!e)return null;return e.effects.find(f=>Math.hypot(f.x-b.pos.x,f.z-b.pos.z)<(f.kind===2?18:7));}
 function obscured(b,target){return state()?.effects.some(f=>f.kind===0&&(Math.hypot(f.x-target.pos.x,f.z-target.pos.z)<6||Math.hypot(f.x-b.pos.x,f.z-b.pos.z)<6));}
 function markers(){const e=state();if(!e)return [];const out=e.drops.filter(c=>visible(c)&&!c.opened).map(c=>({x:c.x,z:c.z,color:'#ffd367',label:'SUPRIMENTO'}));
  for(const p of friendBattle?.humans||[game.player]){const m=playerState(p).ping;if(m)out.push({...m,color:'#'+colors[m.type].toString(16),label:m.type.toUpperCase()});}return out;}
 function mapDraw(ctx,project,k){for(const m of markers()){const x=project(m.x),z=project(m.z);ctx.save();ctx.translate(x,z);ctx.fillStyle=m.color;ctx.beginPath();ctx.moveTo(0,-5*k);ctx.lineTo(5*k,0);ctx.lineTo(0,5*k);ctx.lineTo(-5*k,0);ctx.fill();ctx.restore();}}
 function hud(){const e=state();if(!e)return;const p=game.player,s=playerState(p);
  const deg=(Math.round(180-game.camYaw*180/Math.PI)%360+360)%360,dir=['N','NE','L','SE','S','SO','O','NO'][Math.round(deg/45)%8];
  ui('eventCompass').textContent=dir+' '+String(deg).padStart(3,'0')+'° · X '+Math.round(p.pos.x)+' / Z '+Math.round(p.pos.z);
  ui('eventInfo').textContent=(game.training?'TREINAMENTO · sem recompensas':s.contract===0?'['+keyName(binds.contract)+'] Contrato: abra 3 baús':s.contract===4?'Contrato concluído · chaves '+s.key:'Contrato '+(s.contract-1)+'/3')+' · '+(grenades[s.grenade])+' ×'+s.grenades+' ['+keyName(binds.grenade) +']'+(p.weapon?' · '+(p.weapon.reload>0?'Recarregando…':p.weapon.ammo+'/'+magazineSize(p.weapon))+' ['+keyName(binds.reload)+']':'');
  ui('eventSpectate').hidden=p.alive||game.victory||game.training||!livingEntities().some(a=>a!==p);
  if(e.spectator&&!livingEntities().some(a=>a!==p&&a.phase!=='bus'))e.spectator=false;ui('eventSpectateBar').hidden=!e.spectator||game.victory;ui('eventTrainingExit').hidden=!game.training;
 }
 function spectatorNext(){const e=state();if(!e||game.player.alive||game.victory)return;const list=livingEntities().filter(p=>p!==game.player&&p.phase!=='bus');if(!list.length){e.spectator=false;return;}const i=list.indexOf(e.target);e.target=list[(i+1)%list.length];e.spectator=true;ui('eventSpectateName').textContent='Assistindo: '+e.target.name;}
 function spectatorCamera(){const e=state();if(!e?.spectator||game.player.friendRemote||game.player.alive||game.victory)return false;if(!e.target?.alive)spectatorNext();if(!e.target?.alive)return false;const p=e.target,yaw=p.yaw??game.camYaw;camera.position.set(p.pos.x-Math.sin(yaw)*7,p.pos.y+4,p.pos.z-Math.cos(yaw)*7);camera.lookAt(p.pos.x,p.pos.y+1,p.pos.z);return true;}
 function rank(){try{return Math.max(0,Number(JSON.parse(localStorage.getItem('br3d_stats')||'{}').rankPoints)||0);}catch{return 0;}}
 function rankName(n){return n>=4000?'Diamante':n>=2500?'Platina':n>=1500?'Ouro':n>=700?'Prata':'Bronze';}
 function training(g){const p=g.player,site=g.chests.find(c=>c.baseY>=0)||{x:0,z:0,baseY:terrainHeight(0,0)};p.pos.set(site.x+3,groundAt(site.x+3,site.z,site.baseY+3),site.z);p.land();p.onGround=true;g.bus.done=true;g.bus.group.visible=false;g.materials={wood:300,stone:300,metal:300};p.pickupItem(makeBackpack(3));p.pickupItem(makeWeapon('fuzil',RARITIES[2]));p.pickupItem(makeWeapon('sniper',RARITIES[2]));playerState(p).grenades=6;p.pickupItem(makeAttachment('optic'));p.pickupItem(makeAttachment('magazine'));p.pickupItem(makeAttachment('grip'));
  g.bots.forEach((b,i)=>{const x=site.x+Math.sin(i*Math.PI/4)*18,z=site.z+Math.cos(i*Math.PI/4)*18;b.pos.set(x,groundAt(x,z,site.baseY+10),z);b.phase='playing';b.syncMesh(false,.05);});
 }
 ui('eventSpectate').onclick=spectatorNext;ui('eventSpectateNext').onclick=spectatorNext;ui('eventSpectateBack').onclick=()=>{if(state())state().spectator=false;};
 ui('eventTrainingExit').onclick=()=>{if(game?.training)window.quitToMenu();};
 return {init,advance,render,active,visible,chest,label,action,request,keys,wirePlayer,readPlayer,wire,receive,botEffect,obscured,markers,mapDraw,hud,spectatorCamera,rank,rankName,training};
})();