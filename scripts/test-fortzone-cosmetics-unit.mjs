import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {gunzipSync} from 'node:zlib';
import {chromium} from 'playwright';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const root=path.resolve(process.argv[2]||'battle-package');
const manifest=JSON.parse(await fs.readFile(path.join(root,'assets/fortzone-human/manifest.json'),'utf8'));
const data={};
for(const sex of ['male','female']){
 const pieces=await Promise.all(manifest[sex].map(n=>fs.readFile(path.join(root,'assets/fortzone-human',n))));
 const d=JSON.parse(gunzipSync(Buffer.concat(pieces)));data[sex]={joints:d.joints,height:d.height};assert.equal(d.bones.length,46);assert.equal(new Set(d.bones).size,46);const weighted=new Set();
 for(const [name,m]of Object.entries(d.layers)){
  const p=Buffer.from(m.p,'base64'),i=Buffer.from(m.i,'base64'),b=Buffer.from(m.b,'base64'),w=Buffer.from(m.w,'base64');
  assert.equal(p.length%6,0);assert.equal(p.length/6,b.length/4);assert.equal(b.length,w.length);assert.equal(i.length%6,0);
  for(let n=0;n<i.length;n+=2)assert(i.readUInt16LE(n)<p.length/6,name);
  for(let n=0;n<b.length;n++){assert(b[n]<46);if(w[n])weighted.add(b[n]);}
  for(let n=0;n<w.length;n+=4)assert(Math.abs(w[n]+w[n+1]+w[n+2]+w[n+3]-255)<=2);
 }
 assert.equal(weighted.size,46);
 assert(Object.keys(d.layers).some(x=>x.includes('briefs')));if(sex==='female')assert(Object.keys(d.layers).some(x=>x.includes('bra')));
 console.log('PASS mesh structure, indices, weights and underwear',sex);
}
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+path.sep))throw Error('path');res.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(await fs.readFile(f));}catch{res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const test=async data=>{
  const check=(x,m)=>{if(!x)throw Error(m);};
  const dispose=o=>o.traverse(x=>{if(x.isMesh&&!x.userData.sharedBattleGeometry)x.geometry.dispose();if(x.material&&!x.userData.sharedBattleMaterial)x.material.dispose();});
  let count=0;await FortzoneHuman.load();
  for(const k of FORTZONE_GEAR_KINDS)for(let n=1;n<=3;n++)for(const entry of FORTZONE_GEAR_COLLECTIONS){
   const gear=FortzoneModels.gear(k,n,entry.id),box=new THREE.Box3().setFromObject(gear);check(!box.isEmpty()&&box.getSize(new THREE.Vector3()).toArray().every(x=>Number.isFinite(x)&&x>0),'gear bounds');
   check(gear.userData.equipmentSkin===entry.id,'skin id');dispose(gear);count++;
  }
  check(count===81,'81 variants');check(fortzoneCosmetics({clothesMask:200,helmetSkin1:'hack'}).clothesMask===15,'sanitize');
  const results={count};
  for(const [sex,d] of Object.entries(data)){
   const group=new THREE.Group(),model=new THREE.Group();group.add(model);const bones={},scale=2.15/d.height;
   const v=a=>new THREE.Vector3(...a).multiplyScalar(scale);
   const parents={hips:null,spine:'hips',neck:'spine',head:'neck'};
   for(const side of ['L','R'])Object.assign(parents,{[side+'thigh']:'hips',[side+'calf']:side+'thigh',[side+'foot']:side+'calf',[side+'upper']:'spine',[side+'fore']:side+'upper',[side+'hand']:side+'fore'});
   for(const [k,p]of Object.entries(parents)){const b=new THREE.Bone();b.position.copy(v(d.joints[k]));if(k==='head'||k==='neck')b.position.add(new THREE.Vector3(0,.40,0));if(p){const abs=b.position.clone();bones[p].add(b);group.updateMatrixWorld(true);b.position.copy(bones[p].worldToLocal(abs));}else model.add(b);bones[k]=b;}
   const by=k=>bones[{Hips:'hips',neck:'neck',Head:'head'}[k]],rig={head:bones.head,spine:bones.spine,L:{},R:{}};
   for(const side of ['L','R'])for(const k of ['thigh','calf','foot','upper','fore','hand'])rig[side][k]=bones[side+k];
   const a=FortzoneHuman.create(group,model,rig,by,'soldier-'+sex,[]),layers=[];
   group.traverse(o=>{if(o.userData.anatomicalLayer)layers.push(o);});
   check(layers.length>8,'anatomical layers');check(a.deformationBones.length===126&&a.auxiliaryBones.length===80,'126 deformation bones');
   check(Math.abs(bones.head.getWorldPosition(new THREE.Vector3()).distanceTo(bones.neck.getWorldPosition(new THREE.Vector3()))-v(d.joints.head).distanceTo(v(d.joints.neck)))<.001,'neck length corrected');
   for(const side of ['L','R'])for(const chain of a.fingerBones[side]){check(chain.length===3,'three phalanges');check(chain[0].bone.parent===bones[side+'hand']&&chain[1].bone.parent===chain[0].bone&&chain[2].bone.parent===chain[1].bone,'finger hierarchy');}
   const glove=layers.find(o=>o.userData.anatomicalLayer.startsWith('garment:gloves:'));check(glove.skeleton.bones.length===126,'gloves share rig');
   const usedAux=new Set();for(const o of layers){const ix=o.geometry.attributes.skinIndex,w=o.geometry.attributes.skinWeight;
    for(let j=0;j<ix.count;j++){let sum=0;for(let k=0;k<4;k++){const n=j*4+k;sum+=w.array[n];check(ix.array[n]<126,'expanded index bounds');if(w.array[n]>0&&ix.array[n]>=46)usedAux.add(ix.array[n]);}check(Math.abs(sum-1)<.001,'normalized skin weights');}}
   check(usedAux.size>=30,'auxiliary joints influence original mesh');
   a.setBodyPose({L:{foot:.5,knee:1},R:{foot:-.5,knee:.8},spine:.3,head:.4,stride:.4},0);check(a.auxiliaryBones.some(j=>j.bone.quaternion.angleTo(new THREE.Quaternion())>.01),'aux joints animate');a.setBodyPose({},0);
   const samples=[];for(const o of layers.filter(o=>o.userData.anatomicalLayer.includes('gloves')||o.userData.anatomicalLayer.startsWith('body:skin'))){const ids=o.geometry.attributes.skinIndex,ws=o.geometry.attributes.skinWeight;for(let i=0;i<ids.count;i++)if(ids.getX(i)>=16&&ids.getX(i)<46&&ws.getX(i)>.65){samples.push([o,i]);break;}}
   check(samples.some(([o])=>o.userData.anatomicalLayer.includes('gloves'))&&samples.length>=1,'continuous glove finger weights');
   const sample=([o,i])=>o.boneTransform(i,new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.position,i));
   a.setHandPose(0,0);group.updateMatrixWorld(true);const opened=samples.map(sample);
   a.setHandPose(1,1);group.updateMatrixWorld(true);check(samples.every((x,i)=>sample(x).distanceTo(opened[i])>.001),'skin and gloves move');
   a.setHandPose(0,0);group.updateMatrixWorld(true);check(samples.every((x,i)=>sample(x).distanceTo(opened[i])<.0001),'reversible grip');
   a.setCosmetics({clothesMask:0,hairSkin:'silver'});check(samples.every(([o])=>o.visible&&o.userData.anatomicalLayer.startsWith('body:')),'same articulated skin when gloves removed');check(layers.filter(o=>o.userData.anatomicalLayer.startsWith('garment:')).every(o=>!o.visible),'remove clothes');
   check(layers.some(o=>o.visible&&o.userData.anatomicalLayer.includes('briefs')),'briefs visible');if(sex==='female')check(layers.some(o=>o.visible&&o.userData.anatomicalLayer.includes('bra')),'bra visible');
   a.setCosmetics({clothesMask:15});check(layers.filter(o=>o.userData.anatomicalLayer.startsWith('garment:')).every(o=>o.visible),'dress');
   const scene=new THREE.Scene();scene.background=new THREE.Color(0x13242c);scene.add(group,new THREE.HemisphereLight(0xf0f9ff,0x7a7d70,1.8));const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(3,5,4);scene.add(light);
   const renderer=typeof document!=='undefined'?new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}):null;renderer?.setSize(480,560);const cam=new THREE.PerspectiveCamera(35,480/560,.01,20);cam.position.set(.6,1.25,4.1);cam.lookAt(0,1.08,0);
   const gear=FortzoneModels.gear('helmet',3,'original',false);gear.scale.fromArray(a.gearFit.helmet);a.helmetMount.add(gear);a.setHelmet(3);
   const vest=FortzoneModels.gear('vest',2,'original',false);vest.scale.fromArray(a.gearFit.vest);a.vestMount.add(vest);
   if(renderer){renderer.render(scene,cam);results[sex]=renderer.domElement.toDataURL();renderer.dispose();}
   bones.Lupper.rotation.z=.3;group.updateMatrixWorld(true);for(const layer of layers){const v=new THREE.Vector3();layer.boneTransform(0,v.fromBufferAttribute(layer.geometry.attributes.position,0));check(v.toArray().every(Number.isFinite),'skinning');}
  }
  const parent=new THREE.Group(),held=new THREE.Mesh(new THREE.BoxGeometry(.08,.18,.55),new THREE.MeshStandardMaterial());held.position.set(.26,-.29,-.85);parent.add(held);
  const hands=FortzoneModels.viewHands(parent,held,{kind:'weapon'},fortzoneCosmetics({}), 'soldier-male');check(hands.children.filter(o=>o.userData.anatomicalViewHand).length===2,'two anatomical hands'); 
  for(const h of hands.children.filter(o=>o.userData.anatomicalViewHand)){
   const meshes=h.children.filter(o=>o.isSkinnedMesh);check(meshes.length>=2,'real glove and sleeve surfaces');for(const mesh of meshes){check(mesh.skeleton.bones.length===24,'wrist, five fingers and forearm');check(mesh.geometry.attributes.position.count>100,'continuous anatomical geometry');}
   const fore=meshes[0].skeleton.bones.find(b=>b.name==='FZ_viewForearm');check(fore&&Math.abs(fore.scale.y-1)<.001,'forearm follows wrist');
  }const openHands=FortzoneModels.viewHands(parent,new THREE.Group(),null,fortzoneCosmetics({clothesMask:0}),'soldier-female');check(openHands.children.filter(o=>o.userData.fingerJointCount===15).length===2,'two articulated five-finger free hands');hands.animate({reload:.65,dt:.016});openHands.animate({moving:true,dt:.016});
  for(const h of openHands.children.filter(o=>o.userData.anatomicalViewHand)){
   const mesh=h.children.find(o=>o.isSkinnedMesh);check(mesh.material.vertexColors,'original skin surface colors');const ix=mesh.geometry.attributes.skinIndex,w=mesh.geometry.attributes.skinWeight;
   let vertex=-1;for(let i=0;i<ix.count;i++)if(ix.getX(i)>0&&ix.getX(i)<16&&w.getX(i)>.65){vertex=i;break;}check(vertex>=0,'finger vertices weighted');
   const sample=()=>{h.updateMatrixWorld(true);return mesh.boneTransform(vertex,new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,vertex));};h.setGrip(0);const relaxed=sample();h.setGrip(1);check(sample().distanceTo(relaxed)>.001,'first-person finger deformation');h.setGrip(0);check(sample().distanceTo(relaxed)<.0001,'first-person finger reversibility');
  }
  if(typeof document!=='undefined'){
   const scene=new THREE.Scene();scene.background=new THREE.Color(0x42586b);scene.add(parent,new THREE.HemisphereLight(0xffffff,0x7a7d70,1.5));
   const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(1,2,1);scene.add(light);
   const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,540);
   const cam=new THREE.PerspectiveCamera(75,960/540,.1,20);
   hands.visible=false;held.visible=false;openHands.animate({dt:0});renderer.render(scene,cam);results.free=renderer.domElement.toDataURL();
   hands.visible=true;held.visible=true;openHands.visible=false;hands.animate({dt:0});renderer.render(scene,cam);results.grip=renderer.domElement.toDataURL();renderer.dispose();
  }
  dispose(parent);
  return results;
 };
