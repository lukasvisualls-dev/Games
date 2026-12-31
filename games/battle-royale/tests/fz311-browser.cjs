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
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('BROWSER '+m.type()+': '+m.text().slice(0,700));});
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
  if(group==='all'||group==='war'){
  await start({mode:'territorial',mapId:'territorial'},true);
  const war=await page.evaluate(()=>{
   const g=game,a=g.war,slots=a.slots.map(s=>({team:s.team,kind:s.kind,state:s.state,vehicle:!!s.vehicle}));
   const c=g.worldColliders.find(c=>c.warStructure&&!c.supportOnly);
   if(!c)throw Error('Sem estrutura destrutível');
   FZ311War.structureDamage(g,c,10000);
   return {slots,allies:[g.player,...g.bots].filter(b=>b.team===0).length,enemies:g.bots.filter(b=>b.team===1).length,destroyed:c.removed&&(c.warStructure.spot?.gone||c.warStructure.spots?.every(s=>s.gone)),position:g.player.pos.toArray()};
  });
  assert.equal(war.slots.length,12);assert(war.slots.every(s=>s.state==='active'&&s.vehicle));assert.equal(war.allies,20);assert.equal(war.enemies,20);assert(war.destroyed);
  console.log('WAR',JSON.stringify(war));
  notes.push(war);
  const system=await page.evaluate(()=>{
   const g=game,p=g.player,s=g.war.slots.find(s=>s.team===p.team&&s.kind==='tank'&&!s.vehicle.driver),v=s.vehicle;
   p.pos.copy(v.group.position);p.pos.x+=v.width/2+1;
   const entered=BattleVehicles.enter(p,v,'driver');
   if(!entered)throw Error('Não entrou no tanque');
   const prev=v.group.position.clone();p.aiDrive={throttle:true,sensitivity:1};
   for(let i=0;i<24;i++)BattleVehicles.drive(p,.05);
   p.aiDrive=null;const moved=v.group.position.distanceTo(prev)>0.05;
   BattleVehicles.damage(v,100000);const destroyed=v.destroyed;
   // Test the actual slot factory and collision/limit after destruction.
   const original=g.war.slots.length,occupantEliminated=!p.alive,pose=FZ311War.slotPose(s);
   g.war.tick(0,[],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   const waiting=s.state==='waiting';
   // A live participant in the designated bay must block respawn.
   FZ311War.expireWrecks(g,g.war.time+FZ311War.config.respawnSeconds+.1);
   const blocker=g.bots.find(b=>b.alive&&b!==v.driver);blocker.pos.set(pose.x,9,pose.z);
   g.war.tick(FZ311War.config.respawnSeconds+.1,[],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   const blocked=s.state==='waiting';
   // Free the area, including incidental test bots, and check the real factory.
   for(const e of [p,...g.bots])if(Math.hypot(e.pos.x-pose.x,e.pos.z-pose.z)<15)e.pos.set(0,9,0);
   g.war.tick(.1,[],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   const sameSlot=s.state==='active'&&s.vehicle!==v&&g.war.slots.length===original;
   const target=g.war.objectives[1-p.team];
   const winner=g.war.tick(FZ311War.config.captureSeconds+.1,[{alive:true,phase:'playing',vehicleId:-1,team:p.team,pos:{x:target.x,y:target.y,z:target.z}}],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   return {entered,moved,destroyed,occupantEliminated,waiting,blocked,sameSlot,winner};
  });
  console.log('INTEGRATION WAR SYSTEMS',JSON.stringify(system));assert(system.entered&&system.moved&&system.destroyed&&system.occupantEliminated&&system.waiting&&system.blocked&&system.sameSlot);assert.equal(system.winner,0);
  notes.push(system);
  await page.evaluate(()=>{matchPreparing=false;quitToMenu();});
  await start({mode:'territorial',mapId:'territorial'});
  const aircraft=await page.evaluate(()=>{
    const g=game,p=g.player,results={};
    for(const kind of ['helicopter','jet']){
     const slot=g.war.slots.find(s=>s.team===p.team&&s.kind===kind&&!s.vehicle.driver),v=slot?.vehicle;
     if(!v)throw Error('Aeronave ocupada: '+kind);
     p.pos.copy(v.group.position);p.pos.x+=v.width*.5+1;
     if(!BattleVehicles.enter(p,v,'driver'))throw Error('Entrada aérea: '+kind);
     const y=v.group.position.y,old=g.projectiles.length;
     p.aiDrive=kind==='helicopter'?{up:true}:{throttle:true,up:true};
     for(let i=0;i<160&&!v.destroyed&&!(v.airborne&&v.group.position.y>y+8);i++)BattleVehicles.drive(p,.05);
     const tookOff=v.airborne&&v.group.position.y>y+5;
     input.mouseDown=true;BattleVehicles.drive(p,.05);input.mouseDown=false;
     const fired=g.projectiles.length>old;
     p.aiDrive=kind==='helicopter'?{down:true}:{down:true,brake:true};
     for(let i=0;i<400&&!v.destroyed&&(v.airborne||Math.abs(v.speed)>2);i++)BattleVehicles.drive(p,.05);
     const landed=!v.airborne&&!v.destroyed; p.aiDrive=null;const exited=BattleVehicles.leave(p,false);
     results[kind]={tookOff,fired,landed,exited,altitude:v.group.position.y-y};
     if(!p.alive)throw Error('Piloto morreu durante teste');
    }return results;
  });
  console.log('AIRCRAFT',JSON.stringify(aircraft));notes.push(aircraft);
  assert(Object.values(aircraft).every(a=>a.tookOff&&a.fired&&a.landed&&a.exited));
  assert(await page.evaluate(()=>game.worldColliders.filter(c=>c.warStructure).every(c=>c.warStructure.hp===c.warStructure.maxHp&&!c.warStructure.spot?.gone&&!c.warStructure.spots?.some(s=>s.gone))));
  await page.evaluate(()=>{matchPreparing=false;quitToMenu();});
  }
  for(const mapId of modes.filter(x=>x!=='territorial'&&(group==='all'||x===group))){
   await start({mode:'classico',mapId});
   assert(await page.evaluate(()=>game.bots.length===FZ311.botCount(ACTIVE_MAP.bots??BATTLE_BOTS,null,false)),'Contagem padrão de bots');
   assert(await page.evaluate(()=>!game.worldColliders.some(c=>c.warStructure)));
   assert(await page.evaluate(()=>game.vehicles.some(v=>v.airplane&&!v.destroyed)),'Avião de transporte distribuído no mapa '+mapId);
   await page.evaluate(()=>{matchPreparing=false;quitToMenu();});
  }
  assert.deepEqual(errors,[]);assert(notes.filter(n=>n.render).every(n=>n.lit>0),'Rendered map cannot be entirely black');
  console.log('INTEGRATION PASSED');
 }finally{
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({errors,notes},null,2));
  await browser?.close();server.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
