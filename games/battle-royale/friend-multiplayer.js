// Two human rivals. Only the host advances combat, loot, building and the storm.
function connectBattleSession({role,room,name,remoteName,send,settings}){
 if(friendBattle||!['host','guest'].includes(role))throw Error('Sala Battle Royale inválida.');
 const realRandom=Math.random;
 let seed=[...room].reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619),2166136261)>>>0;
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // Procedural texture caches must not change the sequence used to build the island.
 for(const cache of [_texCache,_clothCache,_structTex])for(const key of Object.keys(cache)){cache[key].dispose();delete cache[key];}
 try{startMatch({mapId:settings.mapId,characterId:settings.hostCharacter});}finally{Math.random=realRandom;}
 document.getElementById('menu').classList.add('hidden');
 canvas.tabIndex=0;canvas.focus({preventScroll:true});syncGameMouse();
 document.getElementById('menuBtn').hidden=true;
 const local=game.player,remote=new Player(game.scene,...game.player.pos.toArray());
 local.setCharacter(role==='host'?settings.hostCharacter:settings.guestCharacter);remote.setCharacter(role==='host'?settings.guestCharacter:settings.hostCharacter);
 local.name=String(name||'Você').slice(0,24);remote.name=String(remoteName||'Amigo').slice(0,24);remote.friendRemote=true;local.setCosmetics(role==='host'?(settings.hostCosmetics||battlePreferences()):(settings.guestCosmetics||battlePreferences()));remote.setCosmetics(role==='host'?settings.guestCosmetics:settings.hostCosmetics);
 const humans=role==='host'?[local,remote]:[remote,local];
 const net={role,humans,lastInput:0,input:null,materials:{wood:0,stone:0,metal:0},yaw:game.camYaw,pitch:game.camPitch,revision:0};
 friendBattle=net;
 const initialHarvest=[...game.harvestables];
 initialHarvest.forEach((h,i)=>h.netId=i);
 const finite=(v,n,limit=100000)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<limit);
 const itemOut=i=>!i?null:i.kind==='weapon'?['w',i.typeId,i.rarity.idx,i.attachments||0,i.ammo??magazineSize(i),Math.round((i.reload||0)*100)/100]:i.kind==='grenade'?['g',i.id,0]:i.kind==='attachment'?['a',i.id,0]:i.kind==='backpack'?['b',i.level,0]:['helmet','vest'].includes(i.kind)?[i.kind,i.level,i.durability]:['h',i.id,i.usesLeft];
 const itemIn=i=>{
  if(i===null)return null;
  if(!Array.isArray(i)||![3,6].includes(i.length))return null;
  if(i[0]==='g'&&Number.isInteger(i[1])&&i[1]>=0&&i[1]<4)return makeGrenade(i[1]);
  if(i[0]==='a'&&i.length===3&&['optic','magazine','grip'].includes(i[1]))return makeAttachment(i[1]);
  if(['helmet','vest'].includes(i[0])&&[1,2,3].includes(i[1])&&Number.isFinite(i[2])&&i[2]>=0&&i[2]<=100)return makeArmor(i[0],i[1],i[2]);
  if(i[0]==='b'&&Number.isInteger(i[1])&&i[1]>=1&&i[1]<=3)return makeBackpack(i[1]);
  if(i[0]==='w'&&i.length===6&&WEAPON_TYPES.some(w=>w.id===i[1])&&Number.isInteger(i[2])&&RARITIES[i[2]]&&Number.isInteger(i[3])&&i[3]>=0&&i[3]<=7&&Number.isInteger(i[4])&&Number.isFinite(i[5])&&i[5]>=0&&i[5]<=1.3){const w=makeWeapon(i[1],RARITIES[i[2]]);w.attachments=i[3];if(i[4]<0||i[4]>magazineSize(w))return null;w.ammo=i[4];w.reload=i[5];return w;}
  if(i[0]==='h'&&HEAL_TYPES.some(h=>h.id===i[1])&&Number.isInteger(i[2])&&i[2]>=0&&i[2]<=3)return {...makeHeal(i[1]),usesLeft:i[2]};
  return null;
 };
 const entityOut=(p,yaw,pitch=0)=>({p:p.pos.toArray(),pitch:clamp(Number.isFinite(pitch)?pitch:0,-1.15,1.3),vy:p.vy||0,airMoving:!!p.airMoving,airBoost:!!p.airBoost,airTilt:p.airTilt||0,onGround:p.onGround===true,yaw,hp:p.hp,shield:p.shield,alive:p.alive,phase:p.phase,gliderCut:p.gliderCut===true,crouching:p.crouching,prone:!!p.prone,running:!!p.running,walking:!!p.walking,matchStats:BattleResults.wire(p),feedback:BattleResults.feedbackWire(p),guard:!!p.fistGuard,punch:Math.max(0,p.punchT||0),punchSide:p.punchSide||0,cast:p.healing?[p.healing.item.id,p.healing.left]:null,events:BattleEvents.wirePlayer(p),coins:p.nCoinCollected,vehicle:p.vehicleId,seat:p.vehicleSeat,bag:p.backpackLevel,armor:[itemOut(p.armor?.helmet),itemOut(p.armor?.vest)],slots:p.slots?.map(itemOut),slot:p.activeSlot??-1,cosmetics:battleCosmetics(p.cosmetics),emoteMs:Math.max(0,Math.min(4000,Math.round((p.emoteUntil||0)-performance.now())))});
 const round=(v,n=100)=>Math.round(v*n)/n;
 const botOut=b=>[round(b.pos.x),round(b.pos.y),round(b.pos.z),round(b.yaw,1000),round(b.hp,10),round(b.shield,10),b.alive?1:0,['bus','air','playing'].indexOf(b.phase)];
 const entityIn=(p,v)=>{
  if(!v||!finite(v.p,3)||!Number.isFinite(v.yaw)||!Number.isFinite(v.hp)||!Number.isFinite(v.shield)||!['bus','air','freefall','glider','playing'].includes(v.phase))return false;
  if(!Number.isInteger(v.coins)||v.coins<0||v.coins>10)return false;
  let cast=null;
  if(v.cast!=null){
   if(!Array.isArray(v.cast)||v.cast.length!==2)return false;
   const item=HEAL_TYPES.find(h=>h.id===v.cast[0]),left=v.cast[1];
   if(!item||!Number.isFinite(left)||left<0||left>item.castTime)return false;
   cast={item,left,total:item.castTime};
  }
  if(p!==local){p.fistGuard=v.guard===true;p.punchT=Number.isFinite(v.punch)?clamp(v.punch,0,.32):0;p.punchSide=v.punchSide===2?2:1;}
  p.remoteCast=cast;if(!cast)p.cancelCastPending=false;
  const heldBefore=JSON.stringify([p.events?.equipped,p.events?.grenade]),throwBefore=p.events?.throwSeq??0;
  if(!BattleResults.receive(p,v.matchStats)||!BattleEvents.readPlayer(p,v.events)||v.feedback!==undefined&&!BattleResults.feedbackReceive(p,v.feedback))return false;
  if(p instanceof Player){if(heldBefore!==JSON.stringify([p.events.equipped,p.events.grenade]))p.refreshHeld();if(p.events.throwSeq>throwBefore)p.swingT=.4;}
  p.nCoinCollected=v.coins;p.running=v.running===true;p.walking=v.walking===true;p.airMoving=v.airMoving===true;p.airBoost=v.airBoost===true;
  p.pos.fromArray(v.p);p.hp=clamp(v.hp,0,100);p.shield=clamp(v.shield,0,100);p.alive=v.alive===true;p.phase=v.phase;if(p!==local){p.mesh.rotation.x=p.phase==='freefall'?clamp(Number(v.airTilt)||0,0,2.05):0;p.mesh.rotation.z=0;}p.gliderCut=v.gliderCut===true&&v.phase==='freefall';p.crouching=v.crouching===true;p.prone=v.prone===true&&p.phase==='playing';p.mesh.visible=p.shadow.visible=p.alive;
  if(Number.isFinite(v.vy))p.vy=clamp(v.vy,-50,20);p.onGround=v.onGround===true;
  if(p instanceof Player){
   if(p!==local&&v.cosmetics)p.setCosmetics(v.cosmetics);
   if(p!==local&&Number.isFinite(v.emoteMs)&&v.emoteMs>=0&&v.emoteMs<=4000)p.emoteUntil=v.emoteMs?performance.now()+v.emoteMs:0;
   if(p.glider&&p.phase!=='glider'){p.mesh.remove(p.glider);disposeScene(p.glider);p.glider=null;}
   if(!p.glider&&p.phase==='glider'){p.glider=makeGlider(0x3fa7ff,p.cosmetics?.gliderSkin);p.glider.userData.deploy=0;animateGlider(p.glider,0);p.mesh.add(p.glider);}
   // Capacity and armor are validated together: a vest may change the slot count.
   if(Number.isInteger(v.bag)&&v.bag>=0&&v.bag<=3&&Array.isArray(v.armor)&&v.armor.length===2&&Array.isArray(v.slots)&&v.slots.length<=46){
    const h=itemIn(v.armor[0]),a=itemIn(v.armor[1]),items=v.slots.map(itemIn);
    const validArmor=(v.armor[0]===null||h?.kind==='helmet')&&(v.armor[1]===null||a?.kind==='vest');
    if(validArmor&&items.length===battleInventoryCapacity(v.bag,a?.durability>0?a.level:0)&&items.every((item,i)=>(v.slots[i]===null||item)&&(i>=2||!item||item.kind==='weapon'))){
     const appearance=slots=>JSON.stringify(slots.map(i=>i?.[0]==='w'?i.slice(0,4):i));
     const before=appearance(p.slots.map(itemOut));p.backpackLevel=v.bag;p.armor={helmet:h,vest:a};
     // Keep UI drag references stable when the host sends unchanged objects.
     p.slots=items.map((item,i)=>{const old=p.slots[i];if(old&&item&&JSON.stringify(itemOut(old))===JSON.stringify(v.slots[i]))return old;return item;});
     p.activeSlot=Number.isInteger(v.slot)?clamp(v.slot,-1,1):-1;
     if(before!==appearance(v.slots)||p.netSlot!==p.activeSlot){p.refreshHeld();p.netSlot=p.activeSlot;}
     p.refreshArmor();
    }
   }
   BattleVehicles.assign(p,v.vehicle,v.seat);
   const yaw=game.camYaw,pitch=game.camPitch;if(p!==local){game.camYaw=v.yaw;game.camPitch=Number.isFinite(v.pitch)?clamp(v.pitch,-1.15,1.3):0;}p.syncMesh(p.walking,.05);game.camYaw=yaw;game.camPitch=pitch;
  }else{p.yaw=v.yaw;p.syncMesh(false,.05);}
  return true;
 };
 net.hostStep=dt=>{
  const saved={player:game.player,yaw:game.camYaw,pitch:game.camPitch,materials:game.materials,input:{...input},inv:invOpen,target:game.interactTarget,camPos:camera.position.clone(),camQuat:camera.quaternion.clone()};
  const action=net.input&&performance.now()-net.lastInput<500?net.input:{};
  camera.updateMatrixWorld();net.localAudioRight=camera.matrixWorld.elements.slice(0,3);
  game.player=remote;game.camYaw=net.yaw;game.camPitch=net.pitch;game.materials=net.materials;invOpen=action.inv===true;
  input.remoteScope=action.scope===true;input.keys={Mouse2:action.guard===true,KeyW:!!action.w,KeyA:!!action.a,KeyS:!!action.s,KeyD:!!action.d,Space:!!action.brake,[binds.crouch]:!!action.crouch,[binds.prone]:!!action.prone,[binds.sprint]:!!action.sprint};
  Object.assign(input,{mouseDown:!!action.fire,punchQueued:!!action.punch,jumpQueued:!!action.jump,cutGliderQueued:!!action.cutGlider,interactQueued:!!action.interact,pickupQueued:!!action.pickup,buildQueued:action.build||null,slotQueued:action.slot??-1});
  try{
   remote.firstPerson=action.camera===true;remote.vehicleFirstPerson=action.vehicleCamera===true;
   if(game.bus.done&&remote.phase==='bus')remote.startFreefall();
   updateCamera();remote.update(dt);updateInteraction();
   net.ack=net.inputSeq||0;
  }finally{
   net.materials=game.materials;
   for(const key of ['jump','cutGlider','interact','pickup','build','slot','punch'])delete action[key];
   game.player=saved.player;game.camYaw=saved.yaw;game.camPitch=saved.pitch;game.materials=saved.materials;Object.assign(input,saved.input);invOpen=saved.inv;game.interactTarget=saved.target;camera.position.copy(saved.camPos);camera.quaternion.copy(saved.camQuat);
  }
 };
 let inputSeq=0,history=[];
 net.sendEvent=action=>send('input',{type:'event',action});
 net.sendInventory=action=>send('input',{type:'inventory',action});
 net.sendEmote=()=>send('input',{type:'emote'});
 net.guestStep=(dt,t)=>{
  // Respond on this render frame, without waiting for the round trip.
  const before=local.pos.clone(),phase=local.phase,vehicle=local.vehicleId;
  if(input.punchQueued||input.cutGliderQueued||input.jumpQueued||input.interactQueued||input.pickupQueued||input.buildQueued||input.slotQueued>=0)send('input',{type:'action',punch:!!input.punchQueued,guard:!!input.keys.Mouse2,jump:input.jumpQueued,cutGlider:input.cutGliderQueued,interact:input.interactQueued,pickup:input.pickupQueued,build:input.buildQueued,slot:input.slotQueued});
  game.frameColliders=frameCollisionList(game.worldColliders,game.build.structures);
  if(!game.matchEnded)local.update(Math.min(dt,.05),true);
  history.push({seq:++inputSeq,at:performance.now(),delta:local.pos.clone().sub(before),phase,vehicle});
  history=history.filter(h=>performance.now()-h.at<=300).slice(-60);
  input.pickupQueued=input.jumpQueued=input.interactQueued=input.cutGliderQueued=false;input.buildQueued=null;input.slotQueued=-1;
  for(const c of game.chests)c.update(dt,t);
  for(const p of game.pickups)p.update(dt,t);
  game.zone.updateMeshes();updateParticles(dt);updateCamera();
  for(const b of game.bots)if(b.netTarget){const prior=b.pos.clone();b.pos.lerp(b.netTarget,1-Math.exp(-dt*18));b.walking=b.pos.distanceToSquared(prior)>.00001;b.syncMesh(b.walking,dt);}
 };
 const worldOut=()=>({
  type:'world',revision:++net.revision,
  structures:game.build.structures.map(s=>({kind:s.kind,mat:s.mat,key:s.key,aabb:s.aabb,baseY:s.baseY,topY:s.topY,dirX:s.dirX,dirZ:s.dirZ,hp:s.hp,maxHp:s.maxHp})),
  harvest:game.harvestables.map(h=>h.netId),
  chests:game.chests.map(c=>c.opened),
  loot:game.pickups.map(p=>[p.x,p.z,itemOut(p.item),p.baseY])
 });
 let worldSignature='',closed=false,lastWorld=0,guestRevision=0;
 const worldIn=body=>{
  if(!Array.isArray(body.structures)||body.structures.length>2000||!Array.isArray(body.harvest)||body.harvest.length>12000||!body.harvest.every(Number.isInteger)||!Array.isArray(body.chests)||body.chests.length!==game.chests.length||!Array.isArray(body.loot)||body.loot.length>1000)return;
  if(!body.structures.every(s=>s&&['wall','ramp','floor','pyramid'].includes(s.kind)&&['wood','stone','metal'].includes(s.mat)&&typeof s.key==='string'&&s.key.length<100&&[s.baseY,s.topY,s.dirX,s.dirZ,s.hp,s.maxHp,...Object.values(s.aabb||{})].every(Number.isFinite)&&Object.keys(s.aabb||{}).length===5))return;
  if(!body.loot.every(v=>Array.isArray(v)&&v.length===4&&finite(v.slice(0,2),2)&&itemIn(v[2])&&Number.isFinite(v[3])&&Math.abs(v[3])<10000))return;
  for(const s of game.build.structures){game.scene.remove(s.mesh);s.mesh.traverse(o=>o.geometry?.dispose());s.material.dispose();}
  game.build.structures=body.structures.map(s=>{
   const a=s.aabb,cx=(a.minX+a.maxX)/2,cz=(a.minZ+a.maxZ)/2,material=new THREE.MeshLambertMaterial({map:makeStructTexture(s.mat)});let mesh;
   if(s.kind==='ramp'){
    mesh=new THREE.Group();const slab=new THREE.Mesh(new THREE.BoxGeometry(3,.25,Math.SQRT2*3),material);slab.rotation.x=-Math.PI/4;mesh.add(slab);mesh.position.set(cx,s.baseY+1.5,cz);mesh.rotation.y=Math.atan2(s.dirX,s.dirZ);
   }else if(s.kind==='pyramid'){mesh=new THREE.Mesh(new THREE.ConeGeometry(2.1,1.4,4),material);mesh.rotation.y=Math.PI/4;mesh.position.set(cx,s.baseY+.7,cz);}
   else {mesh=new THREE.Mesh(new THREE.BoxGeometry(a.maxX-a.minX,s.kind==='floor'?.25:3,a.maxZ-a.minZ),material);mesh.position.set(cx,s.kind==='floor'?s.baseY-.125:s.baseY+1.5,cz);}
   game.scene.add(mesh);
   return {...s,mesh,material,surfaceY(x,z){if(s.kind==='ramp')return s.baseY+clamp01(((x-cx)*s.dirX+(z-cz)*s.dirZ+1.5)/3)*3;if(s.kind==='pyramid')return s.baseY+1.4*(1-clamp01(Math.max(Math.abs(x-cx),Math.abs(z-cz))/1.5));return s.topY;},hitTest(){return false;}};
  });
  const alive=new Set(body.harvest);
  for(const h of [...game.harvestables])if(!alive.has(h.netId))destroyHarvestable(h);
  body.chests.forEach((opened,i)=>{game.chests[i].opened=opened===true;});
  for(const p of game.pickups)p.remove(game.scene);
  game.pickups=body.loot.map(v=>new Pickup(game.scene,v[0],v[1],itemIn(v[2]),v[3]));
  guestRevision=body.revision;
 };
 const receive=packet=>{
  if(closed||packet.room!==room)return;const body=packet.body;if(!body||typeof body!=='object')return;
  if(role==='host'&&packet.kind==='input'){
   if(body.type==='hello'){if(body.cosmetics)remote.setCosmetics(body.cosmetics);send('state',worldOut());return;}
   if(body.type==='emote'){const now=performance.now();if(now-(net.lastEmote??-10000)>=4000&&remote.playEmote())net.lastEmote=now;return;}
   if(body.type==='event'){const now=performance.now();if(body.action?.kind!=='grenade'&&body.action?.kind!=='equip'&&now-(net.lastEvent||0)<100)return;net.lastEvent=now;BattleEvents.action(remote,body.action,net.yaw,net.pitch);return;}
   if(body.type==='inventory'){const a=body.action;if(a?.kind==='nearbyPickup'){if(Array.isArray(a.key)&&a.key.length===4)collectNearbyInventory(remote,...a.key);}else remote.inventoryAction(a);return;}
   if(body.type==='action'){
    const action=net.input ||= {};
    if(body.punch===true&&body.guard===true){action.guard=true;action.punch=true;}if(body.jump===true)action.jump=true;if(body.cutGlider===true)action.cutGlider=true;if(body.interact===true)action.interact=true;if(body.pickup===true)action.pickup=true;
    if(['wall','ramp','floor','pyramid'].includes(body.build))action.build=body.build;
    if(Number.isInteger(body.slot)&&body.slot>=0&&body.slot<2)action.slot=body.slot;
    return;
   }
   if(body.type!=='frame'||!Number.isFinite(body.yaw)||Math.abs(body.yaw)>1e9||!Number.isFinite(body.pitch))return;
   if(body.cosmetics)remote.setCosmetics(body.cosmetics);
   const prior=net.input||{};
   net.input={w:body.w===true,a:body.a===true,s:body.s===true,d:body.d===true,fire:body.fire===true,guard:body.guard===true,punch:body.guard===true&&prior.punch===true,crouch:body.crouch===true,prone:body.prone===true,sprint:body.sprint===true,inv:body.inv===true,brake:body.brake===true,camera:body.camera===true,vehicleCamera:body.vehicleCamera===true,scope:body.scope===true,jump:prior.jump||body.jump===true,cutGlider:prior.cutGlider===true,interact:prior.interact||body.interact===true,pickup:prior.pickup||body.pickup===true,build:['wall','ramp','floor','pyramid'].includes(body.build)?body.build:prior.build,slot:Number.isInteger(body.slot)&&body.slot>=0&&body.slot<2?body.slot:prior.slot};
   net.yaw=body.yaw;net.pitch=clamp(body.pitch,-1.15,1.3);net.lastInput=performance.now();
   if(Number.isSafeInteger(body.seq)&&body.seq>0)net.inputSeq=body.seq;
  }else if(role==='guest'&&packet.kind==='state'){
   if(body.type==='world'){worldIn(body);return;}
   if(game.matchEnded||body.type!=='frame'||typeof body.matchEnded!=='boolean'||!Array.isArray(body.bots)||body.bots.length!==game.bots.length||!finite(body.bus,4)||!body.zone||!finite(body.materials,3)||!Array.isArray(body.shots)||body.shots.length>512||!body.shots.every(v=>Array.isArray(v)&&v.length===4&&finite(v.slice(0,3),3)&&Number.isInteger(v[3])&&v[3]>=0&&v[3]<=0xffffff))return;
   if(!BattleEvents.receive(body.events))return;
   if(Array.isArray(body.audioShots)&&body.audioShots.length<=48){for(const a of body.audioShots){if(!Number.isSafeInteger(a?.id)||a.id<1||!['pistola','revolver','smg','fuzil','lmg','escopeta','sniper'].includes(a.type)||![a.x,a.y,a.z].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)||a.id<=(net.lastAudioShot||0))continue;net.lastAudioShot=a.id;if(Number.isFinite(a.time)&&Math.abs(body.events.time-a.time)<.65)AudioSys.shot(a.type,a);}}

   const predicted=local.pos.clone(),phase=local.phase,vehicle=local.vehicleId;
   if(!BattleVehicles.receiveState(body.vehicles)||!BattleCoins.applyMask(body.coinMask)||!entityIn(local,body.own)||!entityIn(remote,body.other))return;
   window.dispatchEvent(new Event('jarvis-battle-coins-change'));
   history=history.filter(h=>Number.isSafeInteger(body.ack)&&h.seq>body.ack&&performance.now()-h.at<=300&&h.phase===local.phase&&h.vehicle===local.vehicleId);
   // Reapply only unacknowledged motion, bounded to 300 ms. Teleports/death win.
   if(local.alive&&local.phase===phase&&local.phase!=='bus'&&vehicle===local.vehicleId&&local.vehicleId<0&&predicted.distanceTo(local.pos)<12){
    for(const h of history)local.pos.add(h.delta);
    if(predicted.distanceTo(local.pos)<2)local.pos.lerp(predicted,.65);
    local.syncMesh(false);
   }else history=[];
   if(!body.bots.every(v=>finite(v,8)&&[0,1].includes(v[6])&&[0,1,2].includes(v[7])))return;
   body.bots.forEach((v,i)=>{const b=game.bots[i];b.netTarget=new THREE.Vector3(...v.slice(0,3));if(b.pos.distanceToSquared(b.netTarget)>400)b.pos.copy(b.netTarget);b.yaw=v[3];b.hp=clamp(v[4],0,100);b.shield=clamp(v[5],0,100);b.alive=v[6]===1;b.phase=['bus','air','playing'][v[7]];});
   if(Array.isArray(body.botGear)&&body.botGear.length===game.bots.length)body.botGear.forEach((v,i)=>{if(!Array.isArray(v)||![4,6,7,8].includes(v.length))return;const b=game.bots[i];if(v.length>=6){b.crouchTime=v[4]===1?1:0;b.onGround=v[5]===1;}const bag=Number.isInteger(v[6])&&v[6]>=0&&v[6]<=3?v[6]:0;const heal=typeof v[7]==='string'?HEAL_TYPES.find(h=>h.id===v[7]):null;if(b.healing?.item?.id!==heal?.id)b.healing=heal?{item:{...heal,kind:'heal'}}:null;const sig=JSON.stringify([...v.slice(0,4),bag,v[7]||null]);if(sig===b.netGear)return;const w=itemIn(v[0]),h=itemIn(v[1]),a=itemIn(v[2]);if((w&&w.kind!=='weapon')||(h&&h.kind!=='helmet')||(a&&a.kind!=='vest'))return;b.netGear=sig;b.lootWeapon=w;b.weapon=w;b.armor={helmet:h,vest:a};b.backpackLevel=bag;b.refreshHeld();b.refreshArmor();if(v[3]===1&&!b.glider){b.glider=makeGlider(b.colorHex);b.mesh.add(b.glider);}else if(v[3]!==1&&b.glider){b.mesh.remove(b.glider);disposeScene(b.glider);b.glider=null;}});
   while(game.projectiles.length>body.shots.length){const p=game.projectiles.pop();game.scene.remove(p.mesh);}
   body.shots.forEach((v,i)=>{let p=game.projectiles[i];if(!p){p={mesh:new THREE.Mesh(_projGeo,projMat(v[3]))};game.projectiles.push(p);game.scene.add(p.mesh);}p.mesh.position.set(...v.slice(0,3));p.mesh.material=projMat(v[3]);});
   for(const key of ['x','z','radius','targetX','targetZ','targetRadius','timer','phaseIndex'])if(Number.isFinite(body.zone[key]))game.zone[key]=body.zone[key];
   if(['waiting','shrinking','done'].includes(body.zone.state))game.zone.state=body.zone.state;
   game.bus.group.position.set(...body.bus.slice(0,3));game.bus.group.rotation.y=body.bus[3];game.bus.done=body.busDone===true;game.bus.group.visible=!game.bus.done;
   [game.materials.wood,game.materials.stone,game.materials.metal]=body.materials.map(v=>clamp(v,0,999));
   const won=body.matchEnded===true&&body.victory===true&&local.alive&&local.matchStats?.placement===1;
   if(won&&!game.victory)AudioSys.play('win');
   game.victory=won;game.matchEnded=body.matchEnded===true;game.playerPlacement=local.matchStats?.placement||0;net.lastState=performance.now();
   if(body.revision>guestRevision&&performance.now()-lastWorld>2000){send('input',{type:'hello'});lastWorld=performance.now();}
  }
 };
 let tick=0;
 const timer=setInterval(()=>{
  if(closed||!game)return;
  if(role==='host'){
   if(++tick%5===0){
    const state=worldOut(),signature=JSON.stringify({...state,revision:0});
    if(signature!==worldSignature){worldSignature=signature;send('state',state);}else net.revision--;
   }
   const z=game.zone;
   send('state',{type:'frame',events:BattleEvents.wire(),ack:net.ack||0,own:entityOut(remote,net.yaw,net.pitch),other:entityOut(local,game.camYaw,game.camPitch),bots:game.bots.map(botOut),botGear:game.bots.map(b=>[itemOut(b.lootWeapon),itemOut(b.armor.helmet),itemOut(b.armor.vest),b.glider?1:0,b.crouchTime>0?1:0,b.onGround?1:0,b.backpackLevel||0,b.healing?.item?.id||null]),audioShots:(game.audioShots||[]).slice(-48),vehicles:BattleVehicles.state(),coinMask:BattleCoins.mask(),shots:game.projectiles.slice(0,512).map(p=>[...p.mesh.position.toArray(),p.mesh.material.color.getHex()]),zone:{x:z.x,z:z.z,radius:z.radius,targetX:z.targetX,targetZ:z.targetZ,targetRadius:z.targetRadius,timer:z.timer,phaseIndex:z.phaseIndex,state:z.state},bus:[...game.bus.group.position.toArray(),game.bus.group.rotation.y],busDone:game.bus.done,materials:Object.values(net.materials),victory:game.matchEnded===true&&remote.alive&&remote.matchStats?.placement===1,matchEnded:game.matchEnded===true,placement:remote.matchStats?.placement||0,revision:net.revision});
  }else{
   send('input',{type:'frame',seq:inputSeq,yaw:game.camYaw,pitch:game.camPitch,w:!!input.keys.KeyW,a:!!input.keys.KeyA,s:!!input.keys.KeyS,d:!!input.keys.KeyD,crouch:heldBind('crouch'),prone:heldBind('prone'),sprint:heldBind('sprint'),fire:input.mouseDown,guard:!!input.keys.Mouse2,inv:invOpen,brake:!!input.keys.Space,camera:local.firstPerson,vehicleCamera:!!local.vehicleFirstPerson,scope:sniperAiming()||standardAiming(),cosmetics:battleCosmetics(local.cosmetics)});
  }
 },role==='host'?50:33);
 if(role==='guest')send('input',{type:'hello'});
 window.__jarvisFriendDebug={get own(){return entityOut(local,game.camYaw,game.camPitch);},get remote(){return entityOut(remote,net.yaw,net.pitch);},get mapId(){return game?.mapId;},get characters(){return [local.characterId,remote.characterId];},get world(){return {harvest:game.harvestables.length,chests:game.chests.length,loot:game.pickups.length,structures:game.build.structures.length};},get lastState(){return net.lastState;}};
 return {receive,setRemoteCharacter:id=>remote.setCharacter(id),setRemoteCosmetics:value=>remote.setCosmetics(value),close(){if(closed)return;closed=true;clearInterval(timer);document.exitPointerLock();if(game){disposeBattleScene(game);game=null;}friendBattle=null;syncGameMouse();}};
}
// The reliable setup message is sent before the world. Guest preferences never
// select the host's terrain or seed; a late duplicate cannot reset the match.
window.JarvisFriendMultiplayer={connect(options){
 if(!battleBridgeCompatible())throw Error('Atualize o JARVIS para 2.1.276 antes de jogar.');
 const pref=battlePreferences(),{role,room}=options;let engine=null,closed=false,pending=false;
 const settings={mapId:pref.mapId,hostCharacter:pref.characterId,guestCharacter:'soldier-female',hostCosmetics:battleCosmetics(pref),guestCosmetics:battleCosmetics(null)};
 const send=(kind,body)=>options.send(kind,role==='guest'&&body.type==='hello'?{...body,characterId:pref.characterId,cosmetics:battleCosmetics(pref)}:body);
 if(role==='host')engine=connectBattleSession({...options,send,settings});
 else{document.getElementById('assetStatus').textContent='Aguardando o mapa do anfitrião…';send('input',{type:'hello'});}
 return {receive(packet){
  if(closed||packet.room!==room)return;const body=packet.body;
  if(role==='host'&&packet.kind==='input'&&body?.type==='hello'){
   settings.guestCharacter=Object.hasOwn(BATTLE_CHARACTERS,body.characterId)?body.characterId:settings.hostCharacter;engine.setRemoteCharacter(settings.guestCharacter);settings.guestCosmetics=battleCosmetics(body.cosmetics);engine.setRemoteCosmetics(settings.guestCosmetics);
   send('state',{type:'setup',content:15,...settings});engine.receive(packet);return;
  }
  if(role==='guest'&&packet.kind==='state'&&body?.type==='setup'){
   if(engine||pending||body.content!==15||!Object.hasOwn(BATTLE_MAPS,body.mapId)||!Object.hasOwn(BATTLE_CHARACTERS,body.hostCharacter)||!Object.hasOwn(BATTLE_CHARACTERS,body.guestCharacter))return;
   pending=true;Promise.resolve(body.mapId==='serra'?BattleAssets.prepareScenery():null).then(()=>{if(!closed)engine=connectBattleSession({...options,send,settings:body});}).catch(e=>{console.warn(e);options.onEnd?.('Não foi possível carregar o cenário da sala.');}).finally(()=>pending=false);return;
  }
  engine?.receive(packet);
 },close(){if(closed)return;closed=true;engine?.close();}};
}};



