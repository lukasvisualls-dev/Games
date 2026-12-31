/* Integration smoke test: actual original models, WebGL, map, systems. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname,'..');
const group=process.env.FZ_TEST_GROUP||'all';
const output = path.resolve('fortzone-test-results');
fs.mkdirSync(output,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.wav':'audio/wav','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
 const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 const file=p===root?path.join(root,'index.html'):p;
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 const errors=[],notes=[];
 try {
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:800,height:500}});
  page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack);errors.push(String(e.stack));});
  page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
  page.on('console',m=>{if(m.text().startsWith('FLIGHTTRACE'))console.log(m.text());if(m.type()==='error'||m.type()==='warning')console.log('BROWSER '+m.type()+': '+m.text().slice(0,700));});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1'))console.error('HTTP '+r.status()+' '+r.url());});
  await page.addInitScript(()=>{localStorage.setItem('br3d_render_scale','0.5');localStorage.setItem('fz-settings-200',JSON.stringify({preset:'baixo',shadows:'off',post:'off',ao:'off',bloom:'off',rays:'off',vegetation:'low',envmap:'off',water:'low',distance:60,particles:'low'}));});
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:180000});
  await page.waitForFunction(()=>window.__jarvisGameLoadError||window.__jarvisGameReady===true&&document.querySelector('#menu')?.dataset.ready==='true',{},{timeout:240000});
  assert.equal(await page.evaluate(()=>window.__jarvisGameLoadError||null),null);
  const asset=await page.evaluate(()=>Object.fromEntries(['medkit','smoke','rpg','helicopter','airplane'].map(id=>[id,{mesh:!!FZ311Assets.model(id),size:FZ311Assets.dimensions(id)?.toArray()}])));
  for(const [id,a] of Object.entries(asset)){assert(a.mesh,id);assert(a.size.every(x=>Number.isFinite(x)&&x>0),id);}
  console.log('Models:',JSON.stringify(asset));
  assert(await page.evaluate(()=>typeof Lab308==='undefined'&&!document.querySelector('#fpsLaunch')&&!document.querySelector('script[src*=lab308]')));
  const modes=await page.evaluate(()=>Object.keys(BATTLE_MAPS));
  console.log('Maps:',modes);
  const start=async(options,menu=false)=>{
   let result;
   if(menu){
    await page.locator('#modeCard').click();
    await page.locator('[data-mode2=territorial]').click();
    await page.locator('#playBtn').click();
    await page.waitForFunction(()=>!matchPreparing&&game?.mapId==='territorial'&&document.querySelector('#menu').classList.contains('hidden'),{},{timeout:360000});
    result=await page.evaluate(()=>({map:game.mapId,bots:game.bots.length,houses:game.world.houses.length,roads:game.worldColliders.length,vehicles:game.vehicles.length}));
   }else result=await page.evaluate(async opts=>{
    await startMatchResponsive(opts,label=>console.log('LOAD '+label));
    document.getElementById('menu').classList.add('hidden');
    return {map:game.mapId,bots:game.bots.length,houses:game.world.houses.length,roads:game.worldColliders.length,vehicles:game.vehicles.length};
   },options);
   console.log('MATCH',JSON.stringify(result));notes.push(result);
   // Pause only after the real update loop has rendered. Read pixels synchronously
   // to avoid Chromium compositor screenshot starvation on software WebGL.
   await page.waitForFunction(()=>game?.events?.time>0,{},{timeout:180000});
   const rendered=await page.evaluate(()=>{
    matchPreparing=true;
    updateCamera(.05);camera.updateMatrixWorld();updateBattleLOD();
    const t=performance.now();renderer.info.reset();
    FZ2Render.render(game.scene,camera,16.7);
    const info={...renderer.info.render};
    const gl=renderer.getContext();gl.finish();
    const png=renderer.domElement.toDataURL('image/png');
    const sample=document.createElement('canvas');sample.width=32;sample.height=24;
    const cx=sample.getContext('2d');cx.drawImage(renderer.domElement,0,0,32,24);
    const pixels=cx.getImageData(0,0,32,24).data;let lit=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>12)lit++;

    const groups=game.scene.children.filter(o=>o.visible).map(o=>{let meshes=0;o.traverseVisible(v=>{if(v.isMesh)meshes++});return {name:o.name||o.type,meshes,pos:o.position.toArray()};}).sort((a,b)=>b.meshes-a.meshes).slice(0,12);
    const diagnostic={weather:BattleEvents.weatherAt(game.events.time),terrainSectors:game.scene.children.filter(o=>o.name==='Terreno').length,pos:camera.position.toArray(),quat:camera.quaternion.toArray(),exposure:renderer.toneMappingExposure,phase:game.player.phase,playerPos:game.player.pos.toArray(),groups,contextLost:renderer.getContext().isContextLost(),sceneChildren:game.scene.children.length};
    return {info,ms:performance.now()-t,png,diagnostic,lit};
   });
   assert(rendered.info.calls>0);assert(rendered.png.length>2000);
   fs.writeFileSync(path.join(output,'map-'+result.map+'.png'),Buffer.from(rendered.png.split(',')[1],'base64'));
   console.log('RENDER',result.map,JSON.stringify({info:rendered.info,softwareFrameMs:rendered.ms,lit:rendered.lit,diagnostic:rendered.diagnostic}));
   if(rendered.lit===0){await page.screenshot({path:path.join(output,'viewport-'+result.map+'.png'),timeout:120000});console.log('BLACK CANVAS',result.map);}
   notes.push({map:result.map,render:rendered.info,softwareFrameMs:rendered.ms,lit:rendered.lit,diagnostic:rendered.diagnostic});
   assert(result.bots>0);assert(Number.isFinite(rendered.diagnostic.exposure),'Exposição atmosférica inválida');if(result.map!=='costa')assert(rendered.diagnostic.terrainSectors<=1156,'Setorização fora dos limites do mapa');
  };
  if(group==='equipment'){
   await start({mode:'classico',mapId:'industrial'});
   const result=await page.evaluate(()=>{
    const p=game.player,planes=game.vehicles.filter(v=>v.airplane&&!v.destroyed);
    if(!planes.length)throw Error('Avião não distribuído no mapa');
    const v=planes[0];p.pos.copy(v.group.position);p.pos.x+=v.width*.5+1;p.land();p.onGround=true;
    const p0=p.pos.clone();
    const heal=makeHeal('medkit'),smoke=makeGrenade(0),rpg=makeWeapon('rpg',RARITIES[2]);
    p.pickupItem(makeBackpack(3));p.slots.fill(null);
    const pickedHeal=p.pickupItem(heal),pickedSmoke=p.pickupItem(smoke),pickedRpg=p.pickupItem(rpg),pickedAmmo=p.pickupItem(makeAmmo('rpg',3));
    const healSlot=p.slots.indexOf(heal);p.hp=25;const startedHeal=p.inventoryAction({kind:'useHeal',from:healSlot});
    p.tickHealing(heal.castTime+.1);const healed=p.hp>25;
    p.events.grenade=0;
    const equip=BattleEvents.request({kind:'equip'}),throwSmoke=BattleEvents.request({kind:'grenade'});
    const smokeFlight=game.events.effects.some(e=>e.kind===0&&e.flight);
    BattleEvents.advance(1.2);const smoked=game.events.effects.some(e=>e.kind===0&&!e.flight);
    BattleEvents.stow(p);p.activeSlot=p.slots.indexOf(rpg);rpg.ammo=0;p.refreshHeld();
    const reload=BattleEvents.request({kind:'reload'});finishLoad(p,rpg);rpg.reload=0;
    const loaded=rpg.ammo>0;const muzzle=p.pos.clone().add(new THREE.Vector3(0,2,0));
    fireWeapon(p,muzzle,new THREE.Vector3(0,1,0),rpg,0);
    const rocket=game.projectiles.some(q=>q.rocket&&q.owner===p);
    const hud=[itemArt(heal),itemArt(smoke),itemArt(rpg)].every(html=>html.includes('data:image/png'));
    // Test the actual aircraft body and flight on its parked location.
    p.pos.copy(p0);p.phase='playing';
    if(!BattleVehicles.enter(p,v,'driver'))throw Error('Entrada no avião existente');
    const y=v.group.position.y; p.aiDrive={throttle:true,up:true};
    for(let i=0;i<180&&!v.destroyed&&!(v.airborne&&v.group.position.y>y+8);i++)BattleVehicles.drive(p,.05);
    const tookOff=v.airborne&&!v.destroyed&&v.group.position.y>y+5;
    p.aiDrive={down:true,brake:true};let flightTrace=[];for(let i=0;i<400&&!v.destroyed&&(v.airborne||Math.abs(v.speed)>2);i++){BattleVehicles.drive(p,.05);if(i%12===0||v.destroyed)flightTrace.push({i,pos:v.group.position.toArray(),airborne:v.airborne,speed:v.speed,hp:v.harvest.hp,near:nearbyColliders(game.frameColliders,v.group.position.x,v.group.position.z,20).filter(c=>c!==v.collider&&!c.removed&&!c.supportOnly).map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.bottom,c.top,c.vehicleId]).slice(0,8)});}
    console.log('FLIGHTTRACE '+JSON.stringify(flightTrace));
    p.aiDrive=null;const landed=!v.airborne&&!v.destroyed,exited=BattleVehicles.leave(p,false);
    return {pickedHeal,pickedSmoke,pickedRpg,pickedAmmo,startedHeal,healed,equip,throwSmoke,smokeFlight,smoked,reload,loaded,rocket,hud,tookOff,landed,exited};
   });console.log('EQUIPMENT',JSON.stringify(result));notes.push(result);
   assert(Object.values(result).every(Boolean),'Equipamentos e voo: '+JSON.stringify(result));
   await page.evaluate(()=>{matchPreparing=false;quitToMenu();});
  }else{
   const modeGroups={legacyA:['dupla','esquadrao','hardcore','noturno'],legacyB:['equipes','ffa','armas','sniper','pistolas'],legacyC:['veiculos','sobrevivencia','terra','extracao']};
   for(const mode of modeGroups[group]||[]){
    await start({mode,mapId:'industrial'});
    const st=await page.evaluate(()=>({id:game.fz2Mode.id,bots:game.bots.length,territory:!!game.war,alive:game.player.alive}));
    console.log('LEGACY',JSON.stringify(st));notes.push(st);assert(st.id===mode&&st.bots>0&&!st.territory&&st.alive);
    await page.evaluate(()=>{matchPreparing=false;quitToMenu();});
   }
  }
  assert.deepEqual(errors,[]);assert(notes.filter(n=>n.render).every(n=>n.lit>0),'Rendered map cannot be entirely black');
  console.log('INTEGRATION PASSED');
 }finally{
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({errors,notes},null,2));
  await browser?.close();server.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
