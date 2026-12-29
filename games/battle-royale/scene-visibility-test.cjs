const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 await host.evaluate(async()=>{await FortzoneCoast.load();if(!document.querySelector('#costaStudio'))throw Error('Missing studio');
 let seed=135,old=Math.random;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);try{startMatch({mapId:'costa',characterId:'anime-pilot',ranked:false,rivalStage:id=>seed=135^Math.imul(id,0x9e3779b1)});}finally{Math.random=old;}});
 const state=await host.evaluate(()=>({map:game.mapId,bots:game.bots.length,animals:game.world.nature.animals.length,species:new Set(game.world.nature.animals.map(a=>a.key)).size,vents:game.world.nature.vents.length,colliders:game.worldColliders.length,gl:renderer.getContext().getError()}));console.log('solo',state);assert.equal(state.map,'costa');assert.equal(state.bots,75);assert.equal(state.species,17);assert.ok(state.vents>0);assert.equal(state.gl,0);

 const posture=await host.evaluate(()=>{
  const p=game.player,c=p.char,phase=p.phase,on=p.onGround,old=p.pos.clone(),mesh=c.group.position.clone(),keys={...input.keys},prior=p.stanceControl;
  const out={};let dry;
  for(let x=-3000;x<=3000&&!dry;x+=120)for(let z=-3000;z<=3000;z+=120){const h=arenaMeshHeight(x,z);if(h>4&&h<35&&arenaRoadDistance(x,z)>25){dry=[x,h,z];break;}}
  if(!dry)throw Error('No dry field');
  try{
   p.phase='playing';p.onGround=true;p.pos.set(...dry);input.keys={};
   resetStance(p);pressStance(p,'crouch',1000);
   if(!stanceIntent(p,'crouch',1120)||stanceIntent(p,'crouch',1300))throw Error('Single C does not return');
   pressStance(p,'crouch',1200);if(!stanceIntent(p,'crouch',5000))throw Error('Double C not locked');
   input.keys[binds.crouch]=true;pressStance(p,'crouch',5100);if(stanceIntent(p,'crouch',5200))throw Error('Third C not standing');
   input.keys[binds.crouch]=false;pressStance(p,'prone',6000);if(!stanceIntent(p,'prone',9000)||stanceIntent(p,'crouch',9000))throw Error('Prone toggle on');
   pressStance(p,'prone',9100);if(stanceIntent(p,'prone',9200))throw Error('Prone toggle off');
   resetStance(p);
   const press=code=>{window.dispatchEvent(new KeyboardEvent('keydown',{code}));window.dispatchEvent(new KeyboardEvent('keyup',{code}));};
   press(binds.crouch);press(binds.crouch);if(!stanceIntent(p,'crouch',performance.now()+1000))throw Error('Keyboard C double tap not wired');
   press(binds.crouch);if(stanceIntent(p,'crouch',performance.now()+1000))throw Error('Keyboard C unlock missing');
   press(binds.prone);if(!stanceIntent(p,'prone'))throw Error('Keyboard Z not wired');press(binds.prone);if(stanceIntent(p,'prone'))throw Error('Keyboard Z unlock missing');
   out.controls='tap/double tap/toggle/keyboard';
   const ent={pos:new THREE.Vector3(),walking:false,onGround:true,crouching:false};
   if(Campo.stride(ent,1000))throw Error('stationary step');
   ent.crouching=true;if(Campo.stride(ent,1100))throw Error('crouch step');
   ent.prone=true;if(Campo.stride(ent,1200))throw Error('prone step');
   ent.walking=true;ent.pos.x+=1.1;if(!Campo.stride(ent,1450))throw Error('moving step missing');
   const sounds=[],play=AudioSys.play;try{AudioSys.play=n=>sounds.push(n);FZ2Combat.landed(p,-10);if(sounds.includes('land'))throw Error('landing thud');}finally{AudioSys.play=play;}
   out.audio='no posture or landing thud; moving step';
   const bp=n=>c.model.getObjectByName(n).getWorldPosition(new THREE.Vector3());
   const animate=(opts={},frames=1)=>{for(let i=0;i<frames;i++)c.animate({phase:'playing',dt:.04,grounded:true,floor:()=>0,...opts});};
   c.group.position.set(0,0,0);animate({},25);const stand=bp('Head').y;
   animate({crouch:true},20);const crouch=bp('Head').y;
   animate({},20);animate({prone:true},1);const initial=bp('Head').y;animate({prone:true},5);const middle=bp('Head').y;animate({prone:true},18);const prone=bp('Head').y;
   if(!(stand>crouch+.12&&initial>prone+.2&&middle>prone+.10&&middle<stand+.10&&stand>prone+.5))throw Error('Prone transition '+JSON.stringify({stand,crouch,initial,middle,prone}));
   animate({},5);const rising=bp('Head').y;animate({},20);const upright=bp('Head').y;
   if(!(rising>prone+.04&&rising<stand+.15&&Math.abs(upright-stand)<.16))throw Error('Rise transition '+JSON.stringify({stand,prone,rising,upright}));
   animate({grounded:false,vy:4},10);c.group.position.z+=.16;animate({moving:true},1);
   if(c.animationName.startsWith('Jump_'))throw Error('Jump clip holds walking '+c.animationName);
   const f=bp('foot_l').clone().sub(c.group.position);let displacement=0,maxGap=0;
   for(let i=0;i<20;i++){c.group.position.z+=.16;animate({moving:true},1);const q=bp('foot_l').sub(c.group.position);displacement=Math.max(displacement,q.distanceTo(f));let gap=Math.min(bp('foot_l').y-.075,bp('foot_r').y-.075,bp('ball_l').y-.025,bp('ball_r').y-.025)-c.group.position.y;maxGap=Math.max(maxGap,Math.abs(gap));}
   if(displacement<.08||maxGap>.065)throw Error('Walking legs/sole gap '+JSON.stringify({displacement,maxGap,clip:c.animationName}));
   out.pose={stand,crouch,initial,middle,prone,rising,upright,displacement,maxGap,clip:c.animationName};
   const b=game.bots.find(b=>!b.wild),bp0=b.pos.clone(),bphase=b.phase,balive=b.alive;try{
    b.phase='playing';b.alive=true;b.pos.copy(p.pos).add(new THREE.Vector3(200,0,0));updateBattleLOD();if(!b.mesh.visible)throw Error('Bot detail missing at 200 m');
    b.pos.copy(p.pos).add(new THREE.Vector3(720,0,0));updateBattleLOD();const m=new THREE.Matrix4();game.botLOD.getMatrixAt(game.bots.indexOf(b),m);if(b.mesh.visible||m.elements[0]===0&&m.elements[5]===0&&m.elements[10]===0)throw Error('Distant bot LOD missing');
    out.visibility={detailRange:botDetailRange(b),distant:true};
   }finally{b.pos.copy(bp0);b.phase=bphase;b.alive=balive;}
   const far=game.scene.getObjectByName('Costa · prado distante');if(!far)throw Error('Missing far grass LOD');
   let count=far.count;for(const [x,z] of [[-2500,200],[1400,700],[0,-2100],[0,1800]]){game.world.update(new THREE.Vector3(x,arenaMeshHeight(x,z)+2,z),50,false,camera);count=Math.max(count,far.count);}
   if(count<20||count>22000)throw Error('Far grass count '+count);out.visibility.farGrass=count;
   if(FZ2Bosque.faixa.value.y<1450&&FortzoneSettings.get('vegetation')!=='low')throw Error('Forest range not extended');
  }finally{input.keys=keys;p.stanceControl=prior;p.phase=phase;p.onGround=on;p.pos.copy(old);c.group.position.copy(mesh);for(let i=0;i<25;i++)c.animate({phase:'bus',dt:.04,grounded:true});}
  return out;
 });console.log('2.7.4 posture, landing, audio and forest',posture);

 const scoped=await host.evaluate(()=>{
  const p=game.player,old={pos:p.pos.clone(),phase:p.phase,slot:p.activeSlot,item:p.slots[0],fov:camera.fov,cam:camera.position.clone(),rot:camera.quaternion.clone(),held:scopeHeld,scope:scopeItem,zoom:scopeZoom};
  const b=game.bots.find(b=>!b.wild),v=game.vehicles.find(v=>!v.destroyed&&!v.watercraft),bpos=b.pos.clone(),bphase=b.phase,balive=b.alive,vpos=v.group.position.clone(),vvisible=v.group.visible;
  try{
   p.phase='playing';p.pos.set(-2500,arenaMeshHeight(-2500,200)+.2,200);if(p.pos.y<1)p.pos.y=2;
   const w=makeWeapon('sniper',RARITIES[2]),optic=Object.keys(opticPowers).find(k=>opticPowers[k]===4);
   if(!optic)throw Error('Missing 4x optic');
   w.attachments=attachmentBit(optic);p.slots[0]=w;p.activeSlot=0;scopeHeld=true;scopeItem=w;scopeZoom=4;
   if(!sniperAiming())throw Error('4x aim not active');
   for(let i=0;i<8;i++)renderSniper(.05);
   b.phase='playing';b.alive=true;b.pos.copy(p.pos).add(new THREE.Vector3(330,0,0));
   v.group.position.copy(p.pos).add(new THREE.Vector3(1150,0,0));
   camera.position.copy(p.pos).add(new THREE.Vector3(0,1.55,0));camera.lookAt(b.pos.clone().add(new THREE.Vector3(0,1,0)));camera.updateMatrixWorld(true);
   updateBattleLOD();FZ2Terrain.update(5,0,.016);
   if(botDetailRange(b)<330||!b.mesh.visible)throw Error('Scoped 330 m bot failed '+botDetailRange(b));
   if(!v.group.visible)throw Error('Scoped distant vehicle missing');
   if(FZ2Terrain.scopeDetail.value<2.8)throw Error('Terrain not zoom aware '+FZ2Terrain.scopeDetail.value);
   const tree=FZ2Bosque.faixa.value.x;if(tree<150)throw Error('Tree scope detail '+tree);
   renderer.render(game.scene,camera);if(renderer.getContext().getError())throw Error('Scope graphics error');
   return {fov:camera.fov,botDetail:botDetailRange(b),terrainMagnification:FZ2Terrain.scopeDetail.value,treeDetail:tree,vehicle1150m:v.group.visible};
  }finally{
   b.pos.copy(bpos);b.phase=bphase;b.alive=balive;v.group.position.copy(vpos);v.group.visible=vvisible;v.group.matrixWorldAutoUpdate=true;
   p.pos.copy(old.pos);p.phase=old.phase;p.slots[0]=old.item;p.activeSlot=old.slot;scopeHeld=old.held;scopeItem=old.scope;scopeZoom=old.zoom;camera.fov=old.fov;camera.position.copy(old.cam);camera.quaternion.copy(old.rot);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);FZ2Terrain.update(5,0,.016);
  }
 });console.log('2.7.5 scoped terrain, 330m operator and 1150m vehicle',scoped);

 const wet=await host.evaluate(async()=>{
   let x,z,dry;
   for(let i=-3800;i<=3800&&x===undefined;i+=50)for(let j=-3800;j<=3800;j+=50){const h=arenaMeshHeight(i,j);if(h<-.4&&h>-4&&arenaMeshHeight(i+.8,j)<0){x=i;z=j;break;}}
   if(x===undefined)throw Error('No wet sample');
   for(let i=-3000;i<=3000&&!dry;i+=200)for(let j=-3000;j<=3000;j+=200)if(arenaMeshHeight(i,j)>120){dry=[i,j];break;}
   if(!dry)throw Error('No mountain');
   const entity=(X,Y,Z)=>({alive:true,phase:'playing',vehicleId:-1,pos:new THREE.Vector3(X,Y,Z)});
   const makeVehicle=(boat)=>{const group=new THREE.Group();group.position.set(x,.06,z);const wheels=[];for(const a of [-.4,.4])for(const b of [-.4,.4]){const node=new THREE.Object3D();node.position.set(a,.12,b);group.add(node);wheels.push({node,radius:.3});}group.updateMatrixWorld(true);return {group,wheels,speed:9,yaw:0,watercraft:boat};};
   const result={};
   for(const type of ['player','bot','swim','wheel','boat','dry']){
    const p=type==='dry'?entity(dry[0],arenaMeshHeight(...dry),dry[1]):entity(x,.12,z),b=entity(x,type==='swim'?-1.05:.12,z),g={scene:new THREE.Scene(),player:p,bots:type==='bot'?[b]:[],vehicles:type==='wheel'?[makeVehicle(false)]:type==='boat'?[makeVehicle(true)]:[],fz2Weather:{}};
    if(type==='swim')p.pos.y=-1.05;
    CostaWaterFX.tick(g,.10,1);if(type==='player'||type==='swim'||type==='dry')p.pos.x+=.83;if(type==='bot')b.pos.x+=.83;CostaWaterFX.tick(g,.10,1.10);
    const data=CostaWaterFX.stats();result[type]=data.rings;if(type!=='dry'&&(!data.rings||!data.drops))throw Error(type+' missing effect '+JSON.stringify(data));if(type==='dry'&&data.rings)throw Error('dry effect');
    if(type==='boat'){const c=new THREE.PerspectiveCamera(65,800/550,.1,500);c.position.set(x+3,4,z+3);c.lookAt(x,0,z);renderer.render(g.scene,c);if(renderer.getContext().getError())throw Error('FX shader');}
    for(let i=0;i<10;i++)CostaWaterFX.tick(g,.24,2+i*.24);
    if(CostaWaterFX.stats().rings>64||CostaWaterFX.stats().drops>112)throw Error('budget');
    CostaWaterFX.dispose(g);
   }
   const coastal=CostaWaterFX.region(x,z,arenaMeshHeight(x,z)),mountain=CostaWaterFX.region(...dry,arenaMeshHeight(...dry));
   if(coastal.near<.9||mountain.mountain<.5)throw Error('ambience region');
   const p=game.player,old=p.pos.clone(),phase=p.phase;try{
    p.phase='playing';p.pos.set(x,.12,z);await AudioSys.unlock();CostaWaterFX.tick(game,.12,1);CostaWaterFX.audio({vehicle:8,maxSpeed:30,vehicleGain:1});
    const start=performance.now();while(CostaWaterFX.stats().loaded.length<12&&performance.now()-start<18000)await new Promise(r=>setTimeout(r,150));
    const mixStart=performance.now();while(!CostaWaterFX.stats().loops.includes('drive')&&performance.now()-mixStart<5000){CostaWaterFX.audio({vehicle:8,maxSpeed:30,vehicleGain:1});await new Promise(r=>setTimeout(r,40));}const s=CostaWaterFX.stats();if(s.loaded.length!==12||!s.loops.includes('shore')||!s.loops.includes('drive'))throw Error('audio '+JSON.stringify(s));result.audio=s.loaded.length;result.loops=s.loops;result.gains=s.gains;if(s.gains.shore>.026||s.gains.beach>.012||s.gains.sea>.020)throw Error('ambient too loud '+JSON.stringify(s.gains));
   }finally{CostaWaterFX.dispose(game);p.pos.copy(old);p.phase=phase;}
   const oldPlay=AudioSys.play,oldStride=Campo.stride,oldPhase=p.phase,oldPos=p.pos.clone(),sounds=[];
   try{AudioSys.play=(name,pos)=>{if(!pos)sounds.push(name);};Campo.stride=()=>true;p.phase='playing';p.pos.set(x,-1.12,z);positionalAmbience(p);if(sounds.some(n=>['stepSwim','stepDive','stepWater','steps'].includes(n)))throw Error('Duplicate swim sound '+JSON.stringify(sounds));p.pos.set(dry[0],arenaMeshHeight(...dry),dry[1]);positionalAmbience(p);if(!sounds.length)throw Error('Dry footsteps lost');result.swimAudio='water sample only';}
   finally{AudioSys.play=oldPlay;Campo.stride=oldStride;p.phase=oldPhase;p.pos.copy(oldPos);}
   return result;
 });
 console.log('Water interactions and location audio',wet);
 const refine=await host.evaluate(()=>{
  const p=game.player, v=game.vehicles.find(v=>!v.watercraft&&!v.amphibious&&!v.glider&&v.wheels.length>=4&&!v.destroyed);
  if(!v)throw Error('No ordinary four-wheel car');
  const simple={width:2,length:4,wheels:[{radius:.38}]};
  if(!BattleVehicles.fitTerrain(simple,[-.35,-.50,-.50,-.2,-.2],-.30)||!BattleVehicles.fitTerrain(simple,[-2,-2,-2,-2,-2],-.8)||BattleVehicles.fitTerrain(simple,[-.1,-.1,-.1,-.1,-.1],0,true))throw Error('Wading safety rules');
  let path;
  for(let x=-3750;x<=3750&&!path;x+=25)for(let z=-3750;z<=3750&&!path;z+=25){
   const h=arenaGroundBase(x,z);if(h<.42||h>1.6)continue;
   for(let j=0;j<16&&!path;j++){
    const yaw=j*Math.PI/8,dx=Math.sin(yaw),dz=Math.cos(yaw);
    if(arenaGroundBase(x+dx*18,z+dz*18)>-1.10)continue;
    let fit=BattleVehicles.groundFit(v,x,z,yaw,h),prior=fit?.y;if(!fit||fit.y<.12)continue;
    const initial=fit;
    for(let d=.25;d<=28;d+=.25){
     const X=x+dx*d,Z=z+dz*d,ground=arenaGroundBase(X,Z);
     fit=BattleVehicles.groundFit(v,X,Z,yaw,prior);
     if(!fit||!BattleVehicles.footprint(v,X,Z,yaw,fit.y,game.worldColliders,fit))break;
     prior=fit.y;
     if(ground<-1.25&&fit.y<-.4&&d>1.5){path={x,z,yaw,dx,dz,d,initial};break;}
    }
   }
  }
  if(!path)throw Error('No natural drivable shoreline');
  const old={pos:p.pos.clone(),phase:p.phase,vpos:v.group.position.clone(),yaw:v.yaw,speed:v.speed,contact:v.contact,fuel:v.fuel,cam:game.camYaw,hp:v.harvest.hp,ai:p.aiDrive};
  let wet=0,back=0,peak=0,peakRing=0,initial=path.initial;
  try{
   p.phase='playing';BattleVehicles.setPose(v,path.x,path.z,path.yaw,initial);v.speed=0;
   if(!BattleVehicles.enter(p,v,'driver'))throw Error('Cannot enter vehicle');
   p.aiDrive={throttle:true};
   for(let i=0;i<550;i++){
    BattleVehicles.drive(p,.04);CostaWaterFX.tick(game,.04,1+i*.04);
    const g=arenaGroundBase(v.group.position.x,v.group.position.z);peak=Math.max(peak,CostaWaterFX.stats().drops);peakRing=Math.max(peakRing,CostaWaterFX.stats().rings);
    if(g<-1.25){wet=g;break;}
   }
   if(wet>=-1.25||peak===0)throw Error('Vehicle did not cross deep water or show real wheel FX: '+JSON.stringify([path,v.group.position,v.speed,peak,peakRing,CostaWaterFX.stats(),{airborne:v.airborne,driver:v.driver===p,dist:v.group.position.distanceToSquared(p.pos),raw:arenaMeshHeight(v.group.position.x,v.group.position.z)}]));
   v.speed=0;const at=v.group.position.clone();p.aiDrive={throttle:true};for(let i=0;i<25;i++)BattleVehicles.drive(p,.04);if(v.group.position.distanceToSquared(at)<.09)throw Error('Cannot restart flooded car');
   v.speed=0;p.aiDrive={reverse:true};
   for(let i=0;i<1000;i++){BattleVehicles.drive(p,.04);back=arenaGroundBase(v.group.position.x,v.group.position.z);if(back>.16)break;}
   if(back<=.16)throw Error('Vehicle could not return to land '+back);
  }finally{
   BattleVehicles.leave(p,true);BattleVehicles.setPose(v,old.vpos.x,old.vpos.z,old.yaw,old.contact||{y:old.vpos.y,pitch:0,roll:0});v.speed=old.speed;v.fuel=old.fuel;v.harvest.hp=old.hp;p.aiDrive=old.ai;p.pos.copy(old.pos);p.phase=old.phase;game.camYaw=old.cam;
  }
  const decks=game.worldColliders.filter(a=>a.bridgeDeck&&arenaMeshHeight(a.bridgeBox.x,a.bridgeBox.z)<-1.3);let bridge=null;
  for(const a of decks){const b=a.bridgeBox,x=b.x,z=b.z;if(groundAt(x,z,-1.12)>-.85||groundAt(x,z,1.45)<1.3)throw Error('Bridge deck/seabed separation '+JSON.stringify(b));const dx=b.c,dz=-b.s,xx=x-dx*7,zz=z-dz*7;if(arenaMeshHeight(xx,zz)>-1||arenaMeshHeight(x+dx*7,z+dz*7)>-1)continue;if(arenaGroundBase(xx,zz)>.1)throw Error('Invisible shoulder beside bridge');const ent={pos:new THREE.Vector3(xx,-1.12,zz),phase:'playing',radius:.35,height:1.5,vy:0,onGround:true};for(let i=0;i<70;i++){resolveMovement3D(ent,dx*.2,dz*.2,game.worldColliders);if(ent.pos.y>-.80)throw Error('Swimmer rose through bridge');}if(ent.pos.distanceToSquared(new THREE.Vector3(x+dx*7,-1.12,z+dz*7))<.16){bridge={x,z,swimY:ent.pos.y,roadY:groundAt(x,z,1.45)};break;}}
  if(!bridge)throw Error('No passable bridge opening, decks '+decks.length);
  const c=p.char,mp=c.group.position.clone(),sample=[];
  try{
   c.group.position.set(path.x,-1.12,path.z);
   for(let i=0;i<45;i++){
    c.animate({phase:'playing',swimming:true,moving:true,grounded:true,dt:.04});
    if(i>25){
     const at=n=>c.model.getObjectByName(n).getWorldPosition(new THREE.Vector3());
     const head=at('Head'),hip=at('pelvis'),foot=at('foot_l'),hand=at('hand_l');
     if(![head,hip,foot,hand].every(q=>[q.x,q.y,q.z].every(Number.isFinite)))throw Error('Swim pose nonfinite');
     sample.push({head:head.y,body:head.distanceTo(hip),reach:Math.hypot(head.x-hip.x,head.z-hip.z),hand:hand.toArray()});
    }
   }
   if(sample.some(q=>q.head<-.5||q.head>.8)||Math.max(...sample.map(q=>q.reach))<.20||new THREE.Vector3(...sample[0].hand).distanceTo(new THREE.Vector3(...sample[10].hand))<.035)throw Error('Swim position/motion '+JSON.stringify(sample));
  }finally{c.group.position.copy(mp);for(let i=0;i<30;i++)c.animate({phase:'bus',dt:.04,grounded:true});CostaWaterFX.dispose(game);}
  return {vehicle:v.id,wet,back,peak,peakRing,bridge,swimHead:sample.map(s=>s.head),swimReach:sample.at(-1).reach};
 });console.log('Driving and swim refinement',refine);
 const movement=await host.evaluate(()=>{const before=game.bots.map(b=>b.pos.clone());updateBus(game.bus.len/game.bus.speed+1);for(let i=0;i<30;i++)update(.05,performance.now()/1000);return {bots:game.bots.length,departed:game.bots.filter(b=>b.phase!=='bus').length,moved:game.bots.filter((b,i)=>b.pos.distanceToSquared(before[i])>.01).length,valid:game.bots.every(b=>[b.pos.x,b.pos.y,b.pos.z].every(Number.isFinite)),colliders:game.worldColliders.every(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.bottom,c.top].every(Number.isFinite)&&c.minX<=c.maxX&&c.minZ<=c.maxZ&&c.bottom<=c.top)};});console.log('solo movement and bounds',movement);assert.equal(movement.bots,75);assert.equal(movement.departed,75);assert.equal(movement.moved,75);assert.ok(movement.valid&&movement.colliders);
 const results=await host.evaluate(()=>{let data=[];for(const [x,z] of [[-2500,200],[1400,700],[0,-2100],[0,1800]]){let p=new THREE.Vector3(x,terrainHeight(x,z)+3,z),eye=new THREE.PerspectiveCamera(65,800/550,.1,6500);eye.position.copy(p).add(new THREE.Vector3(0,24,28));eye.lookAt(p);eye.updateMatrixWorld(true);game.world.update(p,100+z/1000,false,eye);renderer.render(game.scene,eye);data.push({x,z,gl:renderer.getContext().getError(),calls:renderer.info.render.calls});}return data;});assert.ok(results.every(r=>r.gl===0&&r.calls>0));console.log('regions',results);
 const wildlife=await host.evaluate(()=>{const out=[];for(const key of ['horse','mallard','common-frog','small-white']){const a=game.world.nature.animals.find(a=>a.key===key),p=a.m.position.clone().add(new THREE.Vector3(0,1,1));game.world.nature.update(p,120);const eye=new THREE.PerspectiveCamera(60,800/550,.01,6500);eye.position.copy(p).add(new THREE.Vector3(1,1,2));eye.lookAt(a.m.position);renderer.render(game.scene,eye);out.push({key,visible:a.m.visible,valid:a.m.skeleton.boneMatrices.every(Number.isFinite),gl:renderer.getContext().getError()});}return out;});console.log('wildlife',wildlife);assert.ok(wildlife.every(a=>a.visible&&a.valid&&a.gl===0));
 const contact=await host.evaluate(()=>{
 const c=game.player.char,m=c.gunMount,old=m.children.slice(),results=[];
 const pos=n=>n.getWorldPosition(new THREE.Vector3());
 old.forEach(n=>m.remove(n));
 for(const typeId of ['sniper','fuzil']){
 const gun=buildGunMesh({kind:'weapon',typeId,attachments:0});m.add(gun);
 for(const opts of [{},{moving:true},{running:true,moving:true},{aim:true},{lean:1},{lean:-1},{crouch:true},{prone:true},{aim:true,recoil:1}]){
 for(let i=0;i<15;i++)c.animate({weapon:true,heldKind:'weapon',phase:'playing',dt:.04,grounded:true,...opts});
 const grip=pos(gun.getObjectByName('FZ_grip')),fore=pos(gun.getObjectByName('FZ_support'));
 const dir=new THREE.Vector3(0,0,1).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion()));
 const back=fore.clone().addScaledVector(dir,-Math.max(0,fore.clone().sub(grip).dot(dir)-.085));
 const palm=s=>pos(c.model.getObjectByName('hand_'+s)).lerp(pos(c.model.getObjectByName('middle_01_'+s)),.78);
 const gaps=[palm('r').distanceTo(grip),palm('l').distanceTo(new THREE.Line3(back,fore).closestPointToPoint(palm('l'),true,new THREE.Vector3()))];
 results.push({typeId,opts,gaps});
 }
 m.remove(gun);
 const h=FortzoneModels.viewHands(new THREE.Group(),gun,{kind:'weapon',typeId,attachments:0},game.player.cosmetics,'anime-pilot');
 for(const opts of [{},{running:true},{aim:true}]){
 h.animate({dt:.04,...opts});
 for(const arm of Object.values(h.actor.rig)){
 const [thumb,q]=arm.fingers[0][0];
 if(!(thumb.quaternion.angleTo(q)>.001 && Number.isFinite(arm.hand.quaternion.w)))throw Error('view hand '+typeId);
 }
 }
 }
 for(const opts of [{crouch:true},{crouch:true,moving:true},{prone:true},{prone:true,moving:true},{}]){
 for(let i=0;i<24;i++){
 c.animate({phase:'playing',dt:.04,grounded:true,...opts});
 if(i<16)continue;
 const at=k=>pos(c.model.getObjectByName(k));
 let gap=Infinity;
 for(const s of ['l','r']){
 const wrist=at('hand_'+s),fore=wrist.clone().sub(at('lowerarm_'+s)),palm=at('middle_01_'+s).sub(wrist);
 if(opts.prone&&!(fore.normalize().dot(palm.normalize())>.65))throw Error('prone wrist '+s);
 gap=Math.min(gap,at('foot_'+s).y-.075,at('ball_'+s).y-.025);
 }
 if(opts.crouch&&!(Math.abs(gap-pos(c.group).y)<.04))throw Error('crouch gap '+JSON.stringify([gap,pos(c.group).y,c.motion.action,c.group.scale,c.model.position,i,opts]));
 }
 }
 old.forEach(n=>m.add(n));c.animate({phase:'bus',dt:.016});return results;
 });console.log('contacts',JSON.stringify(contact));assert.ok(contact.every(r=>r.gaps.every(d=>d<.015)));
 const timing=await host.evaluate(()=>new Promise(resolve=>{let samples=[],last=performance.now();function tick(t){samples.push(t-last);last=t;if(samples.length===8)resolve(samples);else requestAnimationFrame(tick)}requestAnimationFrame(tick)}));console.log('software frame ms',timing);assert.deepEqual(errors,[]);await host.screenshot({path:'/tmp/costa-real-host.png'});
 await host.evaluate(()=>window.quitToMenu());
 host.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,250))});
 host.on('pageerror',e=>console.log('browser failure',String(e)));
 await host.click('#costaStudio',{timeout:60000});
 await host.waitForFunction(()=>CostaStudio.editing||document.querySelector('#lobbyStatusSlot')?.classList.contains('error'),{},{timeout:240000});
 await host.evaluate(()=>{if(!CostaStudio.editing)throw Error(document.querySelector('#assetStatus').textContent);document.querySelector('#cstool').value='warehouse'});
 await host.mouse.click(480,330);console.log('edit',await host.evaluate(()=>document.querySelector('#csmsg').textContent));await host.click('[data-k=save]');await host.waitForTimeout(600);
 await host.screenshot({path:'/tmp/costa-real-editor.png'});
 await host.evaluate(()=>{const q=s=>document.querySelector(s);if(!q('#csmsg').textContent.includes('Salvo'))throw Error(q('#csmsg').textContent);
 q('[data-k=undo]').click();q('[data-k=redo]').click();const key='fortzone.costa.studio.v1',stored=JSON.parse(localStorage.getItem(key)),items=stored[0][1].now.items;
 if(items[0]?.t!=='warehouse')throw Error('missing saved placement '+q('#csmsg').textContent);
 const add=(t,x,z,r=45,X=x,Z=z)=>items.push({t,x,z,r,h:6,v:3,a:0,X,Z});
 add('snow',920,120);add('lake',860,450,80);add('road',200,220,8,260,280);add('fence',220,200,3,270,200);add('tree',540,610);add('chest',100,140);add('spawn',100,150);add('bot',70,150);add('cargo',520,600);add('sedan25',505,600);
 localStorage.setItem(key,JSON.stringify(stored));q('#csmaps').selectedIndex=1;q('#csmaps').dispatchEvent(new Event('change'));CostaStudio.close();CostaStudio.begin('test');
 if(CostaStudio.items[0]?.t!=='warehouse')throw Error('placement '+JSON.stringify(CostaStudio.items));const {x,z}=CostaStudio.items[0];startMatch({studio:'test',mapId:'costa',characterId:'anime-pilot'});if(!game.world.urban.buildings.some(b=>b.kind==='warehouse'&&b.x===x&&b.z===z))throw Error('missing warehouse');if(arenaMeshHeight(860,450)>=0||CostaNature.region(920,120).snow!==1||game.player.phase!=='playing')throw Error('terrain/biome/spawn');game.world.update(camera.position,2,false,camera);renderer.render(game.scene,camera);if(renderer.getContext().getError())throw Error('webgl');});
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});

