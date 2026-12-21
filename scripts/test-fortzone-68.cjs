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
  browser=await chromium.launch({headless:true,executablePath:process.env.FZ_CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror', e=>{console.log(e.stack);errors.push(e.message)});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  page.setDefaultTimeout(120000);
  const ready=()=>page.waitForFunction(()=>window.BattleMenu&&window.__jarvisGameReady&&!document.querySelector('#playBtn').disabled);
  const click=sel=>page.locator(sel).click();
  const keys=async()=>{await click('.lobbyNav [data-lobby-tab=settings]');await click('[data-fz-lobby-tab=keys]');};
  await ready();await keys();
  assert.equal(await page.evaluate(()=>binds.freeLook),'AltLeft');
  await click('[data-bind=freeLook]');await page.keyboard.press('i');
  assert.equal(await page.evaluate(()=>binds.freeLook),'KeyI');
  await page.reload();await ready();assert.equal(await page.evaluate(()=>binds.freeLook),'KeyI');
  await keys();await click('#resetBinds');await click('.lobbyNav [data-lobby-tab=home]');
  assert.equal(await page.evaluate(()=>binds.freeLook),'AltLeft');
  console.log('PASS Alt, rebind and persistence');
  const map=()=>page.locator('#lobbyMapName').innerText();
  const names=new Set();
  for(let i=0;i<5;i++){names.add(await map());await click('#lobbyMapArt');}
  assert.equal(names.size,5);
  const name=await map();await click('#prevMap');assert.notEqual(await map(),name);
  await click('#nextMap');assert.equal(await map(),name);
  await page.screenshot({path:'fz68-lobby.png'});
  const strip=await page.evaluate(()=>{
   const canvas=document.createElement('canvas'),w=400,h=278;
   canvas.width=3*w;canvas.height=2*h;
   const ctx=canvas.getContext('2d'),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,w/h,.01,20);
   scene.background=new THREE.Color(0x262528);
   const sun=new THREE.DirectionalLight(0xffd9b2,1.2),rim=new THREE.DirectionalLight(0xffad50,2.1);
   sun.position.set(3,5,4);rim.position.set(-4,4,-4);scene.add(sun,rim,new THREE.HemisphereLight(0xf8f6ff,0x94825b,.67));
   const grid=new THREE.GridHelper(10,32,0x6b6054,0x373436);scene.add(grid);
   const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(w,h);r.outputEncoding=THREE.sRGBEncoding;
   const c=buildImportedCharacter('soldier-male');c.setCosmetics(battlePreferences());scene.add(c.group);
   for(const [i,[label,o,x,y,z,t]] of [
    ['CORRIDA',{moving:true,running:true},3.45,1.2,1.76,1.04],
    ['INCLINAÇÃO',{lean:1,lookYaw:.73},.08,1.27,3.78,1.0],
    ['AGACHADO',{crouch:true},2.35,1.2,2.18,.88],
    ['RASTEJO',{moving:true,prone:true},2.57,1.16,1.07,.33],
    ['DE LADO',{prone:true,lean:-1},2.42,1.25,1.0,.32],
    ['CHUTE',{prone:true,kickSide:1,kickT:.48},2.5,1.26,-.5,.39]
   ].entries()){
    for(let j=0;j<24;j++)c.animate({...o,dt:1/26});
    cam.position.set(x,y,z);cam.lookAt(0,t,0);r.render(scene,cam);
    const dx=i%3*w,dy=Math.floor(i/3)*h;
    ctx.drawImage(r.domElement,dx,dy);ctx.fillStyle='#ffcf23';ctx.font='bold 15px sans-serif';ctx.fillText(label,dx+15,dy+25);
   }
   disposeScene(c.group);grid.geometry.dispose();grid.material.dispose();r.dispose();r.forceContextLoss();
   return canvas.toDataURL().split(',')[1];
  });
  fs.writeFileSync('fz68-movimento.png',Buffer.from(strip,'base64'));
  await click('[data-lobby-mode=duo]');await click('#playBtn');
  await page.waitForFunction(()=>document.querySelector('#loadingMatch time').textContent!=='00:00');
  assert.equal(await page.locator('#playBtn').innerText(),'CANCELAR');
  await page.screenshot({path:'fz68-rivais.png'});
  await click('#smallCancel');assert(await page.locator('#loadingMatch').isHidden());
  await click('#playBtn');await click('#playBtn');assert(await page.locator('#loadingMatch').isHidden());
  await click('[data-lobby-mode=solo]');
  for(const id of ['playBtn','smallCancel']){
   assert(await page.evaluate(id=>{
    document.getElementById('playBtn').click();
    if(!MatchLoad.busy||document.getElementById('loadingMatch').hidden)return false;
    const cancel=document.getElementById(id),b=cancel.getBoundingClientRect();
    if(!cancel.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))return false;
    document.getElementById(id).click();return !MatchLoad.busy;
   },id));
   await page.waitForFunction(()=>!matchPreparing&&!game);await ready();
  }
  console.log('PASS maps, timer, both cancels and restart');
  await click('#eventTraining');await click('#playBtn');
  await page.waitForFunction(()=>!matchPreparing&&game?.training&&game.player?.phase==='playing'&&!MatchLoad.busy,null,{timeout:180000});
  const result=await page.evaluate(()=>{
   const p=game.player; p.selectUnarmed();p.onGround=true;p.vehicleId=-1;
   const check=(pass,label)=>{if(!pass)throw Error(label);};
   const tick=n=>{for(let j=0;j<n;j++)p.tickPose(1/60,false);};
   const key=(code,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   const step=(dt=.016)=>p.syncMesh(false,dt);
   const heading=game.camYaw=0;game.camPitch=0;
   for(const first of [true,false])for(const keys of [[],['KeyW'],['KeyW','ShiftLeft']]){
    p.firstPerson=first;input.keys={};for(const k of keys)key(k);key('AltLeft');
    check(p.lookAround(20,10),'Alt held');tick(48);const start=p.pos.clone();p.update(1/60);
    check(Math.abs(p.lookYaw-115*Math.PI/180)<.002&&game.camYaw===heading,'115 degree cap');
    check(!keys.length||p.pos.z>start.z&&Math.abs(p.pos.x-start.x)<.002,'independent movement '+keys);
    if(keys.length===2)check(p.running,'running');
    key('AltLeft',false);tick(1);check(p.lookYaw>0&&p.lookYaw<2.01,'smooth release');tick(65);
    check(!p.lookingAway()&&game.camYaw===0,'recenter');
   }
   input.keys={};key('KeyQ');tick(30);step();check(p.lean>.96&&!input.buildQueued,'Q lean');
   key('KeyQ',false);key('KeyE');tick(40);step();check(p.lean<-.95,'E lean');key('KeyE',false);
   p.prone=true;p.onGround=true;key('AltLeft');p.lookAround(-8,0);tick(48);
   check(Math.abs(p.lookYaw+85*Math.PI/180)<.002,'prone cap');key('AltLeft',false);
   for(let i=0;i<12;i++)step(.07);
   const ch=p.char;
   for(const k of ['KeyQ','KeyE']){
    key(k);tick(35);step();check(ch.animationState==='prone-side','side pose');
    key('ShiftLeft');tick(12);step();check(ch.animationState==='roll'&&p.rollDir===(k==='KeyQ'?1:-1),'roll '+k);
    key(k,false);key('ShiftLeft',false);tick(60);step();check(!p.rollT&&p.prone,'roll recovery');
   }
   const b=game.bots[0];b.pos.copy(p.pos);b.pos.z-=1.18;b.shield=0;b.hp=100;b.phase='playing';b.vehicleId=-1;b.alive=true;
   for(const button of [2,0])canvas.dispatchEvent(new MouseEvent('mousedown',{button,bubbles:true,cancelable:true}));
   check(input.kickQueued&&!input.mouseDown,'dual mouse kick');
   tick(23);step();check(ch.animationState==='kick'&&b.hp===100,'windup');
   tick(15);step();const hit=b.hp;check(hit<100,'hit at extension');tick(60);step();
   check(!p.kickT&&p.prone&&b.hp===hit,'single kick and recovery');
   p.prone=false;for(let i=0;i<15;i++)step(.07);
   check(ch.deformationBones.every(bone=>bone.matrixWorld.elements.every(Number.isFinite)),'finite matrices');
   const firstFoot=()=>ch.group.worldToLocal(ch.rig.L.foot.getWorldPosition(new THREE.Vector3())).y;
   ch.animate({dt:0});const level=firstFoot();ch.animate({dt:0,floor:x=>x>0?.105:0});
   check(Math.abs(firstFoot()-level-.105)<.018,'IK foot on step');
   const car=game.vehicles.find(v=>!v.destroyed&&v.occupants.includes(null));
   check(car,'training vehicle');
   if(car){
    input.keys={};p.pos.copy(car.group.position);p.vehicleExitUntil=0;
    key('KeyE');tick(30);check(Math.abs(p.lean)<.05,'vehicle priority');
    updateInteraction();check(BattleVehicles.current(p)===car,'E enter vehicle');key('KeyE',false);
   }
   return {bones:ch.deformationBones.length,damage:100-hit,vehicle:!!car};
  });
  console.log('PASS TPP/FPP, idle, walk, sprint, look, lean, side, roll, kick, recovery',result);
  assert.deepEqual(errors,[]);console.log('PASS terrain IK, E vehicle priority and WebGL captures');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
