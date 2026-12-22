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
  const result=await page.evaluate(()=>{
    document.getElementById('menu').classList.add('hidden');const p=game.player;let point;
    // Search for deep water away from bridge/terrain collision.
    outer:for(let r=200;r<3900;r+=40)for(let i=0;i<24;i++){
      const a=i*Math.PI/12,x=r*Math.cos(a),z=r*Math.sin(a);
      if(terrainHeight(x,z)<-4&&terrainHeight(x+2,z+2)<-4){point=[x,z];break outer;}
    }
    if(!point)throw Error('Sem água profunda');
    p.pos.set(point[0],-1.12,point[1]);p.phase='playing';p.onGround=true;p.vy=0;game.camPitch=-.12;
    for(let i=0;i<95;i++){p.syncMesh(true,1/60);p.pos.z+=.02;}
    updateCamera();const surface={head:p.char.rig.head.getWorldPosition(new THREE.Vector3()).y,camera:camera.position.y,state:p.char.animationState};
    if(surface.head<.08||surface.camera<.3||surface.state!=='swim')throw Error(JSON.stringify(surface));
    const material=game.scene.children.find(o=>o.name.startsWith('Costa · oceano'))?.material; if(!material||material.side!==THREE.DoubleSide)throw Error('Água sem face inferior');
    input.keys[binds.crouch]=true;
    for(let i=0;i<60;i++)p.update(1/60);
    delete input.keys[binds.crouch];
    if(p.pos.y>-2||p.oxygen>=99)throw Error('Mergulho físico '+[p.pos.y,p.oxygen]);
    input.keys[binds.jump]=true;
    for(let i=0;i<100;i++)p.update(1/60);
    delete input.keys[binds.jump];
    if(Math.abs(p.pos.y+1.12)>.03||p.oxygen<99)throw Error('Retorno à superfície '+[p.pos.y,p.oxygen]);
    p.pos.y=-2.6;for(let i=0;i<95;i++)p.syncMesh(true,1/60);
    updateCamera();const dive={head:p.char.rig.head.getWorldPosition(new THREE.Vector3()).y,camera:camera.position.y};
    if(dive.head>-.4||dive.camera>-.19)throw Error(JSON.stringify(dive));
    p.firstPerson=true;updateCamera();updateFirstPersonView(.02);
    if(camera.position.y>-.4||!game.fpView.group.visible)throw Error('FPP submersa');
    p.firstPerson=false;updateCamera();updateBattleLOD();renderer.render(game.scene,camera);
    return {surface,dive,point};
  });
  console.log(JSON.stringify(result));
  await page.screenshot({path:'principal-mergulho.jpg',quality:86,timeout:150000});
  await page.evaluate(()=>{const p=game.player;p.pos.y=-1.12;for(let i=0;i<95;i++)p.syncMesh(true,1/60);updateCamera();updateBattleLOD();renderer.render(game.scene,camera);});
  await page.screenshot({path:'principal-nado.jpg',quality:86,timeout:150000});
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
