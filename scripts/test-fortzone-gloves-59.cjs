/* Tests the original MakeHuman surfaces and production hand deformation code.
 * Third-person fixture uses source joint coordinates; the complete GLB/game
 * integration and Playwright captures remain separate release gates. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'battle-package');
const THREE=require(path.join(root,'engine/three.min.js'));
const ctx=vm.createContext({THREE,console,Blob,Response,DecompressionStream,atob,Uint8Array,Int16Array,Uint16Array,Float32Array,fetch:async u=>new Response(fs.readFileSync(path.join(root,u)))});
ctx.window=ctx;
for(const file of ['fortzone-skins.js','fortzone-human.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const api=vm.runInContext('FortzoneHuman',ctx),manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/fortzone-human/manifest.json')));
const finite=(g)=>{g.updateMatrixWorld(true);g.traverse(o=>{assert(o.position.toArray().every(Number.isFinite));assert(o.quaternion.toArray().every(Number.isFinite));if(!o.isSkinnedMesh||!o.visible)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/100))){assert(o.boneTransform(i,new THREE.Vector3().fromBufferAttribute(p,i)).toArray().every(Number.isFinite));}});};
function fixture(d,sex){
 const group=new THREE.Group(),model=new THREE.Group(),map={};group.add(model);
 const parents={spine:'hips',neck:'spine',head:'neck'};
 for(const side of ['L','R'])for(const [k,p] of [['thigh','hips'],['calf',side+'thigh'],['foot',side+'calf'],['upper','spine'],['fore',side+'upper'],['hand',side+'fore']])parents[side+k]=p;
 function get(k){if(map[k])return map[k];const b=new THREE.Bone(),parent=parents[k];b.name=k;b.position.fromArray(d.joints[k]);if(parent){b.position.sub(new THREE.Vector3().fromArray(d.joints[parent]));get(parent).add(b);}else group.add(b);return map[k]=b;}
 const rig={spine:get('spine'),head:get('head'),L:{},R:{}};
 for(const side of ['L','R'])for(const k of ['thigh','calf','foot','upper','fore','hand'])rig[side][k]=get(side+k);
 const result=api.create(group,model,rig,n=>get(n==='Hips'?'hips':n),'soldier-'+sex,[]);
 return {group,result,rig};
}
(async()=>{
 await api.load();
 let count=0;
 for(const sex of ['male','female']){
  const data=JSON.parse(zlib.gunzipSync(Buffer.concat(manifest[sex].map(n=>fs.readFileSync(path.join(root,'assets/fortzone-human',n))))));
  const {group,result,rig}=fixture(data,sex);
  assert.equal(result.deformationBones.length,120);
  let bootHighlights=0,bootSoles=0;
  group.traverse(o=>{if(o.isSkinnedMesh&&o.userData.anatomicalLayer==='garment:boots'){const c=o.geometry.attributes.color;for(let i=0;i<c.count;i++){if(c.getX(i)>1.05)bootHighlights++;if(c.getX(i)<.4)bootSoles++;}}});
  assert(bootHighlights>10,'original boot mesh has visible lace highlights');assert(bootSoles>10,'sole shading preserved');
  // The approved waist/gola/cuff repair must be a welded surface in EVERY pose,
  // including when the underlying briefs region is covered. Test shared source
  // coordinates across all visible material layers after actual skinning.
  const checkSeams=()=>{
   group.updateMatrixWorld(true);
   const seen=new Map();let checked=0;
   group.traverse(o=>{
    if(!o.visible||!o.isSkinnedMesh)return;
    const name=o.userData.anatomicalLayer?.replace(/^garment:(shirt|pants|gloves):/,'');
    if(!name?.startsWith('body:'))return;
    const p=Buffer.from(data.layers[name].p,'base64'),coords=new Int16Array(p.buffer,p.byteOffset,p.byteLength/2);
    for(let j=0;j<coords.length/3;j++){
     const key=coords[j*3]+','+coords[j*3+1]+','+coords[j*3+2];
     const v=o.boneTransform(j,new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.position,j));
     const prev=seen.get(key);
     if(prev&&prev.name!==name){assert(v.distanceTo(prev.v)<1e-5,'seam opened: '+sex+' '+prev.name+' / '+name);checked++;}
     else if(!prev)seen.set(key,{name,v});
    }
   });
   assert(checked>300,'many actual cross-material seam vertices checked');
  };
  for(const mask of [0,1,2,3,7,15]){
   result.setCosmetics({clothesMask:mask});
   for(const angle of [0,.24,-.32]){
    rig.spine.rotation.x=angle;rig.L.fore.rotation.z=angle;rig.R.thigh.rotation.x=angle;
    result.setBodyPose({stride:.7,L:{knee:.65},R:{knee:.2},spine:.4},0,true);result.setHandPose(.6,.8,0);checkSeams();
   }
  }
  rig.spine.rotation.set(0,0,0);rig.L.fore.rotation.set(0,0,0);rig.R.thigh.rotation.set(0,0,0);
  const snapshots=new Map();
  result.setCosmetics({clothesMask:0});
  group.traverse(o=>{if(o.isSkinnedMesh&&o.userData.anatomicalLayer?.startsWith('body:'))snapshots.set(o,{geometry:o.geometry,layer:o.userData.anatomicalLayer});});
  for(const skin of ['original','forest','sand']){
   result.setCosmetics({clothesMask:15,glovesSkin:skin});
   let gloves=0,clothesRelief=0;
   for(const [o,base] of snapshots){
    if(/^garment:(shirt|pants):/.test(o.userData.anatomicalLayer)){
     assert.deepEqual(o.geometry.index.array,base.geometry.index.array);
     assert.deepEqual(o.geometry.attributes.skinWeight.array,base.geometry.attributes.skinWeight.array);
     const now=o.geometry.attributes.position.array,prior=base.geometry.attributes.position.array;
     for(let i=0;i<now.length;i++)if(Math.abs(now[i]-prior[i])>.001)clothesRelief++;
    }
    if(!o.userData.anatomicalLayer.startsWith('garment:gloves:'))continue;
    gloves++;assert(o.material.map?.isDataTexture,'original panel pattern is applied');
    assert.notDeepEqual(o.geometry.attributes.uv.array,base.geometry.attributes.uv.array,'anatomical UV instead of cylindrical body UV');
    for(const attr of ['position','skinIndex','skinWeight'])assert.deepEqual(o.geometry.attributes[attr].array,base.geometry.attributes[attr].array,'unchanged '+attr);
    assert.deepEqual(o.geometry.index.array,base.geometry.index.array,'unchanged topology');
    assert(o.geometry.attributes.uv.array.every(Number.isFinite));
   }
   assert(gloves>0);assert(clothesRelief>100,'clothing has geometric relief, not merely color');
   for(const pose of [0,[.08,.12,.20,.24,.29],1,0]){result.setHandPose(pose,pose,0);finite(group);}
   count++;
  }
  for(const side of ['L','R'])for(const worn of [false,true])for(const shirt of [false,true]){
   const h=api.createViewHand(side,sex,worn,0x24282a,shirt);
   assert.equal(h.userData.fingerJointCount,15);
   const meshes=h.children.filter(o=>o.isSkinnedMesh);
   assert(meshes.every(m=>m.skeleton.bones.length===24));
   for(const pose of [0,[.08,.12,.20,.24,.29],1,[.8,.2,.8,.8,.8],0]){
    h.setGrip(pose,0,true);h.setForearm(new THREE.Vector3(.05,-.21,-.05));finite(h);
   }
   // Sparse/non-finite pose data previously contaminated subsequent valid poses.
   h.setGrip([NaN,Infinity],0,true);h.setForearm(new THREE.Vector3(NaN,0,0));finite(h);
   h.setGrip(1,1/60);finite(h);h.setGrip(0,0);finite(h);
   count++;
  }
 }
 console.log('PASS '+count+' original mesh / style combinations (both sexes, both hands, 120/24 bones, finite poses and welded waist/collar/cuffs in six outfits and three poses, cloth geometry relief and original topology/weights)');
})().catch(e=>{console.error(e);process.exitCode=1;});
