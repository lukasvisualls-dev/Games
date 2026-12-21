import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const root=path.resolve(process.argv[2]||'battle-package');
const types={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/games/progress/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({snapshot:null,ok:true}));return}const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[];
try {
 browser=await chromium.launch({headless:true,...(process.env.FZ_CHROMIUM?{executablePath:process.env.FZ_CHROMIUM}:{}),args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1366,height:900}});page.setDefaultTimeout(120000);
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR:',e.stack||e.message);});
 page.on('console',m=>{if(m.type()==='error')console.error('BROWSER:',m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.BattleAssets&&window.BattleMenu&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 for(const [width,height] of [[1366,768],[1180,600],[1024,560],[850,600],[1616,880]]){
  await page.setViewportSize({width,height});
  const selectors=['#lobbyMapName','.lobbyActions .lobbyCard button','.lobbyCharacter button','#lobbyStatusSlot','.lobbyHeading','.lobbyModes [data-lobby-mode="solo"]','.lobbyModes [data-lobby-mode="duo"]','#playBtn','#eventTraining'];
  assert(await page.evaluate(()=>{const m=document.querySelector('#menu'),p=document.querySelector('[data-lobby-panel="home"]');return m.scrollHeight<=m.clientHeight+1&&m.scrollWidth<=m.clientWidth+1&&p.scrollHeight<=p.clientHeight+1&&Math.abs(p.getBoundingClientRect().width-m.clientWidth)<=1&&m.scrollTop===0;}),'full width, no scrolling '+width+'x'+height);
  for(const sel of selectors){const el=page.locator(sel);const ok=await el.evaluate(e=>{const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&(hit===e||e.contains(hit));});assert(ok,sel+' unreachable without scroll '+width+'x'+height);}
  assert(await page.evaluate(()=>{const s=document.querySelector('#lobbyStatusSlot'),b=document.querySelector('.lobbyCharacter [data-lobby-tab="characters"]'),r=s.getBoundingClientRect(),q=b.getBoundingClientRect();return s.parentElement===b.parentElement&&r.top>=q.bottom&&Math.abs((r.left+r.right)-(q.left+q.right))<=2&&r.bottom<=innerHeight+1;}),'status below character button '+width+'x'+height);
  await page.locator('[data-lobby-mode="duo"]').click();assert(await page.locator('#lobbyModeHint').isVisible()&&await page.locator('#playBtn').isDisabled(),'rivals behavior preserved');assert(await page.locator('#eventTraining').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),'training visible in rivals');
  await page.locator('[data-lobby-mode="solo"]').click();assert(await page.locator('#playBtn').isEnabled());
  if(width===1180)await page.screenshot({timeout:120000,path:'battle-1.5.59-dell.png'});
 }
 await page.setViewportSize({width:1366,height:900});
 assert.equal(await page.title(),'FORTZONE');
 assert.equal(await page.locator('#fzNav button').count(),8);
 await page.locator('#fzNav button').filter({hasText:'Amigos'}).click();
 assert(await page.locator('[data-lobby-panel="friends"]').isVisible());
 await page.locator('#fzNav button').filter({hasText:'Garagem'}).click();
 assert.equal(await page.locator('#cosmeticPreview').inputValue(),'sedan');
 await page.locator('#fzNav button').filter({hasText:'Coleções'}).click();
 assert.equal(await page.locator('#cosmeticPreview').inputValue(),'character');
 await page.locator('.lobbyNav [data-lobby-tab="home"]').click();
 assert(await page.locator('#lobbyStatusSlot #assetStatus').isVisible(),'lobby status below character');
 assert(await page.evaluate(()=>{const title=document.querySelector('.lobbyGameTitle'),heading=document.querySelector('.lobbyHeading'),hist=document.querySelector('#rankHistory'),map=document.querySelector('.lobbyActions .lobbyCard');return title.getBoundingClientRect().width>0&&hist.getBoundingClientRect().height>0&&title.getBoundingClientRect().bottom<=heading.getBoundingClientRect().top&&hist.getBoundingClientRect().bottom<=map.getBoundingClientRect().top&&!hist.open&&document.querySelectorAll('#rankHistory').length===1&&!document.getElementById('matRow');}),'reorganized lobby and removed material HUD');
 await page.locator('#rankHistory summary').click();assert(await page.locator('#rankHistoryRows').isVisible(),'history opens');await page.locator('#rankHistory summary').click();
 assert((await page.locator('.lobbyVersion').textContent()).includes('FORTZONE'));
 await page.locator('#profileOpen').click();assert(await page.locator('[data-lobby-panel="profile"]').isVisible(),'profile visible');
 await page.locator('#releaseNews summary').click();assert(await page.locator('#releaseNews p').first().isVisible(),'release news opens in profile');await page.locator('#releaseNews summary').click();
 await page.locator('#profileNick').fill('Teste');await page.locator('#profileAvatar').selectOption('★');await page.locator('#profileBackground').selectOption('tropical');await page.locator('#profileSave').click();
 assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('br3d_stats')).profile.nick==='Teste'&&document.querySelector('#profileCardAvatar').textContent==='★'),'profile saved');
 assert(await page.evaluate(()=>{const s={matches:0,wins:0,rankPoints:0};const d=new Date(2026,11,16);BattleProfile.record(s,true,{kills:5,seconds:90,damage:100},1,150,d);s.matches++;s.wins++;s.rankPoints+=150;BattleProfile.record(s,false,{kills:1},5,50,d);s.matches++;s.rankPoints+=50;const p=BattleProfile.normalize(s,d);return p.xp===550&&p.daily.matches===2&&p.daily.kills===6&&BattleProfile.unlocked(s,p).some(a=>a[0]==='win')&&BattleProfile.claim(s,0,d)&&!BattleProfile.claim(s,0,d)&&BattleProfile.normalize(s,new Date(2026,11,17)).daily.matches===0;}),'XP, trophies, daily reset and no duplicate reward');
 assert(await page.evaluate(()=>{const ids=['original','neon','sand','urban'];const w=makeWeapon('fuzil',RARITIES[0]),old=JSON.stringify(w),colors=ids.map(id=>{const m=buildGunMesh(w,id),c=m.children[0].material.color.getHex();disposeScene(m);return c;});const parachutes=ids.map(id=>{const g=makeGlider(0x3fa7ff,id),c=g.children[0].material[0].color.getHex();disposeScene(g);return c;});const op=buildImportedCharacter('soldier-male');op.animate({dt:.1,emote:'dance'});const ok=op.animationState==='dance'&&new Set(colors).size===4&&new Set(parachutes).size===4&&old===JSON.stringify(w);disposeScene(op.group);return ok;}),'four weapon and parachute skins without gameplay mutation, dance');
 assert(await page.evaluate(()=>{const g=makeGlider(0x3fa7ff,'neon'),c=g.getObjectByName('ram-air-fabric'),seams=g.getObjectByName('fabric-seams'),lines=g.getObjectByName('suspension-lines');g.userData.deploy=0;animateGlider(g,0);const folded=g.scale.x<.2;animateGlider(g,.65);const ok=g.userData.cells===12&&c.geometry.groups.length===4&&seams.geometry.attributes.position.count>100&&lines.geometry.attributes.position.count>=40&&folded&&g.scale.x===1&&g.scale.z===1;disposeScene(g);return ok;}),'12 fabric cells, seams, suspension and animated deployment');
 await page.locator('#profileBackground').selectOption('auto');await page.locator('#profileSave').click();await page.locator('[data-lobby-panel="profile"] [data-lobby-tab="home"]').click();
 await page.locator('.lobbyCharacter [data-lobby-tab="characters"]').click();await page.locator('.fz-tactical-outfit').click();
 assert(await page.evaluate(()=>{const p=battlePreferences();return p.clothesMask===15&&FORTZONE_CLOTHES.every(k=>p[k+'Skin']==='tactical');}),'tactical outfit selection and persistence');
 await page.locator('#cosmeticPreview').selectOption('preview:akm');
 assert.deepEqual(await page.locator('#previewClip option').evaluateAll(o=>o.map(x=>x.value)),['','dot','holo','x2','x3','optic','x6']);
 await page.locator('#previewClip').selectOption('optic');
 await page.locator('#arsenalPaint input').last().evaluate(e=>{e.value='#b52d61';e.dispatchEvent(new Event('change'));});
 assert(await page.evaluate(()=>battlePreferences().weaponPaint.endsWith('b52d61')));
 await page.locator('#cosmeticPreview').selectOption('preview:sniper');
 await page.locator('#previewClip').selectOption('x15');
 await page.locator('#arsenalPaint button').click();
 assert(await page.evaluate(()=>battlePreferences().weaponPaint===''));
 await page.locator('#cosmeticPreview').selectOption('character');
 await page.locator('#weaponSkin').selectOption('neon');await page.locator('#gliderSkin').selectOption('sand');await page.locator('#vehicleSkin').selectOption('urban');await page.locator('#emoteChoice').selectOption('dance');
 assert(await page.evaluate(()=>{const p=battlePreferences();return p.weaponSkin==='neon'&&p.gliderSkin==='sand'&&p.vehicleSkin==='urban'&&p.emote==='dance';}),'wardrobe saves all four choices');
 assert(await page.evaluate(()=>{const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:0xffffff}),a=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m),b=new THREE.Mesh(a.geometry,m);a.name='body';b.name='wheel';a.userData.sharedBattleMaterial=b.userData.sharedBattleMaterial=true;g.add(a,b);const changes=BattleVehicles.paintModel(g,'neon');const ok=changes.length===1&&a.material!==m&&a.material.color.getHex()!==m.color.getHex()&&b.material===m;BattleVehicles.clearPaint(changes);const restored=a.material===m&&a.userData.sharedBattleMaterial===true;disposeScene(g);m.dispose();return ok&&restored;}),'vehicle paint is isolated from shared materials and wheels');
 for(const [width,height] of [[1366,900],[1180,600],[1024,560]]){await page.setViewportSize({width,height});assert(await page.evaluate(()=>{const panel=document.querySelector('.characterPanel'),opts=panel.querySelector('.wardrobeOptions'),preview=panel.querySelector('.wardrobePreview'),canvas=panel.querySelector('#characterPreview'),a=opts.getBoundingClientRect(),b=preview.getBoundingClientRect(),c=canvas.getBoundingClientRect();return panel.children.length===2&&document.querySelector('#wardrobeStatusSlot #assetStatus')&&a.right<=b.left+1&&c.width>200&&c.height>=240&&c.top>=0&&c.bottom<=innerHeight&&c.left>=b.left-1&&c.right<=b.right+1;}),'wardrobe full preview '+width+'x'+height);}await page.setViewportSize({width:1366,height:900});await page.screenshot({timeout:120000,path:'battle-1.5.59-wardrobe.png'});
 assert.deepEqual(await page.locator('#characterChoices [data-character-id]').evaluateAll(a=>a.map(x=>x.dataset.characterId)),['soldier-male','soldier-female','soldier-caio','soldier-ren','soldier-lia','soldier-nara']);
 assert(await page.evaluate(()=>{const old=localStorage.getItem('br3d_setup');localStorage.setItem('br3d_setup',JSON.stringify({characterId:'swat',mapId:'serra',weaponSkin:'sand'}));const p=battlePreferences();if(old===null)localStorage.removeItem('br3d_setup');else localStorage.setItem('br3d_setup',old);return p.characterId==='soldier-male'&&p.mapId==='serra'&&p.weaponSkin==='sand';}),'legacy avatar migration preserves map and skin');
 await page.locator('#cosmeticPreview').selectOption('glider');await page.locator('#cosmeticPreview').selectOption('weapon');await page.locator('#cosmeticPreview').selectOption('character');
 for(const id of ['weaponSkin','gliderSkin','vehicleSkin'])await page.locator('#'+id).selectOption('original');await page.locator('#emoteChoice').selectOption('wave');await page.locator('.lobbyNav [data-lobby-tab="home"]').click();
 await page.evaluate(()=>{const legacy={...defaultBinds,ping:'KeyB',reload:'KeyX',heal:'KeyH',wall:'Mouse1',shield:'KeyP'};localStorage.setItem('br3d_binds',JSON.stringify(legacy));localStorage.removeItem('br3d_control_schema');});
 await page.reload();await page.waitForFunction(()=>window.BattleAssets&&window.BattleMenu&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 assert(await page.evaluate(()=>binds.ping==='Mouse1'&&binds.reload==='KeyR'&&binds.heal==='KeyH'&&binds.wall==='KeyQ'&&binds.shield==='Digit9'&&new Set(Object.values(binds)).size===Object.keys(binds).length),'migration preserves non-conflicting bindings');
 await page.locator('.lobbyNav [data-lobby-tab="settings"]').click();
 assert.equal(await page.locator('.fzLobbyTabs button').count(),7);
 await page.locator('[data-fz-lobby-tab="camera"]').click();
 await page.locator('#menuPanels [data-fz-setting="fpp"]').fill('96');
 assert.equal(await page.evaluate(()=>FortzoneSettings.get('fpp')),96);
 await page.locator('#menuPanels .panel:not([hidden]) .fzResetCategory').click();
 assert.equal(await page.evaluate(()=>FortzoneSettings.get('fpp')),75);
 await page.locator('[data-fz-lobby-tab="keys"]').click();
 assert.equal(await page.locator('[data-bind="reload"]').textContent(),'R');
 assert.equal(await page.locator('[data-bind="ping"]').textContent(),'Clique da roda do mouse');
 await page.locator('#resetBinds').click();
 if(!(await page.locator('[data-lobby-panel="home"]').isVisible()))await page.locator('.lobbyNav [data-lobby-tab="home"]').click();await page.locator('.lobbyCard [data-lobby-tab="maps"]').click();
 assert.equal(await page.locator('#mapChoices .mapArt img').count(),5);
 assert.deepEqual(await page.locator('#mapChoices [data-map-id]').evaluateAll(cards=>cards.map(b=>b.dataset.mapId).sort()),['classic','costa','islands','serra','tropical']);
 assert.equal(await page.locator('.lobbyNav [data-lobby-tab="maps"],.lobbyNav [data-lobby-tab="characters"]').count(),0);
 assert.equal(await page.locator('.lobbyHeading').textContent(),'LOBBY');

 assert.equal(await page.locator('.cinematicLobby button').evaluateAll(bs=>bs.filter(b=>b.textContent.includes('→')).length),0);
 await page.waitForFunction(()=>[...document.querySelectorAll('#mapChoices .mapArt img')].every(i=>i.complete&&i.naturalWidth>0));
 for(const id of ['classic','tropical','islands']){
  await page.locator('[data-map-id="'+id+'"]').click();
  assert(await page.locator('[data-lobby-panel="home"]').evaluate((e,id)=>e.style.getPropertyValue('--lobby-scene').includes(id+'.webp'),id));
 }
 await page.locator('[data-map-id="serra"]').click();
 await page.waitForFunction(()=>BattleAssets.scans.length===15&&!document.querySelector('#playBtn').disabled,null,{timeout:240000});
 assert(await page.locator('[data-lobby-panel="home"]').evaluate(e=>e.style.getPropertyValue('--lobby-scene').includes('serra.webp')));
 await page.locator('.lobbyNav [data-lobby-tab="home"]').click();
 await page.screenshot({timeout:120000,path:'battle-1.5.59-lobby.png'});
 if(!(await page.locator('[data-lobby-panel="home"]').isVisible()))await page.locator('.lobbyNav [data-lobby-tab="home"]').click();await page.locator('.lobbyCard [data-lobby-tab="maps"]').click();
 await page.screenshot({timeout:120000,path:'battle-1.5.59-maps.png'});
 const checks=await page.evaluate(()=>{
  selectBattleMap('serra');
  return BattleAssets.scans.map(s=>{
   const b=new THREE.Box3().setFromObject(s.root),anchor=Math.abs(s.floorAnchor+s.base-s.groundBase)<1e-5;
   let floors=0,walls=0,support=0,clearFloors=0;
   if(s.rebuiltOffice)return {id:s.id,decorative:s.decorative,rebuilt:true,floors:0,walls:0,support:0,clearFloors:0,anchor,boundsFinite:[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite)};
   for(let i=0;i<s.floors.length;i++){
    const x=s.x+((i%s.resolution+.5)/s.resolution-.5)*s.width,z=s.z+((Math.floor(i/s.resolution)+.5)/s.resolution-.5)*s.depth;
    if(s.floors[i].length&&floors<20){const y=s.base+s.floors[i][0];if(!BattleAssets.solidAt(x,z,y))throw Error('Piso sem colisão: '+s.id);floors++;}
    if(s.urban&&s.floors[i].length&&s.floors[i].some(v=>Math.abs(v-s.urbanFloorRaw)<=.15)){
     const y=s.base+s.floors[i].find(v=>Math.abs(v-s.urbanFloorRaw)<=.15);
     if(arenaMeshHeight(x,z)>y+.20||Math.abs(arenaMeshHeight(x,z)-s.urbanTerrainY)>.10)throw Error('Terreno invade piso: '+s.id+' '+x+','+z);
     clearFloors++;
    }
    const w=s.walls[i].find(([a,b])=>b-a>1.5);
    if(w&&walls<20){if(!BattleAssets.blockedAt(x,z,s.base+w[0],.12,1.5))throw Error('Parede sem colisão: '+s.id);walls++;}
    if(support<20&&BattleAssets.supportAt(s,x,z)!==null)support++;
   }
   if(s.decorative&&(floors||walls))throw Error('Decoração sólida: '+s.id);
   return {id:s.id,decorative:s.decorative,floors,walls,support,clearFloors,anchor,boundsFinite:[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite)};
  });
 });
 assert.equal(checks.filter(s=>!s.decorative).length,15);
 for(const s of checks){assert(s.anchor&&s.boundsFinite,s.id);if(!s.decorative&&!s.rebuilt)assert(s.floors||s.walls,'Cenário sem colisões: '+s.id);}
 console.log(JSON.stringify(checks));
 if(!(await page.locator('[data-lobby-panel="home"]').isVisible()))await page.locator('.lobbyNav [data-lobby-tab="home"]').click();await page.locator('.lobbyCharacter [data-lobby-tab="characters"]').click();
 await page.locator('[data-character-id="soldier-male"]').click();
 await page.locator('.lobbyNav [data-lobby-tab="settings"]').click();
 assert.equal(await page.locator('.fixedControlsList').filter({hasText:'Soltar paraquedas'}).locator('kbd').textContent(),'F');
 await page.screenshot({timeout:120000,path:'battle-1.5.59-settings.png'});
 await page.locator('[data-fleet-bind="boost"]').click();await page.keyboard.press('KeyY');
 assert.equal(await page.evaluate(()=>FleetControls.keys.boost),'KeyY');
 await page.locator('[data-fleet-bind="brake"]').click();await page.keyboard.press('KeyY');
 assert.equal(await page.evaluate(()=>FleetControls.keys.brake),'Space');
 await page.locator('[data-bind="heal"]').click();await page.keyboard.press('KeyH');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('br3d_binds')).heal),'KeyH');
 await page.locator('[data-bind="shield"]').click();await page.keyboard.press('KeyH');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('br3d_binds')).shield),'Digit9');
 await page.locator('[data-lobby-panel="settings"] .lobbyConfirm').click();
 await page.reload();await page.waitForFunction(()=>window.BattleAssets&&window.BattleMenu&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 await page.locator('.lobbyNav [data-lobby-tab="settings"]').click();
 assert.equal(await page.locator('[data-fleet-bind="boost"]').textContent(),'Y');
 assert.equal(await page.locator('[data-bind="heal"]').textContent(),'H');
 await page.locator('#resetBinds').click();assert.equal(await page.locator('[data-bind="heal"]').textContent(),'0');
 if(!(await page.locator('[data-lobby-panel="home"]').isVisible()))await page.locator('.lobbyNav [data-lobby-tab="home"]').click();await page.locator('.lobbyCard [data-lobby-tab="maps"]').click();await page.locator('[data-map-id="serra"]').click();
 await page.locator('.lobbyNav [data-lobby-tab="settings"]').click();
 await page.locator('[data-fz-lobby-tab="camera"]').click();
 await page.locator('#lobbyCamera').selectOption('first');
 assert.equal(await page.evaluate(()=>localStorage.getItem('br3d_camera')),'first');
 await page.locator('#lobbyCamera').selectOption('third');
 await page.locator('.lobbyNav [data-lobby-tab="home"]').click();
 assert.equal(await page.locator('#lobbyMapName').textContent(),'Vale dos cenários');
 assert.equal(await page.locator('#lobbyCharacterName').textContent(),'Soldado realista · masculino');
 await page.screenshot({timeout:120000,path:'battle-1.5.59-lobby.png'});
 await page.locator('#playBtn').click();
 await page.locator('#menu').waitFor({state:'hidden',timeout:180000});
 if(await page.locator('#menu').isVisible())throw Error(await page.locator('#assetStatus').textContent());
 // Real Chromium capture, explicit recovery after denied/lost capture, and relative input.
 await page.bringToFront();
 await page.evaluate(()=>{document.exitPointerLock();});
 await page.waitForFunction(()=>!document.pointerLockElement&&!document.querySelector('#lockHint').classList.contains('hidden'));
 await page.evaluate(()=>{window.originalCapture=canvas.requestPointerLock;canvas.requestPointerLock=()=>Promise.reject(new Error('test denial'));});
 await page.locator('#lockHint').click();
 assert(await page.evaluate(()=>!document.pointerLockElement&&!document.documentElement.classList.contains('fortzone-mouse-locked')));
 assert(await page.locator('#lockHint').isVisible());
 await page.evaluate(()=>{canvas.requestPointerLock=window.originalCapture;delete window.originalCapture;});
 await page.locator('#lockHint').click();
 await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#game')&&document.documentElement.classList.contains('fortzone-mouse-locked'),null,{timeout:15000});
 assert.equal(await page.locator('#game').evaluate(e=>getComputedStyle(e).cursor),'none');
 assert(await page.evaluate(()=>{const before=game.player.phase==='bus'?game.flightView.yaw:game.camYaw;document.dispatchEvent(new MouseEvent('mousemove',{movementX:32,movementY:8}));return (game.player.phase==='bus'?game.flightView.yaw:game.camYaw)!==before;}),'relative camera movement while captured');
 await page.evaluate(()=>toggleInventory(false));
 await page.waitForFunction(()=>!document.pointerLockElement&&!document.documentElement.classList.contains('fortzone-mouse-locked'));
 assert.notEqual(await page.locator('#game').evaluate(e=>getComputedStyle(e).cursor),'none');
 assert(await page.locator('#inventory').isVisible());
 await page.evaluate(()=>toggleInventory(false));
 await page.locator('#lockHint').click();
 await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#game'));
 await page.evaluate(()=>document.exitPointerLock());
 await page.waitForFunction(()=>!document.pointerLockElement&&!document.querySelector('#lockHint').classList.contains('hidden'));
 console.log('PASS: real pointer lock, denied capture recovery, relative camera, inventory releases and recapture.');
 const orbit=await page.evaluate(()=>{
  const previous=game.player.phase,flight={...game.flightView},yaw=game.camYaw,pitch=game.camPitch,heading=game.bus.group.rotation.y,route=game.bus.dir.clone();
  game.player.phase='bus';
  game.flightView={yaw:0,pitch:0};updateCamera();const a=camera.position.clone().sub(game.bus.group.position);
  game.flightView.yaw=Math.PI/2;updateCamera();const b=camera.position.clone().sub(game.bus.group.position);
  game.flightView.yaw=Math.PI*2;updateCamera();const c=camera.position.clone().sub(game.bus.group.position);
  game.flightView.pitch=.6;updateCamera();const d=camera.position.clone().sub(game.bus.group.position);
  const result={side:a.distanceTo(b)>10,full:a.distanceTo(c)<1e-6,vertical:d.y>c.y,route:game.bus.dir.equals(route)&&game.bus.group.rotation.y===heading,aim:game.camYaw===yaw&&game.camPitch===pitch};
  game.flightView=flight;game.player.phase=previous;return result;
 });
 assert(Object.values(orbit).every(Boolean),JSON.stringify(orbit));
 console.log('PASS: câmera orbital do avião',orbit);
 const roster=await page.evaluate(()=>game.bots.map(b=>b.name));
 assert.equal(roster.length,75);assert.equal(new Set(roster).size,75);assert(roster.every(n=>!/^bot\s*\d+$/i.test(n)&&n.length>1));
 assert(roster.every((n,i)=>n.endsWith(' '+(i+1))&&!/^bot\b/i.test(n)));
 const physics=await page.evaluate(()=>{
  const p=game.player;p.phase='playing';
  const s=BattleAssets.scans.find(x=>x.id==='city');
  const i=s.walls.findIndex(w=>w.some(([lo,hi])=>hi-lo>2));
  if(i<0)throw Error('No city wall');
  const [lo]=s.walls[i].find(([lo,hi])=>hi-lo>2),x=s.x+((i%s.resolution+.5)/s.resolution-.5)*s.width,z=s.z+((Math.floor(i/s.resolution)+.5)/s.resolution-.5)*s.depth;
  return {blocked:BattleAssets.blockedAt(x,z,s.base+lo,.5,2),solid:BattleAssets.solidAt(x,z,s.base+lo+1),bots:game.bots.length};
 });
 assert(physics.blocked&&physics.solid&&physics.bots===75);
 const mobility=await page.evaluate(()=>{
  const saved=BattleAssets.scans,colliders=game.worldColliders,structures=game.build.structures;
  const checks=[];
  try{
   const mk=()=>({id:'test',x:0,z:0,width:8,depth:8,resolution:8,base:1000,terrainScan:false,floors:Array.from({length:64},()=>[3]),walls:Array.from({length:64},()=>[])});
   const entity=(x,y,z)=>({pos:{x,y,z},radius:.25,height:2,vy:0,phase:'playing'});
   const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label)};
   game.worldColliders=[];game.build.structures=[];
   let s=mk();BattleAssets.scans=[s];let p=entity(-2.5,1003,-.5);
   resolveMovement3D(p,2,0,[]);check(Math.abs(p.pos.x+.5)<1e-6,'roof walk');
   s.walls[36]=[[3,6]];p=entity(-1.5,1003,.5);resolveMovement3D(p,3,0,[]);check(p.pos.x<0,'wall blocks');
   p=entity(.1,1003,.5);resolveMovement3D(p,-.8,0,[]);check(p.pos.x<-.5,'escape overlap');
   s=mk();BattleAssets.scans=[s];for(let i=0;i<64;i++)s.floors[i]=[3+(i%8>=4?.4:0)];
   p=entity(-.6,1003,.5);resolveMovement3D(p,1.4,0,[]);check(p.pos.x>.6&&Math.abs(p.pos.y-1003.4)<1e-6,'small step');
   s.terrainScan=true;for(let i=0;i<64;i++)s.floors[i]=[3+(i%8)*.3];
   p=entity(-2.5,BattleAssets.walkSurface(s,-2.5,.5,1004),.5);resolveMovement3D(p,2,0,[]);check(p.pos.x>-.6&&p.pos.y>1003.4,'smooth slope');
   s=mk();BattleAssets.scans=[s];s.walls[36]=[[0,3]];p=entity(-1.2,1003,.5);resolveMovement3D(p,2.4,0,[]);check(p.pos.x>1,'roof above wall');
  }finally{BattleAssets.scans=saved;game.worldColliders=colliders;game.build.structures=structures;}
  return checks;
 });
 assert.equal(mobility.length,6);console.log('PASS: caminhada sobre cenários',mobility);
 const chute=await page.evaluate(()=>{
  const p=game.player;game.victory=false;p.alive=true;input.keys={};input.jumpQueued=input.pickupQueued=input.cutGliderQueued=false;
  game.frameColliders=frameCollisionList(game.worldColliders,game.build.structures);
  const x=-HALF_WORLD*.2,z=-HALF_WORLD*.1,g=groundAt(x,z,1000);
  p.pos.set(x,g+60,z);p.startFreefall();p.deployGlider();p.vy=-5.5;
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}));
  p.update(1/60);
  if(p.phase!=='freefall'||!p.gliderCut||p.glider||input.pickupQueued)throw Error('F at 60m failed');
  p.pos.set(x,g+18,z);p.startFreefall();p.deployGlider();p.vy=-5.5;
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}));
  if(!input.cutGliderQueued||input.pickupQueued)throw Error('F not routed to release');
  p.update(1/60);
  if(p.phase!=='freefall'||!p.gliderCut||p.glider||p.vy>-24)throw Error('parachute did not detach');
  p.deployGlider();if(p.glider)throw Error('parachute reopened');
  let frames=1;while(p.phase!=='playing'&&frames<90){p.update(1/60);frames++;}
  if(p.phase!=='playing'||!p.onGround||p.gliderCut||Math.abs(p.pos.y-g)>.1)throw Error('landing failed');
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}));
  if(!input.pickupQueued||input.cutGliderQueued)throw Error('F pickup not restored');
  input.pickupQueued=false;return frames/60;
 });
 assert(chute<1.2);console.log('PASS: release F at 60m and near ground, no automatic redeploy, landing in',chute,'s, pickup restored');
 const results=[];
 for(const map of ['serra','classic','tropical','islands']){
  const result=await page.evaluate(map=>{
   const check=(condition,label)=>{if(!condition)throw Error(map+': '+label)};
   startMatch({mapId:map,characterId:'soldier-male'});
   if(map==='serra'){
    const hero=game.player;const old={phase:hero.phase,hp:hero.hp,healing:hero.healing,walking:hero.walking,running:hero.running,onGround:hero.onGround};
    Object.assign(hero,{phase:'playing',hp:35,walking:false,running:false,onGround:true});
    const kit=makeHeal('medkit');
    hero.healing={item:kit,left:2.5,total:5};combatDisplay(hero,true);
    check(el.healArc.getAttribute('stroke-dashoffset')==='50'&&document.getElementById('healTime').textContent==='2.5s','medkit progress');
    check(!document.getElementById('healFill')&&getComputedStyle(document.querySelector('.healCircle')).backgroundColor==='rgba(5, 15, 23, 0.2)'&&getComputedStyle(document.getElementById('healCancel')).backgroundColor==='rgba(5, 15, 23, 0.2)','transparent circle and cancel, no horizontal bar');
    const oldSlot=hero.slots[2],oldShield=hero.shield,oldHeals=hero.matchStats.heals;
    for(const id of ['medkit','mini','escudo','bandagem']){
      hero.healing=null;hero.hp=35;hero.shield=0;const it=hero.slots[2]=makeHeal(id),uses=it.usesLeft;
      check(hero.inventoryAction({kind:'useHeal',from:2}),'start '+id);combatDisplay(hero,true);
      check(!el.healBar.classList.contains('hidden')&&el.healBar.classList.contains('shieldCast')===(it.stat==='shield')&&document.querySelector('#healIcon svg'),'visible icon and color '+id);
      input.pickupQueued=true;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',cancelable:true}));
      check(!hero.healing&&!input.pickupQueued&&hero.slots[2]===it&&it.usesLeft===uses&&hero.hp===35&&hero.shield===0&&hero.matchStats.heals===oldHeals,'cancel without consumption or pickup '+id);
      check(el.healBar.classList.contains('hidden'),'immediate HUD hide');
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',repeat:true}));check(!input.pickupQueued,'held F cannot pick up');
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));check(input.pickupQueued,'F returns to pickup');input.pickupQueued=false;
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));
    }
    hero.slots[2]=oldSlot;hero.shield=oldShield;
    const baseScale=+el.crosshair.style.scale;hero.running=true;combatDisplay(hero,true);check(+el.crosshair.style.scale>baseScale,'crosshair expands');
    hero.healing=null;combatDisplay(hero,true);check(el.healBar.classList.contains('hidden'),'cast clears');
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}));
    check(!document.getElementById('quickWheel').hidden&&document.querySelectorAll('#quickWheel span').length===6,'six quick slots');
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ'}));
    check(document.getElementById('quickWheel').hidden,'quick cancel');
    Object.assign(hero,old);
   }
   check(typeof BattleGroundCover==='undefined'&&!game.groundCover,'dynamic vegetation removed');
   check(!game.scene.children.some(o=>/^fortzone-ground-(grass|shrubs)$/.test(o.name)),'no unwanted vegetation instances');
   check(!BattleAssets.scans.some(s=>['grass-chunks','grass-patches','plants'].includes(s.id)),'no old decorative vegetation scans');
   // Synthetic wall, away from the existing city geometry. Verify escape, prevention and landing recovery.
   let spot=null;
   for(let x=-HALF_WORLD*.65;x<HALF_WORLD*.65&&!spot;x+=WORLD_SIZE/12)for(let z=-HALF_WORLD*.65;z<HALF_WORLD*.65&&!spot;z+=WORLD_SIZE/12){
     const y=groundAt(x,z,1000);
     if(nearbyColliders(game.worldColliders,x,z,4).some(a=>!a.supportOnly&&circleRectOverlapXZ(x,z,4,a)))continue;
     if(BattleAssets.blockedAt(x,z,y,4,2)||Math.abs(groundAt(x-1,z,y)-y)>.3||Math.abs(groundAt(x+1,z,y)-y)>.3)continue;
     spot={x,y,z};
   }
   check(spot,'open site for collision regression');
   const {x,y,z}=spot,wall={minX:x,maxX:x+.35,minZ:z-2,maxZ:z+2,bottom:y-1,top:y+4};
   const make=(px)=>({pos:{x:px,y,z},radius:.45,height:2,phase:'playing',vy:0});
   const stuck=make(x-.1);resolveMovement3D(stuck,-1,0,[wall]);check(stuck.pos.x<x-.45,'escape existing overlap');
   const outside=make(x-.6);resolveMovement3D(outside,1,0,[wall]);check(outside.pos.x<=x-.45+1e-6,'no wall traversal');
   const landed=make(x-.1);check(recoverLandingOverlap(landed,[wall])&&!circleRectOverlapXZ(landed.pos.x,landed.pos.z,.45,wall),'safe parachute landing');
   const corner=make(x-.05);corner.pos.z=z+1.95;check(recoverLandingOverlap(corner,[wall])&&!circleRectOverlapXZ(corner.pos.x,corner.pos.z,.45,wall),'safe landing at wall corner');
   const saved=game.frameColliders;game.frameColliders=[wall];check(!botLineClear({x:x-1,y,z},{x:x+1,y,z}),'bot cannot see through wall');game.frameColliders=saved;
   const clear=make(x-1);check(!recoverLandingOverlap(clear,[wall])&&clear.pos.x===x-1,'no relocation for clear landing');
   const imported=WEAPON_TYPES.filter(w=>w.assetId);
   for(let k=0;k<game.pickups.length;k++){
    const pk=game.pickups[k],i=pk.item;
    if(i.kind!=='weapon'||weaponClass(i)==='melee')continue;
    const box=game.pickups[k+1];
    check(i.ammo===0&&box?.item.kind==='ammo'&&box.item.id===i.typeId&&box.item.usesLeft===(i.typeId==='flare'?1:60)&&Math.hypot(pk.x-box.x,pk.z-box.z)<1&&Math.abs(pk.baseY-box.baseY)<.35,'Munição do modelo · '+i.name);
   }
   check(WEAPON_TYPES.length===44&&imported.length===44&&BattleAssets.playableWeapons.size===44,'44 playable models');
   for(const type of imported){
    const drops=game.pickups.filter(pk=>pk.item.typeId===type.id);
    check(drops.length>=2&&drops.every(pk=>Number.isFinite(pk.baseY)&&pk.detail?.userData.importedWeapon===type.assetId),'multiple actual imported drops '+type.id);
    const w=makeWeapon(type.id,RARITIES[0]),model=buildGunMesh(w);
    check(w.ammo===magazineSize(w)&&(w.ammo>0||type.baseId==="melee")&&model.userData.importedWeapon===type.assetId,'actual playable weapon '+type.id);
    check(itemArt(w).includes('<svg'),'inventory icon '+type.id);
    disposeScene(model);
   }
   const p=game.player;check(game.mapId===map,'mapa');
   for(const item of [makeWeapon('fuzil',RARITIES[0]),makeWeapon(imported[0].id,RARITIES[2]),makeHeal('medkit'),makeHeal('escudo'),makeHeal('bandagem'),makeArmor('helmet',1),makeArmor('vest',2),makeBackpack(3),makeGrenade(3),makeAttachment('optic')]){
    const pk=new Pickup(game.scene,0,0,item,0);game.pickups.push(pk);
    for(const d of [41,40,37,35,5,5.01,0,50,3]){const rot=pk.spin.rotation.y;pk.update(.1,0,{x:d,y:0,z:0});check((pk.group.parent===game.scene)===(d<40)&&pk.rarityRing.visible===(d<=5),'pickup scene distance '+map+' '+item.kind+' '+d);if(d>=40)check(pk.spin.rotation.y===rot&&game.pickups.includes(pk),'distant animation stopped and loot remains');}
    pk.remove(game.scene);game.pickups.pop();check(!pk.group.parent,'pickup cleaned');
   }

   for(const [kind,socket]of [['helmet',p.char.helmetMount],['vest',p.char.vestMount]]){
     check(socket&&socket.children.length===0,'empty armor at spawn '+kind);
     for(let level=1;level<=3;level++){
      p.armor[kind]=makeArmor(kind,level);p.refreshArmor();
      check(socket.children.length===1&&socket.children[0].userData.equipmentLevel===level,'visible armor '+kind+' '+level);
      p.armor[kind].durability=0;p.refreshArmor();
      check(socket.children.length===0,'broken armor disappears '+kind);
      p.armor[kind]=null;p.resizeInventory();p.refreshArmor();
     }
   }
