const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 const basePage=await browser.newPage({viewport:{width:800,height:550}});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const cp=require('node:child_process');
 const dir=fs.mkdtempSync('/tmp/fz-base-');
 for(const file of ['anime-pilot.js','pilot-motion.js','game.js'])fs.copyFileSync(path.join(root,file),path.join(dir,file));
 cp.execFileSync('patch',['-R','-p1','--batch','--fuzz=0'],{cwd:dir,input:fs.readFileSync('games/battle-royale/shoulder.patch','utf8').split('--- a/index.html')[0]});
 await basePage.route(/\/(anime-pilot|pilot-motion)\.js(\?.*)?$/,route=>route.fulfill({path:path.join(dir,path.basename(new URL(route.request().url()).pathname)),contentType:'application/javascript'}));
 await basePage.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await basePage.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});

 const before=await basePage.evaluate(async()=>{
  await FortzoneCoast.load();renderer.setPixelRatio(.5);
  startMatch({mapId:'costa',characterId:'anime-pilot'});
  const e=game.world.details.expansion;
  return {farms:e.farms,containers:e.containers,fences:[8,-8].map(side=>{
   const x=-11500,z=-12000+side;
   return nearbyColliders(game.worldColliders,x,z,.3).some(b=>b.highway32&&b.minZ<=z&&b.maxZ>=z&&b.minX<=x&&b.maxX>=x);
  })};
 });
 console.log('CHECK baseline',before);await basePage.close();
 const result=await host.evaluate(async(before)=>{
  const verify=(cond,label)=>{if(!cond)throw Error(label)};
  await FortzoneCoast.load();renderer.setPixelRatio(.5);
  verify(document.querySelector('#costaStudio'),'studio');
  console.log('CHECK lobby, soundtrack and settings');
  const perspective=document.querySelector('#animePilotPerspective');
  verify(perspective.parentElement.classList.contains('lobbyActions')&&perspective.nextElementSibling.id==='arenaCard','perspective location');
  verify(!document.querySelector('#lobbyCamera'),'obsolete camera control');
  perspective.querySelector('[data-perspective="first"]').click();
  verify(AnimePilot.preference()==='first','FPP saved');
  perspective.querySelector('[data-perspective="third"]').click();
  verify(AnimePilot.preference()==='third','TPP saved');
  verify(document.querySelector('[data-fz-setting="music"]').step==='1','lobby sound step');
  verify(document.querySelector('[data-fz-setting="matchMusic"]').step==='1','match sound step');
  FortzoneSettings.set('musicTrack','1');FortzoneSettings.set('music',13);FortzoneSettings.set('matchMusic',7);
  AudioSys.startLobbyMusic();
  const audio=document.getElementById('fzLobbyAudio');
  verify(audio.getAttribute('src')==='assets/music/2.mp3','selected local track');
  verify(Math.abs(audio.volume-AudioSys.volume*.13*.85)<.001,'lobby volume');
  FortzoneSettings.set('musicTrack','auto');
  AudioSys.startLobbyMusic();verify(audio.getAttribute('src')==='assets/music/1.mp3','sequence begins with track one');
  audio.onended();verify(audio.getAttribute('src')==='assets/music/2.mp3','sequence continues to track two');
  console.log('CHECK world load');
  startMatch({mapId:'costa',characterId:'anime-pilot'});
  const w=game.world,e=w.details.expansion;
  console.log('CHECK world '+JSON.stringify(e));
  verify(w.urban.occupied(-12000+29,-12000+65),'reserved lot index');
  verify(WORLD_SIZE===32000&&HALF_WORLD===16000&&CITIES.length===50,'size or towns '+CITIES.length);
  verify(e.trees>40000&&e.caves===24&&e.cranes===12&&e.fires>150&&e.farms===before.farms&&e.stations>40&&e.apartments>100&&e.containers===before.containers&&e.homes>500&&e.warehouses>=47,'districts');
  for(let i=0;i<=880;i++)verify(Costa32.index(Costa32.coord(i))===i,'grid');
  verify(CostaNature.region(0,-12000).snow===1&&CostaNature.region(11000,12000).forest===1&&CostaNature.region(-12000,100).lava===1&&CostaNature.region(-12000,12000).sand===1,'biomes');
  for(const c of Costa32.caves)for(let z=c.z+32;z>=c.z;z-=.5){
   const x=c.x,y=arenaMeshHeight(x,z);
   const obstacle=nearbyColliders(game.worldColliders,x,z,.32).find(b=>!b.removed&&!b.supportOnly&&b.bottom<y+1.78&&b.top>y+.32&&x+.32>b.minX&&x-.32<b.maxX&&z+.32>b.minZ&&z-.32<b.maxZ);
   verify(!obstacle,'blocked cave '+x+','+z);
  }
  for(const side of [8,-8]){
   const x=-11500,z=-12000+side;
   verify(nearbyColliders(game.worldColliders,x,z,.3).some(b=>b.highway32&&b.minZ<=z&&b.maxZ>=z&&b.minX<=x&&b.maxX>=x)===before.fences[side===8?0:1],'road fence regression');
  }
  const p=game.player,hp=p.hp;for(let i=0;i<60;i++)damageEntity(p,game.zone.dps,'storm',false);
  verify(Math.abs(hp-p.hp-3)<1e-6,'storm hp '+(hp-p.hp));p.hp=hp;
  let zone=game.zone,at=0;
  for(const [i,seconds] of [1800,1440,1080,720,360].entries()){
   verify(zone.phaseIndex===i&&zone.state==='waiting'&&zone.dps===[.05,.15,.4,1,3][i],'phase '+i);
   verify(Math.hypot(zone.targetX-zone.x,zone.targetZ-zone.z)+zone.targetRadius<=zone.radius+1e-6&&arenaMeshHeight(zone.targetX,zone.targetZ)>0,'unsafe target');
   for(let j=0;j<seconds;j++){zone.update(1);at++;if(j===seconds/2-1)verify(zone.state==='shrinking','close '+i)}
  }
  verify(at===5400&&zone.state==='done'&&zone.radius===0&&zone.dps===12,'ending');
  console.log('CHECK storm '+at);
  for(const [x,z] of [[12220,40],[0,-2880],[-12490,-11483]]){
   const y=arenaMeshHeight(x,z);camera.position.set(x,y+35,z);camera.lookAt(x,y,z-65);
   w.update(camera.position,2,false,camera);renderer.render(game.scene,camera);
   verify(!renderer.getContext().getError()&&renderer.info.render.calls>0,'webgl');
  }
  console.log('CHECK perspective, optical render, ground contact and range');
  p.phase='playing';p.onGround=true;p.pos.set(-2500,arenaMeshHeight(-2500,200)+.05,200);p.mesh.position.copy(p.pos);
  if(p.pos.y<1){p.pos.y=2;p.mesh.position.copy(p.pos);}
  AnimePilot.setPreference('first');game.pilotFirst=false;
  handleBindPress(binds.camera);updateCamera();verify(p.firstPerson&&!game.pilotFirst,'FPP locked');
  AnimePilot.setPreference('third');updateCamera();verify(!p.firstPerson,'TPP starts third');
  handleBindPress(binds.camera);updateCamera();verify(p.firstPerson,'TPP can switch to FPP');
  handleBindPress(binds.camera);updateCamera();verify(!p.firstPerson,'TPP can switch back');
  const gun=makeWeapon('sniper',RARITIES[2]),optic=Object.keys(opticPowers).find(k=>opticPowers[k]===4);
  gun.attachments=attachmentBit(optic);p.slots[0]=gun;p.activeSlot=0;scopeHeld=true;scopeItem=gun;scopeZoom=4;
  verify(sniperAiming(),'4x active');
  for(let i=0;i<12;i++)renderSniper(.05);
  const base=FortzoneSettings.get('tpp');
  verify(Math.abs(camera.fov-base)<.2,'peripheral FOV');
  verify(getComputedStyle(document.querySelector('#sniperScope')).backgroundImage==='none','no peripheral blackout');
  p.syncMesh(false,.016);
  camera.position.copy(p.pos).add(new THREE.Vector3(0,1.58,0));camera.lookAt(p.pos.clone().add(new THREE.Vector3(0,1.58,-30)));camera.updateMatrixWorld(true);
  for(let i=0;i<14;i++)updateFirstPersonView(.05);
  const fp=game.fpView;
  verify(fp?.group.visible&&fp.optical?.lens.visible&&fp.held.visible,'weapon, hands and physical lens visible');
  verify(fp.optical.lens.parent===fp.optical.glass&&fp.optical.glass.parent===fp.held,'lens attached to weapon');
  const center=fp.optical.lens.getWorldPosition(new THREE.Vector3()).project(camera);
  verify(Math.abs(center.x)<.12&&Math.abs(center.y)<.12,'physical lens centered');
  const grip=fp.held.getObjectByName('FZ_grip').getWorldPosition(new THREE.Vector3()).project(camera);
  verify(grip.y<center.y-.08,'weapon beneath lens');
  FZ2Render.scopedFrame(game.scene,camera,16,4,fp);
  verify(fp.optical.lens.material.map&&fp.group.parent===game.scene&&fp.hands.visible,'physical lens texture and hands rendered');
  verify(FZ2Render.opticalCamera.fov<camera.fov*.35&&FZ2Render.opticalCamera.aspect===1,'independent optical projection');
  verify(renderer.getContext().getError()===0,'scope GL');
  const originalEye=camera.position.clone(),originalRotation=camera.quaternion.clone(),wasProne=p.prone;
  p.prone=true;
  for(const angle of [0,-.15,-.34]){
   camera.position.copy(p.pos).add(new THREE.Vector3(0,.29,0));
   camera.quaternion.copy(originalRotation);camera.rotateX(angle);camera.updateMatrixWorld(true);
   for(let j=0;j<8;j++)updateFirstPersonView(.04);
   const lens=fp.optical.lens.getWorldPosition(new THREE.Vector3()).project(camera);
   const rear=fp.held.getObjectByName('FZ_grip').getWorldPosition(new THREE.Vector3()).project(camera);
   verify(fp.group.visible&&fp.optical.lens.visible&&Math.hypot(lens.x,lens.y)<.025&&rear.y<lens.y-.08,'prone sight '+JSON.stringify({angle,lens,rear,visible:fp.group.visible}));
   console.log('CHECK prone optic '+JSON.stringify({angle,lens,scale:fp.group.scale.z}));
  }
  p.prone=wasProne;camera.position.copy(originalEye);camera.quaternion.copy(originalRotation);camera.updateMatrixWorld(true);
  releaseSniper();renderSniper(.1);updateFirstPersonView(.04);
  const oldPosition=p.pos.clone(),oldYaw=p.bodyYaw;
  let samples=[];
  p.pos.set(-2500,Math.max(2,arenaMeshHeight(-2500,200)),200);p.bodyYaw=0;
  // Walk-to-run cycle transitions must continue rather than reset or float.
  for(const pace of [1.6,3,5.5,8,5.2,2.0]){
   p.running=pace>6;
   for(let k=0;k<20;k++){
    p.pos.z+=pace*.035;p.mesh.position.copy(p.pos);
    p.char.animate({dt:.035,phase:'playing',moving:true,running:p.running,grounded:true,weapon:true,heldKind:'weapon',pitch:0,floor:()=>0});
   }
   samples.push(p.char.clip);
   const foot=p.char.model.getObjectByName('foot_l').getWorldPosition(new THREE.Vector3()),arm=p.char.model.getObjectByName('lowerarm_l').getWorldPosition(new THREE.Vector3());
   verify([foot.x,foot.y,foot.z,arm.x,arm.y,arm.z].every(Number.isFinite),'gait or arm rig invalid');
  }
  verify(new Set(samples).size>=3,'different walk and run gait clips');
  console.log('CHECK gait '+JSON.stringify(samples));
  p.pos.copy(oldPosition);p.mesh.position.copy(p.pos);p.bodyYaw=oldYaw;p.running=false;

  const y=groundAt(p.pos.x,p.pos.z,p.pos.y);
  verify(equipmentBlocked(new THREE.Vector3(p.pos.x,y-.1,p.pos.z),y),'gun cannot enter ground');
  verify(BattleVehicles.fuelAfter(100,5000,0,false)===90&&BattleVehicles.fuelAfter(100,50000,0,false)===0,'tenfold fuel range');
  verify(BattleVehicles.fuelAfter(50,0,2,true)===100,'refuel unchanged');
  document.getElementById('menu').classList.add('hidden');AudioSys.startLobbyMusic();
  verify(Math.abs(audio.volume-AudioSys.volume*.07*.85)<.001,'separate match soundtrack volume');
  FortzoneSettings.set('matchMusic',0);AudioSys.startLobbyMusic();verify(audio.paused&&audio.volume===0,'mute match soundtrack');
  console.log('CHECK anatomical contacts and complete first-person arms');
  // Reproduce the three reported poses on a level reference plane.
  const probeActor=AnimePilot.create(),P=()=>new THREE.Vector3();
  probeActor.group.position.set(0,100,0);
  const boneAt=n=>probeActor.model.getObjectByName(n).getWorldPosition(P());
  const sample=(opts={},frames=25,pace=0)=>{
   for(let i=0;i<frames;i++){
    probeActor.group.position.z+=pace*.04;
    probeActor.animate({phase:'playing',dt:.04,grounded:true,floor:()=>0,...opts});
   }
  };
  const vertexGap=(actor,meshName,filter,floor=()=>0)=>{
   actor.group.updateMatrixWorld(true);
   const mesh=actor.model.getObjectByName(meshName),g=mesh.geometry,pos=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
   const v=P(),a=P(),root=actor.group.getWorldPosition(P());let min=Infinity,count=0;
   const access=['getX','getY','getZ','getW'];
   for(let i=0;i<pos.count;i++){
    let weight=0;
    for(const getter of access)if(filter.test(mesh.skeleton.bones[si[getter](i)]?.name||''))weight+=sw[getter](i);
    if(weight<.5)continue;
    v.fromBufferAttribute(pos,i);
    if(mesh.applyBoneTransform)mesh.applyBoneTransform(i,v);else mesh.boneTransform(i,v);
    v.applyMatrix4(mesh.matrixWorld);a.copy(v);actor.group.worldToLocal(a);
    min=Math.min(min,v.y-root.y-floor(a.x,a.z));count++;
   }
   verify(count>8,'real skinned vertices '+meshName+' '+filter+' '+count);
   return min;
  };
  const sole=(side='[lr]',floor=()=>0,actor=probeActor)=>vertexGap(actor,'Legs',new RegExp('^(foot|ball)_'+side),floor);
  const legSurface=(actor=probeActor,floor=()=>0)=>vertexGap(actor,'Legs',/^(foot|ball|calf|thigh|knee)_/,floor);
  const bodySurface=(actor=probeActor,floor=()=>0)=>vertexGap(actor,'Torso',/^(pelvis|spine_0[123])$/,floor);
  const checkFeet=(label,floor=()=>0,actor=probeActor)=>{
   const l=sole('l',floor,actor),r=sole('r',floor,actor);
   verify(Math.min(l,r)>-.035&&Math.min(l,r)<.12,label+' actual sole '+JSON.stringify({l,r}));
   return {l,r};
  };
  sample();const stand=boneAt('Head').y;checkFeet('standing');
  sample({crouch:true});const crouch=boneAt('Head').y,crouchGap=sole();
  verify(stand>crouch+.12&&Math.abs(crouchGap)<.12,'crouch height and sole '+JSON.stringify({stand,crouch,crouchGap}));
  const balanced=checkFeet('squat');verify(Math.max(balanced.l,balanced.r)<.18&&legSurface()>-.04,'both boots and knees above ground '+JSON.stringify(balanced));
  sample({prone:true});const prone=boneAt('Head').y,hips=boneAt('pelvis').y-100,chest=boneAt('spine_03').y-100;
  verify(stand>prone+.48&&bodySurface()>-.04&&bodySurface()<.22&&legSurface()>-.05,'prone real surface '+JSON.stringify({stand,prone,hips,chest,body:bodySurface(),legs:legSurface()}));
  sample({prone:true,moving:true},25,.8);
  sample({},26);
  verify(Math.abs(boneAt('Head').y-stand)<.20,'upright recovery');
  for(const [pace,running] of [[1.45,false],[3.2,false],[7.2,true]]){
   sample({moving:true,running},16,pace);
   checkFeet('moving '+pace);
  }
  const slope=(x,z)=>.15*x+.09*z;
  for(const state of [{},{crouch:true},{moving:true},{prone:true}]){
   sample({...state,floor:slope},25,state.moving?1.5:0);
   if(state.prone)verify(bodySurface(probeActor,slope)>-.05&&legSurface(probeActor,slope)>-.05,'slope prone mesh');
   else checkFeet('slope '+JSON.stringify(state),slope);
  }
  const botProbe=AnimePilot.create(1);botProbe.group.position.set(0,100,0);
  for(let i=0;i<25;i++)botProbe.animate({phase:'playing',dt:.04,grounded:true,crouch:true,detail:false,floor:slope});
  checkFeet('bot squat on slope',slope,botProbe);
  sample({grounded:false},8);sample({moving:true},2,2);
  verify(!probeActor.clip.startsWith('Jump_'),'walking resumes after landing');
  for(const typeId of ['fuzil','sniper']){
   const item=makeWeapon(typeId,RARITIES[2]),gun=buildGunMesh(item,null,true);
   probeActor.gunMount.add(gun);
   for(const state of [{},{moving:true,running:true},{crouch:true},{prone:true},{aim:true},{moving:true},{aim:true,pitch:.28},{reload:.55}]){
    sample({...state,weapon:true,heldKind:'weapon'},25,state.moving?5:0);
    const grip=gun.getObjectByName('FZ_grip').getWorldPosition(P()),support=gun.getObjectByName('FZ_support').getWorldPosition(P());
    const r=boneAt('hand_r').lerp(boneAt('middle_01_r'),.58),l=boneAt('hand_l').lerp(boneAt('middle_01_l'),.58);
    verify([r.x,r.y,r.z,l.x,l.y,l.z].every(Number.isFinite),'finite arm pose');
    const R=boneAt('upperarm_r'),L=boneAt('upperarm_l'),pelvis=boneAt('pelvis'),mid=R.clone().lerp(L,.5);
    const lateral=R.clone().sub(L).normalize(),vertical=mid.clone().sub(pelvis).projectOnPlane(lateral).normalize(),normal=P().crossVectors(lateral,vertical).normalize();
    const center=mid.clone().lerp(pelvis,.34);
    const stock=gun.getObjectByName('FZ_butt').getWorldPosition(P()),tip=gun.getObjectByName('FZ_muzzle').getWorldPosition(P());
    let clearance=Infinity;
    for(let j=0;j<=100;j++){
      const v=stock.clone().lerp(tip,j/100).sub(center);
      clearance=Math.min(clearance,Math.hypot(v.dot(lateral)/(R.distanceTo(L)*.45+.061),v.dot(vertical)/(mid.distanceTo(pelvis)*.46+.091),v.dot(normal)/.186));
    }
    const face=boneAt('Head').add(new THREE.Vector3(0,0,.028));
    const faceGap=new THREE.Line3(stock,tip).closestPointToPoint(face,true,P()).distanceTo(face);
    verify(faceGap>.10,'stock near face '+JSON.stringify({typeId,state,faceGap}));
    verify(clearance>=.999,'torso contact '+JSON.stringify({typeId,state,clearance}));
    console.log('CHECK grip '+JSON.stringify({typeId,state,faceGap,clearance,right:r.distanceTo(grip),left:l.distanceTo(support),drop:boneAt('upperarm_r').y-boneAt('lowerarm_r').y}));
    verify(r.distanceTo(grip)<.035&&(state.reload||l.distanceTo(support)<.16),'weapon sockets '+JSON.stringify({typeId,state,r:r.distanceTo(grip),l:l.distanceTo(support)}));
    if(state.prone)verify(bodySurface()>-.04&&bodySurface()<.22,'armed prone body contact');
   }
   let prevStock=null,maxStep=0,minForward=10,maxRight=0,maxLeft=0;
   for(const pace of [0,1.6,3,5.8,7,3,1.6,0]){
    for(let frame=0;frame<30;frame++){
     sample({weapon:true,heldKind:'weapon',moving:pace>0,running:pace>4},1,pace);
     const get=n=>gun.getObjectByName('FZ_'+n).getWorldPosition(P());
     const delta=get('butt').sub(boneAt('upperarm_r'));
     minForward=Math.min(minForward,delta.z);
     if(prevStock)maxStep=Math.max(maxStep,prevStock.distanceTo(delta));
     prevStock=delta;
     maxRight=Math.max(maxRight,boneAt('hand_r').lerp(boneAt('middle_01_r'),.58).distanceTo(get('grip')));
     maxLeft=Math.max(maxLeft,boneAt('hand_l').lerp(boneAt('middle_01_l'),.58).distanceTo(get('support')));
    }
   }
   const cycle=JSON.stringify({typeId,minForward,maxStep,maxRight,maxLeft});
   console.log('CHECK shoulder '+cycle);
   verify(minForward>=.011&&maxStep<.065&&maxRight<.035&&maxLeft<.16,'stride '+cycle);
   probeActor.gunMount.remove(gun);
   const root=new THREE.Group(),hands=FortzoneModels.viewHands(root,gun,item,p.cosmetics,'anime-pilot');
   for(const state of [{},{aim:true},{running:true},{reload:.55}]){
    hands.animate({dt:.04,...state});
    for(const side of ['L','R']){
     const a=hands.actor.rig[side];
     verify(a.upper?.isBone&&a.fore.parent===a.upper,'continuous upper arm');
     root.updateMatrixWorld(true);
     const elbow=a.fore.getWorldPosition(P()),shoulder=a.upper.getWorldPosition(P());
     verify(Math.abs(elbow.distanceTo(shoulder)-a.upperReach)<.035,'upper arm attached '+JSON.stringify({side,actual:elbow.distanceTo(shoulder),expected:a.upperReach}));
     verify(a.hand.getWorldPosition(P()).distanceTo(root.localToWorld(hands.contacts[side].wrist.clone()))<.035,'wrist contact '+JSON.stringify({side,d:a.hand.getWorldPosition(P()).distanceTo(root.localToWorld(hands.contacts[side].wrist.clone()))}));
    }
   }
  }
  console.log('CHECK pose contacts '+JSON.stringify({stand,crouch,crouchGap,prone,hips,chest}));
  const cv=document.createElement('canvas');cv.width=1600;cv.height=1380;
  const c=cv.getContext('2d'),px=x=>40+(x+16000)*.04,py=z=>60+(z+16000)*.04;
  c.fillStyle='#101e27';c.fillRect(0,0,1600,1380);
  c.drawImage(buildBattleMapTexture(),40,60,1280,1280);
  const txt=(s,x,y,f=18,fill='#fff',align='left')=>{
   c.font='bold '+f+'px sans-serif';c.textAlign=align;c.fillStyle=fill;c.fillText(s,x,y)
  };
  txt('FORTZONE     /     COSTA BOREAL',40,40,26);txt('32 × 32 km     •     1.024 km²',1320,40,19,'#ffcf68','right');
  for(let i=0;i<=8;i++){
   c.strokeStyle='#ffffff44';c.lineWidth=1;c.beginPath();
   c.moveTo(40+i*160,60);c.lineTo(40+i*160,1340);c.moveTo(40,60+i*160);c.lineTo(1320,60+i*160);c.stroke()
  }
  for(const {a,b,kind} of MAP_ROADS){
   c.strokeStyle='#f1e2bcaf';c.lineWidth=kind==='street'?.8:2;c.beginPath();
   c.moveTo(px(a.x),py(a.z));c.lineTo(px(b.x),py(b.z));c.stroke()
  }
  for(const {x,z} of Costa32.caves)txt('▲',px(x),py(z)+4,14,'#ffcd6e','center');
  for(const {x,z,name,id} of CITIES){
   const X=px(x),Y=py(z);
   c.fillStyle='#fff';c.fillRect(X-3,Y-3,6,6);
   if(id<26&&![3,7,12,22].includes(id))continue;
   c.font='bold 17px sans-serif';c.textAlign='center';c.strokeStyle='#101e27';c.lineWidth=4;c.strokeText(name,X,Y-10);txt(name,X,Y-10,17,'#fff','center')
  }
  txt('NORTE  ↑',1350,90,22,'#ffcf68');
  txt('REGIÕES',1350,190,17,'#afbecc');
  [['Neve','#d8e5f0'],['Vulcânica','#733d31'],['Deserto','#d0ab6e'],['Floresta','#285839'],['Campo','#6c804d'],['Água','#1f404f']].forEach(([name,color],i)=>{
   c.fillStyle=color;c.fillRect(1350,218+i*45,24,24);txt(name,1390,237+i*45)
  });
  txt('●   Localidade',1350,560);txt('▲   Nova caverna',1350,604,18,'#ffcd6e');
  txt('Cada quadrado',1350,720);txt('mede 4 × 4 km',1350,746);
  txt('TEMPESTADE',1350,900,17,'#afbecc');
  ['1   •   30 min','2   •   24 min','3   •   18 min','4   •   12 min','5   •   6 min'].forEach((s,i)=>txt(s,1350,950+i*44,21));
  txt('Total de 90 min',1350,1198,21,'#ffcf68');
  txt('após o pouso',1350,1226);
  const map=cv.toDataURL().split(',')[1];
  return {map,at,e,vehicles:game.vehicles.length};
 },before);
 fs.writeFileSync('/tmp/Costa-Boreal.png',Buffer.from(result.map,'base64'));delete result.map;
 console.log(result);assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
