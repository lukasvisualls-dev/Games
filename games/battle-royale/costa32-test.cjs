const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const result=await host.evaluate(async()=>{
  const verify=(cond,label)=>{if(!cond)throw Error(label)};
  await FortzoneCoast.load();renderer.setPixelRatio(.5);
  verify(document.querySelector('#costaStudio'),'studio');
  console.log('CHECK world load');
  startMatch({mapId:'costa',characterId:'anime-pilot'});
  const w=game.world,e=w.details.expansion;
  console.log('CHECK world '+JSON.stringify(e));
  verify(WORLD_SIZE===32000&&HALF_WORLD===16000&&CITIES.length===50,'size or towns '+CITIES.length);
  verify(e.trees>40000&&e.caves===24&&e.cranes===12&&e.fires>150&&e.farms===72&&e.stations>40&&e.apartments>100&&e.containers===336&&e.homes>500&&e.warehouses>=47,'districts');
  for(let i=0;i<=880;i++)verify(Costa32.index(Costa32.coord(i))===i,'grid');
  verify(CostaNature.region(0,-12000).snow===1&&CostaNature.region(11000,12000).forest===1&&CostaNature.region(-12000,100).lava===1&&CostaNature.region(-12000,12000).sand===1,'biomes');
  for(const c of Costa32.caves)for(let z=c.z+32;z>=c.z;z-=.5){
   const x=c.x,y=arenaMeshHeight(x,z);
   const obstacle=nearbyColliders(game.worldColliders,x,z,.32).find(b=>!b.removed&&!b.supportOnly&&b.bottom<y+1.78&&b.top>y+.32&&x+.32>b.minX&&x-.32<b.maxX&&z+.32>b.minZ&&z-.32<b.maxZ);
   verify(!obstacle,'blocked cave '+x+','+z);
  }
  for(const side of [8,-8]){
   const x=-11500,z=-12000+side;
   verify(nearbyColliders(game.worldColliders,x,z,.3).some(b=>b.highway32&&b.minZ<=z&&b.maxZ>=z&&b.minX<=x&&b.maxX>=x),'road fence');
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
  return {at,e,vehicles:game.vehicles.length};
 });
 console.log(result);assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
