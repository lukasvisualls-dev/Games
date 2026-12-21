import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const root=path.resolve(process.argv[2]||'battle-package');
const types={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/games/progress/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({snapshot:null,ok:true}));return}const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>console.error('PAGE ERROR:',e.stack||e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.BattleAssets&&window.BattleMenu&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 for(const id of ['soldier-male','soldier-female']){
  const result=await page.evaluate(id=>{
   const c=buildImportedCharacter(id),kinds=['helmet','vest','backpack'],sockets=[c.helmetMount,c.vestMount,c.packMount];
   if(!c.anatomical||c.bakedArmor||c.bones.length!==24||c.deformationBones.length!==126||c.fingerBones.L.length!==5||c.fingerBones.R.length!==5||c.nativeClips.length!==2||sockets.some(s=>!s||s.children.length))throw Error('not modular '+id);
   let originals=0;c.model.traverse(o=>{if(o.isSkinnedMesh){originals++;if(o.visible)throw Error('original armor still visible');}});
   if(!originals)throw Error('rig missing');
   const layers=[];c.group.traverse(o=>{if(o.userData.anatomicalLayer)layers.push(o);});
   if(!layers.length||layers.some(o=>!o.isSkinnedMesh))throw Error('anatomical skinning absent');
   c.setCosmetics({clothesMask:0});if(layers.some(o=>o.visible&&o.userData.anatomicalLayer.startsWith('garment:'))||!layers.some(o=>o.visible&&o.userData.anatomicalLayer.includes('briefs')))throw Error('underwear test');
   if(id==='soldier-female'&&!layers.some(o=>o.visible&&o.userData.anatomicalLayer.includes('bra')))throw Error('bra missing');
   c.setCosmetics({clothesMask:15,shirtSkin:'blue',hairSkin:'silver'});if(layers.filter(o=>o.userData.anatomicalLayer.startsWith('garment:shirt')).some(o=>!o.visible||o.material.color.getHex()!==0x3b596e))throw Error('clothing skin');

   const scene=new THREE.Scene();scene.background=new THREE.Color(0x17232a);
   scene.add(new THREE.HemisphereLight(0xffffff,0x506050,1.35));
   const light=new THREE.DirectionalLight(0xffffff,1.2);light.position.set(3,5,4);scene.add(light,c.group);
   const cam=new THREE.PerspectiveCamera(34,1,.1,20);cam.position.set(0,1.1,4.6);cam.lookAt(0,1.1,0);
   const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(640,640);
   c.group.rotation.y=.25;c.group.updateMatrixWorld(true);
   r.render(scene,cam);const empty=r.domElement.toDataURL('image/png');
   for(let i=0;i<3;i++)for(let level=1;level<=3;level++){
    const mesh=attachCharacterEquipment(c,kinds[i],level);
    if(!mesh||mesh.parent!==sockets[i]||sockets[i].children.length!==1||mesh.userData.equipmentLevel!==level)throw Error('equip '+id+' '+kinds[i]+level);
    mesh.removeFromParent();disposeScene(mesh);
    if(sockets[i].children.length)throw Error('unequip');
   }
   const parts=kinds.map(k=>attachCharacterEquipment(c,k,2,{[k+'Skin2']:'ember'}));if(parts.some(m=>m.userData.equipmentSkin!=='ember'))throw Error('skin mismatch');
   for(const opt of [{moving:true},{moving:true,running:true},{crouch:true},{grounded:false,vy:4},{weapon:true},{prone:true,moving:true},{heldKind:'heal'},{weapon:true,reload:.65}]){
     for(let i=0;i<12;i++)c.animate({...opt,dt:1/60});
     c.group.traverse(o=>{if(!o.position.toArray().every(Number.isFinite)||!o.quaternion.toArray().every(Number.isFinite))throw Error('bad pose');});
   }
   // Standing, sprinting and camera pitch share an intact anatomical skeleton.
   c.animate({prone:true,dt:0});if(c.animationState!=='prone')throw Error('prone state');c.animate({dt:0});c.group.updateMatrixWorld(true);
   const neutral=c.rig.head.getWorldQuaternion(new THREE.Quaternion());
   const spineRest=c.rig.spine.quaternion.clone();
   const bonePositions=c.deformationBones.map(b=>b.position.clone()),boneScales=c.deformationBones.map(b=>b.scale.clone());
   const layerPositions=layers.map(m=>m.geometry.attributes.position.array);
   const settle=opt=>{for(let i=0;i<36;i++)c.animate({...opt,dt:1/60});c.group.updateMatrixWorld(true);};
   settle({moving:true,weapon:true});
   const walkLean=c.rig.spine.quaternion.angleTo(spineRest);
   settle({moving:true,running:true,weapon:true});
   if(c.animationState!=='run'||c.rig.spine.quaternion.angleTo(spineRest)<walkLean+.12)throw Error('sprint upper body does not incline '+id);
   const heading=()=>{const q=c.group.getWorldQuaternion(new THREE.Quaternion());const rest=q.clone().invert().multiply(neutral);const cur=q.clone().invert().multiply(c.rig.head.getWorldQuaternion(new THREE.Quaternion()));return new THREE.Vector3(0,0,1).applyQuaternion(cur.multiply(rest.invert())).y;};
   const level=heading();
   settle({moving:true,running:true,weapon:true,pitch:-.7});const down=heading();
   settle({moving:true,running:true,weapon:true,pitch:.7});const up=heading();
   if(!(down<level-.08&&up>down+.2))throw Error('head does not follow camera '+id+' '+[down,level,up]);
   if(c.deformationBones.some((b,i)=>b.position.distanceTo(bonePositions[i])>1e-8||b.scale.distanceTo(boneScales[i])>1e-8))throw Error('sprint modifies anatomy '+id);
   for(let i=0;i<layers.length;i++){const m=layers[i];if(m.geometry.attributes.position.array!==layerPositions[i])throw Error('sprint mutates mesh '+id);m.skeleton.update();const a=m.geometry.attributes.position;for(let j=0;j<a.count;j+=Math.max(1,Math.floor(a.count/50))){const v=m.boneTransform(j,new THREE.Vector3().fromBufferAttribute(a,j));if(!v.toArray().every(Number.isFinite)||v.length()>5)throw Error('invalid deformed vertex '+id);}}
   settle({running:true,moving:false});if(c.rig.spine.quaternion.angleTo(spineRest)>.02||c.animationState==='run')throw Error('sprint fails to reset '+id);
   c.animate({phase:'glider',dt:0});if(c.fingerBones.L[2][1].bone.quaternion.angleTo(new THREE.Quaternion())<1)throw Error('glider grip');
   c.group.updateMatrixWorld(true);for(const [side,sign]of [['L',1],['R',-1]]){const palm=c.group.worldToLocal(c.rig[side].hand.getWorldPosition(new THREE.Vector3()).lerp(c.fingerBones[side][2][0].bone.getWorldPosition(new THREE.Vector3()),.66));if(palm.distanceTo(new THREE.Vector3(sign*.23,1.73,.095))>.18)throw Error('parachute hand alignment '+side);}
   c.animate({emote:'hands',dt:0});if(c.fingerBones.L[2][1].bone.quaternion.angleTo(new THREE.Quaternion())>.0001)throw Error('open hand gesture');
   c.animate({dt:0});r.render(scene,cam);const equipped=r.domElement.toDataURL('image/png');
   for(const m of parts){m.removeFromParent();disposeScene(m);}
   if(sockets.some(s=>s.children.length))throw Error('residual equipment');
   r.dispose();disposeScene(c.group);
   return {empty,equipped};
  },id);
  for(const [name,url] of Object.entries(result))await fs.writeFile('battle-1.5.35-'+id+'-'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
  assert.notEqual(result.empty,result.equipped);
  console.log('PASS: modular rig, 9 equipment variants, original fused surface hidden, five motion states',id);
 }
 await page.locator('.lobbyCharacter [data-lobby-tab="characters"]').click();
 await page.locator('.fz-skin-card[data-skin="ember"]').click();
 assert.equal(await page.evaluate(()=>battlePreferences().helmetSkin1),'ember');
 await page.locator('#fzLinkLevels').check();
 assert(await page.evaluate(()=>[1,2,3].every(n=>battlePreferences()['helmetSkin'+n]==='ember')));
 await page.locator('#fzSearch').fill('Abissal');
 assert.equal(await page.locator('.fz-skin-card').count(),1);
 await page.locator('#fzSearch').fill('');
 await page.locator('#fzRarity').selectOption('Lendária');assert.equal(await page.locator('.fz-skin-card').count(),2);
 await page.locator('#fzRarity').selectOption('');
 await page.locator('[data-dress="0"]').click();assert.equal(await page.evaluate(()=>battlePreferences().clothesMask),0);
 await page.locator('[data-dress="15"]').click();assert.equal(await page.evaluate(()=>battlePreferences().clothesMask),15);
 await page.locator('#fzSolo').click();assert.equal(await page.locator('#cosmeticPreview').inputValue(),'gear:helmet:1');
 await page.locator('#fzOnCharacter').click();assert.equal(await page.locator('#cosmeticPreview').inputValue(),'character');
 await page.screenshot({path:'battle-1.5.35-wardrobe-catalog.png',timeout:120000});
 console.log('PASS: both modular character models, skin catalog, persistence, filters, linking and preview');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
