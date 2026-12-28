const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const sp=process.env.LOCAL_PILOT?require('../node_modules/@sparticuz/chromium'):null;
 const b=await chromium.launch({...sp?{executablePath:await sp.executablePath()}:{channel:'chrome'},args:[...(sp?.args||[]),'--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1100,height:660}});const errors=[];
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  p.on('console',m=>{if(/Shader Error|INVALID_OPERATION|PropertyBinding|GL_INVALID|cannot bind/i.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,1000))}});
  p.on('response',r=>{if(r.url().includes('anime-pilot/')&&!r.ok())errors.push(r.url())});
  await p.goto('http://127.0.0.1:8031/');
  await p.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  assert.equal(await p.evaluate(()=>AnimePilot.error||AnimePilot.ready),true);
  assert.deepEqual(await p.evaluate(async()=>{const m=await (await fetch('multiplayer.json')).json();return [m.version,m.content,document.querySelector('.lobbyVersion').textContent]}),['2.5.5',33,'FORTZONE 2.5.5 — TESTE']);
  const tile=name=>p.locator('#cabinet24 .tiles24 button').filter({hasText:name}).first();
  await p.locator('#fzNav [data-nav=characters]').click();
  await p.locator('#cabinet24 nav button',{hasText:'Aparência'}).click();
  assert.equal(await tile('Terceira pessoa').count(),0);
  await tile('Anime Pilot').click();
  await tile('Terceira pessoa').click();
  assert.equal(await p.evaluate(()=>AnimePilot.preference()),'third');
  await tile('Bruno').click();
  assert.equal(await tile('Primeira pessoa').count(),0);
  await tile('Anime Pilot').click();
  await tile('Primeira pessoa').click();assert.equal(await p.evaluate(()=>AnimePilot.preference()),'first');
  await tile('Terceira pessoa').click();
  await p.waitForTimeout(900);
  await p.screenshot({path:'pilot-lobby.png',timeout:90000});
  console.log('Seleção e persistência OK');
  const setup=await p.evaluate(async()=>{
   await FortzoneCoast.load();renderer.debug.checkShaderErrors=true;
   startMatch({training:true,mapId:'costa'});matchPreparing=true;
   const a=game.player;
   BorealFX.weather({rain:1},2,.1);BorealFX.tick(game,.02);
   if(!a.mesh.getObjectByName("BorealStrands")||!buildHealMesh({id:"mini"}).getObjectByName("BorealLiquid"))throw Error("FX missing");
   renderer.setPixelRatio(1);renderer.setSize(640,360);camera.aspect=640/360;camera.updateProjectionMatrix();
   for(let i=0;i<14;i++)a.syncMesh(false,.016);
   updateCamera(.016);updateFirstPersonView(.016);
   return [a.characterId,a.char.clip,a.phase,a.firstPerson,a.char.gunMount.visible,!!game.fpView?.group.visible];
  });
  console.log('Costa Boreal',setup);assert.deepEqual(setup,['anime-pilot','Idle_Loop','playing',false,true,false]);
  for(const pref of ['third','first']){
   const state=await p.evaluate(pref=>{
    BorealFX.tick(game,.02);AnimePilot.setPreference(pref);const a=game.player;
    updateCamera(.016);updateFirstPersonView(.016);camera.updateMatrixWorld();renderer.render(game.scene,camera);
    return {camera:a.firstPerson,face:a.char.model.getObjectByName('Face').visible,d:camera.position.distanceTo(a.pos),image:renderer.domElement.toDataURL()};
   },pref);
   fs.writeFileSync('pilot-'+pref+'.png',Buffer.from(state.image.split(',')[1],'base64'));delete state.image;
   console.log(pref,state);assert.equal(state.camera,pref==='first');assert.equal(state.face,pref==='third');
   assert.ok(pref==='first'?state.d<2&&state.d>1:state.d>2);
  }
  const clips=await p.evaluate(()=>{
   const a=game.player,c=a.char,played=[];
   a.activeSlot=0;a.slots[0]=makeWeapon('fuzil',RARITIES[0]);a.refreshHeld();
   scopeItem=a.weapon;scopeHeld=true;a.syncMesh(false,.016);updateCamera(.016);camera.updateMatrixWorld();
   const prop=c.gunMount.children[0],center=prop.localToWorld(new THREE.Vector3().fromArray(prop.userData.pilotSight)).project(camera);
   if(!standardAiming()||!(Math.hypot(center.x,center.y)<.001))throw Error('mira fora do eixo '+center.toArray());
   releaseSniper();
   for(const previewClip of AnimePilot.required){
    for(let i=0;i<10;i++)c.animate({preview:true,previewClip,dt:.02,grounded:true});
    if(c.clip!==previewClip)throw Error(previewClip);
    c.group.traverse(m=>{if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(m.name)});
    played.push(c.clip);
   }
   a.syncMesh(true,.02);toggleInventory();const opened=invOpen;toggleInventory();
   a.setCharacter('soldier-kiqm');a.syncMesh(false,.016);updateCamera(.016);
   if(a.char.pilot||!a.firstPerson||!opened||invOpen)throw Error('regressão de inventário ou operador');
   return played;
  });
  console.log('Clipes, inventário e retorno',clips);assert.equal(clips.length,29);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

