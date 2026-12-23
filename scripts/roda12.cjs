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

  await page.evaluate(async()=>{await startMatchResponsive({training:true,mapId:'costa',characterId:'soldier-kiqm'},()=>{});});
await page.evaluate(()=>{
 document.getElementById('menu').classList.add('hidden');
 const p=game.player;p.slots[5]=makeWeapon('pistola',RARITIES[1]);p.slots[8]=makeWeapon('pan',RARITIES[1]);p.activeSlot=0;p.refreshHeld();
});
for(const [deltaY,slot] of [[100,1],[100,5],[100,8],[100,0],[-100,8],[-100,5],[-100,1],[-100,0],[100,8]]){
 if(slot===8&&deltaY===100&&await page.evaluate(()=>game.player.activeSlot===0))await page.evaluate(()=>{game.player.slots[1]=null;game.player.slots[5]=null});
 await page.evaluate(deltaY=>canvas.dispatchEvent(new WheelEvent('wheel',{deltaY,cancelable:true})),deltaY);
 await page.waitForFunction(slot=>game.player.activeSlot===slot,slot,{timeout:30000});
 console.log(deltaY,slot);await page.waitForTimeout(95);
}
assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
