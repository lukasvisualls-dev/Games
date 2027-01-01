/* FORTZONE 2.0 · modos de jogo. Cada modo tem regra, placar, objetivo, vitória,
 * derrota e reinício próprios, sobre a mesma simulação da partida clássica. */
const FZ2Modes=(()=>{
 const GUNS=['pistola','p18','smg','vector','mp5','escopeta','s1897','fuzil','akm','aug','lmg','mini14','kar98','deagle','knife'];
 const MODES={
  classico:{name:'Battle Royale · Solo',short:'Solo',group:'Battle Royale',text:'Todos contra todos. A zona fecha e o último vivo vence.'},
  dupla:{name:'Battle Royale · Dupla',short:'Dupla',group:'Battle Royale',size:2,text:'Você e um parceiro de IA. Quem cai pode ser reanimado.'},
  esquadrao:{name:'Battle Royale · Esquadrão',short:'Esquadrão',group:'Battle Royale',size:4,text:'Equipes de quatro, com reanimação e apoio dos aliados.'},
  hardcore:{name:'Hardcore',short:'Hardcore',group:'Battle Royale',hardcore:true,damage:1.45,difficulty:'especialista',text:'HUD mínimo, dano maior e bots especialistas.'},
  noturno:{name:'Operação Noturna',short:'Noturno',group:'Battle Royale',night:true,hour:.6,timeRate:1/900,text:'Batalha à noite. L liga a lanterna, K a visão noturna.'},
  territorial:{name:'A contra B',short:'A × B',group:'A contra B',arena:true,territory:true,get bots(){const t=FZ311War.tamanho();return t.a+t.b-1;},teams:2,loadout:['fuzil','rpg'],text:'Campo reto, lado A contra lado B. Tome o posto inimigo ou some mais eliminações.'},
  equipes:{name:'Mata-mata em Equipe',short:'Equipes',group:'Arena',arena:true,bots:11,teams:2,goal:40,time:600,loadout:['fuzil','pistola'],text:'Seis contra seis. Vence quem chegar a 40 eliminações.'},
  ffa:{name:'Todos contra Todos',short:'FFA',group:'Arena',arena:true,bots:11,goal:20,time:600,loadout:['akm','pistola'],text:'Renascimento rápido. O primeiro a 20 eliminações vence.'},
  armas:{name:'Corrida das Armas',short:'Corrida',group:'Arena',arena:true,bots:9,gun:true,goal:GUNS.length,time:900,text:'Cada eliminação troca sua arma. Termine com a faca.'},
  sniper:{name:'Só Sniper',short:'Sniper',group:'Arena',arena:true,wide:1.5,bots:9,goal:15,time:720,loadout:['m24','pistola'],only:'sniper',text:'Apenas rifles de precisão. Vence quem fizer 15.'},
  pistolas:{name:'Só Pistolas',short:'Pistolas',group:'Arena',arena:true,bots:11,goal:20,time:600,loadout:['p18','r45'],only:'pistola',text:'Combate curto com armas de mão. Vence quem fizer 20.'},
  veiculos:{name:'Combate de Veículos',short:'Veículos',group:'Arena',arena:true,vehicles:true,wide:1.7,bots:9,goal:12,time:600,loadout:['lmg','smg'],text:'Atropele, bata e destrua. Vence quem fizer 12.'},
  sobrevivencia:{name:'Sobrevivência',short:'Ondas',group:'Cooperativo',arena:true,waves:10,bots:22,loadout:['fuzil','escopeta'],text:'Resista a 10 ondas cada vez mais fortes.'},
  terra:{name:'Terras do Exílio',short:'Mundo aberto',group:'Mundo aberto',openWorld:true,bots:60,text:'Infectados, sobreviventes e cervos. Vasculhe casas, fabrique uma vara e construa um abrigo antes de anoitecer.'},
  extracao:{name:'Extração',short:'Extração',group:'Cooperativo',extract:true,bots:26,time:840,loadout:['smg'],text:'Recolha 3 malotes e saia vivo por um ponto de extração.'}
 };
 const ARENA={costa:[-700,-580,118],deserto:[120,1080,112],cidade:[-110,-60,120],glacial:[520,340,105],ilhas:[-200,1000,92],industrial:[0,0,235]};
 const CARS={costa:[-700,-430,150],deserto:[-140,-560,150],cidade:[-440,60,150],glacial:[80,60,190],ilhas:[-200,1000,120],industrial:[0,0,240]};
 let selected=(()=>{try{const v=localStorage.getItem('fz2_modo');return MODES[v]?v:'classico';}catch{return 'classico';}})();
 const select=id=>{if(MODES[id]){selected=id;try{localStorage.setItem('fz2_modo',id);}catch{}}};
 const M=()=>game?.fz2Mode||null,simple=m=>!m||!(m.arena||m.extract||m.size);
 function begin(options){if(options.training||friendBattle)return null;const id=options.mode||'classico',d=MODES[id];if(!d)return null;return {id,...d,difficulty:d.difficulty||options.difficulty||null};}
 function rules(options){const d=!options.training&&!friendBattle&&MODES[options.mode];if(!d)return null;if(d.arena||d.extract||d.openWorld)return {bots:d.bots,storm:false,building:false,mode:options.mode};return null;}
 // ---------- pontos de nascimento ----------
 function clearSpot(cx,cz,R,test,tries=160){
  for(let i=0;i<tries;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*R,x=clamp(cx+Math.cos(a)*r,-HALF_WORLD+12,HALF_WORLD-12),z=clamp(cz+Math.sin(a)*r,-HALF_WORLD+12,HALF_WORLD-12),t=terrainHeight(x,z);if(t<.6)continue;const y=groundAt(x,z,t+1.6);if(y-t>1.9)continue;
   if(nearbyColliders(game.worldColliders,x,z,.9).some(k=>!k.removed&&k.top>y+.35&&(k.bottom??-1e9)<y+2.2&&circleRectOverlapXZ(x,z,.9,k)))continue;if(test&&!test(x,z))continue;return new THREE.Vector3(x,y,z);}
  return null;
 }
 function spawnPoint(e){
  const m=M(),[cx,cz,R]=m.area;let best=null,score=-1;
  if(m.territory){const {x,r,serve}=FZ311War.nasce(e);return clearSpot(x,0,r,(a,b)=>serve(a,b)&&![game.player,...game.bots].some(p=>p!==e&&p.alive&&p.phase==='playing'&&Math.hypot(p.pos.x-a,p.pos.z-b)<1.6),250)||new THREE.Vector3(x,groundAt(x,0,15),0);}
  for(let i=0;i<9;i++){const s=clearSpot(cx,cz,R,m.teams?((x,z)=>(x-cx)*(e.team?1:-1)>R*.18):null,50);if(!s)continue;let d=200;for(const o of livingEntities())if(o!==e&&!FZ2Bots.same(o,e))d=Math.min(d,o.pos.distanceTo(s));if(d>score){score=d;best=s;}if(d>60)break;}
  return best||clearSpot(cx,cz,R*1.4,null,400)||new THREE.Vector3(cx,groundAt(cx,cz,99),cz);
 }
 const rarity=n=>RARITIES[Math.min(4,n)];
 function arm(e,ids,tier=2,ammo=180){
  if(e===game.player){for(let i=0;i<e.slots.length;i++)e.slots[i]=null;
   e.backpackLevel=Math.max(1,e.backpackLevel);e.resizeInventory?.();
   ids.forEach((id,i)=>{const w=makeWeapon(id,rarity(tier));w.attachments=0;for(const part of m0Parts(w))w.attachments|=attachmentBit(part);w.ammo=magazineSize(w);e.slots[i]=w;if(ARMORY.get(id)?.cap)e.slots[2+i]=makeAmmo(id,id==='rpg'?3:ammo);});
   e.slots[4]??=makeHeal('bandagem');if(e.slots.length>5)e.slots[5]??=makeHeal('escudo');e.activeSlot=0;e.fireCooldown=0;e.refreshHeld();e.refreshArmor?.();return;}
  const id=ids[0]==='knife'?'pistola':ids[0];e.lootWeapon=makeWeapon(id,rarity(tier));e.lootWeapon.ammo=magazineSize(e.lootWeapon);e.weapon={...e.lootWeapon,damage:Math.max(2,Math.round(e.lootWeapon.damage*(.42+e.skill*.38)))};e.rounds=id==='rpg'?3:300;e.healItem=makeHeal('bandagem');e.refreshHeld();
 }
 function m0Parts(w){const cls=weaponClass(w),want=cls==='sniper'?['optic']:cls==='fuzil'||cls==='smg'||cls==='lmg'?['holo','grip']:[];return want.filter(id=>attachmentBit(id)&&validParts(w,(w.attachments||0)|attachmentBit(id)));}
 function plates(e,l){if(!l)return;for(const k of ['helmet','vest'])e.armor[k]=makeArmor(k,l);e.refreshArmor();}
 function place(e,s){
  e.pos.copy(s);e.mesh.position.copy(s);e.mesh.updateMatrixWorld(true);e.vy=0;e.onGround=true;e.phase='playing';e.hp=100;e.shield=0;e.alive=true;e.downed=false;e.flash=0;e.guardUntil=(game.events?.time||0)+2.2;
  if(e===game.player){e.stamina=100;e.gliderCut=false;e.healing=null;e.mesh.visible=true;e.shadow.visible=true;const [cx,cz]=M().area||[0,0];game.camYaw=Math.atan2(cx-s.x,cz-s.z);game.camPitch=-.03;}
  else{e.lastSeen=e.lastNoise=e.footTrace=null;e.routeTTL=0;e.facing=e.yaw;e.target=null;e.threatTime=0;e.coverPoint=null;e.lootTarget=null;e.healing=null;e.wanderTarget=null;e.mesh.position.copy(s);e.prone=false;e.crouchTime=0;}
 }
 // ---------- preparação ----------
 function setup(g){
  const m=g.fz2Mode;g.fz2Respawn=false;g.fz2Lost=false;if(!m)return;m.time0=0;m.score=[0,0];m.log=[];m.feed=0;if(m.openWorld){FZ22Survival.setup(g,clearSpot,place);return;}
  if(m.size){
   // Equipe 0 é a do jogador; os demais são agrupados em ordem.
   g.player.team=0;const n=m.size-1;g.bots.forEach((b,i)=>{b.team=i<n?0:1+Math.floor((i-n)/m.size);b.mate=i<n;if(b.mate){b.personality=FZ2Bots.PROFILES[[6,2,3][i]];b.skill=Math.max(b.skill,.45);FZ2Bots.tune(b);}});
   const lead=new Map();for(const b of g.bots){if(b.mate)continue;const l=lead.get(b.team);if(!l)lead.set(b.team,b);else{b.landSpot={x:l.landSpot.x+(Math.random()-.5)*16,z:l.landSpot.z+(Math.random()-.5)*16};b.dropT=l.dropT;}}
  }
  if(m.arena||m.extract){
   g.bus.done=true;g.scene.remove(g.bus.group);
   const base=m.territory?[0,0,280]:(m.vehicles?CARS:ARENA)[g.mapId]||ARENA.costa;m.area=[base[0],base[1],Math.min(base[2]*(m.wide||1),HALF_WORLD-30)];
   if(m.extract)setupExtract(g,m);
   Object.assign(g.zone,{x:m.area[0],z:m.area[1],radius:m.area[2],targetX:m.area[0],targetZ:m.area[1],targetRadius:m.area[2],state:'done'});g.zone.updateMeshes();
   if(m.only||m.gun||m.vehicles){for(const pk of [...g.pickups])if(['weapon','ammo','attachment'].includes(pk.item.kind)){pk.remove(g.scene);g.pickups.splice(g.pickups.indexOf(pk),1);}for(const c of g.chests){c.opened=true;c.group.visible=false;c.x=c.z=1e6;}}
   for(const f of g.events.flights||[]){f.scheduled=true;f.drops.forEach(c=>c.skipped=true);}
   if(m.teams){g.player.team=0;g.bots.forEach((b,i)=>{const allies=m.territory?FZ311War.tamanho().a-1:Math.floor((g.bots.length-1)/2);b.team=i<allies?0:1;b.mate=i<allies;});}
   if(m.waves){g.player.team=0;g.bots.forEach(b=>{b.team=1;b.alive=false;b.phase='playing';b.mesh.visible=false;b.shadow.visible=false;});m.wave=0;m.rest=6;}
   for(const e of [g.player,...g.bots]){e.score=0;e.deaths=0;e.gun=0;if(m.waves&&e!==g.player)continue;place(e,m.extract&&e!==g.player?extractSpot(m):spawnPoint(e));equip(e);}
   if(m.territory){if(g.bus){g.bus.done=true;g.bus.group.removeFromParent();}FZ311War.setup(g);}
   if(m.vehicles)for(const e of [g.player,...g.bots])mount(e);
  }
 }
 function equip(e){const m=M();if(m.gun)arm(e,[GUNS[Math.min(GUNS.length-1,e.gun)]],1+(e.gun%3));else if(m.extract)e===game.player?arm(e,m.loadout,1,90):arm(e,[['fuzil','smg','akm','escopeta','mini14','ump'][e.index%5]||'smg'],e.index%3);else{let l=m.loadout;if(m.territory&&e!==game.player&&e.index%5===0)l=['rpg'];else if(m.id==='sniper')l=[['m24','kar98','sniper','mosin'][Math.floor(Math.random()*4)],'pistola'];else if(e!==game.player&&!m.only)l=[['fuzil','akm','scar','smg','vector','escopeta','aug','m762'][Math.floor(Math.random()*8)]];else if(e!==game.player&&m.only==='pistola')l=[['pistola','p18','p1911','deagle','r45'][Math.floor(Math.random()*5)]];arm(e,l,2);}
  if(!m.gun)plates(e,m.waves?(e===game.player?2:0):m.id==='extracao'?1:1);}
 // ---------- veículos da arena ----------
 function mount(e){
  const m=M(),[cx,cz,R]=m.area;let v=e.fzCar&&!e.fzCar.destroyed?e.fzCar:game.vehicles.find(c=>!c.destroyed&&!c.watercraft&&!c.glider&&!c.fzOwner);
  if(!v){return;}v.fzOwner=e;e.fzCar=v;v.harvest.hp=v.amphibious?650:250;v.fuel=100;v.tyres=0;v.speed=0;v.fzHit=null;
  for(let i=0;i<200;i++){const s=clearSpot(cx,cz,R,null,60);if(!s)break;const yaw=Math.atan2(cx-s.x,cz-s.z),fit=BattleVehicles.groundFit(v,s.x,s.z,yaw,0,true);if(!fit||!BattleVehicles.footprint(v,s.x,s.z,yaw,fit.y,game.worldColliders,fit)||game.vehicles.some(o=>o!==v&&!o.destroyed&&o.group.position.distanceTo(s)<9))continue;BattleVehicles.setPose(v,s.x,s.z,yaw,fit);e.pos.copy(s);break;}
  if(e!==game.player)e.ensureAppearance?.();BattleVehicles.enter(e,v,'driver');
 }
 // Atropelamento e batidas: a energia depende da velocidade relativa.
 function rams(dt){
  for(const v of game.vehicles){if(v.destroyed||!v.driver||Math.abs(v.speed)<5||v.airborne)continue;const p=v.group.position,s=Math.sin(v.yaw)*Math.sign(v.speed),c=Math.cos(v.yaw)*Math.sign(v.speed),k=Math.abs(v.speed),T=game.events.time;
   for(const e of livingEntities()){if(e.phase!=='playing'||e.vehicleId>=0||e===v.driver||FZ2Bots.same(e,v.driver)||T<(e.ramAt||0))continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z,f=dx*s+dz*c,l=Math.abs(dx*c-dz*s);if(f>0&&f<v.length*.5+.95&&l<v.width*.5+.45&&Math.abs(e.pos.y-p.y)<1.6){e.ramAt=T+.8;AudioSys.play('thump',e.pos);damageEntity(e,k*(v.heavy?6.5:4.6),v.driver,true,'veiculo');v.speed*=.86;if(e===game.player)FZ2Combat.shake(.8);}}
  }
 }
 // Batida entre veículos: quem acerta de frente transfere a maior parte do dano.
 function crash(v,force,yaw){
  if(!game||force<5)return false;const p=v.group.position,sg=Math.sign(v.speed)||1,s=Math.sin(yaw)*sg,c=Math.cos(yaw)*sg,T=game.events.time;
  for(const o of game.vehicles){if(o===v||o.destroyed)continue;const q=o.group.position,dx=q.x-p.x,dz=q.z-p.z,f=dx*s+dz*c,l=Math.abs(dx*c-dz*s);if(f<0||f>(v.length+Math.max(o.length,o.width))*.5+1.4||l>(v.width+o.length)*.5||Math.abs(q.y-p.y)>2.2)continue;
   if(v.driver)o.fzHit={by:v.driver,at:T};BattleVehicles.signal(o,'crash');FZ2FX.impact('metal',(p.x+q.x)/2,p.y+.8,(p.z+q.z)/2,[0,1,0]);FZ2FX.impact('metal',(p.x+q.x)/2,p.y+1,(p.z+q.z)/2,[0,1,0]);if(o.occupants.includes(game.player)||v.driver===game.player)FZ2Combat.shake(.9);
   BattleVehicles.damage(o,force*(v.heavy?6.2:4.4));if(!v.destroyed)BattleVehicles.damage(v,force*.8);return true;}
  return false;
 }
 // Um veículo destruído explode e atinge quem está dentro e perto.
 function wreck(v){
  if(!game||v.fzBoom)return;v.fzBoom=true;const p=v.group.position.clone(),hit=v.fzHit&&game.events.time-v.fzHit.at<9?v.fzHit.by:null;const inside=v.occupants.filter(Boolean);FZ2FX.explosion(p.x,p.y+.6,p.z,8);
  const m=M();for(const e of inside){BattleVehicles.leave(e,true);if(e.alive){if(m?.territory)e.guardUntil=0;damageEntity(e,m?.vehicles||m?.territory?999:95,hit&&!FZ2Bots.same(hit,e)?hit:'explosao',true,'veiculo');}}
  for(const e of livingEntities()){if(inside.includes(e)||e.phase!=='playing')continue;const d=e.pos.distanceTo(p);if(d<7.5)damageEntity(e,70*(1-d/7.5),hit||'explosao',true,'frag',false,p);}
  if(m?.vehicles&&v.fzOwner){v.fzOwner.fzCar=null;v.fzOwner=null;}
 }
 // ---------- eliminações ----------
 function award(m,ent,source){
  if(source?.pos&&source!==ent){source.score=(source.score||0)+1;if(m.teams)m.score[source.team]++;if(m.gun){source.gun=(source.gun||0)+1;if(source.gun>=GUNS.length)return end(source===game.player,source);const id=GUNS[source.gun];arm(source,[id],1+source.gun%3);if(source===game.player)FZ2HUD.toast('Arma '+(source.gun+1)+'/'+GUNS.length+' · '+ARMORY.get(id).name);}}
  if(m.goal&&!m.gun){if(m.teams){const t=m.score.findIndex(s=>s>=m.goal);if(t>=0)end(t===0);}else if((source?.score||0)>=m.goal)end(source===game.player,source);}
 }
 // Intercepta a eliminação: derruba, renasce ou deixa seguir o fluxo normal.
 function intercept(ent,source,weaponId,origin){
  const m=M();if(!m)return false;
  if(m.size&&!ent.downed&&source!=='storm'&&source!=='drowning'){const up=[game.player,...game.bots].some(e=>e!==ent&&e.alive&&!e.downed&&e.team===ent.team);if(up){ent.downed=true;ent.downBy=source;ent.hp=100;ent.shield=0;ent.reviveT=0;ent.healing=null;if(ent!==game.player){ent.target=null;}else{releaseSniper();FZ2HUD.toast('Você caiu. Aguarde a reanimação.');}if(BattleVehicles.current(ent))BattleVehicles.leave(ent,true);addKillfeed((source?.name||'Queda')+' derrubou '+ent.name);AudioSys.play('down',ent.pos);return true;}}
  if(!m.arena)return false;
  if(m.waves&&ent===game.player)return false;
  BattleResults.elimination(ent,source,weaponId,origin||ent.pos);if(source?.matchStats)BattleEvents.credit(source,'kill',1);
  addKillfeed(source?.name?source.name+' ⟶ '+ent.name:ent.name+' foi eliminado');ent.deaths=(ent.deaths||0)+1;
  spawnParticles(ent.pos.x,ent.pos.y+1,ent.pos.z,0x7d1f1a,14,6);if(BattleVehicles.current(ent))BattleVehicles.leave(ent,true);
  if(ent!==game.player&&!m.only&&!m.gun&&!m.vehicles){
   const start=game.pickups.length;Campo.drop(ent);
   ent.healItem=ent.medItem=ent.shieldItem=null;ent.grenade=null;ent.backpackLevel=0;ent.armor={helmet:null,vest:null};ent.refreshArmor();
   const queue=game.arenaDrops??=[];
   queue.push(...game.pickups.slice(start));
   while(queue.length>180){const pk=queue.shift(),i=game.pickups.indexOf(pk);if(i>=0){pk.remove(game.scene);game.pickups.splice(i,1);}}
  }
  ent.alive=false;ent.mesh.visible=false;ent.shadow.visible=false;ent.respawnAt=m.waves?Infinity:game.events.time+(ent===game.player?3.2:3.5+Math.random()*2);
  if(ent===game.player){game.fz2Respawn=true;releaseSniper();input.mouseDown=false;AudioSys.play('lose');m.killer=source?.name||'';}
  award(m,ent,source);return true;
 }
 function finish(ent){const s=ent.downBy;ent.downed=true;ent.hp=0;damageEntity(ent,1,s?.pos?s:'explosao',false,'other');}
 function revive(m,by,dt){m.reviveT=(m.reviveT||0)+dt;m.reviveAt=game.events.time;m.reviver=by;if(m.reviveT>=5){m.downed=false;m.reviveT=0;m.hp=32;m.medic=null;m.prone=false;AudioSys.play('heal',m.pos);addKillfeed(by.name+' reanimou '+m.name);if(by===game.player){FZ2Progress?.count('revive',1);FZ2HUD.toast(m.name+' está de pé');}}}
 function end(won,who){
  if(game.victory||game.matchEnded)return;const m=M();m.winner=who?.name||null;game.playerPlacement=won?1:2;
  if(m.arena&&!m.teams&&!m.waves){const r=[game.player,...game.bots].sort((a,b)=>(b.score||0)-(a.score||0)).indexOf(game.player)+1;game.playerPlacement=won?1:Math.max(2,r);}
  if(won){game.victory=true;AudioSys.play('win');}else{game.fz2Lost=true;AudioSys.play('lose');}
  game.matchEnded=true;document.exitPointerLock?.();if(game.player.matchStats)game.player.matchStats.placement=game.playerPlacement;
  if(!game.customRules)jarvisRecordBattle(won);else window.FZ2Progress?.arcade(won,m);
 }
 // ---------- ondas ----------
 function nextWave(m){
  m.wave++;const n=Math.min(game.bots.length,4+m.wave*2);m.left=n;m.active=true;FZ2HUD.banner('ONDA '+m.wave,n+' inimigos se aproximam');AudioSys.play('wave');
  const [cx,cz,R]=m.area;game.bots.forEach((b,i)=>{if(i>=n)return;b.skill=clamp(.05+m.wave*.075+Math.random()*.18,0,.95);FZ2Bots.tune(b);b.detect+=22;let s=null;for(let q=0;q<20&&!s;q++){const a=Math.random()*6.283,r=R*(.62+Math.random()*.38);s=clearSpot(cx+Math.cos(a)*r,cz+Math.sin(a)*r,14,(x,z)=>Math.hypot(x-game.player.pos.x,z-game.player.pos.z)>42,40);}
   place(b,s||spawnPoint(b));const pool=m.wave<3?['pistola','smg','s1897']:m.wave<6?['smg','fuzil','escopeta','mini14']:['akm','m762','lmg','mini14','vector'];arm(b,[pool[i%pool.length]],Math.min(4,m.wave>>1));if(m.wave>4)plates(b,Math.min(3,m.wave-4));b.mesh.visible=true;});
 }
 function supply(){const p=game.player,m=M();const drops=[makeAmmo(p.slots[0]?.typeId&&ARMORY.get(p.slots[0].typeId)?.cap?p.slots[0].typeId:'fuzil',120),makeAmmo('escopeta',40),makeHeal('medkit'),makeHeal('escudo'),makeGrenade(3),randomWeapon(Math.min(3,m.wave))];drops.forEach((it,i)=>{const a=i*1.05,x=p.pos.x+Math.cos(a)*2.6,z=p.pos.z+Math.sin(a)*2.6;spawnPickup(game,x,z,it,groundAt(x,z,p.pos.y+.5));});}
 // ---------- extração ----------
 function extractSpot(m){const [cx,cz]=m.area,c=m.sites[Math.floor(Math.random()*m.sites.length)];return clearSpot(c.x,c.z,46,null,80)||clearSpot(cx,cz,m.area[2],null,300)||new THREE.Vector3(cx,groundAt(cx,cz,99),cz);}
 function beacon(x,y,z,color){const g=new THREE.Group(),c=new THREE.Color(color),mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:c},clock:FZ2Render.windClock},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float clock;varying vec2 u;void main(){gl_FragColor=vec4(c*(1.4+.5*sin(clock*3.-u.y*14.)),pow(1.-u.y,2.2)*.38);}'});const o=new THREE.Mesh(new THREE.CylinderGeometry(.55,.9,38,20,1,true),mat);o.position.y=19;g.add(o);g.position.set(x,y,z);game.scene.add(g);return g;}
 function setupExtract(g,m){
  const towns=[...CITIES].filter(c=>terrainHeight(c.x,c.z)>1),start=towns[Math.floor(Math.random()*towns.length)],near=towns.sort((a,b)=>Math.hypot(a.x-start.x,a.z-start.z)-Math.hypot(b.x-start.x,b.z-start.z)).slice(0,g.mapId==='industrial'?5:4);
  m.sites=near;m.area=[start.x,start.z,Math.min(HALF_WORLD-30,Math.max(170,Math.hypot(near.at(-1).x-start.x,near.at(-1).z-start.z)+90))];m.cases=[];m.carry=0;m.hold=0;
  for(let i=0;i<6;i++){const c=near[i%near.length],s=clearSpot(c.x,c.z,64,(x,z)=>m.cases.every(k=>Math.hypot(k.x-x,k.z-z)>26),200);if(!s)continue;const box=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(.72,.24,.5),new THREE.MeshStandardMaterial({color:0x2b3137,metalness:.6,roughness:.35})),t=new THREE.Mesh(new THREE.BoxGeometry(.74,.05,.1),new THREE.MeshStandardMaterial({color:0xe0a52a,metalness:.5,roughness:.4}));b.position.y=.13;t.position.y=.2;box.add(b,t);box.position.copy(s);box.traverse(o=>o.castShadow=true);game.scene.add(box);m.cases.push({x:s.x,y:s.y,z:s.z,box,beam:beacon(s.x,s.y,s.z,0xffb52e)});}
  m.exits=[];for(const c of [near.at(-1),near.at(-2)]){const s=clearSpot(c.x,c.z,95,(x,z)=>Math.hypot(x-c.x,z-c.z)>35,240)||clearSpot(c.x,c.z,95,null,100);if(s)m.exits.push({x:s.x,y:s.y,z:s.z,beam:null});}
 }
 function extract(m,dt){
  const p=game.player;if(!p.alive)return;
  for(const c of m.cases){if(c.taken)continue;const d=Math.hypot(c.x-p.pos.x,c.z-p.pos.z);if(d<2&&Math.abs(c.y-p.pos.y)<2.5){c.t=(c.t||0)+dt;m.action={text:'Recolhendo malote',k:c.t/1.4};if(c.t>=1.4){c.taken=true;c.box.visible=c.beam.visible=false;m.carry++;AudioSys.play('chest');FZ2HUD.toast('Malote '+m.carry+' de 3');if(m.carry===3){FZ2HUD.banner('EXTRAÇÃO LIBERADA','Siga o marcador verde');for(const e of m.exits)e.beam=beacon(e.x,e.y,e.z,0x3dff8a);}}}else c.t=0;}
  if(m.carry>=3){let on=false;for(const e of m.exits)if(Math.hypot(e.x-p.pos.x,e.z-p.pos.z)<4.5&&Math.abs(e.y-p.pos.y)<4)on=true;m.hold=on?m.hold+dt:Math.max(0,m.hold-dt*2);if(on)m.action={text:'Extraindo',k:m.hold/8};if(m.hold>=8)end(true,p);}
 }
 // ---------- laço ----------
 function guide(b){const m=M();if(!m)return;
  if(m.territory){
   // Na guerra ninguem para a fim de catar item, a nao ser sem bala ou ferido.
   if((b.weapon?.ammo>0||b.rounds>0)&&b.hp>45){b.lootTarget=b.dropTarget=null;b.lootTimer=b.dropScan=1.5;}
   if(!b.target?.alive&&(b.decisionTimer<=0||!b.wanderTarget)){const own=game.war?.objectives[b.team],defend=b.index%5===0||own?.attackers>0&&b.index%3===0;const p=FZ311War.bases[defend?b.team:1-b.team];b.wanderTarget={x:p.x+(Math.random()-.5)*13,z:p.z+(Math.random()-.5)*13,guerra:defend?b.team:1-b.team};b.decisionTimer=2+Math.random()*2;b.roam=true;}
   if(!b.target?.alive)b.hurry=true;return;}
  // Arena: patrulha pontos quentes; não conhece a posição exata de ninguém.
  if(m.arena&&!m.waves&&!m.vehicles&&!b.target?.alive&&b.decisionTimer<=0){const [cx,cz,R]=m.area,a=Math.random()*6.283,r=R*(Math.random()<.6?.34:.75)*Math.sqrt(Math.random());b.wanderTarget={x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r};b.decisionTimer=5+Math.random()*4;b.lootTarget=null;b.hurry=true;b.roam=true;}
  if(b.roam&&!b.target?.alive){b.hurry=true;b.lootTarget=null;b.lootTimer=1;}if(m.waves&&!b.target?.alive&&b.decisionTimer<=0){const p=game.player.pos;b.wanderTarget={x:p.x+(Math.random()-.5)*34,z:p.z+(Math.random()-.5)*34};b.decisionTimer=3+Math.random()*2;b.hurry=true;}}
 function update(dt){
  const m=M();if(!game)return;const T=game.events.time,p=game.player;FZ2Bots.track(livingEntities(),dt);rams(dt);
  if(!m||game.victory||game.matchEnded)return;m.elapsed=(m.elapsed||0)+dt;m.action=null;if(m.openWorld){FZ22Survival.update(dt);return;}
  if(m.size){
   // Jogador caído sangra; aliado caído pode ser reanimado com E.
   if(p.alive&&p.downed){p.hp-=dt*1.25;if(p.hp<=0)finish(p);}
   if(p.alive&&!p.downed&&p.phase==='playing'){const d=mates().find(b=>b.alive&&b.downed&&b.pos.distanceTo(p.pos)<2.3);m.near=d||null;if(d&&input.keys.KeyF){d.medic=p;revive(d,p,dt);m.action={text:'Reanimando '+d.name,k:d.reviveT/5};}else if(d&&T-(d.reviveAt||0)>.6)d.reviveT=0;}
   if(p.downed&&T-(p.reviveAt||-9)<.4)m.action={text:p.reviver.name+' está reanimando você',k:p.reviveT/5};else if(p.downed&&T-(p.reviveAt||-9)>1)p.reviveT=0;
   // Equipe inteira no chão: não há quem reanime.
   const teams=new Map();for(const e of [p,...game.bots])if(e.alive){const t=teams.get(e.team)||{up:0,down:[]};e.downed?t.down.push(e):t.up++;teams.set(e.team,t);}
   for(const t of teams.values())if(!t.up)for(const e of t.down)finish(e);
   const alive=[...teams].filter(([,t])=>t.up).map(([k])=>k);if(alive.length===1&&alive[0]===0)end(true,p);else if(!alive.includes(0)&&!p.alive&&!m.outDone){m.outDone=true;}
   m.teamsAlive=alive.length;return;
  }
  if(m.arena){
   for(const e of [p,...game.bots]){if(e.alive||!(e.respawnAt<=T))continue;e.respawnAt=Infinity;place(e,spawnPoint(e));equip(e);if(e===p){game.fz2Respawn=false;game.playerPlacement=0;captureGameMouse();}if(m.vehicles)mount(e);}
   if(m.territory){FZ311War.tick(game,dt);return;}
   if(m.waves){if(m.active){m.left=game.bots.filter(b=>b.alive).length;if(!m.left){m.active=false;m.rest=13;if(m.wave>=m.waves){end(true,p);return;}p.hp=Math.min(100,p.hp+45);supply();FZ2HUD.banner('ONDA '+m.wave+' VENCIDA','Suprimentos no chão · próxima em 13 s');}}else{m.rest-=dt;if(m.rest<=0)nextWave(m);}if(!p.alive){end(false);}return;}
   if(m.vehicles)for(const b of game.bots){const v=b.fzCar;if(!b.alive||!v)continue;v.fuel=100;const q=v.group.position;if(!b.parkP||b.parkP.distanceTo(q)>4){b.parkP=(b.parkP||new THREE.Vector3()).copy(q);b.parkT=T;}else if(T-b.parkT>9){BattleVehicles.leave(b,true);b.parkP=null;mount(b);}}
  }
  if(m.extract){extract(m,dt);if(!p.alive){end(false);return;}}
  if(m.time&&m.elapsed>=m.time){if(m.extract)end(false);else if(m.teams)end(m.score[0]>m.score[1]);else{const r=[p,...game.bots].sort((a,b)=>(b.gun||b.score||0)-(a.gun||a.score||0));end(r[0]===p,r[0]);}}
 }
 const mates=()=>game?.fz2Mode&&(game.fz2Mode.size||game.fz2Mode.teams)?game.bots.filter(b=>b.mate):[];
 const clock=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 // Texto do objetivo no topo do HUD.
 function status(){
  const m=M();if(m?.openWorld)return {text:"Terras do Exílio · exploração livre"};if(!m||simple(m)&&!m.size)return null;if(m.size)return null;const left=m.time?clock(m.time-(m.elapsed||0)):'';
  if(m.territory)return FZ311War.status(game);
  if(m.teams)return {a:m.score[0],b:m.score[1],goal:m.goal,left};
  if(m.waves)return {text:m.active?'Onda '+m.wave+'/'+m.waves+' · '+m.left+' restantes':m.wave?'Próxima onda em '+Math.ceil(m.rest)+' s':'Prepare-se · '+Math.ceil(m.rest)+' s'};
  if(m.extract)return {text:m.carry>=3?'Vá até a extração':'Malotes '+m.carry+'/3',left};
  if(m.gun){const top=Math.max(...[game.player,...game.bots].map(e=>e.gun||0));return {text:'Arma '+((game.player.gun||0)+1)+'/'+GUNS.length+' · líder '+(top+1),left};}
  const top=Math.max(...[game.player,...game.bots].map(e=>e.score||0));return {text:(game.player.score||0)+' / '+m.goal+' · líder '+top,left};
 }
 function result(){
  const m=M();if(!m)return null;const w=game.victory;
  if(m.openWorld)return ["FIM DA JORNADA","Sobreviveu por "+clock(game.survival?.seconds||0)+" · o próximo início será uma nova jornada"];
  if(m.size)return w?['VITÓRIA DA EQUIPE','Seu '+(m.size===2?'time':'esquadrão')+' foi o último de pé']:['EQUIPE ELIMINADA','Colocação #'+(game.playerPlacement||'—')];
  if(m.waves)return w?['ÁREA DEFENDIDA','Você resistiu às '+m.waves+' ondas']:['POSIÇÃO PERDIDA','Você chegou à onda '+m.wave];
  if(m.extract)return w?['EXTRAÇÃO CONCLUÍDA',m.carry+' malotes resgatados']:['EXTRAÇÃO FALHOU',game.player.alive?'O tempo acabou':'Você foi eliminado com '+m.carry+' malote(s)'];
  if(m.territory)return [w?'EQUIPE A VENCEU':'EQUIPE B VENCEU',(game.war?.porMortes?'Limite de eliminações · ':'Posto inimigo capturado · ')+m.score.join(' × ')+' eliminações'];
  if(m.teams)return [w?'EQUIPE AZUL VENCEU':'EQUIPE VERMELHA VENCEU',m.score.join(' × ')];
  if(m.arena)return w?['VITÓRIA',(game.player.score||0)+' eliminações']:['FIM DE PARTIDA',m.winner?m.winner+' venceu · você ficou em #'+game.playerPlacement:'Tempo esgotado'];
  return null;
 }
 function markers(){
  const m=M(),out=[];if(!game)return out;for(const b of mates())if(b.alive&&b.phase!=='bus')out.push({x:b.pos.x,y:b.pos.y+(b.downed?1:2.35),z:b.pos.z,kind:b.downed?'down':'mate',text:b.name.replace(/ \d+$/,'')});
  if(m?.extract){if(m.carry<3)for(const c of m.cases)if(!c.taken)out.push({x:c.x,y:c.y+1.2,z:c.z,kind:'case',text:'Malote'});if(m.carry>=3)for(const e of m.exits)out.push({x:e.x,y:e.y+2,z:e.z,kind:'exit',text:'Extração'});}
  if(m?.territory)out.push(...FZ311War.markers(game));
  return out;
 }
 const shield=e=>(e.guardUntil||0)>(game.events?.time||0);
 return {MODES,GUNS,get selected(){return selected},select,begin,rules,setup,intercept,finish,revive,update,guide,mates,status,result,markers,wreck,crash,shield,clock,end,
  get owns(){const m=M();return !!(m&&(m.size||m.arena||m.extract||m.openWorld));},get mode(){return M();},damage:(s,e)=>(M()?.damage||1)*(s instanceof Bot&&e instanceof Bot?1.7:1)};
})();

