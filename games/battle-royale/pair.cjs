const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});

 const wss=require('./rivals-server.cjs')
 try{
 const guest=await browser.newPage({viewport:{width:640,height:480}});
 guest.on('pageerror',e=>errors.push(String(e)));
 await guest.goto(host.url(),{waitUntil:'domcontentloaded',timeout:120000});
 const pages=[host,guest];
 for(const p of pages){
 p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('reject'))console.log(m.text().slice(0,270))});
 await p.waitForFunction(()=>window.queue300,{},{timeout:150000});
 await p.evaluate(()=>{renderer.setPixelRatio(.25);renderer.setSize(210,130,false);document.querySelector('input[aria-label="Fila"]').nextElementSibling.click()})
 }
 for(let i=0;i<80;i++){
 await host.waitForTimeout(2500);
 const phases=await Promise.all(pages.map(p=>p.evaluate(()=>[queue300(),document.querySelector('#fortzoneNetwork p')?.innerText,window.__jarvisFriendDebug?.lastState,typeof friendBattle!=='undefined'?friendBattle?.rtt:null])));
 console.log(JSON.stringify(phases).slice(0,420));if(phases.some(a=>a[0]==='error'))throw Error('queue failure');
 if(phases.every(a=>a[0]==='play'&&a[3]>0)){if(!phases[1][2])console.log(await host.evaluate(()=>[BattleEvents.wire().flights.map(f=>f?.speed),BattleVehicles.state().filter(a=>!a.every(Number.isFinite)||a[11]>650||Math.abs(a[6])>=1.6||Math.abs(a[7])>=1.6).slice(0,2)]));break;}
 if(i===79)throw Error('pair timeout')
 }
 await guest.evaluate(()=>{input.jumpQueued=true});
 await host.waitForTimeout(3500);
 for(const p of pages)console.log(await p.evaluate(()=>[friendBattle.role,friendBattle.ack,friendBattle.rtt,friendBattle.humans[1].phase,friendBattle.lastState]));
 console.log(await host.evaluate(()=>{
 const p=game.player;const before=p.phase;p.phase='playing';p.mesh.visible=true;
 if(['bear','boar','fox'].some(k=>k in FieldKit.dims||FieldKit.model(k))||game.fauna?.length)throw Error('Expedition pack present');
 if(performance.getEntriesByType('resource').some(r=>/expedition\/(bear|boar|fox)\.glb|wildlife-rig\.js/i.test(r.name)))throw Error('Removed files requested');
 console.log('CHECK Expedition pack absent at runtime');
 const old=p.pos.clone();
 const canopy=makeGlider(0x3fa7ff),lines=canopy.getObjectByName('suspension-lines').geometry.attributes.position;
 const tips=[];
 for(let i=1;i<lines.count;i+=2)if(lines.getY(i)<1.4)tips.push(lines.getX(i));
 if(tips.length!==2||tips[0]*tips[1]>=0)throw Error('suspension anchors');
 disposeScene(canopy);
 if(game.mapId==='costa'){
   p.phase='glider';p.pos.y=arenaMeshHeight(p.pos.x,p.pos.z)+254;
   FZ2Terrain.update(0,0,0);
   if(!FZ2Terrain.airLOD302.value)throw Error('flight LOD');
   p.pos.copy(old);p.phase='playing';FZ2Terrain.update(0,0,0);
   if(FZ2Terrain.airLOD302.value)throw Error('landing LOD');
 }

 for(let x=500;x<3200;x+=21){
 const y=arenaMeshHeight(x,1100);
 if(y>3&&FortzoneCoast.roadDistance(x,1100)>15){p.pos.set(x,y,1100);break}
 }
 const sel=document.querySelector('#quality300');
 const out=[];
 for(let i=0;i<=3;i++){sel.selectedIndex=i;sel.dispatchEvent(new Event('change'));FX300(game,.03,1);
 const d=game.detail300;if(d.root.children.length!==1||d.root.children[0]!==d.haze||d.turf||d.scarf)throw Error('extra layer');
 if(d.haze.visible!==(i>0))throw Error('fog option');
 out.push([d.root.children.length,d.haze.visible,d.haze.material.uniforms.steps.value]);}
 const scene=new THREE.Scene();scene.add(game.detail300.root);const cam=new THREE.PerspectiveCamera(75,1,.01,600);
 cam.position.copy(p.pos);cam.position.z+=3;cam.position.y+=1.3;
 game.detail300.haze.position.copy(cam.position);
 renderer.debug.checkShaderErrors=true;renderer.render(scene,cam);
 for(let i=0;i<40;i++)FX300(game,.05,1);
 if(game.detail300.haze.visible)throw Error('fog overload');
 for(let i=0;i<510;i++)FX300(game,.016,1);
 if(!game.detail300.haze.visible)throw Error('fog recovery');
 game.scene.add(game.detail300.root);
 p.pos.copy(old);p.phase=before;return [out,game.mapId,[...new Set(game.bots.map(b=>b.phase))]]
 }));
 await host.waitForTimeout(1000);console.log(errors.slice(0,3));
 assert.ok(await guest.evaluate(()=>friendBattle.lastState>0),'guest frame not applied');
 assert.ok(await host.evaluate(()=>friendBattle.ack>0),'no input');
 assert.deepEqual(errors,[])
 }finally{for(const s of wss.clients)s.terminate();wss.close()}
 }finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1})