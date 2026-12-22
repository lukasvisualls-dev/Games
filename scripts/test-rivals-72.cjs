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
// The same invite and BroadcastChannel path used by "Abrir segunda janela".
// Two actual game instances on the local origin, with the desktop bridge absent.
(async()=>{
 let browser;
 try {
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  const ctx=await browser.newContext({viewport:{width:800,height:540}});
  const host=await ctx.newPage(),guest=await ctx.newPage(),both=[host,guest],errors=[];
  for(const p of both){
   p.setDefaultTimeout(140000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('TEST '))console.error(m.text().slice(0,300));});
  }
  await host.goto('http://127.0.0.1:'+server.address().port);
  await host.waitForFunction(()=>window.__jarvisGameReady&&!document.querySelector('#playBtn').disabled);
  // Render coverage is in test-costa. Avoid software GPU stalls that pause the
  // host for longer than the 500 ms input lease in this network test.
  await host.evaluate(()=>{renderer.render=()=>{};});
  await host.keyboard.press('Shift');
  await host.waitForFunction(()=>AudioSys.state==='running');
  const url=await host.evaluate(()=>{
   document.querySelector('[data-lobby-mode=duo]').click();document.querySelector('#playBtn').click();
   return document.querySelector('#rivalLink a')?.href;
  });
  assert(url?.includes('#rival='));
  await host.waitForTimeout(550);
  // The local pair shares IndexedDB. Pick through the real wardrobe after
  // restoration and before following the host's link.
  await guest.goto(url.split('#')[0]);
  await guest.waitForFunction(()=>window.__jarvisGameReady);
  await guest.evaluate(href=>{
   document.querySelector('.kiqMain').click();
   document.querySelector('[data-variant="soldier-kiqf"]').click();
   if(battlePreferences().characterId!=='soldier-kiqf')throw Error('Perfil do convidado');
   renderer.render=()=>{};
   history.replaceState(null,'',href);window.joinLocalRival();
  },url);
  for(const p of both)await p.evaluate(()=>setInterval(()=>{
   const d=window.__jarvisFriendDebug;
   console.log('TEST '+JSON.stringify([document.querySelector('#fortzoneNetwork p')?.textContent,d?.characters,matchPreparing,d?.own.phase,d?.remote.phase,d?.lastState,friendBattle?.humans.map(h=>h.char.animationState)]));
  },4500));
  await Promise.all(both.map(p=>p.waitForFunction(()=>window.__jarvisFriendDebug&&!matchPreparing&&friendBattle&&document.querySelector('#menu').classList.contains('hidden'),null,{polling:250})));
  await guest.waitForFunction(()=>window.__jarvisFriendDebug.lastState>0,null,{polling:200});
  for(const p of both){
   const report=await p.evaluate(()=>[friendBattle.role,game.mapId,game.bots.length,friendBattle.humans.map(h=>h.characterId),friendBattle.humans.every(h=>h.char.kiq)]);
   console.log('::notice::Rivais '+JSON.stringify(report));
   assert.deepEqual(report,[p===host?'host':'guest','costa',75,['soldier-kiqm','soldier-kiqf'],true]);
  }
  // The guest follows an asynchronous invite. A real input must unlock audio.
  await guest.keyboard.press('Shift');
  for(const p of both){
   await p.waitForFunction(()=>AudioSys.state==='running');
   await p.evaluate(()=>AudioSys.play('pickup'));
  }
  console.log('::notice::Audio WebAudio ativo em anfitrião e convidado');
  // Deterministic deployment, then only use the real host/guest input path.
  await host.evaluate(()=>{
   for(const [i,h] of friendBattle.humans.entries()){
    h.pos.set(i*3,groundAt(i*3,0,100),0);h.vy=0;h.land();h.syncMesh(false,.016);
   }
  });
  await guest.waitForFunction(()=>friendBattle.humans.every(h=>h.phase==='playing'&&h.onGround),null,{polling:200});
  await guest.evaluate(()=>{input.keys[binds.crouch]=true;input.keys[binds.moveForward]=true;});
  await host.waitForFunction(()=>{const p=friendBattle.humans[1];return p.crouching&&p.walking&&p.char.animationState==='crouch-walk'&&Math.hypot(p.pos.x-3,p.pos.z)>.07;},null,{polling:100,timeout:45000});
  await guest.evaluate(()=>{input.keys={};});
  await host.waitForFunction(()=>!friendBattle.humans[1].walking,null,{polling:100});
  await host.evaluate(()=>{if(!game.player.playEmote('dance'))throw Error('Emote recusado');});
  await guest.waitForFunction(()=>friendBattle.humans[0].char.animationState==='dance',null,{polling:50,timeout:18000});
  const hp=await host.evaluate(()=>friendBattle.humans[1].pos.toArray()),gp=await guest.evaluate(()=>game.player.pos.toArray());
  assert(Math.hypot(...hp.map((x,i)=>x-gp[i]))<.35,JSON.stringify([hp,gp]));
  console.log('::notice::Convite local, entrada, movimento, postura, posição e dança OK');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error('::error::'+String(e.stack).replaceAll('\n',' | '));process.exitCode=1;});
