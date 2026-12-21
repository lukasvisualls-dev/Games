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
   await window.startMatchResponsive({training:true,mapId:'costa',characterId:'soldier-lia'},()=>{});
   const report=[];
   for(const id of Object.keys(OperatorKit.roster)){
    const c=buildImportedCharacter(id),pos=b=>b.getWorldPosition(new THREE.Vector3());
    c.animate({cross:true,lobbyPose:true,dt:0});
    const left=pos(c.rig.L.hand),right=pos(c.rig.R.hand);
    if(!(left.x<right.x&&left.y>right.y+.06))throw Error('Cruzamento '+id+' '+JSON.stringify([left,right]));
    const waist=c.group.getObjectByName('Operator_Waist');
    c.animate({lean:1,dt:0});const a=pos(c.rig.spine),q=waist.quaternion.clone();
    c.animate({lean:-1,dt:0});
    if(a.distanceTo(pos(c.rig.spine))<.08||q.angleTo(waist.quaternion)<.2)throw Error('Cintura '+id);
    for(const options of [{moving:true},{running:true,moving:true},{crouch:true},{prone:true,moving:true},{grounded:false,ledge:{kind:'climb',weight:1,y:1.35,z:.55}}]){
     c.animate({...options,dt:0});
     if(c.bones.some(b=>!Number.isFinite(pos(b).length())))throw Error('Pose '+id);
    }
    report.push([id,c.bones.length,c.surfaces.body.geometry.attributes.position.count]);
   }
   return {report,map:game.mapId,guns:game.rangeWeapons.length,targets:game.rangeTargets.length,cars:game.trainingCars?.length,bots:game.bots.map(b=>b.characterId)};
  });
  console.log('::notice::'+JSON.stringify(state));
  assert.equal(state.map,'costa');assert.equal(state.guns,44);assert.equal(state.targets,3);
  assert(state.cars>0);assert.equal(state.report.length,4);assert(state.report.every(r=>r[1]===95));
  assert(state.bots.every(id=>state.report.some(r=>r[0]===id)));
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error('::error::'+String(e.stack).replaceAll('\n',' | '));process.exitCode=1;});
