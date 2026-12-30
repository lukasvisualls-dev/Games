// Simulation codec. Room negotiation and transport live below.
function bindFortzoneRivals({role,room,name,remoteName,send,settings}){
 const local=game.player,remote=new Player(game.scene,...game.player.pos.toArray());
 local.setCharacter(role==='host'?settings.hostCharacter:settings.guestCharacter);remote.setCharacter(role==='host'?settings.guestCharacter:settings.hostCharacter);
 local.name=String(name||'Você').slice(0,24);remote.name=String(remoteName||'Amigo').slice(0,24);remote.friendRemote=true;local.setCosmetics(role==='host'?(settings.hostCosmetics||battlePreferences()):(settings.guestCosmetics||battlePreferences()));remote.setCosmetics(role==='host'?settings.guestCosmetics:settings.hostCosmetics);
 const humans=role==='host'?[local,remote]:[remote,local];
 const net={role,humans,lastInput:0,input:null,materials:{wood:0,stone:0,metal:0},yaw:game.camYaw,pitch:game.camPitch,revision:0};
 friendBattle=net;
 const initialHarvest=[...game.harvestables];
 initialHarvest.forEach((h,i)=>h.netId=i);
 const finite=(v,n,limit=100000)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<limit);
 const itemOut=i=>!i?null:i.kind==='ammo'?['r',i.id,i.usesLeft]:i.kind==='weapon'?['w',i.typeId,i.rarity.idx,i.attachments||0,i.ammo??magazineSize(i),Math.round((i.reload||0)*100)/100]:i.kind==='grenade'?['g',i.id,0]:i.kind==='attachment'?['a',i.id,0]:i.kind==='backpack'?['b',i.level,0]:['helmet','vest'].includes(i.kind)?[i.kind,i.level,i.durability]:['h',i.id,i.usesLeft];
 const itemIn=i=>{
  if(i===null)return null;
  if(!Array.isArray(i)||![3,6].includes(i.length))return null;
  if(i[0]==='g'&&Number.isInteger(i[1])&&i[1]>=0&&i[1]<4)return makeGrenade(i[1]);
  if(i[0]==='r'&&i.length===3&&ARMORY.get(i[1])?.cap&&Number.isInteger(i[2])&&i[2]>=1&&i[2]<=AMMO_STACK)return makeAmmo(i[1],i[2]);
  if(i[0]==='a'&&i.length===3&&partIDs.includes(i[1]))return makeAttachment(i[1]);
  if(['helmet','vest'].includes(i[0])&&[1,2,3].includes(i[1])&&Number.isFinite(i[2])&&i[2]>=0&&i[2]<=armorMax(i[0],i[1]))return makeArmor(i[0],i[1],i[2]);
  if(i[0]==='b'&&Number.isInteger(i[1])&&i[1]>=1&&i[1]<=3)return makeBackpack(i[1]);
  if(i[0]==='w'&&i.length===6&&WEAPON_TYPES.some(w=>w.id===i[1])&&Number.isInteger(i[2])&&RARITIES[i[2]]&&Number.isInteger(i[3])&&i[3]>=0&&i[3]<(1<<partIDs.length)&&Number.isInteger(i[4])&&Number.isFinite(i[5])&&i[5]>=0&&i[5]<=1.3){const w=makeWeapon(i[1],RARITIES[i[2]]);if(!validParts(w,i[3]))return null;w.attachments=i[3];if(i[4]<0||i[4]>magazineSize(w))return null;w.ammo=i[4];w.reload=i[5];return w;}
  if(i[0]==='h'&&HEAL_TYPES.some(h=>h.id===i[1])&&Number.isInteger(i[2])&&i[2]>=0&&i[2]<=3)return {...makeHeal(i[1]),usesLeft:i[2]};
  return null;
 };
 const entityOut=(p,yaw,pitch=0)=>({gesture:p.currentGesture,aim:p.friendRemote?!!net.input?.scope:!!scopeHeld,mantle:p.ledge?[p.ledge.t,p.ledge.weight,p.ledge.y,p.ledge.z,p.ledge.kind==="vault"?1:0]:null,pickup:p.pickupT||0,pose:[p.lookYaw,p.lookPitch,p.lean,p.rollT,p.rollDir,p.kickT,p.kickSide,p.kickYaw,p.launchT],p:p.pos.toArray(),pitch:clamp(Number.isFinite(pitch)?pitch:0,-1.15,1.3),vy:p.vy||0,airMoving:!!p.airMoving,airBoost:!!p.airBoost,airTilt:p.airTilt||0,onGround:p.onGround===true,yaw,oxygen:p.oxygen??100,hp:p.hp,shield:p.shield,alive:p.alive,phase:p.phase,gliderCut:p.gliderCut===true,crouching:p.crouching,prone:!!p.prone,running:!!p.running,walking:!!p.walking,matchStats:BattleResults.wire(p),feedback:BattleResults.feedbackWire(p),guard:!!p.fistGuard,shotSeq:p.shotSeq||0,punch:Math.max(0,p.punchT||0),swing:p.swingT||0,punchSide:p.punchSide||0,cast:p.healing?[p.healing.item.id,p.healing.left]:null,events:BattleEvents.wirePlayer(p),coins:p.nCoinCollected,vehicle:p.vehicleId,seat:p.vehicleSeat,bag:p.backpackLevel,armor:[itemOut(p.armor?.helmet),itemOut(p.armor?.vest)],slots:p.slots?.map(itemOut),slot:p.activeSlot??-1,cosmetics:battleCosmetics(p.cosmetics),emoteMs:Math.max(0,Math.min(4000,Math.round((p.emoteUntil||0)-performance.now())))});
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
  if(Number.isSafeInteger(v.shotSeq)&&v.shotSeq>(p.shotSeq||0)){p.shotSeq=v.shotSeq;p.shotAt=performance.now();}
  if(Number.isFinite(v.swing))p.swingT=clamp(v.swing,0,.4);
  if(p!==local){p.fistGuard=v.guard===true;p.punchT=Number.isFinite(v.punch)?clamp(v.punch,0,.32):0;p.punchSide=v.punchSide===2?2:1;}
  if(p!==local&&Array.isArray(v.pose)&&v.pose.length===9&&v.pose.every(Number.isFinite)){
   [p.lookYaw,p.lookPitch,p.lean,p.rollT,p.rollDir,p.kickT,p.kickSide,p.kickYaw,p.launchT]=v.pose.map((x,i)=>clamp(x,-[2.01,.82,1,0,1,0,1,1e6,0][i],[2.01,.66,1,.84,1,1.06,1,1e6,.11][i]));
  }
  p.remoteCast=cast;if(!cast)p.cancelCastPending=false;
  const heldBefore=JSON.stringify([p.events?.equipped,p.events?.grenade]),throwBefore=p.events?.throwSeq??0;
  if(!BattleResults.receive(p,v.matchStats)||!BattleEvents.readPlayer(p,v.events)||v.feedback!==undefined&&!BattleResults.feedbackReceive(p,v.feedback))return false;
  if(p instanceof Player){if(heldBefore!==JSON.stringify([p.events.equipped,p.events.grenade]))p.refreshHeld();if(p.events.throwSeq>throwBefore)p.swingT=.4;}
  p.nCoinCollected=v.coins;p.running=v.running===true;p.walking=v.walking===true;p.airMoving=v.airMoving===true;p.airBoost=v.airBoost===true;
  if(p.char.kiq){
   if(p!==local){
    p.currentGesture=null;
    p.remoteAiming=v.aim===true;
   }
   const m=v.mantle;
   p.remoteLedge=finite(m,5,5)?{t:clamp(m[0],0,1),weight:clamp(m[1],0,1),y:m[2],z:m[3],kind:m[4]?'vault':'climb'}:null;
   p.pickupT=Number.isFinite(v.pickup)?clamp(v.pickup,0,.52):0;
  }
  p.pos.fromArray(v.p);p.oxygen=Number.isFinite(v.oxygen)?clamp(v.oxygen,0,100):100;p.hp=clamp(v.hp,0,100);p.shield=clamp(v.shield,0,100);p.alive=v.alive===true;p.phase=v.phase;if(p!==local){p.mesh.rotation.x=p.phase==='freefall'?clamp(Number(v.airTilt)||0,0,2.05):0;p.mesh.rotation.z=0;}p.gliderCut=v.gliderCut===true&&v.phase==='freefall';p.crouching=v.crouching===true;p.prone=v.prone===true&&p.phase==='playing';p.mesh.visible=p.shadow.visible=p.alive;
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
     p.activeSlot=p.quickKit().includes(v.slot)?v.slot:-1;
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
  input.remoteScope=action.scope===true;remote.lookX=action.lookX||0;remote.lookY=action.lookY||0;
  input.keys={ControlLeft:!!action.slow,[binds.freeLook]:!!action.free,[binds.leanLeft]:!!action.leftLean,[binds.interact]:!!action.rightLean,Mouse2:action.guard===true,[binds.moveForward]:!!action.w,[binds.moveLeft]:!!action.a,[binds.moveBack]:!!action.s,[binds.moveRight]:!!action.d,Space:!!action.brake,[binds.jump]:!!action.ascend,[binds.crouch]:!!action.crouch,[binds.prone]:!!action.prone,[binds.sprint]:!!action.sprint};
  Object.assign(input,{kickQueued:!!action.kick,driveKeys:action.driveKeys||{},vehicleAction:action.vehicleAction||null,mouseDown:!!action.fire,punchQueued:!!action.punch,jumpQueued:!!action.jump,cutGliderQueued:!!action.cutGlider,interactQueued:!!action.interact,pickupQueued:!!action.pickup,slotQueued:action.slot??-1});
  try{
   remote.firstPerson=action.camera===true;remote.vehicleFirstPerson=action.vehicleCamera===true;
   if(game.bus.done&&remote.phase==='bus')remote.startFreefall();
   updateCamera();remote.update(dt);updateInteraction();
   net.ack=net.inputSeq||0;
  }finally{
   net.materials=game.materials;
   for(const key of ['vehicleAction','jump','cutGlider','interact','pickup','build','slot','punch','kick'])delete action[key];
   game.player=saved.player;game.camYaw=saved.yaw;game.camPitch=saved.pitch;game.materials=saved.materials;Object.assign(input,saved.input);invOpen=saved.inv;game.interactTarget=saved.target;camera.position.copy(saved.camPos);camera.quaternion.copy(saved.camQuat);
  }
 };
 let inputSeq=0,history=[];
 net.sendEvent=action=>send('input',{type:'event',action});
 net.sendInventory=action=>send('input',{type:'inventory',action});
 net.sendEmote=()=>send('input',{type:'emote',gesture:local.currentGesture});
 net.guestStep=(dt,t)=>{
  // Respond on this render frame, without waiting for the round trip.
  const before=local.pos.clone(),phase=local.phase,vehicle=local.vehicleId;
  if(input.vehicleAction||input.kickQueued||input.punchQueued||input.cutGliderQueued||input.jumpQueued||input.interactQueued||input.pickupQueued||input.slotQueued>=0)send('input',{type:'action',kick:!!input.kickQueued,vehicleAction:input.vehicleAction,punch:!!input.punchQueued,guard:!!input.keys.Mouse2,jump:input.jumpQueued,cutGlider:input.cutGliderQueued,interact:input.interactQueued,pickup:input.pickupQueued,slot:input.slotQueued});
  game.frameColliders=frameCollisionList(game.worldColliders);
  if(!game.matchEnded)local.update(Math.min(dt,.05),true);
  history.push({seq:++inputSeq,at:performance.now(),delta:local.pos.clone().sub(before),phase,vehicle});
  history=history.filter(h=>performance.now()-h.at<=300).slice(-60);
  input.vehicleAction=null;input.pickupQueued=input.jumpQueued=input.interactQueued=input.cutGliderQueued=false;input.slotQueued=-1;
  for(const c of game.chests)c.update(dt,t);
  PickupGrid.update(game,dt,t);Expedition.step(game,dt);
  game.zone.updateMeshes();updateParticles(dt);updateCamera();
  for(const b of game.bots)if(b.netTarget){const prior=b.pos.clone();b.pos.lerp(b.netTarget,1-Math.exp(-dt*18));b.walking=b.pos.distanceToSquared(prior)>.00001;b.syncMesh(b.walking,dt);}
 };
 // World generation is deterministic for a room. Send only mutations,
 // never the tens of thousands of original drops/colliders each revision.
 const doors=[...(game.world?.doors||[]),...(game.extraDoors||[])];
 const glass=game.worldColliders.filter(c=>c.glass);
 const initialLoot=[...game.pickups];initialLoot.forEach((p,i)=>p.netLoot=i);
 const lootWire=p=>[p.x,p.z,itemOut(p.item),p.baseY];
 const initialWire=initialLoot.map(p=>JSON.stringify(lootWire(p)));
 // A checksum catches differences in procedural asset generation before play.
 let checksum=2166136261;for(const v of initialWire)for(let i=0;i<v.length;i++)checksum=Math.imul(checksum^v.charCodeAt(i),16777619);
 const identity=[initialLoot.length,doors.length,glass.length,game.chests.length,initialHarvest.length,checksum>>>0];
 const worldOut=()=>{
  const loot=[],gone=[],hs=[],ds=[],ws=[],cs=[];
  for(const p of initialLoot)if(p.disposed)gone.push(p.netLoot);
  for(const p of game.pickups)if(p.netLoot===undefined)loot.push(lootWire(p));
  for(let i=0;i<initialHarvest.length;i++)if(initialHarvest[i].dead||initialHarvest[i].destroyed||initialHarvest[i].hp<=0)hs.push(i);
  doors.forEach((d,i)=>{const v=d.destroyed?0:(d.open?-1:1)*(d.hp??1);if(v!==(d.maxHp??1))ds.push([i,v])});
  glass.forEach((c,i)=>{if(c.removed)ws.push(i)});game.chests.forEach((c,i)=>{if(c.opened)cs.push(i)});
  return {type:'world',revision:++net.revision,identity,systems:FZ253.pack(game,itemOut),harvest:hs,doors:ds,glass:ws,chests:cs,gone,loot}
 };
 let worldSignature='',closed=false,guestRevision=0;
 const ids=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 const worldIn=body=>{
  if(JSON.stringify(body.identity)!==JSON.stringify(identity))return;
  if(!ids(body.harvest,initialHarvest.length)||!ids(body.chests,game.chests.length)||!ids(body.glass,glass.length)||!ids(body.gone,initialLoot.length)||!Array.isArray(body.loot)||body.loot.length>12000)return;
  if(!Array.isArray(body.doors)||body.doors.length>doors.length||!body.doors.every(v=>Array.isArray(v)&&v.length===2&&ids([v[0]],doors.length)&&Number.isInteger(v[1])&&Math.abs(v[1])<=(doors[v[0]].maxHp??1)))return;
  if(!body.loot.every(v=>Array.isArray(v)&&v.length===4&&finite(v.slice(0,2),2)&&itemIn(v[2])&&Number.isFinite(v[3])&&Math.abs(v[3])<10000))return;
  if(!FZ253.unpack(game,body.systems,itemIn))return;
  const dead=new Set(body.harvest);for(const h of [...game.harvestables])if(dead.has(h.netId))destroyHarvestable(h);
  const ds=new Map(body.doors);doors.forEach((d,i)=>{const value=ds.get(i)??d.maxHp??1;if(d.applyDoorState)d.applyDoorState(value);else d.set(value<0)});
  for(const i of body.glass){glass[i].removed=true;if(glass[i].spot)glass[i].spot.gone=true;glass[i].refresh?.();}
  const opened=new Set(body.chests);game.chests.forEach((c,i)=>{c.opened=opened.has(i)});
  const gone=new Set(body.gone),spare=new Map();
  for(const p of game.pickups){if(p.netLoot!==undefined){if(gone.has(p.netLoot))p.remove(game.scene);continue}const k=JSON.stringify(lootWire(p));if(!spare.has(k))spare.set(k,[]);spare.get(k).push(p)}
  game.pickups=initialLoot.filter(p=>!gone.has(p.netLoot)&&!p.disposed).concat(body.loot.map(v=>spare.get(JSON.stringify(v))?.pop()??new Pickup(game.scene,v[0],v[1],itemIn(v[2]),v[3])));
  for(const arr of spare.values())for(const p of arr)p.remove(game.scene);PickupGrid.rebuild(game);
  guestRevision=body.revision;
 };
 const receive=packet=>{
  if(closed||packet.room!==room)return;const body=packet.body;if(!body||typeof body!=='object')return;
  if(role==='host'&&packet.kind==='input'){
   if(body.type==='emote'){const now=performance.now();if(now-(net.lastEmote??-10000)>=4000&&remote.playEmote(body.gesture))net.lastEmote=now;return;}
   if(body.type==='event'){const now=performance.now();if(body.action?.kind!=='grenade'&&body.action?.kind!=='equip'&&now-(net.lastEvent||0)<100)return;net.lastEvent=now;BattleEvents.action(remote,body.action,net.yaw,net.pitch);return;}
   if(body.type==='inventory'){const a=body.action;if(a?.kind==='nearbyPickup'){if(Array.isArray(a.key)&&a.key.length===4)collectNearbyInventory(remote,...a.key,a.to??null);}else remote.inventoryAction(a);return;}
   if(body.type==='action'){
    const action=net.input ||= {};
    if(FleetControls.actions.includes(body.vehicleAction))action.vehicleAction=body.vehicleAction;
    if(body.kick===true)action.kick=true;if(body.punch===true&&body.guard===true){action.guard=true;action.punch=true;}if(body.jump===true)action.jump=true;if(body.cutGlider===true)action.cutGlider=true;if(body.interact===true)action.interact=true;if(body.pickup===true)action.pickup=true;
    if(Number.isInteger(body.slot)&&body.slot>=0&&body.slot<4)action.slot=body.slot;
    return;
   }
   if(body.type!=='frame'||!Number.isFinite(body.yaw)||Math.abs(body.yaw)>1e9||!Number.isFinite(body.pitch))return;
   if(body.cosmetics)remote.setCosmetics(body.cosmetics);
   const prior=net.input||{};
   net.input={kick:prior.kick===true,slow:body.slow===true,free:body.free===true,leftLean:body.leftLean===true,rightLean:body.rightLean===true,
    lookX:Number.isFinite(body.lookX)?clamp(body.lookX,-2.01,2.01):0,lookY:Number.isFinite(body.lookY)?clamp(body.lookY,-.82,.66):0,driveKeys:FleetControls.remote(body.driveKeys),vehicleAction:prior.vehicleAction,w:body.w===true,a:body.a===true,s:body.s===true,d:body.d===true,fire:body.fire===true,guard:body.guard===true,punch:body.guard===true&&prior.punch===true,crouch:body.crouch===true,prone:body.prone===true,sprint:body.sprint===true,inv:body.inv===true,ascend:body.ascend===true,brake:body.brake===true,camera:body.camera===true,vehicleCamera:body.vehicleCamera===true,scope:body.scope===true,jump:prior.jump||body.jump===true,cutGlider:prior.cutGlider===true,interact:prior.interact||body.interact===true,pickup:prior.pickup||body.pickup===true,slot:Number.isInteger(body.slot)&&body.slot>=0&&body.slot<4?body.slot:prior.slot};
   net.yaw=body.yaw;net.pitch=clamp(body.pitch,-1.15,1.3);net.lastInput=performance.now();
   if(Number.isSafeInteger(body.seq)&&body.seq>0)net.inputSeq=body.seq;
  }else if(role==='guest'&&packet.kind==='state'){
   if(body.type==='world'){if(Number.isSafeInteger(body.revision)&&body.revision>guestRevision)worldIn(body);return;}
   if(game.matchEnded||body.type!=='frame'||typeof body.matchEnded!=='boolean'||!Array.isArray(body.bots)||body.bots.length!==game.bots.length||!finite(body.bus,4)||!body.zone||!finite(body.materials,3)||!Array.isArray(body.shots)||body.shots.length>512||!body.shots.every(v=>Array.isArray(v)&&v.length===7&&finite(v.slice(4),3,300)&&finite(v.slice(0,3),3)&&Number.isInteger(v[3])&&v[3]>=0&&v[3]<=0xffffff))return;
   if(!BattleEvents.receive(body.events))return;
   if(Array.isArray(body.impacts)&&body.impacts.length<=24)for(const e of body.impacts){
    if(!Array.isArray(e)||e.length!==6||!Number.isSafeInteger(e[0])||e[0]<=(net.lastImpact||0)||typeof e[1]!=='string'||!finite(e.slice(2),4))continue;
    net.lastImpact=e[0];if(Math.abs(body.events.time-e[5])<.45)localImpact(e[1],e[2],e[3],e[4]);
   }
   if(Array.isArray(body.audioShots)&&body.audioShots.length<=48){for(const a of body.audioShots){if(!Number.isSafeInteger(a?.id)||a.id<1||!ARMORY.has(a.type)||![a.x,a.y,a.z].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)||a.id<=(net.lastAudioShot||0))continue;net.lastAudioShot=a.id;if(Number.isFinite(a.time)&&Math.abs(body.events.time-a.time)<.65){AudioSys.shot(a.type,a,a.muted===true);if(finite(a.dir,3,1.1))muzzleEffect(a.x,a.y,a.z,new THREE.Vector3(...a.dir),a.type,a.muted===true);}}}

   const predicted=local.pos.clone(),phase=local.phase,vehicle=local.vehicleId;
   if(!Expedition.applyAnimals(game,body.fauna)||!BattleVehicles.receiveState(body.vehicles)||!BattleCoins.applyMask(body.coinMask)||!entityIn(local,body.own)||!entityIn(remote,body.other))return;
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
   body.shots.forEach((v,i)=>{let p=game.projectiles[i];if(!p){p={mesh:new THREE.Mesh(_projGeo,projMat(v[3]))};game.projectiles.push(p);game.scene.add(p.mesh);}p.mesh.position.set(...v.slice(0,3));p.mesh.material=projMat(v[3]);const vel=new THREE.Vector3(...v.slice(4));tracer(p.mesh,vel,vel.length());});
   for(const key of ['x','z','radius','targetX','targetZ','targetRadius','timer','phaseIndex'])if(Number.isFinite(body.zone[key]))game.zone[key]=body.zone[key];
   if(['waiting','shrinking','done'].includes(body.zone.state))game.zone.state=body.zone.state;
   game.bus.group.position.set(...body.bus.slice(0,3));game.bus.group.rotation.y=body.bus[3];game.bus.done=body.busDone===true;game.bus.group.visible=!game.bus.done;
   [game.materials.wood,game.materials.stone,game.materials.metal]=body.materials.map(v=>clamp(v,0,999));
   const won=body.matchEnded===true&&body.victory===true&&local.alive&&local.matchStats?.placement===1;
   if(won&&!game.victory)AudioSys.play('win');
   game.victory=won;game.matchEnded=body.matchEnded===true;game.playerPlacement=local.matchStats?.placement||0;net.lastState=performance.now();
  }
 };

 function changedWorld(force=false){
  const state=worldOut(),signature=JSON.stringify({...state,revision:0});
  if(!force&&signature===worldSignature){net.revision--;return null;}
  worldSignature=signature;
  return state;
 }
 function sample(){
  if(closed||!game)return;
  if(role==='host'){
   const z=game.zone;
   send('state',{type:'frame',events:BattleEvents.wire(),ack:net.ack||0,own:entityOut(remote,net.yaw,net.pitch),other:entityOut(local,game.camYaw,game.camPitch),bots:game.bots.map(botOut),botGear:game.bots.map(b=>[itemOut(b.lootWeapon),itemOut(b.armor.helmet),itemOut(b.armor.vest),b.glider?1:0,b.crouchTime>0?1:0,b.onGround?1:0,b.backpackLevel||0,b.healing?.item?.id||null]),impacts:game.shotImpacts||[],audioShots:(game.audioShots||[]).slice(-48),vehicles:BattleVehicles.state(),fauna:Expedition.animalState(game),coinMask:BattleCoins.mask(),shots:game.projectiles.slice(0,512).map(p=>[...p.mesh.position.toArray(),p.mesh.material.color.getHex(),...p.vel.toArray()]),zone:{x:z.x,z:z.z,radius:z.radius,targetX:z.targetX,targetZ:z.targetZ,targetRadius:z.targetRadius,timer:z.timer,phaseIndex:z.phaseIndex,state:z.state},bus:[...game.bus.group.position.toArray(),game.bus.group.rotation.y],busDone:game.bus.done,materials:Object.values(net.materials),victory:game.matchEnded===true&&remote.alive&&remote.matchStats?.placement===1,matchEnded:game.matchEnded===true,placement:remote.matchStats?.placement||0,revision:net.revision});
  }else{
   send('input',{type:'frame',seq:inputSeq,yaw:game.camYaw,pitch:game.camPitch,leftLean:heldBind('leanLeft'),rightLean:heldBind('interact'),slow:!!input.keys.ControlLeft,free:local.freeLookHeld(),lookX:local.lookX,lookY:local.lookY,driveKeys:FleetControls.sample(),w:heldBind('moveForward'),a:heldBind('moveLeft'),s:heldBind('moveBack'),d:heldBind('moveRight'),crouch:local.pos.y<-.87?heldBind('crouch'):stanceIntent(local,'crouch'),prone:stanceIntent(local,'prone'),sprint:heldBind('sprint'),fire:input.mouseDown,guard:!!input.keys.Mouse2,inv:invOpen,ascend:heldBind('jump'),brake:!!input.keys.Space,camera:local.firstPerson,vehicleCamera:!!local.vehicleFirstPerson,scope:sniperAiming()||standardAiming(),cosmetics:battleCosmetics(local.cosmetics)});
  }
 }
 window.__jarvisFriendDebug={get own(){return entityOut(local,game.camYaw,game.camPitch);},get remote(){return entityOut(remote,net.yaw,net.pitch);},get mapId(){return game?.mapId;},get characters(){return [local.characterId,remote.characterId];},get world(){return {harvest:game.harvestables.length,chests:game.chests.length,loot:game.pickups.length,structures:0};},get lastState(){return net.lastState;}};

 return {receive,changedWorld,sample,get revision(){return guestRevision;},
  close(){closed=true;history=[];net.input=null;delete window.__jarvisFriendDebug;}
 };
}
// Register before the heavy scripts. The desktop polls for connect() while the
// game is still loading. Nothing above accesses engine globals until loaded().
window.JarvisFriendMultiplayer=(()=>{
 let boot=null,active=null;
 const validId=(table,key)=>typeof key==='string'&&Object.hasOwn(table,key);
 function connect(options){
  const {role,room}=options,host=role==='host',kind=host?'state':'input';
  if(active||(!host&&role!=='guest')||!room)throw Error('Sala do FORTZONE inválida.');
  const panel=document.createElement('div'),message=document.createElement('p'),exit=document.createElement('button');
  panel.id='fortzoneNetwork';panel.setAttribute('role','status');
  panel.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#050e18ef;color:#e7fbff;display:grid;place-content:center;text-align:center;font:600 16px system-ui;padding:20px';
  const title=document.createElement('strong');
  title.textContent='FORTZONE · RIVAIS';title.style.color='#53e1ff';
  exit.textContent='Sair da sala';exit.type='button';
  exit.style.cssText='margin:16px auto;padding:10px 22px;border-radius:8px;background:#53e1ff;color:#071523;border:0;font-weight:bold;cursor:pointer';
  panel.append(title,message,exit);document.body.append(panel);
  let loadJob=null;
  function status(s){message.textContent=s;if(loadJob)window.MatchLoad.status(loadJob,s);}
  status('Carregando o FORTZONE neste computador…');
  const content=36;
  let phase='boot',settings,profile,engine,ownsScene=false,started=false;
  let world=null,worldAt=0,remoteReady=false,localReady=false,stalled=false;
  let lastSignal=0,lastFrame=0,lastFallback=0,lastWasFallback=false,worldCheck=0,frameBusy=false;
  let timer,deadline,queue=[],writing=false;
  const stopped=()=>phase==='closed'||phase==='error';
  function dispose(){
   if(loadJob){window.MatchLoad.end(loadJob);loadJob=null;}
   clearInterval(timer);clearTimeout(deadline);queue=[];world=null;
   if(!ownsScene)return;
   ownsScene=false;
   engine?.close();engine=null;
   const previous=game;game=null;friendBattle=null;matchPreparing=false;
   document.exitPointerLock?.();
   document.getElementById('menu').classList.remove('hidden');
   document.getElementById('menuBtn').hidden=false;
   if(previous)disposeBattleScene(previous);
   syncGameMouse();
  }
  function close(){
   if(phase==='closed')return;
   phase='closed';active=null;panel.remove();dispose();
  }
  exit.onclick=()=>{close();options.onEnd?.();};
  function fail(reason,error){
   if(stopped())return;
   if(error)console.error('FORTZONE · '+phase,error);
   phase='error';panel.style.display='grid';status(reason);dispose();
  }
  const failed=error=>fail('Falha na sincronização. Saia da sala e envie um novo convite.',error);
  // Serialize reliable sends before reaching the desktop queue. Only one
  // unacknowledged world and one live sample can be in flight at a time.
  async function drain(){
   if(writing)return;
   writing=true;
   try{while(queue.length&&!stopped())await options.send(kind,queue.shift());}
   catch(error){failed(error);}
   finally{writing=false;}
  }
  function reliable(body){
   if(stopped())return;
   if(queue.some(p=>p.type===body.type&&p.control===2))return;
   if(queue.length>=48)return fail('A conexão está congestionada. Entre novamente na sala.');
   queue.push(body);void drain();
  }
  function control(type,fields={}){reliable({control:2,type,...fields});}
  const bytes=new TextEncoder();
  function send(direction,body){
   if(stopped()||direction!==kind||phase!=='play'||stalled)return;
   if(body.type!=='frame')return reliable(body);
   const now=performance.now();
   // A live channel may remain open but lose all samples. Send a periodic
   // reliable keyframe too. Oversize frames never enter the 48 kB channel.
   const large=host&&bytes.encode(JSON.stringify(body)).length>46000;
   // A long render stall can exceed the fallback interval on every tick.
   // In that case alternate channels instead of starving the live stream.
   if(now-lastFallback>= (large?250:1500)&&(large||!lastWasFallback)&&!queue.length&&!writing){
    lastWasFallback=true;lastFallback=now;reliable({...body,type:'keyframe',serial:++outgoing});
    return;
   }
   if(large||frameBusy||writing||queue.length)return;
   lastWasFallback=false;frameBusy=true;
   Promise.resolve(options.send(kind,{...body,serial:++outgoing})).catch(failed).finally(()=>{frameBusy=false;});
  }
  let outgoing=0,incoming=0;
  function signal(){
   lastSignal=performance.now();
   if(phase==='join')control('join',profile);
   if(host&&settings&&!remoteReady&&phase!=='play')control('map',settings);
   if(!host&&phase==='ready')control('ready',{mapId:settings.mapId});
   if(!host&&phase==='synced')control('synced',{revision:engine.revision});
  }
  function sendWorld(force){
   if(world)return;
   world=engine.changedWorld(force);
   if(world){worldAt=performance.now();reliable(world);}
  }
  function beginSync(){
   if(!host||!localReady||!remoteReady||phase!=='ready')return;
   phase='sync';status('Sincronizando os itens do mapa…');sendWorld(true);
  }
  async function build(){
   phase='build';status('Preparando o mapa do anfitrião…');
   await FortzoneCoast.load();
   if(settings.mapId==='serra')await BattleAssets.prepareScenery();
   if(stopped())return;
   if(matchPreparing||game||friendBattle)throw Error('Já existe uma partida ativa.');
   ownsScene=true;matchPreparing=true;
   // Separate random streams: a cosmetic or a cached mesh must never alter
   // chest positions, vehicle spawns, the bus route or the number of drops.
   const steps=buildMatchSteps({mapId:settings.mapId,characterId:settings.hostCharacter,ranked:settings.ranked,customRules:settings.customRules,
    rivalStage:id=>{seed=(roomSeed^Math.imul(id,0x9e3779b1))>>>0;}
   });
   let seed=Array.from(String(room)).reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619),2166136261)>>>0;
   const roomSeed=seed;
   const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   for(const cache of [_texCache])for(const k of Object.keys(cache)){cache[k].dispose();delete cache[k];}
   // Yield between batches without changing Math.random for unrelated tasks.
   while(!stopped()){
    const original=Math.random,until=performance.now()+14;
    let step;
    try{
     Math.random=random;
     do{step=steps.next();}while(!step.done&&performance.now()<until);
    }finally{Math.random=original;}
    if(step.done)break;
    status(step.value+'…');await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(stopped())return;
   if(!game?.player||game.mapId!==settings.mapId||game.bots.length!==(settings.customRules?.bots??BATTLE_BOTS))throw Error('Mapa incompleto.');
   engine=bindFortzoneRivals({...options,settings,send});
   localReady=true;phase='ready';status('Aguardando o outro computador terminar de carregar…');
   signal();beginSync();
  }
  function start(){
   if(started)return;
   started=true;phase='play';if(loadJob){window.MatchLoad.end(loadJob);loadJob=null;}clearTimeout(deadline);
   lastFrame=performance.now();matchPreparing=false;
   document.getElementById('menu').classList.add('hidden');
   document.getElementById('menuBtn').hidden=true;
   panel.style.display='none';canvas.tabIndex=0;canvas.focus({preventScroll:true});syncGameMouse();
   clearInterval(timer);timer=setInterval(tick,host?50:33);
  }
  function handle(packet){
   if(stopped()||packet?.room!==room||packet.kind!==(host?'input':'state'))return;
   const b=packet.body;
   if(!b||typeof b!=='object'||phase==='boot')return;
   if(b.control===2){
    if(host&&b.type==='join'&&phase==='join'&&validId(BATTLE_CHARACTERS,b.characterId)){
     if(b.content!==content)return fail('Versões diferentes do mapa. Atualize o FORTZONE nos dois computadores.');
     settings={content,mapId:profile.mapId,ranked:window.fzMatchMode==='ranked',customRules:window.fortzoneRules?.()||null,hostCharacter:profile.characterId,hostCosmetics:profile.cosmetics,
      guestCharacter:b.characterId,guestCosmetics:battleCosmetics(b.cosmetics)};
     phase='build';signal();void build().catch(failed);
    }else if(!host&&b.type==='map'&&phase==='join'&&b.content!==content){
     return fail('Versões diferentes do mapa. Atualize o FORTZONE nos dois computadores.');
    }else if(!host&&b.type==='map'&&phase==='join'&&b.content===content&&validId(BATTLE_MAPS,b.mapId)&&
      validId(BATTLE_CHARACTERS,b.hostCharacter)&&b.guestCharacter===profile.characterId){
     settings={mapId:b.mapId,ranked:b.ranked===true,customRules:normalizeCustomRules(b.customRules),hostCharacter:b.hostCharacter,guestCharacter:profile.characterId,
      hostCosmetics:battleCosmetics(b.hostCosmetics),guestCosmetics:profile.cosmetics};
     void build().catch(failed);
    }else if(host&&b.type==='ready'&&settings&&b.mapId===settings.mapId){
     remoteReady=true;beginSync();
    }else if(host&&b.type==='synced'&&b.revision===1&&(phase==='sync'||phase==='play')){
     if(!started){world=null;start();}
     control('start',{revision:1});
    }else if(!host&&b.type==='start'&&b.revision===1&&phase==='synced')start();
    else if(host&&phase==='play'&&b.type==='ack'&&world&&world.revision===b.revision)world=null;
    return;
   }
   if(!host&&b.type==='world'&&['ready','synced','play'].includes(phase)){
    if(!Number.isSafeInteger(b.revision)||b.revision<1||b.revision<engine.revision||b.revision>engine.revision+1)return;
    if(!started&&b.revision>1){signal();return;}
    engine.receive(packet);
    if(engine.revision!==b.revision){
     console.error('Rivais: mundo recusado',b.revision,'baús',game.chests.length,b.chests?.length,'itens',b.loot?.length);
     return fail('Os mapas não coincidem. Verifique a versão nos dois computadores e abra uma nova sala.');
    }
    if(!started){phase='synced';status('Confirmando início da partida…');signal();}
    else control('ack',{revision:b.revision});
    return;
   }
   if(phase!=='play')return;
   if(b.type==='frame'||b.type==='keyframe'){
    if(!Number.isSafeInteger(b.serial)||b.serial<=incoming)return;
    incoming=b.serial;lastFrame=performance.now();
    if(stalled){stalled=matchPreparing=false;panel.style.display='none';}
    engine.receive({...packet,body:{...b,type:'frame'}});
   }else if(host)engine.receive(packet);
  }
  function update(){
   const now=performance.now();
   if(phase==='boot'){
    if(boot===null)return;
    if(!boot)return fail('O FORTZONE não conseguiu carregar os arquivos locais. Confira a instalação do jogo e a atualização do JARVIS.');
    if(!battleBridgeCompatible())return fail('Atualize o JARVIS para jogar com amigos.');
    const pref=battlePreferences();
    if(window.MatchLoad){
     loadJob=window.MatchLoad.join(()=>exit.click());
     if(!loadJob)return fail('Já existe uma partida em preparação.');
     panel.style.display='none';void AudioSys.unlock();AudioSys.stopLobbyMusic();
    }
    profile={content,mapId:pref.mapId,characterId:pref.characterId,cosmetics:battleCosmetics(pref)};
    phase='join';status('Aguardando o outro computador conectar…');signal();
   }
   if(world&&now-worldAt>3500&&!writing&&!queue.length){worldAt=now;reliable(world);}
   if(phase!=='play'){if(now-lastSignal>1200)signal();return;}
   if(!stalled&&!game.matchEnded&&now-lastFrame>8000){
    stalled=matchPreparing=true;status('Sem resposta do amigo. Tentando retomar a partida…');panel.style.display='grid';
   }
   if(stalled){
    if(now-lastSignal>1200){lastSignal=now;stalled=false;try{engine.sample();}finally{stalled=true;}}
    return;
   }
   if(host&&!world&&now-worldCheck>250){worldCheck=now;sendWorld(false);}
   engine.sample();
  }
  function tick(){if(!stopped())try{update();}catch(e){failed(e);}}
  active={receive(packet){try{handle(packet);}catch(e){failed(e);}},close,get phase(){return phase;}};
  deadline=setTimeout(()=>fail('Tempo de carregamento esgotado. Confira se os dois PCs estão com o jogo atualizado e tente de novo.'),360000);
  timer=setInterval(tick,250);tick();
  return active;
 }
 return {connect,loaded(ok){boot=ok;}};
})();
