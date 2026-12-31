const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>{console.error(e);errors.push(String(e))});host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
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
  if(!game.bots.length)throw Error('no bots');
  const stats={bots:game.bots.length,houses:game.world.houses.length,colliders:game.worldColliders.length,vehicles:game.vehicles.length,frames:[]};
  console.log('CHECK scene',JSON.stringify(stats));
  const p=game.player,pivot=game.world.urban.buildings.find(b=>Number.isFinite(b.x+b.z))||{x:0,z:0};
  const ground=arenaMeshHeight(pivot.x,pivot.z);
  console.log('CHECK pivot',pivot.x,ground,pivot.y,pivot.z);
  stats.roadIndices=game.scene.children.filter(o=>o.name==='Costa · estradas').reduce((n,o)=>n+o.geometry.index.count,0);
  let rows={};
  const draw=renderer.renderBufferDirect;
  renderer.renderBufferDirect=function(c,s,g,m,o,group){
   const before=renderer.info.render.triangles;
   draw.apply(this,arguments);
   let a=o;while(a.parent&&a.parent!==game.scene)a=a.parent;
   const key=(c.isOrthographicCamera?'shadow ':'')+(a.name||a.type)+'-'+(a.name?'':o.name||m.type);
   const row=rows[key]||=( [0,0] );row[0]++;row[1]+=renderer.info.render.triangles-before;
  };
  for(const [id,dx,dz,h,pitch,yaw] of [['sala',0,0,1.65,0,0],['rua',14,24,2,-.04,.43],['pouso',0,55,80,-.93,0],['voo',0,210,655,-1.28,0],['volta',-14,-24,2,0,3.57]]){
   const x=pivot.x+dx,z=pivot.z+dz,y=arenaMeshHeight(x,z)+h;
   p.pos.set(x,y-1.55,z);camera.position.set(x,y,z);camera.aspect=16/9;camera.fov=74;camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateProjectionMatrix();camera.updateMatrixWorld();
   game.events.time=(game.events.time||0)+1;
   p.phase=h>45?'air':'playing';
   Expedition.step(game,.016);
   FZ2Render.atmosphere(game.events,{strength:0,fog:0,rain:0},1/60);
   updateBattleLOD();
   rows={};renderer.info.autoReset=false;renderer.info.reset();
   const sun=game.events.sun;if(sun?.castShadow)sun.shadow.needsUpdate=true;
   const shadow=renderer.shadowMap.enabled;
   if(game.highShadow310)renderer.shadowMap.enabled=false;
   renderer.render(game.scene,camera);renderer.shadowMap.enabled=shadow;
   const roads=game.scene.children.filter(o=>o.name==='Costa · estradas');
   if(!base){
    if(!game.scene.localTiles.some(o=>o.visible&&o.name==='Terreno'))throw Error('missing ground '+id);
    if(camera.far<heightForView(h)||camera.far>2100)throw Error('camera range '+camera.far);
    if(roads.length<3||roads.every(o=>o.visible))throw Error('road culling');
    for(const o of game.scene.children)if(o.isInstancedMesh&&o.visible&&o.userData.total!=null&&o.count!==o.userData.total)throw Error('stale count '+o.name);
   }
   function heightForView(h){return h+100;}
   const {calls,triangles}=renderer.info.render;
   stats.frames.push({id,calls,triangles});
   console.log('CHECK frame',id,calls,triangles);
   for(let i=0;i<2;i++)console.log('CHECK top',id,i,JSON.stringify(Object.entries(rows).sort((a,b)=>b[1][i]-a[1][i]).slice(0,10)));
   console.log('CHECK local',id,JSON.stringify({roads:rows['Costa · estradas-'],tiles:roads.filter(o=>o.visible).length,all:roads.length,far:camera.far}));
   if(training)break;
  }
  if(!base){
   if(!training){
    const [near,medium,far]=game.bots;
    for(const [b,d] of [[near,8],[medium,175],[far,4500]]){
     b.phase='playing';b.pos.copy(p.pos);b.pos.z-=d;b.mesh.position.copy(b.pos);
    }
    updateBattleLOD();
    if(!near.mesh.visible||medium.mesh.visible||far.mesh.visible||game.botLOD.count!==1)throw Error('operator LOD');
    console.log('CHECK bots OK',game.botLOD.count);

    for(const [x,z] of [[9200,1800],[-9370,-1800],[200,-3800],[-500,4830]]){
     p.pos.set(x,arenaMeshHeight(x,z)+.2,z);camera.position.copy(p.pos);camera.position.y+=2;
     camera.rotation.set(-.48,.42,0,'YXZ');updateBattleLOD();
     const visible=game.scene.localTiles.filter(o=>o.visible&&o.name==='Terreno');
     if(!visible.length||visible.some(o=>o.geometry.boundingBox.distanceToPoint(p.pos)>camera.far+160))throw Error('sector switch '+x);
     console.log('CHECK sector',x,z,visible.length);
    }
    p.pos.set(pivot.x,ground+.2,pivot.z);camera.position.copy(p.pos);camera.position.y+=2;
   }
   p.phase='playing';camera.rotation.y+=Math.PI;camera.updateMatrixWorld();
   updateBattleLOD();FZ2Render.render(game.scene,camera,16);
   if(!renderer.getContext().isContextLost()&&game.scene.localTiles.some(o=>o.visible&&o.name==='Terreno'))console.log('CHECK turn OK',camera.far);
   else throw Error('camera turn');
   FortzoneSettings.applyScene(game.scene,true);
   if(!training){
    const d=FZ2Render.dyn.scale;
    const prev=renderer.render;renderer.render=()=>{};
    try{for(let i=0;i<7;i++)FZ2Render.render(game.scene,camera,500);}finally{renderer.render=prev;}
    if(!(FZ2Render.dyn.scale<d))throw Error('slow frame recovery');
    console.log('CHECK dynamic',d,FZ2Render.dyn.scale);
   }
  }
  Math.random=rand;
  return stats;
 },{base,training});
 assert.deepEqual(errors,[]);
 if(base)fs.writeFileSync('/tmp/profile312.json',JSON.stringify(result));
 else if(!training){
  const {frames,...old}=JSON.parse(fs.readFileSync('/tmp/profile312.json'));
  const {frames:after,...current}=result;assert.deepEqual(current,old);
  for(let i=0;i<frames.length;i++){
   console.log('CHECK comparison',JSON.stringify({before:frames[i],after:after[i]}));
   assert.equal(frames[i].id,after[i].id);assert(after[i].calls>0&&after[i].triangles>1000);
   assert(after[i].triangles<frames[i].triangles*.85);
   assert(after[i].calls<frames[i].calls);
  }
 }
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
