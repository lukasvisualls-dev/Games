/* Integration smoke test: actual original models, WebGL, map, systems. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname,'..');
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
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1000,height:700}});
  page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack);errors.push(String(e.stack));});
  page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('BROWSER '+m.type()+': '+m.text().slice(0,700));});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1'))console.error('HTTP '+r.status()+' '+r.url());});
  await page.addInitScript(()=>{localStorage.setItem('br3d_render_scale','0.5');});
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:180000});
  await page.waitForFunction(()=>window.__jarvisGameLoadError||window.__jarvisGameReady===true&&document.querySelector('#menu')?.dataset.ready==='true',{},{timeout:240000});
  assert.equal(await page.evaluate(()=>window.__jarvisGameLoadError||null),null);
  const asset=await page.evaluate(()=>Object.fromEntries(['medkit','smoke','rpg','helicopter','airplane'].map(id=>[id,{mesh:!!FZ311Assets.model(id),size:FZ311Assets.dimensions(id)?.toArray()}])));
  for(const [id,a] of Object.entries(asset)){assert(a.mesh,id);assert(a.size.every(x=>Number.isFinite(x)&&x>0),id);}
  console.log('Models:',JSON.stringify(asset));
  const modes=await page.evaluate(()=>Object.keys(BATTLE_MAPS));
  console.log('Maps:',modes);
  const start=async(options)=>{
   const result=await page.evaluate(async opts=>{
    await startMatchResponsive(opts,label=>console.log('LOAD '+label));
    document.getElementById('menu').classList.add('hidden');
    return {map:game.mapId,bots:game.bots.length,houses:game.world.houses.length,roads:game.worldColliders.length,vehicles:game.vehicles.length};
   },options);
   console.log('MATCH',JSON.stringify(result));notes.push(result);
   await page.waitForTimeout(1500);
   await page.screenshot({path:path.join(output,'map-'+result.map+'.png'),timeout:90000});
   assert(result.bots>0);
  };
  await start({mode:'territorial',mapId:'territorial'});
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
   const participants=[p,...g.bots],original=g.war.slots.length;
   g.war.tick(0,[],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   const waiting=s.state==='waiting';
   g.war.tick(FZ311War.config.respawnSeconds+.1,[],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   const sameSlot=s.state==='active'&&s.vehicle!==v&&g.war.slots.length===original;
   const target=g.war.objectives[1-p.team];
   const winner=g.war.tick(FZ311War.config.captureSeconds+.1,[{alive:true,phase:'playing',vehicleId:-1,team:p.team,pos:{x:target.x,y:target.y,z:target.z}}],g.spawnMilitarySlot,x=>FZ311War.canSpawn(g,x));
   return {entered,moved,destroyed,waiting,sameSlot,winner};
  });
  console.log('INTEGRATION WAR SYSTEMS',JSON.stringify(system));assert(system.entered&&system.moved&&system.destroyed&&system.waiting&&system.sameSlot);assert.equal(system.winner,0);
  notes.push(system);
  await page.evaluate(()=>quitToMenu());
  await start({mode:'territorial',mapId:'territorial'});
  assert(await page.evaluate(()=>game.worldColliders.filter(c=>c.warStructure).every(c=>!c.removed)));
  await page.evaluate(()=>quitToMenu());
  for(const mapId of modes.filter(x=>x!=='territorial')){
   await start({mode:'classico',mapId,customRules:{bots:10,storm:true,building:true}});
   assert(await page.evaluate(()=>!game.worldColliders.some(c=>c.warStructure)));
   await page.evaluate(()=>quitToMenu());
  }
  assert.deepEqual(errors,[]);
  console.log('INTEGRATION PASSED');
 }finally{
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({errors,notes},null,2));
  await browser?.close();server.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
