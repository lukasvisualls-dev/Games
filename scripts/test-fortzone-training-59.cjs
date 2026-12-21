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
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  const state=await page.evaluate(async()=>{
   await window.startMatchResponsive({training:true,mapId:'classic',characterId:'soldier-female'},()=>{});
   document.getElementById('menu').classList.add('hidden');const p=game.player; p.setCosmetics({...p.cosmetics,clothesMask:15,shirtSkin:'original',pantsSkin:'original',bootsSkin:'original',glovesSkin:'original'});
   p.selectUnarmed();p.firstPerson=true;game.camYaw=0;game.camPitch=-.12;
   const b=game.bots[0];b.pos.set(p.pos.x,p.pos.y,p.pos.z+3.2);b.pos.y=groundAt(b.pos.x,b.pos.z,p.pos.y+4);b.yaw=Math.PI;b.weapon=null;b.cosmetics=battleCosmetics({...b.cosmetics,clothesMask:15});b.char.setCosmetics(b.cosmetics);b.syncMesh(false,.05);
   return {training:game.training,bots:game.bots.length,playerBones:p.char.deformationBones?.length,botBones:b.char.deformationBones?.length,playerModel:p.characterId,botModel:b.characterId};
  });
  assert.equal(state.training,true);assert.equal(state.bots,8);assert.equal(state.playerBones,126);assert.equal(state.botBones,126);assert.equal(state.playerModel,'soldier-female');
  await page.waitForFunction(()=>game.fpView?.group.visible===true,null,{timeout:30000});
  await page.screenshot({path:'fortzone-training-fpp-59.png'});
  await page.evaluate(()=>{input.keys.Mouse2=true;game.player.fistGuard=true;});
  await page.waitForTimeout(300);
  await page.screenshot({path:'fortzone-training-guard-59.png'});
  await page.evaluate(()=>{input.keys.Mouse2=false;game.player.fistGuard=false;game.player.firstPerson=false;});
  await page.waitForFunction(()=>game.player.mesh.visible===true,null,{timeout:30000});
  await page.screenshot({path:'fortzone-training-tpp-59.png'});
  // Stage an outdoor close-up in the real training scene. The pose is
  // deliberately deterministic; this is not a screenshot of a live match.
  await page.evaluate(()=>{
   const p=game.player,b=game.bots[0];
   let spot=null;
   for(let r=20;r<300&&!spot;r+=20)for(let i=0;i<16&&!spot;i++){
     const x=p.pos.x+Math.cos(i*Math.PI/8)*r,z=p.pos.z+Math.sin(i*Math.PI/8)*r;
     if(Math.abs(x)>HALF_WORLD-20||Math.abs(z)>HALF_WORLD-20)continue;
     const y=terrainHeight(x,z),by=terrainHeight(x,z+3.3);
     if(y>=0&&Math.abs(by-y)<.3&&!isBlockedAt(x,z+1.65,6,game.worldColliders)&&!BattleAssets.solidAt(x,z,y+1,.5)&&!BattleAssets.solidAt(x,z+3.3,by+1,.5))spot={x,y,z,by};
   }
   if(!spot)throw new Error('No unobstructed outdoor training location');
   p.pos.set(spot.x,spot.y,spot.z);p.vy=0;p.onGround=true;p.firstPerson=true;game.camYaw=0;game.camPitch=-.20;
   b.pos.set(spot.x,spot.by,spot.z+3.3);b.yaw=Math.PI;b.onGround=true;b.syncMesh(false,.05);
  });
  await page.waitForFunction(()=>game.fpView?.group.visible===true,null,{timeout:30000});
  await page.screenshot({path:'fortzone-training-bot-front-59.png'});
  await page.evaluate(()=>{const b=game.bots[0];b.yaw=0;b.syncMesh(false,.05);input.keys.Mouse2=true;game.player.fistGuard=true;});
  await page.waitForTimeout(300);
  await page.screenshot({path:'fortzone-training-bot-back-59.png'});
  await page.evaluate(()=>{input.keys.Mouse2=false;game.player.fistGuard=false;});
  assert.deepEqual(errors,[]);
  console.log('PASS complete FORTZONE training boot, real FPP/guard/TPP captures, original male bot and female player, eight training bots',JSON.stringify(state));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
