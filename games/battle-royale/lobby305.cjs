const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const base=process.env.BASE==='1';
 const snap=async name=>{fs.mkdirSync('/tmp/lobby305',{recursive:true});await host.screenshot({path:'/tmp/lobby305/'+name+'.jpg',quality:82,timeout:120000})};
 if(!base){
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
 const result=await host.evaluate(async()=>{
  await FortzoneCoast.load();renderer.setPixelRatio(.25);renderer.setSize(480,270,false);
  let seed=439333;
  const rand=Math.random;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  document.getElementById('menu').classList.add('hidden');
  startMatch({mapId:'costa',characterId:'anime-pilot',mode:'classico'});
  if(game.bots.length!==75||typeof queue300!=='function')throw Error('match/queue');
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
  const points=Array.from({length:500},(_,i)=>[pos.x+Math.cos(i)*i*.5,pos.z+Math.sin(i)*i*.5]);
  const query=()=>{let y=0;for(let i=0;i<4;i++)for(const [x,z] of points)y+=groundAt(x,z,arenaMeshHeight(x,z));return y;};
  let height=query();const times=[];
  for(let i=0;i<11;i++){const t=performance.now();query();times.push(performance.now()-t);}
  times.sort((a,b)=>a-b);
  const expected=points.map(([x,z])=>groundAt(x,z,arenaMeshHeight(x,z)));
  if(typeof groundIndexFor==='function'){
   const list=game.worldColliders,extras=treeColliderNonTrees.get(list),idx=groundIndexFor(extras);
   console.log('CHECK index',extras.length,idx.live.length,idx.cells.size);
   let tested=0;
   for(let i=0;i<list.length;i+=Math.max(1,Math.floor(list.length/2000))){
    const a=list[i],x=(a.minX+a.maxX)/2,z=(a.minZ+a.maxZ)/2;
    if(!Number.isFinite(x+z))continue;
    const y=arenaMeshHeight(x,z)+3;
    let g=Math.max(-1.12,arenaActorGround(x,z,y));
    for(const b of nearbyColliders(list,x,z)){
     if(b.removed||b.bridgeDeck||!(x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ))continue;
     const h=typeof b.surfaceY==='function'?b.surfaceY(x,z):b.top;
     if(h<=y+.6&&h>g)g=h;
    }
    if(Math.abs(groundAt(x,z,y)-g)>1e-6)throw Error('ground mismatch at '+x+','+z);
    tested++;
   }
   console.log('CHECK supports',tested);
  }
  const map={samples,groundMs:times[5],height,expected,buildings:buildings.length,bots:game.bots.length,revision:THREE.REVISION};
  console.log('CHECK perf '+JSON.stringify({...map,expected:undefined}));
  Math.random=rand;
  updateBattleLOD();renderer.render(game.scene,camera);
  console.log('CHECK frame',renderer.info.render.calls,renderer.info.render.triangles);
  return map;
 });
 assert.deepEqual(errors,[]);
 if(base)fs.writeFileSync('/tmp/profile305.json',JSON.stringify(result));
 else{
  const old=JSON.parse(fs.readFileSync('/tmp/profile305.json'));
  assert(result.samples.every((n,i)=>n<=old.samples[i]&&n>0));
  const sum=a=>a.reduce((x,y)=>x+y,0);
  assert(sum(result.samples)<sum(old.samples));
  assert(result.expected.every((n,i)=>Number.isFinite(n)&&Math.abs(n-old.expected[i])<1e-6),'floor changed');
  assert(result.groundMs<old.groundMs,'ground regression');
  console.log('CHECK comparison',JSON.stringify({before:sum(old.samples),after:sum(result.samples),msBefore:old.groundMs,msAfter:result.groundMs,groundMatches:result.expected.length}));
 }
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
