/* Capture the production actors in a fixed WebGL inspection scene. */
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
  page.on('pageerror', e=>{console.error(e.stack);errors.push(e.message);});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))errors.push(msg.text());});
  const report=await page.evaluate(()=>{
   const check=(v,msg)=>{if(!v)throw Error(msg);};
   const ids=Object.keys(OperatorKit.roster);
   check(ids.length===4&&Object.keys(BATTLE_CHARACTERS).length===6,'cast');
   const catalog=Object.entries(OperatorKit.rows),items=catalog.flatMap(([,entries])=>entries);
   check(items.length===112&&new Set(items.map(r=>r.id)).size===112,'collection');
   for(const type of new Set(items.map(r=>r.type)))check(items.filter(r=>r.type===type).length===8,type);
   for(const k of OperatorKit.extra)check(!battleCosmetics({[k+'Skin']:'../none'})[k+'Skin'],'invalid '+k);
   const images={},cast=[],sets=new Set();
   const render=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});render.setSize(510,620);
   const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(33,510/620,.01,10);
   scene.background=new THREE.Color(0x182633);
   const sun=new THREE.DirectionalLight(0xffeddc,1.01);sun.position.set(-2,3,4);
   const rim=new THREE.DirectionalLight(0xb5dcff,.67);rim.position.set(2,4,-3);
   scene.add(sun,rim,new THREE.HemisphereLight(0xe4edff,0xc3aa90,.78));render.outputEncoding=THREE.sRGBEncoding;
   for(const id of ids){
    const assets=OperatorSurface.lib[id].images;
    for(const key of ['head_color','head_normal','body_color','body_normal']){
     const t=assets[key];check(t.image.width===2048&&t.image.height===2048&&t.generateMipmaps,'native 2K '+id);
    }
    for(const name of ['dermis','canvas','hide'])check(assets[name].image.width===512,'micro surface');
    const c=buildImportedCharacter(id),{group:g,rig}=c;scene.add(g);
    const capture=(name,x,y,z,cy=y)=>{
     cam.position.set(x,y,z);cam.lookAt(0,cy,0);render.render(scene,cam);
     images[id+'-'+name]=render.domElement.toDataURL().split(',')[1];
    };
    cast.push(c.source);check(c.bones.length===90&&c.nativeClips.length===0,'new skeleton');
    const finger=c.fingerBones.R[2][1].bone;
    for(const side of ['L','R'])check(c.fingerBones[side].flat().length===15,'finger joints');
    for(const m of Object.values(c.surfaces)){
     const {skinIndex,skinWeight}=m.geometry.attributes;
     for(let i=0;i<skinWeight.count;i++){
      let sum=0;for(let j=0;j<4;j++){const k=i*4+j;check(skinIndex.array[k]<90,'bone index');sum+=skinWeight.array[k];}
      check(Math.abs(sum-1)<.00001,'weights');
     }
    }
    c.animate();capture('retrato',0,1.985,.814,1.973);capture('frente',.65,1.18,4.18,1.08);
    capture('costas',.29,1.18,-4.18,1.08);
    const initial=finger.quaternion.clone(),hair=c.bones.find(b=>b.name==='Operator_HairRoot');
    let blink=false,moved=false;
    for(let i=0;i<140;i++){
     c.animate({dt:1/40,moving:true,running:true});
     if(c.surfaces.head.morphTargetInfluences[0]>.93)blink=true;
     if(Math.abs(hair.rotation.x)>.02)moved=true;
     if(i===17)capture('corrida',3.79,1.15,1.95,1.03);
    }
    check(blink&&moved,'eyes and hair '+id);
    c.animate({guard:true,dt:0});check(initial.angleTo(finger.quaternion)>.5,'closed hand');
    const closed=finger.quaternion.clone();c.animate({emote:'halt',dt:0});check(closed.angleTo(finger.quaternion)>.8,'open hand');
    for(const emote of ['signal','halt','rally','flex']){
     for(let i=0;i<26;i++)c.animate({emote,dt:1/40});
     check(c.animationState===emote,'gesture '+emote);
    }
    for(const entry of [{phase:'glider'},{phase:'freefall',airBoost:true},{seated:true},{prone:true},{swimming:true},{weapon:true,reload:.53},{heldKind:'heal'},{heldKind:'grenade'},{guard:true,punch:.16,punchSide:1},{prone:true,moving:true},{grounded:false,vy:-3},{crouch:true},{}]){
     for(let i=0;i<10;i++)c.animate({...entry,dt:.06});
     check(c.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),'transform');
     for(const mesh of Object.values(c.surfaces)){
      const pos=mesh.geometry.attributes.position;
      for(let j=0;j<pos.count;j+=31)check(mesh.boneTransform(j,new THREE.Vector3().fromBufferAttribute(pos,j)).toArray().every(Number.isFinite),'vertex');
     }
    }
    for(let n=0;n<5;n++){
     const p=OperatorKit.outfit(id,n);sets.add(JSON.stringify(p));c.setCosmetics(p);c.animate({dt:0});
     capture('conjunto-'+(n+1),.57,1.18,4.11,1.08);
    }
    for(const [slot,entries] of catalog)for(const item of entries){
     const look={...OperatorKit.defaults(id),[slot+'Skin']:item.id};
     check(fortzoneCosmetics(look)[slot+'Skin']===item.id,'equip '+item.id);c.setCosmetics(look);
    }
    c.setCosmetics({...OperatorKit.defaults(id),headwearSkin:'hat1',appearance:fortzoneEncode({tone:-58,jaw:34,chest:51,fore:32,curl:34,foot:43}),hairSkin:'red'});
    for(const kind of ['helmet','vest','backpack'])attachCharacterEquipment(c,kind,3);
    c.animate({dt:0});check(!hair.rotation.x,'helmet');capture('equipado',.92,1.18,4.1,1.08);
    const fp=new THREE.Group(),hands=FortzoneModels.viewHands(fp,new THREE.Group(),null,battleCosmetics(OperatorKit.defaults(id)),id);
    hands.animate({guard:true,dt:.08});
    check(hands.actor.source===c.source&&hands.actor.surfaces.body.geometry.index.count<c.surfaces.body.geometry.index.count,'own arms');
    scene.remove(g);disposeScene(g);
    const eye=new THREE.PerspectiveCamera(75,1.8,.1,30);
    render.setSize(1080,600);
    const photograph=name=>{
     render.render(scene,eye);
     const url=render.domElement.toDataURL().split(',')[1];
     check(url.length>16000,'empty frame '+id+' '+name);
     images[id+'-'+name]=url;
    };
    scene.add(fp);
    hands.animate({guard:true,dt:0});photograph('defesa');
    for(const side of [1,2]){
     hands.animate({guard:true,punchSide:side,punch:.16,dt:0});photograph('soco'+side);
    }
    hands.actor.setCosmetics({...OperatorKit.defaults(id),clothesMask:11});
    hands.animate({guard:true,dt:0});photograph('sem-luvas');
    scene.remove(fp);disposeScene(fp);
    for(const it of [makeWeapon('fuzil',RARITIES[0]),makeGrenade(0)]){
     const group=new THREE.Group(),prop=buildItemMesh(it);
     prop.position.set(.26,-.29,-.58);prop.rotation.y=Math.PI;prop.scale.setScalar(.65);
     group.add(prop);scene.add(group);
     const view=FortzoneModels.viewHands(group,prop,it,OperatorKit.defaults(id),id);
     view.animate({dt:0});photograph(it.kind);
     scene.remove(group);disposeScene(group);
    }
    render.setSize(510,620);
   }
   check(sets.size===20&&new Set(cast).size===4,'independent operators');
   render.dispose();return {images,cast};
  });
  for(const [key,data] of Object.entries(report.images)){
   const png=Buffer.from(data,'base64');assert(png.length>18000,key);fs.writeFileSync('op63-'+key+'.png',png);
  }
  console.log('PASS',report.cast,'112 cosmetics, 20 outfits, 90 bones, gestures, fingers, hair, eyes, gear and FPP');
  const open=async()=>page.locator('.lobbyCharacter [data-lobby-tab="characters"]').click();
  await open();
  const select=id=>page.locator('[data-character-id="soldier-'+id+'"]').click();
  await select('nara');
  await page.locator('[data-outfit="1"]').click();await page.selectOption('[data-field="hair"]','red');
  await page.selectOption('[data-field="earrings"]','earrings6');await page.selectOption('#emoteChoice','rally');
  await page.click('#fzEditor summary');
  await page.locator('[data-trait="tone"]').fill('-40');await page.click('[data-save-shape]');
  await page.click('#fzEditor summary');await select('male');await select('caio');await select('nara');
  await page.evaluate(()=>JarvisGameProgress.flush());
  await page.reload();await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});await open();
  const saved=await page.evaluate(()=>{const p=battlePreferences();return [p.characterId,p.earringsSkin,p.hairSkin,p.emote,fortzoneProfile(p.appearance).tone,p.pantsSkin];});
  assert.deepEqual(saved,['soldier-nara','earrings6','red','rally',-40,'shorts8']);
  await page.screenshot({path:'op63-vestiario.png'});
  await page.evaluate(async()=>{
   await startMatchResponsive({training:true,mapId:'classic',characterId:battlePreferences().characterId},()=>{});
   document.getElementById('menu').classList.add('hidden');game.player.selectUnarmed();game.player.firstPerson=true;
  });
  await page.waitForFunction(()=>game.fpView?.hands?.actor?.source==='Female_Adult_17',null,{timeout:60000});
  await page.screenshot({path:'op63-treino-fpp.png'});
  await page.evaluate(()=>{game.player.firstPerson=false;game.player.syncMesh(false,.06);});
  await page.waitForFunction(()=>game.player.mesh.visible&&!game.fpView?.group.visible);
  await page.screenshot({path:'op63-treino-tpp.png'});
  assert.deepEqual(errors,[]);console.log('PASS loadout after reload, training, both cameras');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
