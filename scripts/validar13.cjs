/* Boot the complete release package and render real training, not an illustration. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror', e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',msg=>{if(msg.type()==='error'&&/Shader Error|VALIDATE_STATUS|ReferenceError/.test(msg.text())){errors.push(msg.text().slice(0,300));console.error(msg.text().slice(0,400));}});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});

const shots=await page.evaluate(async()=>{
 document.getElementById('lobbyCamera').value='first';
 await startMatchResponsive({training:true,mapId:'costa',characterId:'soldier-kiqm'},()=>{});
 document.getElementById('menu').classList.add('hidden');
 const p=game.player,check=(ok,msg)=>{if(!ok)throw Error(msg)},key=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',bubbles:true}));
 check(p.fppOnly&&p.firstPerson,'FPP');key();check(p.firstPerson,'V FPP');
 for(const phase of ['freefall','glider','playing']){p.phase=phase;updateCamera();check(!p.mesh.visible,phase);}
 const v=game.trainingCars[0];BattleVehicles.assign(p,v.index,0);key();updateCamera();check(BattleVehicles.current(p)&&!p.vehicleFirstPerson&&p.mesh.visible,'vehicle');
 BattleVehicles.assign(p,-1,-1);updateCamera();check(p.firstPerson&&!p.mesh.visible,'exit');
 p.fppOnly=false;p.firstPerson=false;key();check(p.firstPerson,'TPP to FPP');key();check(!p.firstPerson,'TPP');
 renderer.setSize(720,405);camera.aspect=720/405;camera.updateProjectionMatrix();camera.position.set(0,31,0);camera.lookAt(0,34,-10);camera.updateMatrixWorld();
 game.training=false;
 return [45,260].map(time=>{game.events.time=time;BattleEvents.render(.016);renderer.render(game.scene,camera);return renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];});
});
shots.forEach((s,i)=>fs.writeFileSync('ceu13-'+i+'.jpg',Buffer.from(s,'base64')));assert.deepEqual(errors,[]);console.log('OK');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