const labels=game.scene.children.filter(o=>o.name==='battle-location-label');check(labels.length>=CITIES.length,'all settlements labeled');for(const label of labels){const cv=label.material.map.image,ctx=cv.getContext('2d'),pixels=ctx.getImageData(0,0,cv.width,cv.height).data;check(label.material.transparent&&label.material.depthWrite===false&&pixels[3]===0&&pixels[(cv.width-1)*4+3]===0&&pixels[(cv.width*(cv.height-1))*4+3]===0&&pixels.some((v,i)=>i%4===3&&v>0),'text-only transparent location '+label.userData.locationName);}
   // Proximity must work for every map, without removing map data.
   const savedPos=p.pos.clone(),savedMode=driverMode;
   for(const label of [labels[0],game.locationLabels.find(o=>o.name==='battle-fuel-station')]){
    check(!!label,'registered world label');
    const radius=label.name==='battle-fuel-station'?60:100;
    p.pos.set(label.position.x+radius+1,label.position.y,label.position.z);updateWorldProximity();check(!label.visible,'distant text hidden '+label.name);
    p.pos.x=label.position.x+radius-1;updateWorldProximity();check(label.visible,'near text visible '+label.name);
   }
   const zone=game.zone,view=new THREE.Vector3(zone.targetX+zone.targetRadius+110,0,zone.targetZ);
   zone.updateTargetRing(view);check(!zone.targetRing.visible,'safe hidden beyond 100m');
   view.x=zone.targetX+zone.targetRadius+40;zone.updateTargetRing(view);
   const ring=zone.targetRing,geo=ring.geometry,attr=geo.attributes.position;
   check(ring.visible&&ring.material.depthTest&&!ring.material.depthWrite&&geo.drawRange.count<zone.ringCount+1,'local safe arc with scene depth');
   for(let i=0;i<zone.ringCount;i+=Math.max(1,Math.floor(zone.ringCount/100))){
    const x=attr.getX(i),z=attr.getZ(i),ground=map==='classic'?Math.max(-.6,terrainHeight(x,z)):Math.max(0,arenaGroundBase(x,z));
    check(Math.abs(attr.getY(i)-ground-.12)<.08,'safe ground height '+map);
   }
   view.z+=10;zone.updateTargetRing(view);check(ring.geometry===geo,'cached ring geometry');
   zone.updateTargetRing(view,false);check(!ring.visible,'safe disabled');
   const panel47=document.getElementById('driverPanel'),v47=game.vehicles[0],oldVehicle=p.vehicleId,oldHidden=panel47.hidden,oldCam=camera.position.clone(),oldRot=camera.quaternion.clone();
   p.vehicleId=v47.index;panel47.hidden=false;driverMode='fixed';positionDriverPanel();const fixed=panel47.getBoundingClientRect();
   camera.position.copy(v47.group.position).add(new THREE.Vector3(0,8,-14));camera.lookAt(v47.group.position);camera.updateMatrixWorld();
   driverMode='follow';positionDriverPanel();const follow=panel47.getBoundingClientRect(),css=getComputedStyle(panel47);
   check(panel47.classList.contains('follow')&&Math.abs(follow.width/fixed.width-.6)<.02&&Math.abs(follow.height/fixed.height-.6)<.03&&css.top!=='auto','compact unstretched tracking HUD '+map);
   check(follow.left>=0&&follow.right<=innerWidth&&follow.top>=0&&follow.bottom<=innerHeight&&follow.left>fixed.left,'tracking HUD on vehicle right '+map);
   p.vehicleId=oldVehicle;driverMode=savedMode;panel47.classList.remove('follow');panel47.hidden=oldHidden;camera.position.copy(oldCam);camera.quaternion.copy(oldRot);camera.updateMatrixWorld();p.pos.copy(savedPos);updateWorldProximity();
   if(map==='serra'){
    const office=game.world.houses.find(h=>h.source==='office');check(office,'rebuilt office present');
    // Regressão 1.5.36: cada parede física do escritório precisa ter a
    // geometria correspondente realmente incluída no buffer enviado ao GPU.
    const {x:ox,z:oz,y:oy,width:ow,depth:od,height:oh}=office;
    const boxes=game.scene.children.filter(o=>o.isInstancedMesh&&o.visible&&o.geometry.type==='BoxGeometry'&&o.material.visible);
    const mat=new THREE.Matrix4(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion();
    const hasBox=(cx,cy,cz,w,h,d)=>boxes.some(mesh=>{
     for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,mat);mat.decompose(pos,rotation,scale);
      if(Math.abs(pos.x-cx)<.02&&Math.abs(pos.y-cy)<.02&&Math.abs(pos.z-cz)<.02&&Math.abs(scale.x-w)<.02&&Math.abs(scale.y-h)<.02&&Math.abs(scale.z-d)<.02)return true;
     }return false;
    });
    for(const side of [-1,1])check(hasBox(ox+side*ow/2,oy+oh/2,oz,.32,oh,od),'office side wall visible '+side);
    check(hasBox(ox,oy+oh/2,oz-od/2,ow,oh,.32),'office back wall visible');
    const segment=(ow-4)/2;
    for(const side of [-1,1])check(hasBox(ox+side*(2+segment/2),oy+oh/2,oz+od/2,segment,oh,.32),'office door jamb visible '+side);
    check(hasBox(ox,oy+oh-.55,oz+od/2,4,1.1,.32),'office lintel visible');
    check(hasBox(ox,oy-.04,oz,ow-.32,.14,od-.32),'office floor visible');
    check(hasBox(ox,oy+oh+.16,oz,ow+.8,.3,od+.8),'office roof visible');
    const scan=BattleAssets.scans.find(s=>s.id==='office');
    check(scan?.rebuiltOffice&&!BattleAssets.visitCells(scan,ox,oz,100,()=>true),'original scan collision disabled');
    check(!game.scene.children.some(o=>o.userData.sceneryCenter?.x===scan.x&&o.userData.sceneryCenter?.z===scan.z),'original scan not duplicated');
    const door=office.door,coll=game.worldColliders,makeWalker=(x,z)=>({pos:{x,y:groundAt(x,z,office.y+.2),z},radius:.45,height:2,vy:0,phase:'playing'});
    const walkerOffice=makeWalker(door.x,door.z+3);resolveMovement3D(walkerOffice,0,-5,coll);check(walkerOffice.pos.z<door.z-1,'office entrance walkable');
    resolveMovement3D(walkerOffice,0,5,coll);check(walkerOffice.pos.z>door.z+1,'office exit walkable');
    for(const dx of [-.8,.8]){
     const walker=makeWalker(door.x+dx,door.z+3);
     resolveMovement3D(walker,0,-5,coll);check(walker.pos.z<door.z-1,'office entrance offset '+dx);
     resolveMovement3D(walker,0,5,coll);check(walker.pos.z>door.z+1,'office exit offset '+dx);
    }
    console.log('PASS: office visible walls, floor, roof, no original scan collision, entrance and exit at three offsets');
    const side=makeWalker(office.x+office.width*.5+2,office.z);resolveMovement3D(side,-4,0,coll);check(side.pos.x>office.x+office.width*.5,'office wall remains solid');
    check(game.chests.some(c=>Math.abs(c.x-office.x)<office.width*.5&&Math.abs(c.z-office.z)<office.depth*.5&&c.baseY<office.y+1),'office loot reachable at floor');
    check(BattleEvents.supplyGround(office.x,office.z)===null,'no supply on office roof');
    const via=BattleAssets.scans.find(s=>s.id==='via');
    check(via.surfacePatch&&via.walls.every(w=>!w.length),'via sem paredes da base');
    for(const id of ['bridge','pedra','via','forest-road']){
     const s=BattleAssets.scans.find(s=>s.id===id);
     check(s.surfacePatch&&s.walls.every(w=>!w.length),'base nivelada '+id);
     let maxGap=0,points=0;
     s.root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/16000))){
      v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
      const gap=v.y-arenaMeshHeight(v.x,v.z);maxGap=Math.max(maxGap,gap);points++;
     }});
     check(points>0&&maxGap<.40,'geometria sem bordas suspensas '+id+' '+maxGap);
     for(let i=0;i<21;i++){
      const x=s.x+s.width*(i/20-.5),z=s.z;
      const floor=arenaGroundBase(x,z);
      check(BattleAssets.groundAt(x,z,floor-10)>=floor-.01,'sem acesso por baixo '+id);
     }
     const z=s.z,x=s.x-s.width/2-8;
     const walker={pos:{x,y:groundAt(x,z,1000),z},radius:.25,height:2,vy:0,phase:'playing'};
     resolveMovement3D(walker,12,0,game.frameColliders);
     check(walker.pos.x>x+10,'entrada caminhável '+id);
     console.log('TERRAIN '+id+' vertices '+points+' max gap '+maxGap);
    }
    for(const id of ['city','complex','complex-73','abandoned']){
     const s=BattleAssets.scans.find(s=>s.id===id);
     const inside=o=>Math.abs(o.x-s.x)<s.width/2&&Math.abs(o.z-s.z)<s.depth/2;
     const chests=game.chests.filter(inside),items=game.pickups.filter(inside);
     check(chests.length>=2&&items.length>=3,'loot distribuído '+id);
     check([...chests,...items].every(o=>Number.isFinite(o.baseY)&&Math.abs(o.group.position.y-o.baseY)<.001),'altura do loot '+id);
     console.log('LOOT '+id+': '+chests.length+' baús, '+items.length+' itens');
    }
   }check(game.vehicles.length===CITIES.length*2,'dois veículos por cidade');check(game.fuelStations.length===CITIES.length&&game.vehicles.every(v=>v.fuel===100),'fuel stations and full tanks');check(BattleVehicles.fuelAfter(50,100,0,false)===48&&BattleVehicles.fuelAfter(90,0,1,true)===100&&BattleVehicles.fuelAfter(1,100,0,false)===0,'fuel consumption and capped refill');check(game.fuelStations.every(s=>s.pumps.length===2&&s.road&&Number.isFinite(s.y)),'physical fuel station pumps');for(const station of game.fuelStations){const pump=station.pumps[0];check(BattleVehicles.fuelStation({group:{position:{x:pump.x,y:station.y,z:pump.z}}}),'refill at pump');}const vehicleWire=BattleVehicles.state();check(vehicleWire.every(v=>v.length===13&&v[8]===100),'fuel wire');const invalid=vehicleWire.map(v=>[...v]);invalid[0][8]=101;check(!BattleVehicles.receiveState(invalid),'reject invalid fuel');
   check(game.nCoins.length===10,'dez moedas');
   check(game.vehicles.every(v=>[v.width,v.height,v.length,v.group.position.y].every(Number.isFinite)&&game.worldColliders.includes(v.collider)),'veículos físicos');
   check(game.vehicles.every((v,i)=>i%2===0||v.id!==game.vehicles[i-1].id),'modelos distintos por cidade');
   check(game.bots.length===75,'75 bots');
   check(game.player.activeSlot===-1&&!game.player.weapon,'player starts unarmed');
   check(JSON.stringify(Object.fromEntries(BOT_PERSONALITIES.map(p=>[p.name,game.bots.filter(b=>b.personality===p).length])))===JSON.stringify({agressivo:20,defensivo:20,equilibrado:25,explorador:10}),'four bot personalities');
   check(game.bots.every(b=>!b.weapon&&!b.healItem&&!b.armor.helmet&&!b.armor.vest),'bots entram sem equipamento');
   check(game.bots.filter(b=>b.characterId==='soldier-male').length===38&&game.bots.filter(b=>b.characterId==='soldier-female').length===37,'38 homens e 37 mulheres');
   check(new Set(game.bots.map(b=>JSON.stringify(b.cosmetics))).size>50,'visuais variados');
   const bot=game.bots[0];bot.reactToHit({pos:{x:bot.pos.x+10,y:bot.pos.y,z:bot.pos.z}});check(bot.threatTime===3&&bot.reaction>0&&(bot.crouchTime>0||bot.vy>0),'bot reacts to damage');bot.threatTime=0;bot.crouchTime=0;bot.vy=0;bot.onGround=true;bot.coverWanted=false;bot.reaction=0;
   const patient={hp:50,healItem:makeHeal('bandagem'),healing:null};
   check(!Bot.prototype.healStep.call(patient,1),'não cura com 50 de vida');
   patient.hp=49;check(Bot.prototype.healStep.call(patient,1),'cura abaixo de 50');
   Bot.prototype.healStep.call(patient,3);check(patient.hp===64&&patient.healItem.usesLeft===2,'bandagem consumida');
   patient.hp=35;patient.healItem=makeHeal('medkit');Bot.prototype.healStep.call(patient,1);Bot.prototype.healStep.call(patient,6);check(patient.hp===100&&!patient.healItem,'kit consumido');
   const floor=battleFoundationTop(0,0,10,12,(x,z)=>5+x*.3+z*.2);
   check(floor>=7.7,'fundação acima do terreno inclinado');
   if(map!=='classic')for(const h of game.world?.houses||[]){check(h.y>=arenaGroundBase(h.x+h.width/2,h.z+h.depth/2),'piso acima da terra');}
   const trees=game.harvestables.filter(h=>h.kind==='tree');
   check(trees.length>0&&trees.every(h=>h.collider?.tree&&game.worldColliders.includes(h.collider)),'todas as árvores têm colisão');
   const tree=trees[0],a=tree.collider;
   const frame=frameCollisionList(game.worldColliders,game.build.structures);
   const local=nearbyColliders(frame,tree.x,tree.z,1);
   check(local.includes(a),'índice encontra tronco');
   if(trees.length>30)check(local.filter(c=>c.tree).length<trees.length*.15,'redução de candidatos');
   for(const h of trees.slice(0,40)){const x=h.x+.1,z=h.z-.1,r=.8;const expected=game.worldColliders.filter(c=>c.tree&&circleRectOverlapXZ(x,z,r,c));check(expected.every(c=>nearbyColliders(frame,x,z,r).includes(c)),'índice sem perda');}
   console.log('PERF '+map+': '+trees.length+' árvores, '+local.filter(c=>c.tree).length+' locais');
   check(circleRectOverlapXZ(tree.x,tree.z,.25,a),'tronco sólido');
   const walker={pos:{x:a.minX-2,y:a.bottom+.3,z:tree.z},radius:.25,height:2,vy:0,phase:'playing'};
   resolveMovement3D(walker,4,0,[a]);check(walker.pos.x<a.minX,'personagem bloqueado pelo tronco');
   const treeVehicle=game.vehicles[0];check(!BattleVehicles.footprint(treeVehicle,tree.x,tree.z,0,a.bottom+.3,[a]),'veículo bloqueado pelo tronco');
   const muzzle=new THREE.Vector3(a.minX-.4,a.bottom+1,tree.z);spawnProjectile(p,muzzle,new THREE.Vector3(1,0,0),makeWeapon('fuzil',RARITIES[0]));const projectile=game.projectiles.at(-1);updateProjectiles(.03);check(!game.projectiles.includes(projectile),'projétil bloqueado pela árvore');
   destroyHarvestable(tree);check(!game.worldColliders.includes(a),'colisão removida ao destruir árvore');
   p.phase='playing';game.frameColliders=game.worldColliders.slice();
   check(document.querySelector('#combatDock #hotbar')!==null&&document.querySelector('#combatDock #healthBar')!==null&&document.querySelector('#hudBag')!==null,'HUD central');
   check(document.querySelector('.lobbyVersion').textContent.includes('1.5.67'),'versão lobby');
   input.pickupQueued=input.interactQueued=false;
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}));check(input.pickupQueued&&!input.interactQueued,'F coleta');input.pickupQueued=false;
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));check(input.interactQueued&&!input.pickupQueued,'E interage');input.interactQueued=false;
   check(document.querySelectorAll('#hotbar .slot').length===2,'dois slots');
   check(document.getElementById('killsCount')!==null,'contador de kills');
   for(const kind of ['helmet','vest'])for(const level of [1,2,3]){
     const old=p.slots.slice();p.slots[2]=makeArmor(kind,level);
     check(p.inventoryAction({kind:'equipArmor',from:2}),'equipar '+kind+level);
     const expected=40*(1-[0,.2,.35,.5][level]);
     check(Math.abs(p.armorDamage(40,kind==='helmet')-expected)<.001,'proteção '+kind+level);
     check(p.armor[kind].durability<100,'durabilidade');
     p.armor[kind]=null;p.slots=old;p.refreshArmor();
   }
   renderInventory();check(document.querySelectorAll('#invEquipped .invCell').length===2,'inventário armas');
   positionPickupPrompt();el.interactPrompt.classList.remove('hidden');
   check(el.interactPrompt.getBoundingClientRect().bottom<=document.getElementById('combatDock').getBoundingClientRect().top-23,'aviso sem sobreposição');
   el.interactPrompt.classList.add('hidden');
   for(const kind of ['helmet','vest']){
     check(p.pickupItem(makeArmor(kind,3))&&p.armor[kind]?.level===3,'autoequipar '+kind);
     check(!p.pickupItem(makeArmor(kind,1)),'preservar proteção superior');
     p.armor[kind]=null;p.resizeInventory();p.refreshArmor();
   }
   for(const id of WEAPON_TYPES.map(w=>w.id))check(itemArt(makeWeapon(id,RARITIES[0])).includes('<svg'),'arte '+id);
   for(const h of HEAL_TYPES)check(itemArt(makeHeal(h.id)).includes('<svg'),'arte '+h.id);
   const saveSlots=p.slots.slice(),saveHp=p.hp,saveShield=p.shield;
   p.slots[2]=makeHeal('bandagem');p.hp=40;useQuickHeal('hp');check(p.healing?.item===p.slots[2],'atalho cura');p.healing=null;
   p.slots[2]=makeHeal('mini');p.shield=0;useQuickHeal('shield');check(p.healing?.item===p.slots[2],'atalho escudo');p.healing=null;
   p.slots=saveSlots;p.hp=saveHp;p.shield=saveShield;
   check(p.slots.length===5,'inventário inicial');check(p.pickupItem(makeBackpack(2))&&p.slots.length===30,'mochila nível 2');
   check(p.pickupItem(makeBackpack(3))&&p.slots.length===40,'mochila nível 3');
   check(!p.pickupItem(makeBackpack(1))&&p.slots.length===40,'não rebaixar mochila');
   const testVehicle={length:4.8,width:2,height:2,model:{rotation:{x:0,z:0}},collider:{}};
   // Exercise actual terrain on each map using repeated small movement steps.
   const traverse=(x,z,yaw,distance)=>{
    testVehicle.model.rotation.x=0;testVehicle.model.rotation.z=0;
    // The car is already moving on the hill, not looking for a flat parking spot.
    const initial=map==='classic'?terrainHeight(x,z):arenaGroundBase(x,z);
    let f=BattleVehicles.groundFit(testVehicle,x,z,yaw,initial+.045,false);if(!f)return null;
    const start=f.y;let min=f.y,max=f.y;
    for(let step=1;step<=Math.ceil(distance/.2);step++){const t=Math.min(distance,step*.2);
     testVehicle.model.rotation.x=f.pitch;testVehicle.model.rotation.z=f.roll;
     f=BattleVehicles.groundFit(testVehicle,x+Math.sin(yaw)*t,z+Math.cos(yaw)*t,yaw,f.y);
     if(!f)return null;min=Math.min(min,f.y);max=Math.max(max,f.y);
    }
    return {start,end:f.y,range:max-min};
   };
   // Find a drivable hill and drive in both directions on the real map height field.
   let hill=null;
   for(const m of MOUNTAINS){for(let i=0;i<16&&!hill;i++){
    const a=i*Math.PI/8,x=m.x+Math.sin(a)*m.r*.45,z=m.z+Math.cos(a)*m.r*.45;
    const up=traverse(x,z,a+Math.PI,12);
    if(up&&up.end-up.start>.9){
     const down=traverse(x-Math.sin(a)*12,z-Math.cos(a)*12,a,12);
     if(down&&down.start-down.end>.9)hill={up,down};
    }
   }if(hill)break;}
   check(!!hill,'subida e descida em montanha real');console.log('HILL '+map,JSON.stringify(hill));
   let crossing=null;
   if(MAP_ROADS.length){
    for(const {a,b}of MAP_ROADS){const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(!len)continue;
     for(const t of [.25,.4,.6,.75]){
      const x=a.x+dx*t,z=a.z+dz*t,angle=Math.atan2(-dz,dx);
      const trial=traverse(x-Math.sin(angle)*8,z-Math.cos(angle)*8,angle,16);
      if(trial){crossing=trial;break;}
     }if(crossing)break;
    }
    check(!!crossing,'travessia de acostamento e rua');
   }
   const fit=BattleVehicles.fitTerrain(testVehicle,[10,11,9,10.1,9.9],9.9);
   check(fit&&fit.y>=10&&fit.pitch<0,'apoio em inclinação');
   check(!BattleVehicles.fitTerrain(testVehicle,[10,16,10,10,10],10),'não subir parede vertical');
   check(!BattleVehicles.fitTerrain(testVehicle,[10,-2,10,10,10],10),'não entrar na água');
   if(map==='serra'){
    const s=BattleAssets.scans.find(s=>s.id==='abandoned');
    check(!!s,'bairro abandonado carregado');
    const kart=game.vehicles.find(v=>v.id==='kart-oopi')||game.vehicles.find(v=>v.id.startsWith('kart'))||testVehicle;
    const probe={length:kart.length,width:kart.width,height:kart.height,model:{rotation:{x:0,z:0}},collider:{}};
    let crossing=null;
    for(const axis of ['x','z'])for(const sign of [-1,1]){
     const half=(axis==='x'?s.width:s.depth)/2,other=(axis==='x'?s.depth:s.width)/2;
     for(let fraction=-.85;fraction<=.85&&!crossing;fraction+=.05){
      const x=s.x+(axis==='x'?sign*(half+10):fraction*other),z=s.z+(axis==='z'?sign*(half+10):fraction*other),yaw=axis==='x'?-sign*Math.PI/2:sign===1?Math.PI:0;
      const initial=arenaGroundBase(x,z);probe.model.rotation.x=probe.model.rotation.z=0;
      let fit=BattleVehicles.groundFit(probe,x,z,yaw,initial+.045),valid=!!fit;
      for(let i=1;i<=100&&valid;i++){
       probe.model.rotation.x=fit.pitch;probe.model.rotation.z=fit.roll;
       const xx=x+Math.sin(yaw)*i*.2,zz=z+Math.cos(yaw)*i*.2;
       fit=BattleVehicles.groundFit(probe,xx,zz,yaw,fit.y);
       valid=!!fit&&BattleVehicles.footprint(probe,xx,zz,yaw,fit.y,game.frameColliders,fit);
      }
      if(valid)crossing={axis,sign,fraction};
     }
    }
    check(!!crossing,'acesso real do kart ao bairro abandonado sem atravessar paredes');console.log('PASS: acesso abandoned',JSON.stringify(crossing));
   }
   toggleBigMap();check(bigMapOpen&&!el.bigMap.classList.contains('hidden'),'mapa tático aberto');
   check(document.getElementById('tacMapName').textContent===ACTIVE_MAP.name,'mapa tático usa mapa atual');
   check(document.getElementById('tacGrid').textContent.startsWith('Posição '),'posição real no mapa');
   document.getElementById('tacPlus').click();check(BattleTacticalMap.zoom>1,'zoom');
   toggleBigMap();check(!bigMapOpen&&el.bigMap.classList.contains('hidden'),'mapa fechado');
   const v=game.vehicles[0];p.pos.copy(v.group.position);check(BattleVehicles.interact(p),'entrar no veículo');check(p.vehicleId===v.index&&v.driver===p,'motorista');
   check(BattleVehicles.drive(p,.016),'controle do veículo');
   const healSave={slots:p.slots.slice(),hp:p.hp,shield:p.shield,heals:p.matchStats.heals};
   for(const id of ['bandagem','medkit','mini','escudo']){
    p.hp=30;p.shield=0;p.slots[2]=makeHeal(id);const item=p.slots[2],uses=item.usesLeft;
    check(p.inventoryAction({kind:'useHeal',from:2}),'iniciar cura no veículo '+id);
    p.update(.05);check(p.healing&&p.healing.left<item.castTime&&item.usesLeft===uses,'tempo de cura no veículo '+id);
    p.healing.left=.01;p.update(.02);check(!p.healing&&item.usesLeft===uses-1,'concluir cura no veículo '+id);
   }
   p.slots=healSave.slots;p.hp=healSave.hp;p.shield=healSave.shield;p.matchStats.heals=healSave.heals;p.refreshHeld();

   const pressV=(repeat=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',key:'v',repeat,bubbles:true,cancelable:true}));
   p.firstPerson=false;p.vehicleFirstPerson=false;pressV();check(p.vehicleFirstPerson&&!p.firstPerson,'V no veículo');
   pressV(true);check(p.vehicleFirstPerson,'V não repete ao segurar');
   check(BattleVehicles.leave(p,true)&&p.vehicleId===-1,'sair do veículo');
   check(!p.firstPerson&&!p.vehicleFirstPerson,'restauração da câmera a pé');
   check(!circleRectOverlapXZ(p.pos.x,p.pos.z,p.radius,v.collider),'fora da colisão do veículo após sair');
   check(!BattleVehicles.current(p)&&v.driver!==p&&v.passenger!==p&&p.onGround&&p.height===2,'estado de caminhada restaurado');
   const exit=p.pos.clone(),away=exit.clone().sub(v.group.position);away.y=0;away.normalize();
   resolveMovement3D(p,away.x*.5,away.z*.5,game.frameColliders);
   check(p.pos.distanceTo(exit)>.25,'andar imediatamente após desembarque');
   pressV();check(p.firstPerson,'V primeira pessoa');pressV();check(!p.firstPerson,'V terceira pessoa');
   const priorSlots=p.slots.slice(),priorSlot=p.activeSlot;
   const right=(type)=>canvas.dispatchEvent(new MouseEvent(type,{button:2,bubbles:true,cancelable:true}));
   p.slots[0]=makeWeapon('sniper',RARITIES[0]);p.slots[1]=makeWeapon('fuzil',RARITIES[0]);p.selectUnarmed();p.selectSlot(0);
   const savedWeapon=p.weapon;p.selectSlot(0);check(p.activeSlot===-1&&!p.weapon&&p.slots[0]===savedWeapon,'holster keeps weapon');p.firstPerson=true;updateFirstPersonView();check(game.fpView.group.children.some(o=>o.userData.viewHands),'unarmed first-person hands');const left=()=>canvas.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,cancelable:true}));
   p.punchCooldown=0;left();p.tickFists(.016,true);check(!p.punchT,'no punch without guard');
   right('mousedown');p.tickFists(.016,true);check(p.fistGuard,'right mouse guard');left();p.tickFists(.016,true);check(p.punchT>0,'right plus left punch');updateFirstPersonView();
   window.dispatchEvent(new MouseEvent('mouseup',{button:2}));window.dispatchEvent(new MouseEvent('mouseup',{button:0}));p.tickFists(.016,true);check(!p.fistGuard&&!p.punchT,'release instantly exits guard');
   p.selectSlot(0);check(p.weapon===savedWeapon,'same slot re-equips');p.firstPerson=false;
   for(const first of [false,true]){
    p.firstPerson=first;right('mousedown');check(sniperAiming(),'mira exclusiva sniper');
    for(let i=0;i<30;i++)renderSniper(1/60);
    updateCamera();updateFirstPersonView();
    check(camera.fov<28&&!p.mesh.visible&&!document.getElementById('sniperScope').classList.contains('hidden'),'zoom e retículo');
    right('mouseup');for(let i=0;i<30;i++)renderSniper(1/60);updateCamera();
    check(!sniperAiming()&&camera.fov>74&&p.firstPerson===first&&document.getElementById('sniperScope').classList.contains('hidden'),'restaurar perspectiva e zoom');
   }
   p.firstPerson=false;right('mousedown');p.selectSlot(1);renderSniper(1/60);check(!sniperAiming(),'troca de arma fecha mira');
   for(const id of ['fuzil','lmg','pistola']){
    p.slots[1]=makeWeapon(id,RARITIES[0]);p.selectUnarmed();p.selectSlot(1);
    right('mousedown');check(standardAiming()&&!sniperAiming(),'mira '+id);
    for(let i=0;i<30;i++)renderSniper(1/60);
    updateCamera();updateFirstPersonView();
    check(camera.fov<(id==='pistola'?61:50)&&camera.fov>45&&game.fpView.group.visible&&game.fpView.group.children.some(o=>o.userData.viewHands)&&document.getElementById('sniperScope').classList.contains('hidden'),'mira visual '+id);
    canvas.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));check(input.mouseDown,'disparo durante mira '+id);
    window.dispatchEvent(new MouseEvent('mouseup',{button:0}));right('mouseup');
    for(let i=0;i<30;i++)renderSniper(1/60);updateCamera();
    check(!standardAiming()&&camera.fov>74&&!p.firstPerson,'restaura visão '+id);
   }
   const sampleHeight=(x,z)=>-4+Math.sin(x)*.2;
   check(battleFoundationBottom(0,0,10,10,2,sampleHeight)<-4,'fundação cobre desnível');
   const testScene=new THREE.Scene(),testColliders=[],owned=[];
   const ramp=battleDoorApproach(testScene,0,0,2,()=>0,testColliders,owned);
   check(!!ramp&&testColliders.length===1&&owned[0]===testColliders[0],'rampa visível e colisão');
   const approach=testColliders[0];
   check(Math.abs(approach.surfaceY(0,approach.minZ)-2)<.001&&Math.abs(approach.surfaceY(0,approach.maxZ))<.001,'extremos da rampa');
   ramp.geometry.dispose();ramp.material.dispose();
   p.selectSlot(0);right('mousedown');toggleBigMap();renderSniper(1/60);check(!sniperAiming(),'mapa fecha mira');toggleBigMap();
   p.slots=priorSlots;p.activeSlot=priorSlot;p.refreshHeld();releaseSniper();camera.fov=75;camera.updateProjectionMatrix();
   let painted=0;v.model.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.map?.image||m.vertexColors||m.color?.getHex()!==0xffffff)painted++;}});
   check(painted>0,'materiais coloridos');
   for(const c of game.nCoins){p.pos.set(c.x,c.y-.82,c.z);BattleCoins.collect(p);BattleCoins.collect(p);}
   check(p.nCoinCollected===10&&BattleCoins.mask()===1023,'10 moedas únicas');
   p.firstPerson=true;updateCamera();check(!p.mesh.visible,'primeira pessoa');p.firstPerson=false;updateCamera();
   return {map,vehicles:game.vehicles.length,coins:p.nCoinCollected,slots:p.slots.length,hill,crossing};
  },map);
  results.push(result);
 }
 console.log('PASS: mapas, veículos, inventário, câmera e moedas',JSON.stringify(results));
 // Capture actual WebGL output, not an illustrative mockup.
 for(const mode of ['free','guard','weapon','ads','grenade']){
  const image=await page.evaluate(mode=>{
   matchPreparing=true;const p=game.player;p.alive=true;p.phase='playing';p.firstPerson=true;const savedSlot=p.slots[0];p.selectUnarmed();
   p.punchT=0;p.prone=false;p.fistGuard=mode==='guard';p.walking=false;p.running=false;
   if(mode==='weapon'||mode==='ads'){p.slots[0]=makeWeapon('fuzil',RARITIES[0]);p.selectSlot(0);if(mode==='ads'){scopeItem=p.weapon;scopeHeld=true;}}
   if(mode==='grenade'){BattleEvents.action(p,{kind:'equip'});if(p.visualItem()?.kind!=='grenade')throw Error('grenade capture not equipped');}
   updateCamera();for(let i=0;i<40;i++){renderSniper(1/60);updateFirstPersonView(1/60);}
   camera.updateMatrixWorld();renderer.render(game.scene,camera);
   const capture=canvas.toDataURL('image/png');scopeHeld=false;scopeItem=null;BattleEvents.stow(p);p.selectUnarmed();p.slots[0]=savedSlot;p.refreshHeld();return capture;
  },mode);
  assert(image.length>10000,'actual WebGL hands capture');
  await fs.writeFile('battle-1.5.59-hands-'+mode+'.png',Buffer.from(image.split(',')[1],'base64'));
 }
 await page.evaluate(()=>{game.player.fistGuard=false;game.player.firstPerson=false;matchPreparing=false;});

 // Pause simulation only for deterministic DOM interaction testing, leaving the actual handlers intact.
 await page.evaluate(()=>{matchPreparing=true;const p=game.player;p.phase='playing';p.alive=true;p.hp=40;p.slots[2]=makeHeal('bandagem');p.slots[3]=makeHeal('mini');p.shield=0;p.healing=null;if(!invOpen)toggleInventory();document.exitPointerLock();renderInventory();});

 await page.waitForFunction(()=>!document.pointerLockElement);
 const row=page.locator('#invSlots [data-idx="2"]'), actions=row.locator('.invHoverActions');
 // Deliver actual DOM pointer events at hit-tested viewport coordinates. Headless WebGL
 // pointer-lock recovery has not delivered native Playwright hover reliably.
 const point=async locator=>{const b=await locator.boundingBox();assert(b);return {x:b.x+12,y:b.y+12}};
 const move=async ({x,y})=>{await page.mouse.move(x,y);await page.evaluate(({x,y})=>{const target=document.elementFromPoint(x,y);if(!target)throw Error('pointer target absent');target.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:y,pointerType:'mouse'}));},{x,y});};
 await move({x:1,y:1});await actions.waitFor({state:'hidden'});
 await move(await point(row));await actions.waitFor({state:'visible'});
 assert.equal(await actions.locator('button').count(),2);
 await move({x:1,y:1});await actions.waitFor({state:'hidden'});
 await move(await point(row));await actions.getByRole('button',{name:'Usar',exact:true}).evaluate(b=>b.click());
 assert(await page.evaluate(()=>game.player.healing?.item.id==='bandagem'));
 const shieldRow=page.locator('#invSlots [data-idx="3"]');
 await move(await point(shieldRow));await shieldRow.getByRole('button',{name:'Descartar',exact:true}).evaluate(b=>b.click());
 assert(await page.evaluate(()=>game.player.slots[3]===null));
 await page.evaluate(()=>{game.player.slots[4]=makeHeal('medkit');renderInventory();const row=document.querySelector('#invSlots [data-idx="4"]');const dt=new DataTransfer();row.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt}));const target=document.elementFromPoint(12,12);target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,clientX:12,clientY:12,dataTransfer:dt}));});
 assert(await page.evaluate(()=>game.player.slots[4]===null),'arrastar fora descarta item');
 await page.evaluate(()=>{game.player.slots[4]=makeHeal('medkit');renderInventory();const row=document.querySelector('#invSlots [data-idx="4"]');const dt=new DataTransfer();row.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt}));document.getElementById('invNearPanel').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));});
 assert(await page.evaluate(()=>game.player.slots[4]===null),'arrastar para Proximidades descarta item');
 console.log('PASS: descarte por arraste fora e em Proximidades (eventos DOM)');
 await page.screenshot({timeout:120000,path:'battle-1.5.59-inventory.png'});
 await page.evaluate(()=>{game.player.healing=null;if(invOpen)toggleInventory(false);matchPreparing=false;});
 console.log('PASS: hover mostra ações, saída oculta, usar e descartar funcionam');
 await page.evaluate(()=>{matchPreparing=true;const p=game.player;p.phase='playing';p.alive=true;p.pickupItem(makeArmor('helmet',3,64));p.pickupItem(makeArmor('vest',2,81));p.slots.fill(null);p.slots[0]=makeWeapon('fuzil',RARITIES[0]);p.slots[39]=makeHeal('medkit');p.refreshArmor();if(!invOpen)toggleInventory();document.exitPointerLock();renderInventory();});
 assert(await page.evaluate(()=>BattleInventoryArt.equipment.join(',')==='3,2,3'&&game.player.char.helmetMount.children[0]?.userData.equipmentLevel===3&&game.player.char.vestMount.children[0]?.userData.equipmentLevel===2),'actual inventory meshes match gameplay equipment');
 await page.screenshot({timeout:120000,path:'battle-1.5.59-equipped.png'});
 assert(await page.evaluate(()=>BattleInventoryArt.id===game.player.characterId&&document.querySelectorAll('.invGearStack .gearModel').length===3&&[...document.querySelectorAll('.invGearStack .gearModel')].every(i=>i.src.startsWith('data:image/png'))),'inventory uses selected real model and 3D equipment images');
 const rot=await page.evaluate(()=>{const before=BattleInventoryArt.rotation;document.getElementById('invRotate').click();return BattleInventoryArt.rotation-before;});assert(Math.abs(rot-Math.PI)<.001,'inventory rotate');
 await move({x:1,y:1});await page.locator('#inv-helmet .equipmentActions').waitFor({state:'hidden'});
 await move(await point(page.locator('#inv-helmet')));await page.locator('#inv-helmet .equipmentActions').waitFor({state:'visible'});assert.equal(await page.locator('#inv-helmet .equipmentActions button').textContent(),'Retirar capacete');await page.locator('#inv-helmet .equipmentActions button').evaluate(b=>b.click());
 assert(await page.evaluate(()=>!game.player.armor.helmet&&game.player.char.helmetMount.children.length===0&&BattleInventoryArt.equipment[0]===0&&game.pickups.some(pk=>pk.item.kind==='helmet'&&pk.item.level===3&&pk.item.durability===64)),'helmet hover discard retains durability');
 const dragGear=async selector=>page.evaluate(selector=>{const row=document.querySelector(selector),dt=new DataTransfer();row.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt}));const r=document.getElementById('inventory').getBoundingClientRect(),x=Math.max(1,r.left/2),y=Math.max(1,r.top/2);document.elementFromPoint(x,y).dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,clientX:x,clientY:y,dataTransfer:dt}));},selector);
 await dragGear('#inv-vest');assert(await page.evaluate(()=>!game.player.armor.vest&&game.player.char.vestMount.children.length===0&&BattleInventoryArt.equipment[1]===0&&game.pickups.some(pk=>pk.item.kind==='vest'&&pk.item.level===2&&pk.item.durability===81)),'vest drag discard');
 await page.evaluate(()=>{const p=game.player,medkit=p.slots.find(it=>it?.id==='medkit');p.slots.fill(null,2);p.slots[39]=medkit;for(let i=2;i<6;i++)p.slots[i]=makeHeal('mini');renderInventory();});
 await page.evaluate(()=>{window.inventoryOverflowMedkit=game.player.slots[39];window.inventoryOverflowMini=game.player.slots[5];});
 await dragGear('#bagInfo');assert(await page.evaluate(()=>{const p=game.player;return p.backpackLevel===0&&p.slots.length===5&&p.slots[0]?.kind==='weapon'&&p.slots.slice(2).every(i=>i?.id==='mini')&&p.char.packMount.children.length===0&&game.pickups.some(pk=>pk.item.kind==='backpack'&&pk.item.level===3)&&game.pickups.some(pk=>pk.item===window.inventoryOverflowMedkit)&&game.pickups.some(pk=>pk.item===window.inventoryOverflowMini);}), 'bag discard compacts and drops overflow without item loss');
 await page.evaluate(()=>{const p=game.player;p.pickupItem(makeBackpack(3));p.refreshArmor();if(invOpen)toggleInventory(false);matchPreparing=false;});
 console.log('PASS: discard equipment by hover and drag, capacity overflow, durable drops and backpack removal');

 await page.keyboard.press('m');
 await page.locator('#bigMap').waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.pointerLockElement);
 const mapCanvas=page.locator('#bigMapCanvas'),rect=await mapCanvas.boundingBox();
 // Exercise actual map pointer handlers in the same deterministic DOM mode as inventory.
 await mapCanvas.evaluate(cv=>{const r=cv.getBoundingClientRect(),x=r.left+r.width*.6,y=r.top+r.height*.45;
 for(const type of ['pointerdown','pointerup'])cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0,pointerId:1,pointerType:'mouse'}));});
 assert(await page.evaluate(()=>!!BattleTacticalMap.waypoint),'map waypoint via DOM pointer events');
 assert((await page.locator('#tacDestination').textContent()).includes(' m'));
 await page.locator('#tacCenter').evaluate(b=>b.click());assert(await page.evaluate(()=>BattleTacticalMap.zoom>=2));
 await page.screenshot({timeout:120000,path:'battle-1.5.59-tactical.png'});
 await page.locator('#tacClear').evaluate(b=>b.click());assert.equal(await page.evaluate(()=>BattleTacticalMap.waypoint),null);
 await page.locator('#tacClose').evaluate(b=>b.click());await page.locator('#bigMap').waitFor({state:'hidden'});
 console.log('PASS: mapa M, marcador, distância, centralização e limpeza');

 await page.screenshot({timeout:120000,path:'battle-1.5.59-smoke.png'});
 const aimVisual=await page.evaluate(()=>{const scene=new THREE.Scene(),guide=BattleEvents.makeAimGuide(scene),points=Array.from({length:25},(_,i)=>new THREE.Vector3(i*.1,Math.sin(i/24*Math.PI),i*.15));BattleEvents.drawAimGuide(guide,points);const matrix=new THREE.Matrix4();guide.tube.getMatrixAt(12,matrix);const result={visible:guide.root.visible,segments:guide.tube.count,color:guide.tube.material.color.getHex(),ring:guide.marker.children.some(o=>o.geometry.type==='RingGeometry'),endpoint:guide.marker.position.distanceTo(points[24]),finite:matrix.elements.every(Number.isFinite)};disposeScene(scene);return result;});
 assert(aimVisual.visible&&aimVisual.segments===24&&aimVisual.color===0xff303d&&aimVisual.ring&&aimVisual.endpoint<.04&&aimVisual.finite,'red 3D visual guide and ground ring');
 console.log('PASS: red throwable guide and ground ring');
 const perf=await page.evaluate(()=>{const original=document.getElementById('battleResolution'),saved=original.value;original.value='0.75';original.dispatchEvent(new Event('change'));const pixelRatio=renderer.getPixelRatio();original.value=saved;original.dispatchEvent(new Event('change'));const toggle=document.getElementById('battlePerformanceToggle');toggle.checked=true;toggle.dispatchEvent(new Event('change'));BattlePerformance.sample(performance.now()+2000,16.667,true);const meter=document.getElementById('battlePerformance'),visible=!meter.hidden;const compact=/^\d+ FPS · \d+(?:\.\d+)? ms$/.test(meter.textContent),translucent=getComputedStyle(meter).backgroundColor==='rgba(5, 15, 23, 0.2)';toggle.checked=false;toggle.dispatchEvent(new Event('change'));return {pixelRatio,visible,compact,translucent,summary:BattlePerformance.summary(Array(60).fill(1000/60)),invalid:BattlePerformance.summary([0,NaN,Infinity]),restored:renderer.getPixelRatio()===BattlePerformance.ratio(saved,devicePixelRatio)};});
 assert(perf.pixelRatio===.75&&perf.visible&&perf.compact&&perf.translucent&&perf.summary.fps===60&&perf.summary.meanMs===16.7&&perf.invalid===null&&perf.restored,'FPS monitor and render-scale setting');
 console.log('PASS: performance diagnostics and render scale',perf);
 const viewMotion=await page.evaluate(()=>{const state={ads:0,raise:0};const samples=[];for(let i=0;i<90;i++)samples.push(battleViewPose(state,{dt:1/60,aim:true}));const aimed=samples.at(-1);const reload=battleViewPose(state,{dt:1/60,aim:true,reload:.65});let normal;for(let i=0;i<90;i++)normal=battleViewPose(state,{dt:1/60,aim:false});return {first:samples[0].ads,aimed,reload,normal};});
 assert(viewMotion.first>0&&viewMotion.first<1&&Math.abs(viewMotion.aimed.ads-1)<.001,'smooth ADS');assert(viewMotion.reload.turn===1&&viewMotion.normal.turn===0&&Math.abs(viewMotion.normal.ads)<.001,'reload visual and ADS recovery');
 const equipmentModels=await page.evaluate(()=>{
  const out=[];
  for(let level=1;level<=3;level++)for(const kind of ['helmet','vest','backpack']){
   const item=kind==='backpack'?buildBackpackMesh(level):buildArmorMesh(makeArmor(kind,level));
   let meshCount=0,finite=true;item.traverse(o=>{if(o.isMesh){meshCount++;o.geometry.computeBoundingBox();finite=finite&&o.geometry.boundingBox.getSize(new THREE.Vector3()).toArray().every(Number.isFinite);}});
   out.push({kind,level,id:item.userData.equipmentKind,skin:item.userData.equipmentSkin,meshCount,finite});disposeScene(item);
  }
  return out;
 });
 assert(equipmentModels.length===9&&equipmentModels.every(x=>x.id===x.kind&&x.skin==='original'&&x.meshCount>3&&x.finite),'nine original equipment level variants use valid meshes');
 console.log('PASS: realistic equipment level variants',equipmentModels);
 const previewAssetAudit=await page.evaluate(()=>{
  const ids=Array.from(document.querySelectorAll('#weaponPreviewOptions option'),o=>o.value.slice(8));
  return ids.map(id=>{
   const item=makeWeapon(id,RARITIES[0]),a=buildGunMesh(item),b=buildGunMesh(item,'neon');
   const g=a.children.find(o=>o.isMesh),other=b.children.find(o=>o.isMesh);
   const valid=!!a.getObjectByName('FZ_grip')&&g.geometry===other.geometry&&g.material!==other.material&&!!g.material.normalMap;
   disposeScene(a);disposeScene(b);return {id,valid};
  });
 });
 assert(new Set(previewAssetAudit.map(a=>a.id)).size===44&&previewAssetAudit.every(a=>a.valid),'44 textured and independently paintable props');
 const importedUse=await page.evaluate(()=>{
  const p=game.player,old=p.slots.slice(),active=p.activeSlot,phase=p.phase;
  p.phase='playing';const ids=WEAPON_TYPES.filter(w=>w.assetId).map(w=>w.id);
  for(const id of ids){
   p.slots.fill(null);const w=makeWeapon(id,RARITIES[0]);
   if(!p.pickupItem(w))throw Error('pickup '+id);
   p.activeSlot=0;p.refreshHeld();
   if(p.char.gunMount.children[0]?.userData.importedWeapon!==id)throw Error('held imported '+id);
   w.ammo=0;input.mouseDown=false;
   if(weaponClass(w)!=='melee'){
    if(BattleEvents.action(p,{kind:'reload'}))throw Error('reload without ammo '+id);
    if(!p.pickupItem(makeAmmo(id))||!BattleEvents.action(p,{kind:'reload'}))throw Error('manual reload '+id);
    w.reload=.001;p.update(.016);
    const qty=id==='flare'?1:60;
    if(w.ammo!==Math.min(qty,magazineSize(w))||reserveAmmo(p,w)+w.ammo!==qty)throw Error('reload '+id);
   }
   // Exercise the actual player firing path, not just the item definition.
   const beforeAmmo=w.ammo,beforeProjectiles=game.projectiles.length,oldCooldown=p.fireCooldown,oldMouse=input.mouseDown;
   const oldInv=invOpen,oldHealing=p.healing;
   try{
    invOpen=false;p.healing=null;p.fireCooldown=0;input.mouseDown=true;
    if(id==='flare'){
     const oldPitch=game.camPitch,oldCam=camera.position.clone(),pos=p.pos.clone(),e=game.events,now=e.time;
     const assertFlare=(ok,msg)=>{if(!ok)throw Error('flare: '+msg);};
     let spot=e.drops.find(d=>d.site)?.site;
     if(!spot)for(let i=0;i<1600;i++){
      const x=(i%40-20)*WORLD_SIZE/48,z=(Math.floor(i/40)-20)*WORLD_SIZE/48,y=BattleEvents.supplyGround(x,z);
      if(y!==null){spot={x,y,z};break;}
     }
     assertFlare(spot,'supply site');
     p.pos.set(spot.x,spot.y,spot.z);camera.position.set(spot.x,spot.y+1.5,spot.z);
     game.camPitch=0;p.update(.016);
     assertFlare(!e.signals[0]&&w.ammo===1,'retain on horizontal aim');
     game.camPitch=1.28;p.fireCooldown=0;p.update(.016);
     const c=e.signals[0];
     assertFlare(c&&w.ammo===0&&reserveAmmo(p,w)===0&&game.projectiles.length===beforeProjectiles,'one signal, no damage');
     e.time=c.eventAt-.05;BattleEvents.render(0);
     assertFlare(c.beacon.visible&&!c.group.visible&&c.plane.visible,'lit before release');
     e.time=c.eventAt;BattleEvents.render(0);
     assertFlare(!c.beacon.visible&&c.group.visible&&c.canopy.visible&&Math.abs(c.group.position.y-c.route.alt)<1e-5&&c.plane.position.x===c.x,'release at overflight');
     e.time=c.eventAt+6;BattleEvents.render(0);
     assertFlare(c.group.position.y<c.route.alt&&c.group.position.y>c.baseY&&!BattleEvents.chest(p,c),'airborne');
     e.time=c.eventAt+12;BattleEvents.render(0);
     assertFlare(!c.canopy.visible&&c.group.position.y===c.baseY,'landed and chute retracted');
     assertFlare(BattleEvents.active(c)&&BattleEvents.interactionChests().includes(c),'available for interaction');
     const first=game.pickups.length;
     p.pos.set(c.x,c.baseY,c.z);input.mouseDown=false;input.interactQueued=true;updateInteraction();
     assertFlare(c.opened&&!BattleEvents.chest(p,c),'single opening via interaction');
     const pack=game.pickups.slice(first),g=pack.find(x=>x.item.kind==='weapon');
     assertFlare(g&&g.item.ammo===0&&pack.some(x=>x.item.kind==='ammo'&&x.item.id===g.item.typeId&&x.item.usesLeft===60),'matching supplies');
     e.time=now;camera.position.copy(oldCam);p.pos.copy(pos);game.camPitch=oldPitch;
    }else{
     p.update(.016);
     if(weaponClass(w)==='melee'){if(!p.swingT||game.projectiles.length!==beforeProjectiles)throw Error('swing '+id);}else if(w.ammo!==beforeAmmo-1||game.projectiles.length<=beforeProjectiles||!game.projectiles.slice(beforeProjectiles).some(q=>q.weaponId===id))throw Error('fire '+id);
    }
   }finally{input.mouseDown=oldMouse;invOpen=oldInv;p.healing=oldHealing;p.fireCooldown=oldCooldown;}

   if(!p.inventoryAction({kind:'drop',from:0})||!game.pickups.some(pk=>pk.item.typeId===id))throw Error('drop '+id);
  }
  p.slots=old;p.activeSlot=active;p.phase=phase;p.refreshHeld();return ids.length;
 });
 assert.equal(importedUse,44,'all imported weapons collectible, held, fired, reloadable and droppable');
 const thirdMotion=await page.evaluate(()=>{
  const p=new Player(game.scene,0,0,0,'soldier-male');p.slots[0]=makeWeapon('fuzil',RARITIES[0]);p.activeSlot=0;p.refreshHeld();
  const mesh=p.char.gunMount.children[0],base=mesh.quaternion.clone(),pos=mesh.position.clone();
  p.weapon.reload=.65;for(let i=0;i<60;i++)p.updateHeldVisual(1/60);
  const changed=base.angleTo(mesh.quaternion)>.2,anchor=mesh.position.distanceTo(pos)<.0001;
  p.weapon.reload=0;for(let i=0;i<60;i++)p.updateHeldVisual(1/60);
  const restored=base.angleTo(mesh.quaternion)<.001;
  game.scene.remove(p.mesh);disposeScene(p.mesh);p.shadow.removeFromParent();disposeScene(p.shadow);
  return {changed,anchor,restored};
 });
 assert(thirdMotion.changed&&thirdMotion.anchor&&thirdMotion.restored,'third person reload visual returns to hand pose');
 console.log('PASS: third person reload pose and recovery');
 const animations=await page.evaluate(()=>{
  const out=[];
  for(const id of Object.keys(BATTLE_CHARACTERS)){
   const c=buildImportedCharacter(id)||buildCharacter({shirt:0x3fa7ff,pants:0x2b3a52});
   if(id.startsWith('soldier-')){
    if(OperatorKit.roster[id]){
     if(!c.source||c.bones.length!==90||!c.surfaces.head||c.nativeClips.length||c.bakedArmor)throw Error('external rig '+id);
    }else{
    if(c.bakedArmor||c.bones.length!==24||c.nativeClips.length!==2||!c.packMount||!c.helmetMount||!c.vestMount||!c.mats.some(m=>m.map))throw Error('modular soldier not loaded '+id);
    let originals=0,visibleOriginals=0;c.model.traverse(o=>{if(o.isSkinnedMesh){originals++;if(o.visible)visibleOriginals++;}});
    if(!originals||visibleOriginals)throw Error('fused armor surface remains visible '+id);
    }
    for(const [kind,socket]of [['helmet',c.helmetMount],['vest',c.vestMount],['backpack',c.packMount]]){
     if(socket.children.length)throw Error('spawned equipped '+id+' '+kind);
     for(let level=1;level<=3;level++){
      const item=attachCharacterEquipment(c,kind,level);
      if(!item||socket.children.length!==1||item.userData.equipmentLevel!==level)throw Error('equipment socket '+kind+' '+level);
      item.removeFromParent();disposeScene(item);
      if(socket.children.length)throw Error('equipment remained '+kind);
     }
    }
   }
   for(const [state,opt] of [['walk',{moving:true}],['run',{moving:true,running:true}],['crouch',{crouch:true}],['crouch-walk',{crouch:true,moving:true}],['jump',{grounded:false,vy:5}],['fall',{grounded:false,vy:-5}],['aim',{weapon:true}]]){
    for(let i=0;i<24;i++)c.animate({...opt,phase:'playing',dt:1/60});
    if(c.animationState!==state)throw Error(id+' '+state+' '+c.animationState);
    c.group.traverse(o=>{if(!o.quaternion.toArray().every(Number.isFinite)||!o.position.toArray().every(Number.isFinite))throw Error('invalid pose '+id);});
   }
   out.push(id);disposeScene(c.group);
  }
  return out;
 });
 assert.deepEqual(animations.sort(),['soldier-male','soldier-female','soldier-caio','soldier-ren','soldier-lia','soldier-nara'].sort());console.log('PASS: sete estados nos seis personagens',animations);
 const report=await page.evaluate(()=>{
  const p=game.player;p.matchStats=BattleResults.fresh();p.alive=true;
  const e=game.bots[0];e.alive=true;e.hp=50;e.shield=10;BattleResults.shot(p,3);
  damageEntity(e,20,p,false,'fuzil',true);damageEntity(e,100,p,false,'fuzil',false);
  const s=p.matchStats;if(s.damage!==60||s.kills!==1||s.hits!==2||s.heads!==1||s.shots!==3)throw Error(JSON.stringify(s));
  if(s.lastKill?.name!==e.name||s.lastKill.weapon!=='fuzil'||!Number.isFinite(s.lastKill.distance))throw Error('dados de eliminação');
  const feedback=BattleResults.feedbackWire(p);if(!feedback.some(e=>e.kind==='hit'&&e.amount===20&&e.head)||!feedback.some(e=>e.kind==='hit'&&e.amount===40))throw Error('real damage feedback');const clone={matchStats:BattleResults.fresh()};if(!BattleResults.feedbackReceive(clone,feedback)||BattleResults.feedbackReceive(clone,[{seq:1,kind:'hit',amount:-1,point:[0,0,0],head:false}]))throw Error('feedback wire validation');
  BattleResults.updateNotice(p);if(document.getElementById('personalKillNotice').hidden)throw Error('aviso pessoal ausente');
  const copy={};if(!BattleResults.receive(copy,BattleResults.wire(p))||copy.matchStats.lastKill.name!==e.name)throw Error('sincronização da eliminação');
  BattleResults.elimination(p,e,'sniper',p.pos.clone().add(new THREE.Vector3(128,0,0)));
  if(p.matchStats.death.distance!==128)throw Error('distância da derrota');
  game.victory=true;updateHUD();return {rank:document.getElementById('resultRank').textContent,summary:document.getElementById('resultContent').textContent};
 });
 assert(report.rank.startsWith('#1'));assert(report.summary.includes('60'));assert(report.summary.includes('67%'));
 await page.waitForFunction(()=>!document.pointerLockElement);await page.locator('[data-result-tab="combat"]').evaluate(b=>b.click());assert((await page.locator('#resultContent').textContent()).includes('M4'));
 await page.locator('[data-result-tab="rewards"]').evaluate(b=>b.click());assert((await page.locator('#resultContent').textContent()).includes('10/10'));
 await page.screenshot({timeout:120000,path:'battle-1.5.59-result.png'});
 // Same-origin iframe and the JARVIS toolbar structure from GameViewport.
 const dockPage=await browser.newPage({viewport:{width:1650,height:920}});
 const origin='http://127.0.0.1:'+server.address().port;
 await dockPage.route(origin+'/toolbar-fixture',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><style>body{margin:0}section{position:fixed;inset:0;display:flex;flex-direction:column}header{height:64px;display:flex;align-items:center;gap:16px;padding:0 16px;background:#000;color:white}button{height:32px}iframe{flex:1;width:100%;border:0}</style><section data-jarvis-game-active="battle-royale"><header class="n-playing-toolbar"><span>Battle Royale</span><span style="margin-left:400px">N 9.999.881.906</span><button>Voltar ao início</button><button aria-label="Sair da tela cheia" style="margin-left:auto">Sair da tela cheia</button></header><iframe src="/coin-fixture"></iframe></section>`}));
 await dockPage.route(origin+'/coin-fixture',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><div data-n-game-hud style="position:fixed;bottom:32px;left:12px">N  0 / 10 coletadas nesta partida</div><script src="/battle-coin-toolbar.js"></script>`}));
 await dockPage.goto(origin+'/toolbar-fixture');
 await dockPage.waitForFunction(()=>document.querySelector('[data-battle-coin-dock]')?.style.visibility==='visible');
 const height=()=>dockPage.locator('header').evaluate(el=>el.getBoundingClientRect().height);
 assert.equal(await height(),64,'fullscreen toolbar untouched');
 const placement=await dockPage.evaluate(()=>{const d=document.querySelector('[data-battle-coin-dock]'),a=d.getBoundingClientRect(),b=document.querySelector('button[aria-label="Sair da tela cheia"]').getBoundingClientRect(),s=document.querySelector('iframe').contentDocument.querySelector('[data-n-game-hud]');return {gap:b.left-a.right,center:Math.abs((a.top+a.bottom-b.top-b.bottom)/2),hidden:s.style.visibility==='hidden',count:document.querySelectorAll('[data-battle-coin-dock]').length};});
 assert(placement.gap>=8&&placement.gap<=16&&placement.center<1&&placement.hidden&&placement.count===1,JSON.stringify(placement));
 await dockPage.evaluate(()=>document.querySelector('iframe').contentDocument.querySelector('[data-n-game-hud]').textContent='N  7 / 10 coletadas nesta partida');
 await dockPage.waitForFunction(()=>document.querySelector('[data-battle-coin-dock]')?.textContent.includes('7 / 10'));
 await dockPage.evaluate(()=>{const b=document.querySelector('button[aria-label="Sair da tela cheia"]');b.setAttribute('aria-label','Tela cheia');b.textContent='Tela cheia';});
 await dockPage.waitForFunction(()=>{const a=document.querySelector('[data-battle-coin-dock]')?.getBoundingClientRect(),b=document.querySelector('button[aria-label="Tela cheia"]').getBoundingClientRect();return a&&Math.abs(b.left-a.right-12)<1;});
 await dockPage.waitForFunction(()=>document.querySelector('header').offsetHeight===40);
 assert(await dockPage.evaluate(()=>Array.from(document.querySelector('header').children).every(e=>e.getBoundingClientRect().bottom<=40)));
 await dockPage.screenshot({timeout:120000,path:'battle-1.5.67-toolbar.png'});
 await dockPage.evaluate(()=>document.querySelector('button[aria-label]').setAttribute('aria-label','Sair da tela cheia'));
 await dockPage.waitForFunction(()=>document.querySelector('header').offsetHeight===64);
 await dockPage.evaluate(()=>document.querySelector('button[aria-label]').setAttribute('aria-label','Tela cheia'));
 await dockPage.waitForFunction(()=>document.querySelector('header').offsetHeight===40);
 await dockPage.setViewportSize({width:850,height:600});
 await dockPage.waitForFunction(()=>{const s=document.querySelector('iframe').contentDocument.querySelector('[data-n-game-hud]');return s.style.visibility==='visible'&&s.style.bottom==='auto'&&!document.querySelector('[data-battle-coin-dock]');});
 await dockPage.setViewportSize({width:1650,height:920});
 await dockPage.waitForFunction(()=>document.querySelector('[data-battle-coin-dock]')?.style.visibility==='visible');
 await dockPage.evaluate(()=>document.querySelector('iframe').remove());
 await dockPage.waitForFunction(()=>!document.querySelector('[data-battle-coin-dock]'));
 assert.equal(await height(),64,'toolbar restored after leaving FORTZONE');
 await dockPage.close();
 console.log('PASS: contador na barra superior, contagem dinâmica, tela cheia, janela compacta e limpeza');
 const netChute=await page.evaluate(()=>{
  const opts={room:'test-chute-149',name:'Teste',remoteName:'Amigo',settings:{mapId:'classic',hostCharacter:'soldier-male',guestCharacter:'soldier-female'}};
  const prep=p=>{const x=20,z=20,g=groundAt(x,z,1000);p.pos.set(x,g+18,z);p.startFreefall();p.deployGlider();p.vy=-5.5;};
  const openCodec=(options)=>{
   startMatch({mapId:options.settings.mapId,characterId:options.settings.hostCharacter});
   const codec=bindFortzoneRivals(options);
   return {receive:codec.receive,close(){codec.close();disposeBattleScene(game);game=null;friendBattle=null;}};
  };
  const host=openCodec({...opts,role:'host',send:()=>{}});
  const remote=friendBattle.humans[1];prep(remote);friendBattle.lastInput=performance.now();
  host.receive({room:opts.room,kind:'input',body:{type:'action',cutGlider:true}});
  friendBattle.hostStep(1/60);
  const hostOk=remote.gliderCut&&remote.phase==='freefall'&&!remote.glider;
  host.close();
  const sent=[];const guest=openCodec({...opts,role:'guest',send:(kind,body)=>sent.push({kind,body})});
  prep(game.player);input.keys={};input.cutGliderQueued=true;
  friendBattle.guestStep(1/60,performance.now()/1000);
  const guestOk=game.player.gliderCut&&game.player.phase==='freefall'&&sent.some(x=>x.kind==='input'&&x.body.type==='action'&&x.body.cutGlider===true);
  guest.close();return {hostOk,guestOk};
 });
 assert(netChute.hostOk&&netChute.guestOk,JSON.stringify(netChute));console.log('PASS: host validates release and guest predicts/sends reliable action');
 const events=await page.evaluate(()=>{
  startMatch({mapId:'classic'});const p=game.player;p.phase='playing';p.onGround=true;
  const e=game.events,check=(v,msg)=>{if(!v)throw Error(msg);};
  check(e.drops.length>=6&&e.drops.length<=8&&e.flights.length===5&&e.vaults.length===3,'event locations');check(e.flights.every(f=>f.drops.every(c=>c.plane===f.plane)),'shared aircraft per safe');check(e.flights[1].drops.length===2||e.flights[2].drops.length===2,'second or third double');
  const drop=e.drops[0],vault=e.vaults[0];check(drop.site&&game.zone.contains(drop.x,drop.z),'drop inside safe');check(BattleEvents.supplyGround(drop.x,drop.z)!==null,'airdrop reachable open ground');const z=game.zone;check(Math.hypot(drop.x-z.targetX,drop.z-z.targetZ)<z.targetRadius,'drop inside future safe');e.time=drop.eventAt-2;BattleEvents.render(0);check(drop.plane.visible&&!drop.group.visible,'plane before release');e.time=0;BattleEvents.render(0);
  check(!BattleEvents.active(drop)&&!BattleEvents.chest(p,drop),'drop hidden before arrival');check(drop.supplySmoke&&!drop.supplySmoke.visible,'no smoke before landing');
  BattleEvents.hud();check(BattleEvents.markers().some(m=>m.drop&&m.label==='SUPRIMENTO PREVISTO'),'first drop announced on map before arrival');check(document.getElementById('eventDropStatus').textContent.includes('chegada em 45s'),'visible arrival countdown');
  check(!BattleEvents.chest(p,vault),'vault locked');
  BattleEvents.hud();check(document.getElementById('eventInfo').dataset.state==='available'&&document.getElementById('contractCount').textContent==='0/3','available contract card');check(document.getElementById('contractKeyLetter').textContent===keyName(binds.contract)&&parseFloat(getComputedStyle(document.getElementById('contractKeyLetter')).fontSize)>=20,'large contract key');check(!document.getElementById('contractGrenades')&&document.getElementById('eventPingStatus').contains(document.getElementById('controls')),'no duplicated left grenades or bottom controls');check(document.getElementById('grenadeThrowKey').textContent===keyName(binds.grenade)&&document.getElementById('grenadeCycleKey').textContent===keyName(binds.grenadeCycle),'live grenade key hints');for(const id of ['grenadeThrowKey','grenadeCycleKey']){const k=document.getElementById(id),j=document.getElementById('contractKey'),cs=getComputedStyle(k),js=getComputedStyle(j);check(parseFloat(cs.fontSize)>=20&&parseFloat(cs.minWidth)>=32,'large grenade key '+id);check(k.tagName==='KBD'&&cs.pointerEvents==='none'&&document.getElementById('eventPingStatus').contains(k)&&!document.getElementById('eventInfo').contains(k),'keyboard only grenade hints on right');}check(getComputedStyle(document.getElementById('eventInfo')).left==='12px','contract stays left');
  const contractButton=document.getElementById('contractKey');const solo=document.querySelector('[data-lobby-mode=solo]');check(getComputedStyle(contractButton).backgroundColor===getComputedStyle(solo).backgroundColor&&getComputedStyle(contractButton).borderTopColor===getComputedStyle(solo).borderTopColor&&document.getElementById('contractButtonLabel').textContent==='ACEITAR CONTRATO','gold SOLO contract style');check(contractButton.tagName==='BUTTON'&&!contractButton.disabled&&getComputedStyle(contractButton).pointerEvents==='auto','contract button clickable');contractButton.click();check(p.events.contract===1,'contract accepted by button');BattleEvents.hud();check(document.getElementById('eventInfo').dataset.state==='active'&&contractButton.hidden,'active contract card');
  const normal=game.chests.filter(c=>!c.eventKind).slice(0,3);
  for(const [i,c] of normal.entries()){p.pos.set(c.x,c.baseY,c.z);input.interactQueued=true;updateInteraction();if(!c.opened)BattleEvents.chest(p,c);BattleEvents.hud();check(document.getElementById('contractProgress').value===i+1,'live progress '+i);}
  check(p.events.contract===4&&p.events.key===1,'contract completion/key');check(document.getElementById('eventInfo').dataset.state==='complete'&&document.getElementById('contractReward').textContent.includes('100 madeira'),'completed contract reward');
  p.pos.set(vault.x,vault.baseY,vault.z);check(BattleEvents.chest(p,vault)&&p.events.key===0,'vault reward');
  e.time=drop.eventAt+6;BattleEvents.render(0);BattleEvents.hud();check(drop.group.visible&&drop.group.position.y>drop.baseY&&!BattleEvents.active(drop),'airdrop descent');check(document.getElementById('eventDropStatus').textContent.includes('descendo'),'descent HUD');check(!drop.supplySmoke.visible,'no smoke in flight');
  p.pos.set(drop.x,drop.baseY,drop.z);e.time=drop.eventAt+12;BattleEvents.render(0);BattleEvents.hud();check(BattleEvents.active(drop)&&Math.abs(drop.group.position.y-drop.baseY)<.001,'airdrop landing');check(document.getElementById('eventDropStatus').textContent.includes('disponível'),'landing HUD');const smokeCameraPos=camera.position.clone(),smokeCameraRot=camera.quaternion.clone();const viewSmoke=(distance)=>{p.pos.set(drop.x,drop.baseY,drop.z+distance);camera.position.set(p.pos.x,drop.baseY+6,p.pos.z+5);camera.lookAt(drop.x,drop.baseY+6,drop.z);BattleEvents.render(0);};viewSmoke(70);BattleEvents.hud();check(document.getElementById('eventDropStatus').hidden&&!document.querySelector('#eventWorldMarkers [data-marker=drop0]')&&BattleEvents.markers().some(m=>m.id==='drop0'),'distant supply text hidden, map retained');viewSmoke(20);BattleEvents.hud();check(!document.getElementById('eventDropStatus').hidden&&!!document.querySelector('#eventWorldMarkers [data-marker=drop0]'),'near supply text shown');check(drop.supplySmoke.visible&&drop.supplySmoke.children.length===6&&drop.supplySmoke.children.filter(c=>c.visible).length===6,'near red smoke on landing');const firstY=drop.supplySmoke.children[0].position.y;e.time+=1;BattleEvents.render(0);check(drop.supplySmoke.children[0].position.y!==firstY,'smoke rises over time');viewSmoke(60);check(drop.supplySmoke.visible&&drop.supplySmoke.children.filter(c=>c.visible).length===3,'simplified smoke');viewSmoke(151);check(!drop.supplySmoke.visible,'distant smoke hidden');viewSmoke(20);camera.lookAt(drop.x,drop.baseY+6,drop.z+100);BattleEvents.render(0);check(!drop.supplySmoke.visible,'offscreen smoke hidden');p.pos.set(drop.x,drop.baseY,drop.z);camera.position.copy(smokeCameraPos);camera.quaternion.copy(smokeCameraRot);
  check(BattleEvents.chest(p,drop)&&p.events.grenades===6,'drop reward');check(!BattleEvents.chest(p,drop),'no repeated opening');check(!drop.supplySmoke.visible,'smoke ends upon opening');
  const bot=game.bots[0],second=game.bots[1];bot.phase='playing';bot.pos.set(drop.x,drop.baseY,drop.z);second.phase='playing';second.pos.copy(bot.pos);
  check(!BattleEvents.chest(second,drop)&&second.chooseDrop()!==drop,'bots ignore opened drops');
  const loot=BattleEvents.dropLoot(6,12345);check(loot.some(i=>i.kind==='weapon'&&i.typeId==='sniper'&&i.rarity.idx>=3),'sixth sniper guaranteed');
  check(loot.some(i=>i.id==='medkit')&&loot.some(i=>i.id==='escudo')&&loot.some(i=>i.id==='bandagem'),'normal healing supplies');
  const fresh=new Chest(game.scene,drop.x,drop.z,drop.baseY);Object.assign(fresh,{eventKind:'drop',eventIndex:99,site:drop.site,eventAt:e.time-12,ordinal:6,lootSeed:12345,skipped:false});
  const beforeLoot=new Set(game.pickups);bot.pos.set(fresh.x,fresh.baseY,fresh.z);bot.lootWeapon=bot.weapon=bot.healItem=bot.medItem=bot.shieldItem=null;bot.backpackLevel=0;bot.armor={helmet:null,vest:null};
  check(bot.lootDrop(fresh)&&fresh.opened&&bot.weapon?.typeId==='sniper'&&bot.healItem?.id==='bandagem'&&bot.medItem?.id==='medkit'&&bot.shieldItem?.id==='escudo','bot opens supply and collects one weapon plus bandage kit and shield');
  for(const item of loot){if(item.kind==='helmet'||item.kind==='vest')check(bot.armor[item.kind]?.level===item.level,'bot equips supply armor');if(item.kind==='backpack')check(bot.backpackLevel===item.level,'bot equips supply backpack');}
  check(!second.lootDrop(fresh),'other bot does not reopen supply');
  for(const pk of [...game.pickups])if(!beforeLoot.has(pk)){pk.remove(game.scene);game.pickups.splice(game.pickups.indexOf(pk),1);}game.scene.remove(fresh.group);disposeScene(fresh.group);

  check(BattleEvents.action(p,{kind:'ping',type:'loot',x:0,z:0})&&BattleEvents.markers().some(m=>m.type==='loot'),'ping');
  check(!BattleEvents.action(p,{kind:'ping',type:'loot',x:1e9,z:0}),'invalid ping rejected');
  p.events.ping=null;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB'}));check(!!p.events.ping,'B marks from real key handler');BattleEvents.hud();check(document.getElementById('eventPingText').textContent.includes(' m'),'marker distance HUD');check(getComputedStyle(document.getElementById('eventPingStatus')).right==='16px','tutorial right');
  const priorBind=binds.wall;binds.wall='KeyB';p.events.ping=null;input.buildQueued=null;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB'}));check(!p.events.ping&&input.buildQueued==='wall','B preserves existing custom bind');binds.wall=priorBind;input.buildQueued=null;
  const phase=p.phase;p.phase='bus';p.events.ping=null;check(BattleEvents.keys({code:'Mouse1',repeat:false})&&p.events.ping,'middle mouse in flight');check(BattleEvents.action(p,{kind:'ping',type:'destino',x:10,z:10}),'map marker before landing');p.phase=phase;check(BattleEvents.action(p,{kind:'ping',clear:true}),'clear marker');
  check([0,1,2,3].every(id=>game.pickups.some(pk=>pk.item.kind==='grenade'&&pk.item.id===id)),'all grenade types spread through existing loot');check(!BattleEvents.action(p,{kind:'grenade'})&&!BattleEvents.action(p,{kind:'cycle'}),'no throw or equip by U when not equipped');check(BattleEvents.request({kind:'equip'})&&BattleEvents.equipped(p)&&!p.weapon,'equip G');check(p.char.gunMount.children.length===1,'held model');canvas.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,cancelable:true}));check(e.effects.at(-1)?.flight&&!input.mouseDown,'left mouse throws only one grenade, no weapon fire');window.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));BattleEvents.advance(1.01);check(BattleEvents.action(p,{kind:'cycle'})&&BattleEvents.action(p,{kind:'grenade'}),'flash throw');BattleEvents.advance(1.01);BattleEvents.action(p,{kind:'cycle'});BattleEvents.action(p,{kind:'cycle'});check(BattleEvents.action(p,{kind:'grenade'}),'frag throw');BattleEvents.advance(1.01);check(p.events.grenades===3&&p.events.counts.reduce((a,b)=>a+b,0)===3,'independent counts');BattleEvents.hud();check(document.querySelectorAll('#throwableDock .throwableCard svg').length===4&&[0,1,2,3].every(i=>document.getElementById('throwableCount'+i).textContent==='×'+p.events.counts[i]),'four illustrated HUD counts');check(document.querySelector('[data-throwable="3"]').dataset.equipped==='true'&&!document.querySelector('.grenadeSummary'),'selected grenade and no duplicate summary');p.selectSlot(0);check(!BattleEvents.equipped(p)&&!BattleEvents.action(p,{kind:'grenade'}),'gun restored');BattleEvents.render(0);
  for(const [kind,goal] of [['kill',3],['survive',90],['walk',300],['build',5],['chest',2],['drive',300]]){check(BattleEvents.action(p,{kind:'contract'}),'next mission '+kind);BattleEvents.credit(p,kind,goal);check(p.events.contract===4&&p.events.progress===goal,'mission completion '+kind);}check(BattleEvents.rankName(12000)==='Conquistador','eight ranks');BattleEvents.rankBadge(12000);check(document.getElementById('lobbyRankBadge').dataset.tier==='7','rank emblem');BattleEvents.rankBadge(BattleEvents.rank());const snap=JSON.parse(JSON.stringify(BattleEvents.wire())),copy={};check(BattleEvents.receive(snap)&&BattleEvents.readPlayer(copy,BattleEvents.wirePlayer(p))&&copy.events.grenades===3,'wire state');
  check(BattleEvents.weatherAt(0).name==='Céu limpo'&&BattleEvents.weatherAt(130).name==='Nublado'&&BattleEvents.weatherAt(260).rain===1&&BattleEvents.weatherAt(380).name==='Neblina','weather sequence');e.time=0;BattleEvents.render(0);const light=e.sun.intensity;e.time=240;BattleEvents.render(0);check(e.sun.intensity<light,'day-night');e.time=260;BattleEvents.render(.016);check(e.rainMesh.visible&&e.rainMesh.geometry.attributes.position.count===960&&!document.getElementById('weatherRain'),'world rain geometry, no overlay');e.time=380;BattleEvents.render(.016);check(game.scene.fog.near<=13&&game.scene.fog.far<=106&&!e.rainMesh.visible,'dense fog and rain cleared');e.time=20;BattleEvents.render(.016);check(game.scene.fog.far>=780,'clear weather restores distance');
  BattleEvents.hud();check(!!document.getElementById('eventCompassScale')&&!document.getElementById('eventCompassReadout'),'compass without coordinate readout');
  const compassRoot=document.getElementById('eventCompass'),compassCanvas=document.getElementById('eventCompassScale'),originalCamera=camera.quaternion.clone();
  const look=(x,z)=>{camera.lookAt(camera.position.clone().add(new THREE.Vector3(x,0,z)));BattleEvents.hud();};
  look(0,-1);check(compassRoot.dataset.heading==='0','north aligns with map');
  look(1,0);check(compassRoot.dataset.heading==='90','east aligns with map');
  look(-1,0);check(compassRoot.dataset.heading==='270','west');
  look(-.001,-1);check(compassRoot.dataset.heading==='0','wrap at 360');
  look(0,-1);BattleEvents.action(p,{kind:'ping',type:'inimigo',x:p.pos.x,z:p.pos.z-20});BattleEvents.hud();
  check(compassRoot.dataset.markers.includes('ping'),'real tactical ping projected on compass');
  look(0,1);check(!compassRoot.dataset.markers.includes('ping'),'opposite marker outside compass');
  check(compassCanvas.getContext('2d').getImageData(0,0,compassCanvas.width,compassCanvas.height).data.some(v=>v!==0),'visible compass scale drawn');
  check(parseFloat(getComputedStyle(compassRoot).top)<parseFloat(getComputedStyle(document.getElementById('zoneStatus')).top),'compass above zone');check(parseFloat(getComputedStyle(document.getElementById('eventInfo')).left)===12,'contract left placement');
  BattleEvents.action(p,{kind:'ping',clear:true});camera.quaternion.copy(originalCamera);BattleEvents.hud();
  p.alive=false;game.bots[0].phase='playing';game.bots[0].alive=true;BattleEvents.hud();document.getElementById('eventSpectate').click();check(BattleEvents.spectatorCamera(),'spectator camera');
  const before=localStorage.getItem('br3d_stats');startMatch({mapId:'classic',training:true});check(game.training&&game.nCoins.length===0&&game.bots.length===8&&game.player.phase==='playing','training mode');
  jarvisRecordBattle(true);check(localStorage.getItem('br3d_stats')===before,'training isolated from rank');
  check(game.player.backpackLevel===3&&game.player.slots.length===40&&game.player.weapon,'training equipment');
  const panel=document.getElementById('matchOptionsPanel'),button=document.getElementById('matchOptionsBtn');
  check(!document.getElementById('eventTrainingExit')&&panel.hidden&&button.parentNode.id==='matchTopRow','shared options HUD');
  if(!invOpen)toggleInventory();button.click();check(!panel.hidden,'options opens in training');
  panel.querySelector('[data-settings]').click();check(!panel.querySelector('[data-options-settings]').hidden,'settings opens');
  const bindPanel=document.getElementById('bindList').parentElement,home=bindPanel.parentElement;panel.querySelector('[data-settings-tab=keys]').click();check(bindPanel.parentElement===panel.querySelector('[data-settings-page=keys]'),'keyboard page');panel.querySelector('[data-settings-tab=av]').click();panel.querySelector('[data-quality=\"0.9\"]').click();check(renderer.getPixelRatio()===.9,'90 percent resolution');panel.querySelector('[data-quality=\"1\"]').click();panel.querySelector('[data-driver-mode=follow]').click();check(localStorage.getItem('br3d_driver_panel')==='follow','follow HUD preference');panel.querySelector('[data-driver-mode=fixed]').click();panel.querySelector('[data-options-settings] [data-back]').click();check(bindPanel.parentElement===home,'controls restored to lobby');panel.querySelector('[data-quit]').click();check(!panel.querySelector('[data-options-quit]').hidden,'exit confirmation');
  panel.querySelector('[data-options-quit] [data-back]').click();panel.querySelector('[data-resume]').click();check(!invOpen&&panel.hidden,'resume closes options');
  const trainee=game.player,w=trainee.slots[0];trainee.activeSlot=0;
  for(const id of ['optic','magazine','grip']){const from=trainee.slots.findIndex(it=>it?.kind==='attachment'&&it.id===id);check(from>=2&&trainee.inventoryAction({kind:'attach',from,to:0}),'equip '+id);}
  check(w.attachments===7&&magazineSize(w)===45,'expanded magazine and attachments');
  w.ammo=0;check(BattleEvents.action(trainee,{kind:'reload'}),'manual reload');
  input.mouseDown=false;input.keys={};input.buildQueued=null;for(let i=0;i<30;i++)trainee.update(.05);
  check(w.ammo===45&&w.reload===0&&reserveAmmo(trainee,w)===15,'completed reload');
  const reserveBefore=reserveAmmo(trainee,w);
  w.ammo=0;input.mouseDown=true;trainee.fireCooldown=0;trainee.update(.025);input.mouseDown=false;
  check(w.ammo===0&&!w.reload&&reserveAmmo(trainee,w)===reserveBefore,'empty weapon does not reload automatically');
  const secondary=trainee.slots[1];w.ammo=17;secondary.ammo=3;updateHUD();
  const slots=[document.getElementById('slot0'),document.getElementById('slot1')];
  const readAmmo=i=>slots[i].querySelector('[data-ammo-count]')?.textContent;
  check(readAmmo(0)==='17/45'&&readAmmo(1)==='3/5','independent weapon magazine HUD');
  toggleInventory(false);
  const invAmmo=i=>document.querySelector('#invEquipped [data-idx="'+i+'"] [data-ammo-count]');
  check(invAmmo(0)?.textContent==='17/45'&&invAmmo(1)?.textContent==='3/5','inventory shows both magazines');
  const stableInv=invAmmo(0);w.ammo=15;updateHUD();
  check(invAmmo(0)===stableInv&&stableInv.textContent==='15/45'&&invAmmo(1).textContent==='3/5','inventory live count without rebuild');
  check([...document.querySelectorAll('#invEquipped .slotReload kbd')].every(n=>n.textContent==='R'),'inventory R hints');
  toggleInventory(false);
  const stable=slots[0].querySelector('.slotAmmo');w.ammo=16;updateHUD();
  check(readAmmo(0)==='16/45'&&readAmmo(1)==='3/5'&&slots[0].querySelector('.slotAmmo')===stable,'live ammo updates without rebuilding');
  check(slots.every(s=>s.querySelector('.slotReload kbd').textContent==='R'),'reload hint both cards');
  check(!document.getElementById('eventInfo').textContent.includes('16/45'),'no ammo duplicated at top');
  check(!!document.getElementById('eventCompassScale')&&!document.getElementById('eventCompassReadout'),'compass preserved');
  trainee.activeSlot=1;updateHUD();check(slots[1].classList.contains('active')&&!slots[0].classList.contains('active'),'selection highlight');
  trainee.activeSlot=0;updateHUD();
  const oldGame=game;w.ammo=1;w.reload=0;
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',bubbles:true,cancelable:true}));
  check(game===oldGame&&w.reload>0,'R reloads without restart');
  updateHUD();check(slots[0].querySelector('.slotAmmo').classList.contains('isReloading')&&slots[0].querySelector('[data-reload-label]').textContent==='recarregando…'&&!slots[1].querySelector('.slotAmmo').classList.contains('isReloading'),'reload state belongs to selected weapon');
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyR'}));
  trainee.events.ping=null;
  canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}));
  check(!trainee.events.ping,'scroll does not ping');
  canvas.dispatchEvent(new MouseEvent('mousedown',{button:1,bubbles:true,cancelable:true}));
  check(!!trainee.events.ping&&game===oldGame&&!input.mouseDown,'middle click marks without firing');
  window.dispatchEvent(new MouseEvent('mouseup',{button:1}));
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',bubbles:true,cancelable:true}));
  check(game!==oldGame&&game.training,'P restarts training without leaving mode');
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyP'}));
  return true;
 });
 await page.evaluate(()=>{game.player.activeSlot=0;game.player.slots[0]=makeWeapon('lmg',RARITIES[3]);game.player.slots[0].ammo=47;game.player.slots[1]=makeWeapon('sniper',RARITIES[0]);game.player.slots[1].attachments=2;updateHUD();});
 await page.evaluate(()=>{
  const p=game.player,check=(v,msg)=>{if(!v)throw Error(msg);};
  p.phase='playing';p.alive=true;p.slots.fill(null);p.inventoryAction({kind:'dropEquipment',equipment:'backpack',level:3});
  for(const [level,capacity] of [[0,3],[1,5],[2,8],[3,9]]){
   if(level)p.pickupItem(makeArmor('vest',level));
   updateHUD();renderInventory();
   check(p.slots.length-2===capacity&&document.querySelectorAll('#invSlots .invCell').length===capacity,'vest bonus '+level);
   check(document.querySelector('#hudBag [data-bag-count]').textContent==='0 / '+capacity,'HUD capacity '+level);
  }
  const prior=p.armor.vest;for(let i=2;i<5;i++)p.slots[i]=makeHeal('mini');p.slots[8]=makeHeal('medkit');const spill=p.slots[8];p.armorDamage(1000,false);
  check(p.slots.length===5&&game.pickups.some(pk=>pk.item===spill)&&prior.durability===0,'destroyed vest spills overflow');
  const images=[];
  for(const level of [1,2,3]){p.pickupItem(makeBackpack(level));updateHUD();const hud=document.getElementById('hudBag');check(hud.dataset.level===String(level)&&hud.querySelector('strong').textContent==='Mochila '+level,'actual bag level '+level);images.push(hud.querySelector('img').src);}
  check(new Set(images).size===3&&images.every(src=>src.startsWith('data:image/png')),'three genuine backpack model thumbnails');
  p.pickupItem(makeArmor('helmet',2,84));p.pickupItem(makeArmor('vest',2,41));updateHUD();
  check(document.querySelector('#hudArmor-helmet b').textContent==='2 · 84%'&&document.querySelector('#hudArmor-vest b').textContent==='2 · 41%'&&[...document.querySelectorAll('.hudArmorStatus img')].every(i=>i.src.startsWith('data:image/png')),'durability and equipment HUD art');
  const w=makeWeapon('fuzil',RARITIES[0]);w.attachments=7;p.slots[0]=w;p.activeSlot=0;p.slots[2]=null;
  check(p.inventoryAction({kind:'detach',from:0,id:'optic',to:2})&&p.slots[2].id==='optic'&&!(w.attachments&1),'detach to specific storage cell');
  check(p.inventoryAction({kind:'attach',from:2,to:0})&&(w.attachments&1),'reattach');
  check(p.inventoryAction({kind:'detach',from:0,id:'grip',ground:true})&&game.pickups.some(pk=>pk.item.id==='grip'),'detach to floor');
  p.slots.fill(makeHeal('mini'),2);const before=game.pickups.length;
  check(p.inventoryAction({kind:'detach',from:0,id:'magazine'})&&game.pickups.length===before+1&&game.pickups.at(-1).item.id==='magazine'&&!(w.attachments&2),'full bag drops attachment');
  p.slots.fill(null,2);p.slots[0]=makeWeapon('lmg',RARITIES[3]);p.slots[0].ammo=47;p.slots[1]=makeWeapon('sniper',RARITIES[0]);p.slots[1].attachments=2;updateHUD();
 });
 const hudStyle=await page.evaluate(()=>{const slots=[...document.querySelectorAll('#hotbar .slot')],active=slots.find(s=>s.classList.contains('active')),inactive=slots.find(s=>!s.classList.contains('active'));if(!active||!inactive)throw Error('expected selected and unselected weapon cards');return {activeColor:getComputedStyle(active).backgroundColor,activeGradient:getComputedStyle(active).backgroundImage,inactiveColor:getComputedStyle(inactive).backgroundColor,rarity:Math.min(...slots.map(s=>parseFloat(getComputedStyle(s.querySelector('.rar')).fontSize))),shield:getComputedStyle(document.querySelector('#shieldBar')).height,health:getComputedStyle(document.querySelector('#healthBar')).height};});
 const gradientStops=[...hudStyle.activeGradient.matchAll(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/g)].map(m=>Number(m[1]));
 const alpha=color=>Number(color.match(/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/)?.[1]);
 assert(hudStyle.activeGradient.startsWith('linear-gradient(')&&gradientStops.length===2&&gradientStops.every(a=>Math.abs(a-.2)<.005)&&alpha(hudStyle.activeColor)===0&&Math.abs(alpha(hudStyle.inactiveColor)-.2)<.005&&hudStyle.rarity>=11&&hudStyle.shield==='21px'&&hudStyle.health==='24px','approved HUD opacity and thickness: '+JSON.stringify(hudStyle));
 await page.screenshot({timeout:120000,path:'battle-1.5.59-ammo-hud.png'});
 await page.evaluate(()=>toggleInventory(false));
 await page.screenshot({timeout:120000,path:'battle-1.5.59-inventory.png'});
 await page.evaluate(()=>toggleInventory(false));
 for(const width of [1366,850,480]){
  await page.setViewportSize({width,height:900});
  await page.evaluate(()=>{positionPickupPrompt();});
  assert(await page.evaluate(()=>{const cards=[...document.querySelectorAll('#hotbar .slot')];return cards.every(s=>{const a=s.getBoundingClientRect(),b=s.querySelector('.slotAmmoCount').getBoundingClientRect();return a.left>=0&&a.right<=innerWidth+1&&b.left>=a.left&&b.right<=a.right+1;});}),'ammo cards fit '+width);
  assert(await page.evaluate(()=>{const rect=q=>document.querySelector(q).getBoundingClientRect(),overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;const bag=rect('#hudBag'),hotbar=rect('#hotbar'),health=rect('#healthRow'),shield=rect('#shieldRow'),helmet=rect('#hudArmor-helmet'),vest=rect('#hudArmor-vest');const throwables=[...document.querySelectorAll('#throwableDock .throwableCard:not([data-empty=true])')].map(e=>e.getBoundingClientRect());const bounds=r=>r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;const tutorial=rect('#eventPingStatus');return [bag,hotbar,health,shield,helmet,vest,...throwables].every(bounds)&&[hotbar,health,shield,helmet,vest,...throwables].every(r=>!overlap(bag,r))&&throwables.every(r=>![hotbar,health,shield,helmet,vest,tutorial].some(b=>overlap(r,b)))&&getComputedStyle(document.getElementById('hudBag')).backgroundColor==='rgba(0, 0, 0, 0)';}),'equipment HUD no clipping or overlaps '+width);

 }
 await page.screenshot({timeout:120000,path:'battle-1.5.59-ammo-compact.png'});
 await page.evaluate(()=>quitToMenu());
 assert(events);console.log('PASS: survival events, contract key, locked cache, drop landing, three special effects, lighting, compass, wire validation, spectator and isolated training');
 await page.evaluate(()=>{const before=localStorage.getItem('br3d_stats');startMatch({mapId:'classic',customRules:{bots:10,storm:false,building:false}});if(game.bots.length!==10||game.nCoins.length!==0||game.customRules.storm!==false||game.customRules.building!==false)throw Error('custom rules not applied');jarvisRecordBattle(true);if(localStorage.getItem('br3d_stats')!==before)throw Error('custom match changes competitive progress');const r=replayBattleOptions();if(r.customRules.bots!==10||r.mapId!=='classic')throw Error('custom replay lost rules');quitToMenu();});
 console.log('PASS: custom solo bots, rules, rewards isolation and replay');
 // Dedicated two-page test of the actual game authority and wire snapshots.
 await page.close();
 const host=await browser.newPage(),guest=await browser.newPage();
 for(const p of [host,guest]) {
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port);
  await p.waitForFunction(()=>window.__jarvisGameReady&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 }
 for(const guestWins of [true,false]){
  for(const [p,role] of [[host,'host'],[guest,'guest']])await p.evaluate(({role,realistic})=>{
   localStorage.setItem('br3d_stats',JSON.stringify({matches:0,wins:0}));
   window.rivalFrames=[];
   // This codec fixture bypasses network negotiation to inject exact combat
   // states. Keep both clients on the same layout and airdrop plan.
   const original=Math.random;
   let seed=37;
   try{
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(const cache of [_texCache,_clothCache,_structTex])for(const k of Object.keys(cache)){cache[k].dispose();delete cache[k];}
    startMatch({mapId:'classic',characterId:'soldier-male',rivalStage:id=>{seed=(37^Math.imul(id,0x9e3779b1))>>>0;}});
   }finally{Math.random=original;}
   document.getElementById('menu').classList.add('hidden');
   const codec=bindFortzoneRivals({role,room:'rival-test',name:role,remoteName:role==='host'?'guest':'host',settings:{mapId:'classic',hostCharacter:'soldier-male',guestCharacter:'soldier-female',guestCosmetics:{weaponSkin:'sand',gliderSkin:'neon',vehicleSkin:'urban',emote:'hands',helmetSkin2:'ember',shirtSkin:'blue',clothesMask:15}},send:(kind,body)=>{if(kind==='state'&&body.type==='frame')window.rivalFrames=[JSON.parse(JSON.stringify(body))];if(kind==='input'&&body.type==='inventory')window.rivalInventory=JSON.parse(JSON.stringify(body));}});
   const timer=setInterval(codec.sample,50);
   window.rivalSession={receive:codec.receive,close(){clearInterval(timer);codec.close();disposeBattleScene(game);game=null;friendBattle=null;}};
  },{role,realistic:!guestWins});
  const layouts=await Promise.all([host,guest].map(p=>p.evaluate(()=>[game.chests.length,game.events.drops.length,game.vehicles.length,game.harvestables.length])));
  assert.deepEqual(layouts[0],layouts[1],'same simulation layout before injecting damage');
  if(!guestWins){for(const page of [host,guest])assert(await page.evaluate(()=>friendBattle.humans[0].characterId==='soldier-male'&&friendBattle.humans[1].characterId==='soldier-female'&&friendBattle.humans.every(p=>p.char.nativeClips.length===2)),'original soldiers initialized in both clients');await host.evaluate(()=>{const [a,b]=friendBattle.humans;a.pickupItem(makeBackpack(2));b.pickupItem(makeBackpack(3));a.refreshArmor();b.refreshArmor();});}
  assert(await host.evaluate(()=>{const [a,b]=friendBattle.humans,target=game.bots[0];a.matchStats=BattleResults.fresh();b.matchStats=BattleResults.fresh();target.hp=100;target.shield=0;BattleResults.shot(a,1);BattleResults.shot(b,1);damageEntity(target,25,a,false,'fuzil');damageEntity(target,100,b,false,'fuzil');const ok=a.matchStats.assists===1&&b.matchStats.kills===1&&a.matchStats.kills===0;a.matchStats=BattleResults.fresh();b.matchStats=BattleResults.fresh();return ok;}),'assist credit once to a contributing rival');
  const initial=await host.evaluate(()=>{
   const [a,b]=friendBattle.humans;
   a.setCosmetics({weaponSkin:'neon',gliderSkin:'sand',vehicleSkin:'urban',emote:'dance'});
   a.hp=b.hp=100;a.shield=b.shield=25;
   damageEntity(b,50,a,false);damageEntity(a,40,b,false);
   const dmg=[a.hp,b.hp,a.shield,b.shield,a.matchStats.damage,b.matchStats.damage];
   for(const bot of game.bots)bot.alive=false;
   resolveRivalWinner();
   if(game.matchEnded)throw Error('dois humanos vivos: partida terminou cedo');
   // Discard only the pre-damage fixture snapshot, produced during guest startup.
   // The next real host timer frame must contain the newly applied damage.
   window.rivalFrames=[];
   return dmg;
  });
  assert.deepEqual(initial,[85,75,0,0,50,40]);
  await host.waitForFunction(()=>window.rivalFrames.length===1);
  const frame=await host.evaluate(()=>window.rivalFrames[0]);
  assert(frame.own.feedback.some(e=>e.kind==='incoming')&&frame.other.feedback.some(e=>e.kind==='hit'),'host-confirmed feedback in both snapshots');assert.equal(frame.own.cosmetics.weaponSkin,'sand');assert.equal(frame.other.cosmetics.weaponSkin,'neon');assert.equal(frame.other.cosmetics.gliderSkin,'sand');
  assert.deepEqual([frame.own.hp,frame.own.matchStats.damage,frame.own.matchStats.received],[75,40,50],'first host frame after damage must encode current authoritative state');
  await guest.evaluate(body=>window.rivalSession.receive({room:'rival-test',kind:'state',body}),frame);
  assert.deepEqual(await guest.evaluate(()=>[game.player.hp,game.player.matchStats.damage,game.player.matchStats.received]),[75,40,50]);
  if(!guestWins)assert(await guest.evaluate(()=>friendBattle.humans.every((p,i)=>p.backpackLevel===i+2&&p.char.packMount.children.some(c=>c.userData.equipmentKind==='backpack'&&c.userData.equipmentLevel===i+2&&typeof c.userData.equipmentSkin==='string'&&c.userData.equipmentSkin.length>0))),'modular backpacks synchronize to both rival soldiers');
  if(!guestWins){await host.evaluate(()=>{const p=friendBattle.humans[1];p.phase='playing';p.slots.fill(null);p.pickupItem(makeArmor('helmet',2,72));p.pickupItem(makeArmor('vest',2,81));p.slots[9]=makeHeal('medkit');window.rivalSession.receive({room:'rival-test',kind:'input',body:{type:'inventory',action:{kind:'dropEquipment',equipment:'helmet',level:2}}});window.rivalSession.receive({room:'rival-test',kind:'input',body:{type:'inventory',action:{kind:'dropEquipment',equipment:'backpack',level:3}}});window.rivalFrames=[];});await host.waitForFunction(()=>window.rivalFrames.length===1);const gearFrame=await host.evaluate(()=>window.rivalFrames[0]);await guest.evaluate(body=>window.rivalSession.receive({room:'rival-test',kind:'state',body}),gearFrame);assert(await guest.evaluate(()=>game.player.backpackLevel===0&&game.player.slots.length===10&&game.player.armor.vest?.level===2&&game.player.slots.slice(2).some(it=>it?.id==='medkit')&&!game.player.armor.helmet&&game.player.char.helmetMount.children.length===0&&game.player.char.packMount.children.length===0),'guest discard authorized by host and synchronized');}
  if(!guestWins){
   await host.evaluate(()=>{const p=friendBattle.humans[1];p.phase='playing';p.hp=35;const i=p.slots.findIndex((w,i)=>i>=2&&w?.id==='medkit');if(i<0)throw Error('medkit missing');p.inventoryAction({kind:'useHeal',from:i});window.rivalFrames=[];});
   await host.waitForFunction(()=>window.rivalFrames[0]?.own.cast?.[0]==='medkit');
   const cast=await host.evaluate(()=>window.rivalFrames[0]);
   await guest.evaluate(body=>{window.rivalSession.receive({room:'rival-test',kind:'state',body});combatDisplay(game.player,null);window.rivalInventory=null;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',cancelable:true}));},cast);
   assert(await guest.evaluate(()=>window.rivalInventory?.action.kind==='cancelHeal'&&el.healBar.classList.contains('hidden')&&!input.pickupQueued),'guest immediate cancellation');
   const cancel=await guest.evaluate(()=>window.rivalInventory);
   assert(await host.evaluate(body=>{const p=friendBattle.humans[1],h=p.healing;if(!h)return false;const uses=h.item.usesLeft,hp=p.hp;window.rivalSession.receive({room:'rival-test',kind:'input',body});window.rivalFrames=[];return !p.healing&&h.item.usesLeft===uses&&p.hp===hp;},cancel),'host cancels guest cast without consuming');
   await host.waitForFunction(()=>window.rivalFrames[0]&&window.rivalFrames[0].own.cast===null);
   const cleared=await host.evaluate(()=>window.rivalFrames[0]);
   await guest.evaluate(body=>window.rivalSession.receive({room:'rival-test',kind:'state',body}),cleared);
   assert(await guest.evaluate(()=>!game.player.cancelCastPending&&!visibleCast(game.player)),'guest receives cancellation');
  }
  assert(await guest.evaluate(()=>friendBattle.humans[0].cosmetics.weaponSkin==='neon'&&friendBattle.humans[0].cosmetics.gliderSkin==='sand'&&friendBattle.humans[0].cosmetics.vehicleSkin==='urban'),'remote cosmetics received');
  assert(await host.evaluate(()=>{const p=friendBattle.humans[1],old=p.cosmetics,priorCharacter=p.characterId;p.setCharacter('soldier-female');p.phase='playing';p.onGround=true;p.walking=p.running=p.crouching=false;window.rivalSession.receive({room:'rival-test',kind:'input',body:{type:'emote'}});const ok=p.emoteUntil>performance.now()&&p.cosmetics.emote==='hands'&&p.cosmetics.helmetSkin2==='ember'&&p.cosmetics.shirtSkin==='blue';p.emoteUntil=0;p.setCharacter(priorCharacter);return ok;}),'guest emote accepted by host');
  await host.evaluate(guestWins=>{
   const [a,b]=friendBattle.humans,loser=guestWins?a:b,winner=guestWins?b:a;
   game.bots[0].alive=true;
   damageEntity(loser,1000,winner,false);
   resolveRivalWinner();
   if(game.matchEnded)throw Error('ainda existe um bot');
   if(loser===a)updateHUD();
   damageEntity(game.bots[0],1000,winner,false);
   resolveRivalWinner();updateHUD();updateHUD();
   if(!game.matchEnded||winner.matchStats.placement!==1||loser.matchStats.placement!==3)throw Error('resultado individual incorreto');
  },guestWins);
  await host.waitForFunction(()=>window.rivalFrames[0]?.matchEnded===true);
  const final=await host.evaluate(()=>window.rivalFrames[0]);
  await guest.evaluate(body=>{window.rivalSession.receive({room:'rival-test',kind:'state',body});updateHUD();window.rivalSession.receive({room:'rival-test',kind:'state',body});updateHUD();},final);
  const scores=await Promise.all([host,guest].map(p=>p.evaluate(()=>({stats:JSON.parse(localStorage.getItem('br3d_stats')),victory:game.victory,ended:game.matchEnded,placement:game.player.matchStats.placement}))));
  assert.equal(scores[0].stats.wins,guestWins?0:1);assert.equal(scores[1].stats.wins,guestWins?1:0);
  for(const x of scores){assert.equal(x.stats.matches,1);assert.equal(x.ended,true);}
  assert.equal(scores[0].victory,!guestWins);assert.equal(scores[1].victory,guestWins);
  assert.equal(scores[0].placement,guestWins?3:1);assert.equal(scores[1].placement,guestWins?1:3);
  for(const p of [host,guest])await p.evaluate(()=>window.rivalSession.close());
 }
 await host.close();await guest.close();
 console.log('PASS: two pages, bilateral damage, shield, elimination, continuation, distinct WIN, repeat snapshot, individual stats.');
 assert.deepEqual(errors,[]);
 console.log('PASS: 18 modelos carregados, 15 cenários com dados de colisão, 75 nomes únicos, início de partida.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}






