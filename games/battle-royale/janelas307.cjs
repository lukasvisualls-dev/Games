const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const base=process.env.BASE==='1',training=process.env.TRAINING==='1';
 const result=await host.evaluate(async({base,training})=>{
  await FortzoneCoast.load();renderer.setPixelRatio(.25);renderer.setSize(480,270,false);
  let seed=439333;
  const rand=Math.random;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  document.getElementById('menu').classList.add('hidden');
  const begin=performance.now();
  startMatch({mapId:'costa',characterId:'anime-pilot',mode:'classico',training});
  if(!training&&game.bots.length!==75||typeof queue300!=='function')throw Error('match/queue');
  const stats={training,initMs:Math.round(performance.now()-begin),trains:game.vehicles.filter(v=>v.train).length,segments:game.fieldRail?.points.length||0,stations:game.fieldRail?.stops.length||0,tracks:game.worldColliders.filter(c=>c.rail&&c.supportOnly&&c.surfaceY).length,roads:game.fieldRoadAudit.map(r=>r.connected),fuel:game.fuelStations?.length||0,otherVehicles:game.vehicles.filter(v=>!v.train).length};
  let nodes=0;game.scene.traverse(()=>nodes++);stats.nodes=nodes;
  stats.colliders=game.worldColliders.length;
  stats.glass=game.worldColliders.filter(c=>c.glass).length;
  stats.doors=(game.world.doors?.length||0)+(game.extraDoors?.length||0);
  stats.houses=game.world.houses.length;
  stats.frames=['wood','window','frame'].map(k=>{
   const parts=FieldKit.parts(k).parts;
   const opaque=parts.filter(p=>!p.material.transparent&&!/glass|_g_/i.test(p.name+' '+p.material.name));
   if(!base&&parts.length!==opaque.length)throw Error('transparent window part '+k);
   return opaque.map(p=>[p.name,p.geometry.attributes.position.count]);
  });
  console.log('CHECK scene',JSON.stringify(stats));
  if(!base&&(stats.glass||FZ2Destroy.glass||FZ2Destroy.update||FZ2Destroy.blast||stats.frames.some(a=>!a.length)))throw Error('window check failed');
  if(!base){FZ2FX.update(1/60);if(!FZ2Destroy.burn||!FZ2Destroy.boom||!FZ2Destroy.damage)throw Error('missing destructibles')}

  if(!base&&(stats.trains||stats.segments||stats.tracks||game.installRail||typeof RailNetwork!=='undefined'||FieldKit.dims.train||FieldKit.advance||FieldKit.animate||FieldKit.drawRail||performance.getEntriesByType('resource').some(r=>/rail-network|train(-rig|lod)/i.test(r.name))))throw Error('railway still loaded');
  for(let i=0;i<40;i++)BattleVehicles.advance(1/60);
  BattleVehicles.animate(0,game.player.pos);
  const p=game.player,buildings=game.scene.children.filter(o=>o.name==='Costa · arquitetura');
  const pivot=game.world.urban.buildings.find(b=>Number.isFinite(b.x+b.z))||{x:0,z:0};
  const pos=new THREE.Vector3(pivot.x,arenaMeshHeight(pivot.x,pivot.z)+4,pivot.z);
  camera.position.copy(pos);camera.aspect=16/9;camera.fov=74;camera.updateProjectionMatrix();
  const samples=[];
  for(let i=0;i<8;i++){
   camera.rotation.set(0,i*Math.PI/4,0);camera.updateMatrixWorld();
   game.world.update(pos,i/60,false,camera);
   samples.push(buildings.reduce((s,o)=>s+(o.visible?o.count:0),0));
  }
  Math.random=rand;
  updateBattleLOD();renderer.render(game.scene,camera);
  console.log('CHECK frame',renderer.info.render.calls,renderer.info.render.triangles);
  return stats;
 },{base,training});
 assert.deepEqual(errors,[]);
 if(base)fs.writeFileSync('/tmp/profile307.json',JSON.stringify(result));
 else if(!training){
  const old=JSON.parse(fs.readFileSync('/tmp/profile307.json'));
  assert.deepEqual(result.roads,old.roads);
  assert.equal(result.fuel,old.fuel);
  assert.equal(result.otherVehicles,old.otherVehicles);
  assert(old.glass>0);
  assert.deepEqual(result.frames,old.frames);
  assert.equal(result.houses,old.houses);
  assert.equal(result.doors,old.doors);
  assert.equal(result.colliders,old.colliders-old.glass);
  console.log('CHECK reduction',JSON.stringify({nodes:old.nodes-result.nodes,colliders:old.colliders-result.colliders,glass:old.glass-result.glass}));
 }
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
