const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'battle-package'),candidate=root,THREE=require(path.join(root,'engine/three.min.js'));
const ctx=vm.createContext({THREE,console,Blob,Response,DecompressionStream,Uint8Array,Int16Array,Uint16Array,Float32Array,ArrayBuffer,TextDecoder,TextEncoder,URL,atob,setTimeout,clearTimeout,performance,fetch:async u=>new Response(fs.readFileSync(path.join(root,u)))});ctx.window=ctx;ctx.self=ctx;
const load=(name,rootDir=root)=>vm.runInContext(fs.readFileSync(path.join(rootDir,name),'utf8'),ctx);
function strippedGlb(file){const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n));delete j.images;delete j.textures;delete j.samplers;for(const m of j.materials||[]){for(const [k,v] of Object.entries(m)){if(k.endsWith('Texture'))delete m[k];if(v&&typeof v==='object')for(const k2 of Object.keys(v))if(k2.endsWith('Texture'))delete v[k2];}delete m.extensions;}const json=Buffer.from(JSON.stringify(j));const p=(4-json.length%4)%4;const bin=b.subarray(20+n);const h=Buffer.alloc(20);h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(20+json.length+p+bin.length,8);h.writeUInt32LE(json.length+p,12);h.writeUInt32LE(0x4e4f534a,16);const o=Buffer.concat([h,json,Buffer.alloc(p,32),bin]);return o.buffer.slice(o.byteOffset,o.byteOffset+o.byteLength);}
const base=root;
for(const n of ['engine/battle-gltf.js','arena-content.js','fortzone-skins.js'])load(n);
for(const n of ['fortzone-human.js','fortzone-models.js','battle-motion.js'])load(n,base);
const src=fs.readFileSync(path.join(base,'battle-assets.js'),'utf8').replace(/BattleAssets.ready=\(async\(\)=>\{[\s\S]*?\}\)\(\);/,'BattleAssets.ready=Promise.resolve();');vm.runInContext(src,ctx);
load('weapons.js',base);
function finiteGeometry(root){
 root.updateMatrixWorld(true);
 root.traverse(o=>{assert(o.position.toArray().every(Number.isFinite));assert(o.quaternion.toArray().every(Number.isFinite));if(!o.isSkinnedMesh||!o.visible)return;const p=o.geometry.attributes.position;
 for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/100))){const v=o.boneTransform(i,new THREE.Vector3().fromBufferAttribute(p,i));assert(v.toArray().every(Number.isFinite));}});
}
(async()=>{await vm.runInContext('FortzoneHuman.load()',ctx);
for(const [sex,fn] of [['male','soldier-rigged.glb'],['female','female-soldier-rigged.glb']]){
 ctx.buf=strippedGlb(path.join(root,'assets/realism',fn));ctx.gltf=await vm.runInContext('new BattleGLTF.GLTFLoader().parseAsync(buf,"")',ctx);
 const ch=vm.runInContext(`BattleAssets.realism['soldier-${sex}']=gltf;buildImportedCharacter('soldier-${sex}')`,ctx);
 assert.equal(ch.nativeClips.length,2);assert.equal(ch.deformationBones.length,120);
 const boots=[];ch.group.traverse(o=>{if(o.userData.anatomicalLayer==='garment:boots')boots.push(o)});assert.equal(boots.length,1);
 assert(boots[0].geometry.attributes.color,'boot sole material');
 ch.animate({weapon:true,lobbyPose:true,dt:0});const diagonal=new THREE.Vector3(0,0,1).applyQuaternion(ch.gunMount.quaternion);assert(diagonal.x>.6&&diagonal.y<-.25,'diagonal lowered lobby hold');
 ch.animate({weapon:true,lobbyPose:false,dt:0});assert(Math.abs(ch.gunMount.quaternion.y)<.01,'gameplay aim unaffected');
 
 for(const [label,o] of [['idle',{}],['run',{moving:true,running:true}],['walk',{moving:true}],['crouch',{crouch:true}],['crouch-walk',{crouch:true,moving:true}],['aim',{weapon:true}],['prone',{prone:true}],['jump',{grounded:false,vy:4}],['freefall',{phase:'freefall',airMoving:true,airBoost:true,pitch:-.4}],['parachute',{phase:'parachute'}],['heal',{heldKind:'heal'}],['grenade',{heldKind:'grenade'}],['reload',{weapon:true,reload:.65}],['guard',{guard:true}],['punch',{guard:true,punch:.16,punchSide:1}],['vehicle-heal',{seated:true,heldKind:'heal',passenger:true}]]){
   const first=ch.rig.R.fore.quaternion.clone();let changed=false;for(let i=0;i<36;i++){ch.animate({...o,dt:1/60});if(ch.rig.R.fore.quaternion.angleTo(first)>.01)changed=true;}
   if(label==='walk'||label==='run')assert(changed,'native arms must animate '+sex+' '+label);
   finiteGeometry(ch.group);
 }
 ch.animate({phase:'freefall',airMoving:true,airBoost:true,pitch:-.4,dt:0});ch.group.updateMatrixWorld(true);
 for(const side of ['L','R']){const r=ch.rig[side],w=ch.group.worldToLocal(r.hand.getWorldPosition(new THREE.Vector3())),shoulder=ch.group.worldToLocal(r.upper.getWorldPosition(new THREE.Vector3())); console.log('DIVE',sex,side,w.toArray(),shoulder.toArray());assert(w.y<shoulder.y-.28,'freefall wrist tracks behind body');assert(w.z<shoulder.z-.08,'freefall wrist below rear shoulder');}
 // Root pitch must follow heading at all yaw values, without rolling the body.
 const direction=new THREE.Vector3(0,1,0);
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  ch.group.rotation.set(1.6,yaw,0);
  const forward=direction.clone().applyQuaternion(ch.group.quaternion);
  assert(new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).dot(forward)>.95,'dive heading follows yaw');
 }
 ch.group.rotation.set(0,0,0);
 ch.animate({guard:true,dt:0});ch.group.updateMatrixWorld(true);
 const guardWrist=ch.group.worldToLocal(ch.rig.R.hand.getWorldPosition(new THREE.Vector3())),guardSpine=ch.rig.spine.quaternion.clone();
 ch.animate({guard:true,punch:.16,punchSide:1,dt:0});ch.group.updateMatrixWorld(true);
 const punchWrist=ch.group.worldToLocal(ch.rig.R.hand.getWorldPosition(new THREE.Vector3()));
 assert(punchWrist.z>guardWrist.z+.15,'punch extends arm from guard');
 assert(ch.rig.spine.quaternion.angleTo(guardSpine)>.10,'punch rotates torso');
 ch.animate({guard:false,swing:.3,dt:0});assert.equal(ch.animationState,'idle');
 for(const side of ['L','R'])for(const finger of ch.fingerBones[side])assert(finger[1].bone.quaternion.angleTo(new THREE.Quaternion())<.6,'release relaxes all fingers');
 console.log('PASS heading, torso rotation, fist extension and release',sex);
 ch.setCosmetics({clothesMask:15,shirtSkin:'tactical',pantsSkin:'tactical',glovesSkin:'tactical',bootsSkin:'tactical'});const visible=[];ch.group.traverse(o=>{if(o.visible&&o.userData.anatomicalLayer?.startsWith('garment:'))visible.push(o)});assert(visible.length>=4);assert(visible.every(o=>o.geometry.attributes.color));assert.equal(visible.find(o=>o.userData.anatomicalLayer.startsWith('garment:shirt:')).material.color.getHex(),0x22272c);
 assert(ch.solePoints.length>0,'actual mesh sole samples');
 for(const mask of [0,15]){
  ch.setCosmetics({clothesMask:mask});ch.group.position.set(140,10,220);ch.group.rotation.y=1.2;
  for(const pose of [{},{moving:true},{moving:true,running:true},{crouch:true}]){
   ch.animate({...pose,dt:0});ch.group.updateMatrixWorld(true);
   const min=Math.min(...ch.solePoints.filter(s=>s.mesh.visible).map(s=>ch.group.worldToLocal(s.mesh.localToWorld(s.mesh.boneTransform(s.index,new THREE.Vector3().fromBufferAttribute(s.mesh.geometry.attributes.position,s.index)))).y));
   assert(min>=-.006&&min<.05,'sole reaches ground at translated position: '+sex+' '+mask+' '+JSON.stringify(pose)+' '+min);
  }
 }
 ch.group.position.set(0,0,0);ch.group.rotation.y=0;

 console.log('PASS real GLB operator, 16 poses and sole samples',sex);
}
ctx.rows=JSON.parse(fs.readFileSync(path.join(root,'assets/weapon-previews/catalog.json'),'utf8'));
ctx.props={};
for(const row of ctx.rows){ctx.buf=strippedGlb(path.join(root,'assets/weapon-previews',row.file));ctx.props[row.id]=(await vm.runInContext('new BattleGLTF.GLTFLoader().parseAsync(buf,"")',ctx)).scene;}
await vm.runInContext('BattleAssets.weaponPreviews=rows;BattleAssets.createWeaponPreview=async id=>({group:props[id]});registerImportedWeapons()',ctx);
const modes=['free','fuzil','pistola','heal','grenade',...ctx.rows.map(r=>'imported-'+r.id)];
for(const sex of ['male','female'])for(const worn of [0,15])for(const mode of modes){
 ctx.mode=mode;ctx.sex=sex;ctx.worn=worn;
 const obj=vm.runInContext(`(()=>{const g=new THREE.Group(),it=mode==='free'?null:mode==='heal'?{kind:'heal',stat:'health',colorHex:0xeeeeee,name:'Kit Médico'}:mode==='grenade'?makeGrenade(3):makeWeapon(mode,RARITIES[0]);const held=it?buildItemMesh(it):new THREE.Group();held.rotation.y=Math.PI;held.scale.setScalar(.65);held.position.set(.26,-.29,-.58);g.add(held);const h=FortzoneModels.viewHands(g,held,it,fortzoneCosmetics({clothesMask:worn}),'soldier-'+sex);return {g,h,it}})()`,ctx);
 const hands=obj.h.children.filter(o=>o.userData.anatomicalViewHand);assert.equal(hands.length,2);
 for(const h of hands){const mesh=h.children.find(o=>o.isSkinnedMesh);assert(mesh);assert.equal(mesh.skeleton.bones.length,24);assert.equal(h.userData.fingerJointCount,15);assert(h.children.every(o=>!o.isMesh||o.isSkinnedMesh),'no primitive fingers/forearms');}
 for(let i=0;i<24;i++)obj.h.animate({dt:1/60,moving:true,running:true,reload:obj.it?.kind==='weapon'?1.3-i/24:0});finiteGeometry(obj.g);
// Weld the actual posed surfaces, including the two material classes.
 // Every edge around fingers and wrist must have two adjacent triangles.
 // The only permitted open edge is the forearm termination out of view.
 const checkContinuous=()=>{obj.g.updateMatrixWorld(true);
 for(const h of hands){
  const edges=new Map(),vertices=new Map();
  h.traverse(m=>{if(!m.isSkinnedMesh)return;
   const p=m.geometry.attributes.position,ix=m.geometry.index,ids=[];
   for(let i=0;i<p.count;i++){
    const v=m.boneTransform(i,new THREE.Vector3().fromBufferAttribute(p,i)).applyMatrix4(m.matrixWorld);
    const key=v.toArray().map(n=>Math.round(n*1e5)).join(',');
    ids.push(key);vertices.set(key,v);
   }
   for(let i=0;i<ix.count;i+=3)for(let j=0;j<3;j++){
    const a=ids[ix.getX(i+j)],b=ids[ix.getX(i+(j+1)%3)];
    const key=[a,b].sort().join('|');edges.set(key,(edges.get(key)||0)+1);
   }
  });
  const boundary=[...edges].filter(([,count])=>count===1);
  assert(boundary.length>0&&boundary.length<100,'single forearm end boundary');
  for(const [edge] of boundary)for(const v of edge.split('|')){const p=vertices.get(v);assert(p.y<-.55 && (p.z>=0 || p.y<Math.abs(p.z)*-2.2),'forearm termination beyond bottom edge for wide FOV: '+p.toArray());}
 }
 };
 checkContinuous();obj.h.animate({dt:0});checkContinuous();
 if(mode==='free'){obj.h.animate({dt:0});
 const checkPalm=()=>{for(const [i,h] of hands.entries()){
  const palm=new THREE.Vector3(0,0,1).applyQuaternion(h.quaternion);
  assert(palm.x*(i?1:-1)>.25&&palm.y<-.2,'palm faces inward and down');
  assert(h.scale.x*h.userData.palmParity>0,'correct anatomical handedness');
  assert(h.scale.y>=1.5,'fuller first-person hand size');
  assert(h.children.filter(o=>o.isSkinnedMesh).every(o=>o.geometry.attributes.color),'weighted color panels');
 }};
 checkPalm();obj.h.animate({dt:0,guard:true});checkPalm();obj.h.animate({dt:0,guard:false});checkPalm();
 checkContinuous();obj.h.animate({dt:0,guard:true});checkContinuous();obj.h.animate({dt:0,guard:false});
 const rest=hands.map(h=>h.position.clone());for(let i=0;i<16;i++)obj.h.animate({dt:1/60,guard:true});const guard=hands.map(h=>h.position.clone());assert(guard.every((v,i)=>v.distanceTo(rest[i])>.05));obj.h.animate({dt:1/60,guard:true,punch:.16,punchSide:1});assert(hands[0].position.z<guard[0].z-.20);finiteGeometry(obj.g);checkContinuous();obj.h.animate({dt:0,guard:false});assert(hands.every((h,i)=>h.position.distanceTo(rest[i])<.001));}
}
const rockCode=fs.readFileSync(path.join(root,'build.js'),'utf8').split('function rockSurfaceCollider')[1].split('// ---------- chão dinâmico')[0];
vm.runInContext('function rockSurfaceCollider'+rockCode,ctx);
const rock=vm.runInContext('rockSurfaceCollider(new THREE.DodecahedronGeometry(1),new THREE.Matrix4().makeRotationY(.37))',ctx);
assert(Number.isFinite(rock.surfaceY(0,0)));assert(rock.surfaceY(rock.maxX+.1,0)===-Infinity);assert(rock.surfaceY(0,0)<=rock.top+1e-6);
assert(rock.surfaceY(rock.maxX*.85,0)<rock.surfaceY(0,0),'rock surface slopes instead of flat floating floor');
console.log('PASS rock geometry upper triangles, no support outside');
console.log('PASS '+modes.length*4+' actual first-person combinations: two operators, original + imported props, bare skin and gloves, reload');
})().catch(e=>{console.error(e);process.exitCode=1;});

