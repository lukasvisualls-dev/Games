/* Inspect the generated world and exercise the production gameplay cameras in Chromium. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package');
const progress=require('./fortzone-progress-fixture.cjs')();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(progress.serve(u,req,res))return;
 if(u==='/favicon.ico'){res.writeHead(204);return res.end();}
 const file=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await progress.verify(browser,'http://127.0.0.1:'+server.address().port);
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname);});
  page.on('pageerror', e=>{console.error(e.stack);errors.push(e.message)});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))errors.push(msg.text());});
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,380));});
  await page.locator('[data-lobby-tab=characters]').first().evaluate(b=>b.click());
  await page.locator('#fzEditor summary').evaluate(b=>b.click());
  await page.waitForSelector('[data-trait=cheeks]',{state:'attached'});
  await page.evaluate(()=>{
   const e=document.querySelector('[data-trait=cheeks]');e.value=64;
   e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(360);
  await page.screenshot({timeout:180000,path:'coast-editor.png'});
  await page.locator('#fzEditor [data-save-shape]').evaluate(b=>b.click());
  assert.equal(await page.evaluate(()=>fortzoneProfile(battlePreferences().appearance).cheeks),64);
  const begin=Date.now();
  await page.locator('[data-map-id=costa]').evaluate(b=>b.click());
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('br3d_setup')||'{}').mapId==='costa',null,{timeout:90000});
  const loadMs=Date.now()-begin;
  await page.evaluate(async()=>{
   const camera=document.getElementById('lobbyCamera'),sense=document.getElementById('lobbySensitivity');
   camera.value='third';camera.dispatchEvent(new Event('change'));
   sense.value='113';sense.dispatchEvent(new Event('input'));
   await JarvisGameProgress.flush();
  });
  const saved=JSON.parse(progress.read().entries.br3d_setup);
  assert.equal(saved.mapId,'costa');
  assert.equal(await page.evaluate(value=>fortzoneProfile(value).cheeks,saved.appearance),64);
  console.log('PASS: wardrobe appearance and Costa Boreal written to disk under the Desktop schema');
  const results=await page.evaluate(()=>{
   const startBuild=performance.now();
   const check=(v,label)=>{if(!v)throw Error(label);};
   startMatch({mapId:'costa',characterId:'soldier-female'});
   const buildMs=Math.round(performance.now()-startBuild);
   const w=game.world,d=w.doors[0],h=w.houses[0],p=game.player;
   check(fortzoneProfile(p.cosmetics.appearance).cheeks===64,'perfil escolhido no lobby');
   check(game.mapId==='costa'&&WORLD_SIZE===8000&&CITIES.length===26&&game.bots.length===75,'escala');
   const land=game.scene.children.filter(o=>o.name==='Costa · relevo');
   const sea=game.scene.children.filter(o=>o.name==='Costa · oceano');
   const tris=meshes=>meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
   check(land.length===64&&tris(land)===320000,'todos os setores terrestres');
   check(sea.length>1&&tris(sea)>30000&&tris(sea)<300000,'recorte do oceano');
   check([...land,...sea].every(m=>m.frustumCulled&&m.geometry.boundingSphere.radius<800),'limites dos setores');
   for(const mesh of game.scene.children.filter(m=>m.name==='Costa · arquitetura')){
    if(mesh.material.vertexColors)check(!!mesh.geometry.attributes.color,'cores por vértice na arquitetura');
   }
   check(w.colliders.some(c=>c.rail),'proteção da ponte');
   check(w.details.bridges>0&&w.houses.length===1000&&w.doors.length>=2100&&w.details.trees>=62000,'localidades');
   check(game.vehicles.length>0&&game.pickups.length>w.houses.length*2,'equipamentos');
   let peakGrade=0;
   for(const r of w.roads){
    let last=arenaRoadHeight(r.a.x,r.a.z);
    for(let dist=5;dist<r.len;dist+=5){
     const next=arenaRoadHeight(r.a.x+r.dx*dist/r.len,r.a.z+r.dz*dist/r.len);
     peakGrade=Math.max(peakGrade,Math.abs(next-last)/5);last=next;
    }
   }
   check(peakGrade<.4,'acessos rodoviários e cabeceiras das pontes');
   for(const [i,house] of w.houses.entries()){
    const portal=house.classic?w.doors[i]:house.door,f=house.f;
    const probe={phase:'playing',pos:new THREE.Vector3(portal.x,house.y,portal.z+1.35*f),height:2,radius:.5,vy:0};
    const walk=dz=>resolveMovement3D(probe,0,dz,game.worldColliders);
    walk(-2.3*f);check((probe.pos.z-portal.z)*f>0,'porta fechada '+i);
    portal.set(true);walk((house.z-2.64*f)-probe.pos.z);
    check((probe.pos.z-house.z)*f<-2.5,'entrada e cômodo de fundos '+i+JSON.stringify([probe.pos,house]));
    portal.set(false);
    for(let j=1;j<house.storeys;j++){
     probe.pos.set(house.x+house.width/2-1,house.y+(j-1)*3.2,house.z+3.12*f);
     walk(-6.2*f);check(probe.pos.y>house.y+3.2*j-.1,'subida contínua '+i);
    }
   }
   for(const m of game.scene.children.filter(o=>o.name==='Costa · bosque'||o.name==='Costa · pinheiral')){
    check(m.material.depthWrite&&!m.material.transparent&&m.material.alphaTest>0&&m.material.opacity===1,'copa e tronco sólidos');
   }
   check(w.urban.containers.length===300&&w.wild.mines.filter(m=>m.kind==='mine').length===15,'carga e minas');
   check(game.fuelStations.length===26,'postos preservados');
   console.log('PASS: physical traversal • 1000 houses and stairs');
   const imported=WEAPON_TYPES.filter(w=>w.assetId);
   check(imported.length===44&&imported.every(w=>game.pickups.some(pk=>pk.item.typeId===w.id)),'arsenal');
   for(const id of ['optic','magazine','grip','bandagem','medkit','escudo'])check(game.pickups.some(pk=>pk.item.id===id),'equipamento garantido · '+id);
   check(w.stepSound({x:h.x,y:h.y,z:h.z})==='stepWood'&&w.stepSound({x:0,y:-1,z:0})==='stepWater','áudio por superfície');
   p.pos.set(d.x,d.y,d.z+1.38);p.phase='playing';p.alive=true;p.onGround=true;
   const closed=()=>nearbyColliders(game.worldColliders,d.x,d.z).some(c=>!c.removed&&!c.supportOnly&&c.minX<d.x&&c.maxX>d.x&&c.bottom<d.y+.3&&c.top>d.y+1.4&&c.minZ<=d.z&&c.maxZ>=d.z);
   check(closed(),'colisão da porta fechada');
   input.interactQueued=true;updateInteraction();check(d.open&&!closed(),'abrir porta');
   p.pos.z=d.z;input.interactQueued=true;updateInteraction();check(d.open,'porta com ocupante');
   p.pos.z=d.z-1.32;input.interactQueued=true;updateInteraction();check(!d.open&&closed(),'fechar por dentro');
   let y=h.y;
   for(let step=0;step<16;step++){
    y=groundAt(h.x+4.95,h.z+2.64-step*.32,y);
    check(Math.abs(y-h.y-(step+1)*.2)<.02,'degrau '+step+' '+y);
   }
   check(Math.abs(groundAt(h.x+4.95,h.z-3,y)-y)<.02,'piso superior');
   const loot=game.pickups.find(pk=>Math.hypot(pk.x-h.x-.24,pk.z-h.z-2.28)<.05);
   check(loot,'loot dentro da casa');
   loot.update(0,0,{x:loot.x,y:loot.baseY,z:loot.z});
   check(loot.group?.parent===game.scene&&loot.rarityRing.visible,'loot visível de perto');
   loot.update(0,0,{x:loot.x+41,y:loot.baseY,z:loot.z});
   check(!loot.group.parent&&game.pickups.includes(loot),'loot distante tem estado sem renderização');
   p.pos.set(loot.x,h.y,loot.z);input.pickupQueued=true;updateInteraction();
   check(!game.pickups.includes(loot)||loot.removed||loot.dead,'coletar dentro da casa');
   d.set(true);
   const car=game.vehicles[0],dock=game.fuelStations[0];
   check(new Set(game.vehicles.map(v=>v.id)).size>=16,'classes variadas');
   check(game.vehicles.filter(v=>v.site==='floresta').length===18&&game.vehicles.filter(v=>v.glider).length===2,'clareiras e pistas');
   check(game.fuelStations.every(s=>s.art&&s.store&&s.nozzles.length===2),'lojas e mangueiras');
   check(game.bus.group.children.filter(n=>n.name.startsWith('propeller')).length===4,'quadrimotor');
   for(const o of [game.bus.group,...game.vehicles.map(v=>v.group),...game.fuelStations.map(s=>s.art)])o.traverse(n=>{
    if(n.geometry)for(const a of Object.values(n.geometry.attributes))check(a.array.every(Number.isFinite),'vértices '+n.name);
   });
   const original=BattleVehicles.state();
   check(BattleVehicles.receiveState(original),'pacote de estado');
   const invalid=original.map(a=>a.slice());invalid[0][9]=33;
   check(!BattleVehicles.receiveState(invalid),'bandeiras inválidas');
   p.pos.copy(car.group.position);p.pos.x+=1.5;p.vehicleExitUntil=0;
   check(BattleVehicles.prompt(p).includes('Dirigir')&&BattleVehicles.command(p,'ride')&&p.vehicleSeat>0,'passageiro primeiro');
   check(!BattleVehicles.command(p,'seat5')&&BattleVehicles.command(p,'seat1')&&BattleVehicles.command(p,'seat4')&&BattleVehicles.command(p,'seat1'),'controle de lugares');
   check(BattleVehicles.command(p,'lights')&&car.lamps&&BattleVehicles.command(p,'horn'),'luzes e buzina');
   car.fuel=85;car.group.position.set(dock.x,dock.y+.11,dock.z);
   check(BattleVehicles.command(p,'fill'),'iniciar abastecimento');
   BattleVehicles.drive(p,.1);
   check(car.filling&&car.fuel>85&&car.fuel<100,'fluxo gradual');
   for(let i=0;i<9;i++)BattleVehicles.drive(p,.1);
   check(!car.filling&&car.fuel===100&&car.fullUntil>0,'enchimento e sinal sonoro');
   car.fuel=65;BattleVehicles.command(p,'fill');input.keys.KeyW=true;input.keys.ShiftLeft=true;
   BattleVehicles.drive(p,.016);
   check(car.boost&&!car.filling,'arrancar interrompe a bomba');
   input.keys.KeyW=input.keys.ShiftLeft=false;
   const tyre=car.wheels[0].node.getWorldPosition(new THREE.Vector3());
   BattleVehicles.hit(car,8,...tyre.toArray());
   check(car.tyres===1&&car.harvest.hp===original[0][11]-8,'dano ao pneu');
   BattleVehicles.leave(p,true);check(BattleVehicles.receiveState(original),'restaurar veículos');
   p.vehicleExitUntil=0;
   p.pos.copy(car.group.position);p.pos.x+=1.45;
   BattleVehicles.interact(p);check(BattleVehicles.current(p)===car,'entrar no veículo');
   const start=car.group.position.clone();input.keys.KeyW=true;
   for(let i=0;i<28;i++)BattleVehicles.drive(p,1/60);
   input.keys.KeyW=false;check(car.group.position.distanceTo(start)>.01&&car.fuel<100,'dirigir e gastar combustível');
   car.speed=0;BattleVehicles.interact(p);check(!BattleVehicles.current(p),'desembarcar');
   for(const glider of game.vehicles.filter(v=>v.glider)){
    p.vehicleExitUntil=0;p.pos.copy(glider.group.position);p.pos.x+=1;
    check(BattleVehicles.command(p,'drive'),'entrar no planador');
    const origin=glider.group.position.clone();
    input.keys.KeyW=input.keys.ShiftLeft=input.keys.ArrowUp=true;
    for(let i=0;i<200;i++)BattleVehicles.drive(p,1/60);
    check(glider.airborne&&glider.group.position.y>origin.y+3,'decolagem na clareira');
    check(!BattleVehicles.leave(p)&&!BattleVehicles.command(p,'seat2'),'não abandonar direção no ar');
    input.keys.KeyW=input.keys.ShiftLeft=input.keys.ArrowUp=false;
    BattleVehicles.leave(p,true);
   }
   check(BattleVehicles.receiveState(original),'repor pontos originais');
   const vessels=game.vehicles.filter(v=>v.watercraft);
   check(vessels.length===12&&game.vehicles.length===84,'frota náutica e terrestre');
   check(new Set(w.houses.map(h=>h.porch)).size===3,'variações na entrada das casas');
   for(const v of vessels){
    const start=v.group.position.clone();
    check(BattleVehicles.groundFit(v,start.x,start.z,v.yaw,0),'profundidade no fundeio');
    check(!BattleVehicles.groundFit(v,h.x,h.z,v.yaw,0),'lancha em terra');
    p.vehicleExitUntil=0;p.pos.set(start.x+3.6,-1.12,start.z);
    check(BattleVehicles.interact(p)&&BattleVehicles.current(p)===v,'embarque');
    input.keys.KeyW=true;
    for(let i=0;i<110;i++)BattleVehicles.drive(p,1/60);
    input.keys.KeyW=false;
    check(start.distanceTo(v.group.position)>10&&v.fuel<100&&v.prop.rotation.z!==0,'motor e combustível');
    check(!BattleVehicles.leave(p),'impedir saída em velocidade');
    input.keys.Space=true;
    for(let i=0;i<145;i++)BattleVehicles.drive(p,1/60);
    input.keys.Space=false;
    check(BattleVehicles.leave(p)&&!BattleVehicles.current(p)&&p.pos.y<-.87,'retorno à água');
    check(!circleRectOverlapXZ(p.pos.x,p.pos.z,p.radius,v.collider),'saída livre do casco');
   }
   p.pos.set(-3800,-1.12,-3800);p.vy=0;p.onGround=true;
   p.update(1/60);check(p.char.animationState==='swim'&&Math.abs(p.pos.y+1.12)<.001,'flutuação e animação');
   p.pos.set(h.x,h.y,h.z+3);
   const scoped=makeWeapon('sniper',RARITIES[0]);scoped.attachments=attachmentBit('x15');
   p.slots[0]=scoped;p.activeSlot=0;scopeItem=scoped;scopeHeld=true;scopeZoom=8;
   for(const zoom of [10,12,15]){canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-1}));check(scopeZoom===zoom,'mira '+zoom);}
   releaseSniper();
   const ak=makeWeapon('akm',RARITIES[0]);ak.attachments=attachmentBit('optic');p.slots[0]=ak;
   scopeItem=ak;scopeHeld=true;scopeZoom=4;
   for(let j=0;j<8;j++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-1}));
   check(scopeZoom===4&&sniperAiming(),'AKM permanece na 4×');
   releaseSniper();p.slots[0]=scoped;
   const stats={};
   const take=(id,eye,target)=>{
    const cam=new THREE.PerspectiveCamera(63,1.6,.05,4000);cam.position.set(...eye);cam.lookAt(...target);
    w.update(cam.position,32,false,cam);
    for(const pickup of game.pickups)pickup.update(.016,32,cam.position);
    renderer.setSize(1000,625,false);renderer.render(game.scene,cam);
    stats[id]={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    check(stats[id].calls>0&&stats[id].triangles>1000,'geometria renderizada');
    return renderer.domElement.toDataURL('image/png').split(',')[1];
   };
   const frames={};
   BattleVehicles.animate(4,new THREE.Vector3(dock.x,dock.y,dock.z));
   frames.station=take('station',[dock.x+6,dock.y+3,dock.z+13*dock.f],[dock.x,dock.y+1.9,dock.z]);
   frames.pump=take('pump',[dock.x+5.3,dock.y+1.64,dock.z+2.6*dock.f],[dock.x+4,dock.y+1.32,dock.z]);
   car.group.visible=true;
   const hood=car.group.position;
   frames.sedan=take('sedan',[hood.x+4,hood.y+2.1,hood.z+4],[hood.x,hood.y+.78,hood.z]);
   for(const id of ['trilha','cross','duna','asa','expresso','anfibio']){
    const v=game.vehicles.find(item=>item.id===id);
    v.group.visible=true;const at=v.group.position;
    const eye=v.group.localToWorld(new THREE.Vector3(v.length*.77,v.height*1.31,v.length*.96));
    frames[id]=take(id,eye.toArray(),[at.x,at.y+v.height*.46,at.z]);
   }
   const air=game.bus.group,oldAir=air.position.clone(),oldRot=air.rotation.clone();
   air.position.set(100,310,120);air.rotation.set(0,0,0);
   frames.aircraft=take('aircraft',[119,319,146],[100,311,120]);
   air.position.copy(oldAir);air.rotation.copy(oldRot);
   const mine=w.wild.mines[0],cargo=w.urban.containers[0],apt=w.urban.buildings.find(b=>b.kind==='apartments'&&b.storeys===4);
   const {x:X,z:Z,half:L}=mine;
   frames.mine=take('mine',[X+1,arenaMeshHeight(X,Z+L+10)+2,Z+L+10],[X,arenaMeshHeight(X,Z+L)+2,Z+L]);
   frames.tunnel=take('tunnel',[X,arenaMeshHeight(X,Z+6)+1.75,Z+6],[X,arenaMeshHeight(X,Z-4)+1.63,Z-4]);
   cargo.leaves.forEach(leaf=>leaf.set(true));
   for(let i=0;i<6;i++)w.update(cargo,27+i*.06);
   frames.cargo=take('cargo',[cargo.x+1.8,cargo.y+2,cargo.z+8*cargo.f],[cargo.x,cargo.y+1,cargo.z]);
   frames.tower=take('tower',[apt.x+8,apt.y+14,apt.z+apt.f*19],[apt.x,apt.y+6,apt.z]);
   frames.roof=take('roof',[apt.x-4,apt.y+15,apt.z+apt.f*5.62],[apt.x+4.5,apt.y+12.8,apt.z]);
   const rock=w.wild.coast[0];
   frames.rocks=take('rocks',[rock.x+5,3,rock.z+6],[rock.x,.5,rock.z]);
   const grove=w.wild.boulders.find(b=>b.top-b.bottom>7&&w.wild.mines.every(m=>Math.abs(m.x-b.cx)>35||Math.abs(m.z-b.cz)>60));
   frames.grove=take('grove',[grove.cx,arenaMeshHeight(grove.cx,grove.cz+13)+3,grove.cz+13],[grove.cx,grove.top-1,grove.cz]);
   frames.street=take('street',[h.x+2,h.y+2,h.z+12],[h.x,h.y+2.92,h.z]);
   frames.room=take('room',[h.x+1,h.y+1.6,h.z+4.5],[h.x-3,h.y+1,h.z+.6]);
   const church=w.urban.buildings.find(b=>b.kind==='church');
   const ruin=w.urban.buildings.find(b=>b.kind==='ruin');
   frames.ruin=take('ruin',[ruin.x+5.47,ruin.y+9.5,ruin.z+ruin.f*12.27],[ruin.x,ruin.y+2.4,ruin.z+ruin.f*2]);
   frames.church=take('church',[church.x+2.75,church.y+5.9,church.z+church.f*13],[church.x,church.y+5.32,church.z+church.f*4]);
   const barn=w.urban.buildings.find(b=>b.kind==='barn');
   const barnGates=w.urban.doorsAt(barn.x,barn.door.z).filter(d=>Math.abs(d.x-barn.x)<1.1&&Math.abs(d.z-barn.door.z)<.05);
   check(barnGates.length===2,'portas do celeiro');
   barnGates.forEach(leaf=>leaf.set(true));
   for(let i=0;i<6;i++)w.update(barn,32+i*.06);
   check(barnGates.every(d=>d.angle===1),'rotação das folhas do celeiro');
   frames.barn=take('barn',[barn.x+13,barn.y+4,barn.z+barn.f*18],[barn.x,barn.y+2,barn.z]);
   frames.town=take('town',[CITIES[0].x,40,CITIES[0].z+78],[CITIES[0].x,9,CITIES[0].z]);
   const vessel=vessels[0],mooring=vessel.group.position;
   const visible=vessel.group.visible;
   vessel.group.visible=true;BattleVehicles.animateBoat(vessel,32,BattleEvents.weatherAt(32).rain);
   check(vessel.wake.material.uniforms.thrust.value===0,'lancha parada sem esteira de motor');
   frames.boat=take('boat',[mooring.x-5.1,2.3,mooring.z+1.9],[mooring.x,.4,mooring.z]);
   p.pos.set(mooring.x+3.6,-1.12,mooring.z);p.vehicleExitUntil=0;
   check(BattleVehicles.interact(p)&&BattleVehicles.current(p)===vessel,'reembarque');
   input.keys.KeyW=true;
   for(let step=0;step<102;step++)BattleVehicles.drive(p,1/60);
   input.keys.KeyW=false;
   BattleVehicles.animateBoat(vessel,32,BattleEvents.weatherAt(32).rain);
   check(vessel.speed>9&&vessel.wake.material.uniforms.thrust.value===vessel.speed/24,'esteira responde ao motor');
   frames.wake=take('wake',[mooring.x+7,6,mooring.z+4],[mooring.x+1,0,mooring.z+1]);
   check(BattleVehicles.leave(p,true),'saída de emergência');
   BattleVehicles.animateBoat(vessel,32,BattleEvents.weatherAt(32).rain);
   vessel.group.visible=visible;
   const veranda=w.houses.find(h=>h.porch==='varanda');
   frames.porch=take('porch',[veranda.x+5,veranda.y+1.73,veranda.z+16],[veranda.x,veranda.y+1.9,veranda.z+3]);
   frames.sea=take('sea',[-900,94,1730],[-960,0,2420]);
   renderer.setSize(innerWidth,innerHeight,false);
   document.getElementById('menu').classList.add('hidden');
   p.pos.set(h.x,7,h.z+14);p.onGround=true;p.vy=0;p.phase='playing';p.alive=true;
   p.selectUnarmed();p.firstPerson=true;game.camYaw=Math.PI;game.camPitch=.034;
   input.keys.Mouse2=true;p.fistGuard=true;
   return {frames,stats:{buildMs,peakGrade,seaTris:tris(sea),draw:stats,...w.details,boats:vessels.length,houses:w.houses.length,roads:w.roads.length,vehicles:game.vehicles.length,pickups:game.pickups.length}};
  });
  for(const [id,data] of Object.entries(results.frames))fs.writeFileSync('coast-'+id+'.png',Buffer.from(data,'base64'));
  console.log('Costa Boreal',results.stats,'map selection ms',loadMs);
  await page.waitForFunction(()=>game.fpView?.group.visible===true,null,{timeout:60000});
  await page.screenshot({timeout:180000,path:'coast-fpp.png'});
  await page.evaluate(()=>{input.keys.Mouse2=false;game.player.fistGuard=false;game.player.firstPerson=false;game.camPitch=-.12;});
  await page.waitForFunction(()=>!game.fpView.group.visible&&game.player.mesh.visible,null,{timeout:60000});
  await page.screenshot({timeout:180000,path:'coast-tpp.png'});
  // Report unfiltered elapsed times. Software WebGL on CI must not be
  // compared directly to a player's hardware or used as a release FPS target.
  const timings=await page.evaluate(async()=>{
   const now=()=>new Promise(r=>requestAnimationFrame(r));
   const samples=[];
   let last=await now();
   for(let n=0;n<12;n++){
    const t=await now();samples.push(t-last);last=t;
   }
   const sum=samples.reduce((x,y)=>x+y,0);
   samples.sort((a,b)=>a-b);
   return {size:[renderer.domElement.width,renderer.domElement.height],count:samples.length,
    meanFPS:Math.round(samples.length*10000/sum)/10,medianMs:Math.round(samples[6]),worstMs:Math.round(samples[11]),
    heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,
    resources:renderer.info.memory,triangles:renderer.info.render.triangles};
  });
  console.log('PASS Costa Boreal FPP and TPP (software renderer)',JSON.stringify(timings));
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();progress.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
