// Runs on a full repository checkout with Playwright Chromium.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname, mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[],host=await browser.newPage({viewport:{width:800,height:550}}),guest=await browser.newPage({viewport:{width:800,height:550}});
 for(const p of [host,guest]){p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});await p.goto(url);await p.waitForFunction(()=>typeof window.JarvisFriendMultiplayer?.connect==='function',{},{timeout:120000});}
 const room='costa-ci',settings={mapId:'costa',hostCharacter:'classic',guestCharacter:'classic'};
 for(const [role,p] of [['host',host],['guest',guest]])await p.evaluate(({role,room,settings})=>{window.queue=[];window.session=connectBattleSession({role,room,name:role,remoteName:role==='host'?'guest':'host',settings,send:(kind,body)=>{window.queue.push({room,kind,body});if(window.queue.length>200)window.queue.shift()}});},{role,room,settings});
 for(let i=0;i<15;i++){const h=await host.evaluate(()=>window.queue.splice(0)),g=await guest.evaluate(()=>window.queue.splice(0));await guest.evaluate(packets=>packets.forEach(p=>window.session.receive(p)),h);await host.evaluate(packets=>packets.forEach(p=>window.session.receive(p)),g);await new Promise(r=>setTimeout(r,100));}
 const snapshot=async p=>p.evaluate(()=>({map:game.mapId,bots:game.bots.length,colliders:game.worldColliders.length,harvest:game.harvestables.length,animals:game.costa.animals.length,lastState:window.__jarvisFriendDebug.lastState||0,frame:renderer.info.render.calls}));
 const h=await snapshot(host),g=await snapshot(guest);assert.equal(h.animals,85);assert.equal(g.animals,85);assert.equal(h.map,'costa');assert.equal(g.map,'costa');assert.equal(h.bots,75);assert.equal(g.bots,75);assert.equal(h.colliders,g.colliders);assert.equal(h.harvest,g.harvest);assert.ok(g.lastState>0,'guest state received');assert.ok(h.frame>0&&g.frame>0,'renders happened');
 // Sample four areas and actual movement shaders in the real renderer.
 const graphic=await host.evaluate(()=>{
  let result=[];for(const [x,z]of [[-1350,250],[1200,500],[0,-1450],[0,1600]]){
   let y=terrainHeight(x,z);const pos=new THREE.Vector3(x,y+1,z);game.costa.update(100+z/1000,.05,pos);const eye=new THREE.PerspectiveCamera(65,800/550,.1,6500);eye.position.copy(pos).add(new THREE.Vector3(0,25,30));eye.lookAt(pos);renderer.render(game.scene,eye);
   result.push({x,z,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webgl:renderer.getContext().getError()});
  }return result;
 });for(const r of graphic){assert.ok(r.calls>0);assert.equal(r.webgl,0,'WebGL error');}
 const wildlife=await host.evaluate(()=>{const results=[];for(const key of ['horse','mallard','common-frog','small-white']){const a=game.costa.animals.find(a=>a.key===key);const pos=a.mesh.position.clone();game.costa.update(150,.016,pos.clone().add(new THREE.Vector3(0,0,2)));const eye=new THREE.PerspectiveCamera(55,800/550,.01,6500);eye.position.copy(pos).add(new THREE.Vector3(1,.8,2));eye.lookAt(pos);renderer.render(game.scene,eye);results.push({key,visible:a.mesh.visible,bones:a.mesh.skeleton.boneMatrices.every(Number.isFinite),webgl:renderer.getContext().getError()})}return results;});for(const a of wildlife){assert.ok(a.visible&&a.bones);assert.equal(a.webgl,0);}
 // Measure software-rendered frame cadence, not player hardware FPS.
 const timing=await host.evaluate(()=>new Promise(resolve=>{let times=[],last=performance.now();function step(now){times.push(now-last);last=now;if(times.length>=20)resolve(times);else requestAnimationFrame(step)}requestAnimationFrame(step)}));
 console.log(JSON.stringify({host:h,guest:g,graphic,wildlife,softwareMeanFrameMs:timing.reduce((a,b)=>a+b)/timing.length,errors},null,2));assert.deepEqual(errors,[]);await host.screenshot({path:'/tmp/costa-host.png'});await guest.screenshot({path:'/tmp/costa-guest.png'});
 for(const p of [host,guest])await p.evaluate(()=>window.session.close());
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
