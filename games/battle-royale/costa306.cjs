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
 const snap=async name=>{fs.mkdirSync('/tmp/lobby306',{recursive:true});await host.screenshot({path:'/tmp/lobby306/'+name+'.jpg',quality:82,timeout:120000})};
 if(!base&&!training){
  await host.setViewportSize({width:1440,height:810});
  await host.waitForSelector('#playBtn:enabled',{timeout:120000});
  await host.evaluate(()=>{
   if(document.querySelector('#costaStudio,#atalhos25,#social23,.lobbyCharacter button')||typeof CostaStudio!=='undefined'||performance.getEntriesByType('resource').some(r=>r.name.includes('costa-studio')))throw Error('editor or shortcut present');
   const raw=THREE.WebGLRenderer.prototype;
   const rotate=THREE.Object3D.prototype.updateMatrix;
   THREE.Object3D.prototype.updateMatrix=function(){
    if(this.name==='pelvis'&&this.isBone&&this.parent){let a=this;while(a.parent&&!a.parent.isScene)a=a.parent;if(a.parent?.isScene&&a.visible)window.lastActor=a;}
    return rotate.call(this);
   };
  });
  const rotate=async tab=>{
   const cv=host.locator('#characterPreview');
   await cv.waitFor({state:'visible'});
   await host.waitForTimeout(650);
   const box=await cv.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   await host.mouse.click(x,y);
   assert.equal(await host.locator('#menu').getAttribute('data-lobby-tab'),tab);
   await host.waitForFunction(()=>!!window.lastActor,{},{timeout:12000});
   const yaw=await host.evaluate(()=>lastActor.rotation.y);
   await host.mouse.move(x,y);await host.mouse.down();await host.mouse.move(x+86,y,{steps:4});await host.mouse.up();
   await host.waitForFunction(a=>Math.abs(lastActor.rotation.y-a)>.65,yaw,{timeout:12000});
   console.log('CHECK rotate',tab,await host.evaluate(()=>lastActor.rotation.y),yaw);
   await host.mouse.move(x+86,y);await host.mouse.down();await host.mouse.move(x,y,{steps:3});await host.mouse.up();
  };
  await rotate('home');await snap('lobby');
  await host.locator('#fzNav [data-nav=characters]').click();
  await rotate('characters');
  await host.locator('#fzNav [data-nav=home]').click();
  await host.evaluate(()=>{
   window.actualStart=startMatchResponsive;
   window.startMatchResponsive=async(opts,show,signal)=>{
    show('Preparando terreno e colisões');
    await new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
   };
  });
  await host.locator('#playBtn').click();
  await host.waitForFunction(()=>document.querySelector('#loadingMatch time').textContent!=='00:00');
  for(const [width,height] of [[1440,810],[800,550]]){
   await host.setViewportSize({width,height});await host.waitForTimeout(400);
   const b=await host.locator('#loadingMatch').boundingBox();
   assert(b&&b.x>0&&b.x+b.width<=width&&Math.abs((b.x+b.width/2)/width-.55)<.08&&b.y>height*.70,JSON.stringify(b));
   assert(!await host.locator('#playBtn').isVisible());
   console.log('CHECK meter',width,b);await snap('meter-'+width);
  }
  await host.locator('#smallCancel').click();
  await host.waitForSelector('#playBtn:enabled');
  assert(!await host.locator('#loadingMatch').isVisible());
  await host.evaluate(()=>{window.startMatchResponsive=actualStart});
  console.log('CHECK cancel');
 }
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
  console.log('CHECK network',JSON.stringify(stats));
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
 if(base)fs.writeFileSync('/tmp/profile306.json',JSON.stringify(result));
 else if(!training){
  const old=JSON.parse(fs.readFileSync('/tmp/profile306.json'));
  assert.deepEqual(result.roads,old.roads);
  assert.equal(result.fuel,old.fuel);
  assert.equal(result.otherVehicles,old.otherVehicles);
  console.log('CHECK reduction',JSON.stringify({nodes:old.nodes-result.nodes,tracks:old.tracks-result.tracks,stations:old.stations-result.stations}));
 }
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
