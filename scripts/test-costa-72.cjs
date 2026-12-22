/* Boot the complete release package and render real training, not an illustration. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror', e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',msg=>{if(msg.type()==='error'&&/Shader Error|VALIDATE_STATUS|ReferenceError/.test(msg.text())){errors.push(msg.text().slice(0,300));console.error(msg.text().slice(0,400));}});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  const selection=await page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('.characterChoice')];
    const before=battlePreferences().characterId;
    for(const b of buttons){
     b.click();
     if(battlePreferences().characterId!==b.dataset.characterId)throw Error('Escolha '+b.dataset.characterId);
    }
    document.querySelector('.kiqMain').click();
    document.querySelector('[data-variant="soldier-kiqf"]').click();
    return [buttons.length,before,battlePreferences().characterId];
  });
  assert.deepEqual(selection,[5,'soldier-kiqm','soldier-kiqf']);
  await page.reload({waitUntil:'domcontentloaded',timeout:150000});
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  assert.equal(await page.evaluate(()=>battlePreferences().characterId),'soldier-kiqf');
  await page.screenshot({path:'principal-lobby.jpg',quality:89,timeout:150000});
  const state=await page.evaluate(async()=>{
   await window.startMatchResponsive({training:true,mapId:'costa',characterId:'soldier-kiqf'},()=>{});
   for(const name of ["litoral","viga"])await BattleVehicles.previewVehicle(name,"original");
   const hero=game.player;
   document.getElementById('menu').classList.add('hidden');
   const w=game.world;
   if(game.trainingCars?.length!==14||Math.hypot(hero.pos.x,hero.pos.z)>1||game.rangeAmmo.length!==34)throw Error('Treino '+[game.trainingCars?.length,hero.pos.x,hero.pos.z,game.rangeAmmo.length]);
   const failed=[],stuck=[];let stairs=0;
   for(const h of w.houses)for(let j=1;j<h.storeys;j++){
    const f=h.f,b=h.y+3.2*(j-1);
    const probe={phase:'playing',pos:new THREE.Vector3(h.x+h.width/2-1,b,h.z+3.12*f),height:2,radius:.5,vy:0};
    resolveMovement3D(probe,0,-6.2*f,w.colliders);
    const top=probe.pos.y;
    resolveMovement3D(probe,0,6.2*f,w.colliders);
    if(top<b+3.1||Math.abs(probe.pos.y-b)>.11)failed.push([h.kind,h.classic,j,top-b,probe.pos.y-b,(probe.pos.z-h.z)*f]);stairs++;
   }
   for(const v of game.trainingCars)for(let z=-23;z<=-9;z+=.25){
    if(!BattleVehicles.footprint(v,v.group.position.x,z,0,13.045,w.colliders)){stuck.push([v.id,z]);break;}
   }
   const garages=w.urban.buildings.filter(b=>b.door?.garage);
   for(const h of garages){
    const d=h.door;d.set(true);w.urban.animate(1);
    if(!BattleVehicles.footprint(game.trainingCars[0],d.x,d.z,0,h.y+.05,w.colliders))stuck.push([h.kind,d.x,d.z]);
    d.set(false);w.urban.animate(1);
   }
   const diagnostics={stairs,failed:failed.length,example:failed.slice(0,2),stuck:stuck.length,carsBlocked:stuck.slice(0,3),garages:garages.length,lights:w.lighting.count};
   for(const pk of [...game.rangeWeapons,...game.rangeAmmo]){
    pk.update(.02,0,new THREE.Vector3(pk.x,pk.baseY,pk.z));
    pk.group.updateWorldMatrix(true,true);if(Math.abs(new THREE.Box3().setFromObject(pk.spin,true).min.y-pk.baseY)>.02)throw Error('Bancada '+pk.item.name);
   }
   const stash=hero.slots;
   hero.slots=[makeWeapon('akm',RARITIES[0]),makeWeapon('sks',RARITIES[0]),null,null,null,null,null,null,null];
   if(!hero.pickupItem(makeAmmo('m762',25))||!hero.pickupItem(makeAmmo('kar98',12))||reserveAmmo(hero,hero.slots[0])!==37||hero.slots[3])throw Error('Reserva compartilhada');
   if(!hero.pickupItem(makeAttachment('optic'),1)||!(hero.slots[1].attachments&1))throw Error('Instalação no slot');
   for(const it of [...hero.slots.filter(Boolean),makeAttachment('suppressor'),...HEAL_TYPES.map(h=>makeHeal(h.id))]){
    if(!BattleInventoryArt.renderItem(it).includes('data:image/png'))throw Error('Miniatura');
   }
   hero.slots[3]=makeAttachment('suppressor');hero.slots[4]=makeHeal('medkit');hero.slots[5]=makeHeal('mini');
   toggleInventory(false);drawMinimap();
   if(!document.querySelector('#inventory .lootModel'))throw Error('Inventário sem imagem');
   toggleInventory(false);toggleBigMap(false);toggleBigMap(false);
   hero.slots=stash;hero.refreshHeld();
   const cargo=game.world.urban.containers;
   let climbs=0;
   for(const {x,y,z} of cargo){
     const from=new THREE.Vector3(x-1.96,0,z);
     from.y=groundAt(from.x,z,y);
     const path=planLedge({pos:from,char:hero.char},Math.PI/2,game.worldColliders,groundAt);
     if(path?.kind==='climb'&&Math.abs(path.sample(1).y-y-2.7)<.05)climbs++;
   }
   console.log('Escaladas',climbs,cargo.length);
   if(!climbs)throw Error('Sem acesso ao teto dos contêineres');
   const car=game.vehicles.find(v=>v.wheels?.length>=4);
   if(!car||!BattleVehicles.fitTerrain(car,[8,8.35,8,8,8],8)?.roll)throw Error('Suspensão');
   const report=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(10,4, .01,10);
   const renderer=new THREE.WebGLRenderer({antialias:true});
   renderer.setSize(1024,256);renderer.outputEncoding=THREE.sRGBEncoding;
   scene.background=new THREE.Color(0x4f5a65);camera.position.set(0,1.45,4.95);camera.lookAt(0,1.45,0);
   const light=new THREE.DirectionalLight(0xffeeee,1.3);light.position.set(2,4,3);
   scene.add(light,new THREE.HemisphereLight(0xffffff,0xaaaaff,.9));
   let worst=0;
   for(const id of Object.keys(OperatorKit.roster)){
    const hands=FortzoneModels.viewHands(new THREE.Group(),new THREE.Group(),null,OperatorKit.defaults(id),id);
    hands.animate({guard:true,dt:.05});
    if(!hands.actor)throw Error('Mãos '+id);
    const c=buildImportedCharacter(id),pos=b=>b.getWorldPosition(new THREE.Vector3());
    c.animate({cross:true,lobbyPose:true,dt:0});
    const left=pos(c.rig.L.hand),right=pos(c.rig.R.hand);
    if(!(left.x<right.x&&left.y>right.y+.06))throw Error('Cruzamento '+id+' '+JSON.stringify([left,right]));
    const waist=c.group.getObjectByName('Operator_Waist');
    c.animate({lean:1,dt:0});const a=pos(c.rig.spine),q=waist.quaternion.clone();
    c.animate({lean:-1,dt:0});
    if(a.distanceTo(pos(c.rig.spine))<.08||q.angleTo(waist.quaternion)<.2)throw Error('Cintura '+id);
    c.animate({heldKind:'heal',cast:{item:makeHeal('bandagem'),left:1,total:2},dt:.02});
    if(c.rig.L.wrap?.geometry.drawRange.count!==864)throw Error('Faixa '+id);
    const band=makeHeal('bandagem'),first=FortzoneModels.viewHands(new THREE.Group(),buildHealMesh(band,true),band,OperatorKit.defaults(id),id);
    for(let n=0;n<=120;n++){
     const cast={item:band,total:2.5,left:2.5*(1-n/120)};
     c.animate({heldKind:'heal',cast,dt:1/48});first.animate({cast,dt:1/48});
     for(const actor of [c,first.actor]){
      const left=actor.rig.L,hand=pos(actor.rig.R.hand);
      const line=new THREE.Line3(pos(left.fore),pos(left.hand));
      const distance=line.closestPointToPoint(hand,true,new THREE.Vector3()).distanceTo(hand);
      if(!(distance>.10))throw Error('Distância da faixa '+[id,n,distance]);
     }
    }
    for(const options of [{phase:'glider',grounded:false},{phase:'freefall',grounded:false},{moving:true},{running:true,moving:true},{crouch:true},{prone:true,moving:true},{grounded:false,ledge:{kind:'climb',weight:1,y:1.35,z:.55}}]){
     c.animate({...options,dt:0});
     if(c.bones.some(b=>!Number.isFinite(pos(b).length())))throw Error('Pose '+id);
    }
    for(const height of [.65,.95,1.35,1.85])for(const lip of [.52,.85,1.12])for(const t of [.12,.18,.24]){
     const y=height-(height+.13)*THREE.MathUtils.smoothstep(t,.06,.47);
     c.animate({grounded:false,ledge:{kind:'climb',weight:1,y,z:lip},dt:0});
     for(const [key,sign] of [['L',1],['R',-1]]){
      const d=pos(c.rig[key].hand).distanceTo(new THREE.Vector3(sign*.222,y+.043,lip-.065));
      worst=Math.max(d,worst);
     }
    }
    c.animate({cross:true,lobbyPose:true,dt:0});c.group.rotation.y=.10;c.group.position.x=(report.length-1.5)*.81;scene.add(c.group);
    report.push([id,c.bones.length,c.surfaces.body.geometry.attributes.position.count]);
   }
   renderer.render(scene,camera);
   const preview=renderer.domElement.toDataURL('image/jpeg',.86);for(const c of scene.children)if(!c.isLight)c.visible=false;
   if(!hero.char.kiq)throw Error('Personagem incorreto no treino');
   camera.fov=28;camera.aspect=1.1;camera.position.y=1.075;camera.lookAt(0,1.075,0);camera.updateProjectionMatrix();
   renderer.setSize(1056,960);
   scene.background=new THREE.Color(0x26333e);
   scene.fog=new THREE.Fog(0x26333e,5.5,10);
   const plane=new THREE.Mesh(new THREE.PlaneGeometry(22,22),new THREE.MeshStandardMaterial({color:0x394958,roughness:.92}));
   plane.rotation.x=-Math.PI/2;plane.position.y=-.01;scene.add(plane);
   const grid=new THREE.GridHelper(20,40,0x506270,0x506270);grid.position.y=-.005;scene.add(grid);
   const rim=new THREE.DirectionalLight(0xc2e0ff,1.8);rim.position.set(-2,1,-3);scene.add(rim);
   const contact=document.createElement('canvas');contact.width=contact.height=128;
   const ctx=contact.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
   grad.addColorStop(0,'rgba(0,0,0,.72)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
   const shadow=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(contact),transparent:true,depthWrite:false});
   function shadowFor(c){
    const s=new THREE.Mesh(new THREE.PlaneGeometry(1.12,.76),shadow);s.rotation.x=-Math.PI/2;
    c.group.add(s);return s;
   }
   const cast=[];
   for(const id of Object.keys(OperatorKit.variants)){
     const c=buildImportedCharacter(id);
     c.animate({lobbyPose:true,dt:.03});c.testShadow=shadowFor(c);c.group.position.x=cast.length?.49:-.49;scene.add(c.group);cast.push(c);
   }
   renderer.render(scene,camera);
   const pair=renderer.domElement.toDataURL('image/jpeg',.92);
   let worstGrip=0,weaponChecks=0;
   const vector=b=>b.getWorldPosition(new THREE.Vector3());
   for(const [i,c] of cast.entries()){
    const id=c.characterId;
    for(let n=0;n<5;n++){c.setCosmetics({...OperatorKit.defaults(id),...OperatorKit.outfit(id,n)});c.animate({dt:1/60});}
    c.setCosmetics(OperatorKit.defaults(id));
    for(const {id:type} of WEAPON_TYPES){
     const item=makeWeapon(type,RARITIES[0]),prop=buildGunMesh(item);
     c.gunMount.add(prop);
     for(const p of [{},{aim:true},{aim:true,recoil:.95},{reload:.72},{crouch:true},{prone:true}]){
      c.animate({weapon:true,dt:.05,...p});
      const grip=prop.getObjectByName('FZ_grip');
      if(grip){
       const palm=vector(c.rig.R.hand).lerp(vector(c.fingerBones.R[2][0].bone),.62);
       worstGrip=Math.max(worstGrip,palm.distanceTo(vector(grip)));
      }
      if(c.bones.some(b=>!Number.isFinite(vector(b).y)))throw Error(type+' pose');
     }
     if(['akm','m24','vector','revolver'].includes(type)){
      const group=new THREE.Group(),fp=buildGunMesh(item);group.add(fp);
      const h=FortzoneModels.viewHands(group,fp,item,OperatorKit.defaults(id),id);
      for(const opt of [{},{pose:{ads:1}},{reload:.55},{moving:true,running:true},{crouch:true},{pickup:.95}]){
       h.animate({dt:1/60,kiq:true,weapon:true,...opt});
       if(!h.contacts||![h.contacts.L,h.contacts.R].every(s=>Number.isFinite(s.wrist.length())))throw Error('FPP '+type);
      }
     }
     c.gunMount.remove(prop);weaponChecks++;
    }
   }
   if(!Number.isFinite(worstGrip)||worstGrip>.025||weaponChecks!==88)throw Error('Empunhadura '+[weaponChecks,worstGrip]);
   const samples=[];
   renderer.setSize(1440,860);camera.aspect=1440/860;camera.updateProjectionMatrix();
   for(const [j,opt] of [{moving:true},{moving:true,running:true},{crouch:true,weapon:true,aim:true},{grounded:false,vy:3},{emote:'dance'},{prone:true,moving:true}].entries()){
    for(const [k,c] of cast.entries()){
     c.group.position.x=k?.91:-.91;
     c.group.rotation.y=(k?-1:1)*(j===5?.56:j===4?.27:j===2?.49:k?.69:1.07);
     c.testShadow.visible=j!==3;c.testShadow.scale.y=j===5?2.6:1;
     c.gunMount.clear();
     if(opt.weapon)c.gunMount.add(buildGunMesh(makeWeapon(k?'m24':'akm',RARITIES[0])));
     for(let i=0;i< (j===3?12:32);i++)c.animate({dt:1/30,preview:true,...opt});
    }
    camera.position.y=j===5?2.3:1.34;camera.lookAt(0,j===5?.4:j===2?.78:1.06,0);
    renderer.render(scene,camera);samples.push(renderer.domElement.toDataURL('image/jpeg',.9));
   }
   renderer.dispose();
   return {samples,weaponChecks,worstGrip,pair,preview,diagnostics,worst,report,climbs,map:game.mapId,guns:game.rangeWeapons.length,targets:game.rangeTargets.length,cars:game.trainingCars?.length,bots:game.bots.map(b=>b.characterId)};
  });
  state.samples.forEach((v,i)=>fs.writeFileSync('principal-'+['passo','corrida','mira','salto','danca','rastejo'][i]+'.jpg',Buffer.from(v.split(',')[1],'base64')));delete state.samples;
  fs.writeFileSync('principal.jpg',Buffer.from(state.pair.split(',')[1],'base64'));delete state.pair;
  fs.writeFileSync('lobby.jpg',Buffer.from(state.preview.split(',')[1],'base64'));delete state.preview;
  console.log('::notice::'+JSON.stringify(state));
  assert.equal(state.diagnostics.failed,0);assert.equal(state.diagnostics.stuck,0);assert(state.worst<.02);assert.equal(state.map,'costa');assert.equal(state.guns,44);assert.equal(state.targets,3);
  assert(state.cars>0);assert.equal(state.report.length,4);assert(state.report.every(r=>r[1]===95));
  assert(state.bots.every(id=>state.report.some(r=>r[0]===id)));
  await page.evaluate(()=>{
   const p=game.player;
   if(!p.onGround||p.phase!=='playing')throw Error('Treino sem apoio');
   p.firstPerson=true;updateFirstPersonView(.016);
   if(!game.fpView?.group.visible||game.fpView.hands.actor.characterId!==p.characterId)throw Error('FPP');
   p.firstPerson=false;updateFirstPersonView(.016);
   if(game.fpView.group.visible)throw Error('TPP');
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN'}));
   const wheel=document.querySelector('#quickWheel');
   if(wheel.hidden||wheel.querySelectorAll('span').length!==7)throw Error('Menu de gestos');
   window.dispatchEvent(new MouseEvent('mousemove',{movementY:-70}));
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyN'}));
   if(!wheel.hidden||p.currentGesture!=='dance')throw Error('Seleção da dança');
   p.emoteUntil=0;
  });
  await page.screenshot({path:'treino.jpg',quality:84,timeout:150000});
  await page.evaluate(()=>{
   const p=game.player;
   p.slots=[makeWeapon('akm',RARITIES[0]),makeWeapon('sks',RARITIES[0]),makeHeal('medkit'),makeHeal('mini'),makeHeal('bandagem'),makeHeal('escudo'),makeAmmo('akm',72),makeAmmo('scar'),makeAttachment('optic'),makeAttachment('suppressor')];
   p.slots[0].attachments=1;
   toggleInventory(false);
  });
  await page.screenshot({path:'inventario.jpg',quality:84,timeout:150000});
  await page.evaluate(()=>{matchPreparing=true;});
  await page.reload({waitUntil:"domcontentloaded",timeout:150000});
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:150000});
  const solo=await page.evaluate(async()=>{
   await window.startMatchResponsive({mapId:'classic',characterId:'soldier-caio',ranked:true},()=>{});
   return [game.mapId,game.bots.length,game.training];
  });
  assert.deepEqual(solo,['costa',75,false]);assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error('::error::'+String(e.stack).replaceAll('\n',' | '));process.exitCode=1;});
