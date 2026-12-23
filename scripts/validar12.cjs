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
 document.getElementById('menu').classList.add('hidden');const p=game.player;
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 p.slots[0]=makeWeapon('fuzil',RARITIES[2]);p.activeSlot=0;
 p.slots[2]=makeAttachment('dot');p.slots[3]=makeAttachment('optic');p.slots[4]=makeHeal('bandagem');p.slots[5]=makeAmmo('fuzil');p.hp=40;
 toggleInventory(false);
 const cell=i=>document.querySelector('#inventory [data-idx="'+i+'"]');
 const click=i=>cell(i).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 const hover=i=>{cell(i).dispatchEvent(new PointerEvent('pointerenter',{clientX:400,clientY:200}));return itemTip.textContent};
 click(2);check(opticID(p.weapon.attachments)==='dot','dot');
 click(3);check(opticID(p.weapon.attachments)==='optic'&&p.slots[3].id==='dot','swap');
 check(hover(0).includes('Raridade'),'rarity');check(hover(5).includes('Compatível'),'ammo');check(hover(4).includes('15'),'heal tip');
 click(4);check(p.healing?.item===p.slots[4],'heal');p.tickHealing(3);check(p.hp===55,'completed heal');
 p.selectUnarmed();click(3);check(p.slots[3]?.id==='dot','unarmed');p.selectSlot(0);
 const old=p.weapon;for(let j=2;j<p.slots.length;j++)if(!p.slots[j])p.slots[j]=makeHeal('mini');
 const w=makeWeapon('akm',RARITIES[1]);spawnPickup(game,p.pos.x,p.pos.z,w,p.pos.y);renderInventory();
 const button=[...document.querySelectorAll('.nearbyItem')].find(b=>b.textContent.includes(w.name));check(button,'nearby');
 button.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 check(p.weapon===w&&game.pickups.some(pk=>pk.item===old),'floor swap');
 hover(5);
});
await page.screenshot({path:'itens12.jpg'});
assert.deepEqual(errors,[]);console.log('OK');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