if(process.env.FZ_NODE_ONLY==='1'){
 const require=createRequire(import.meta.url),THREE=require(path.join(root,'engine/three.min.js'));
 const context=vm.createContext({THREE,console,Blob,Response,DecompressionStream,Uint8Array,Int16Array,Uint16Array,Float32Array,atob,fetch:async u=>{const b=await fs.readFile(path.join(root,u));return new Response(b);}});context.window=context;
 for(const name of ['fortzone-skins.js','fortzone-models.js','fortzone-human.js'])vm.runInContext(await fs.readFile(path.join(root,name),'utf8'),context);
 const result=await vm.runInContext('('+test.toString()+')',context)(data);
 assert.equal(result.count,81);console.log('PASS standalone geometry, skinned avatars and 126 deformation bones, articulated gloves and corrected neck (CPU only)');
 await new Promise(r=>server.close(r));process.exit(0);
}
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.FZ_CHROMIUM?{executablePath:process.env.FZ_CHROMIUM}:{}),executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage();await page.route('**/unit.html',r=>r.fulfill({contentType:'text/html',body:'<html><body></body></html>'}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/unit.html');
 for(const script of ['engine/three.min.js','fortzone-skins.js','fortzone-models.js','fortzone-human.js'])await page.addScriptTag({url:'/'+script});
 const out=await page.evaluate(test,data);
 assert.equal(out.count,81);
 for(const sex of ['male','female','free','grip'])await fs.writeFile('battle-1.5.51-unit-'+sex+'.png',Buffer.from(out[sex].split(',')[1],'base64'));
 console.log('PASS 81 cosmetic models, both skinned avatars, wardrobe masks and anatomical first-person hands');
}finally{await browser?.close();await new Promise(r=>server.close(r));}

