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
 return {group,result};
}
(async()=>{
 await api.load();
 let count=0;
 for(const sex of ['male','female']){
  const data=JSON.parse(zlib.gunzipSync(Buffer.concat(manifest[sex].map(n=>fs.readFileSync(path.join(root,'assets/fortzone-human',n))))));
  const {group,result}=fixture(data,sex);
  assert.equal(result.deformationBones.length,120);
  let bootHighlights=0,bootSoles=0;
  group.traverse(o=>{if(o.isSkinnedMesh&&o.userData.anatomicalLayer==='garment:boots'){const c=o.geometry.attributes.color;for(let i=0;i<c.count;i++){if(c.getX(i)>1.05)bootHighlights++;if(c.getX(i)<.4)bootSoles++;}}});
  assert(bootHighlights>10,'original boot mesh has visible lace highlights');assert(bootSoles>10,'sole shading preserved');
  const snapshots=new Map();
  result.setCosmetics({clothesMask:0});
  group.traverse(o=>{if(o.isSkinnedMesh&&o.userData.anatomicalLayer?.startsWith('body:skin:'))snapshots.set(o,{geometry:o.geometry,layer:o.userData.anatomicalLayer});});
  for(const skin of ['original','forest','sand']){
   result.setCosmetics({clothesMask:15,glovesSkin:skin});
   let gloves=0;
   for(const [o,base] of snapshots){
    if(!o.userData.anatomicalLayer.startsWith('garment:gloves:'))continue;
    gloves++;assert(o.material.map?.isDataTexture,'original panel pattern is applied');
    assert.notDeepEqual(o.geometry.attributes.uv.array,base.geometry.attributes.uv.array,'anatomical UV instead of cylindrical body UV');
    for(const attr of ['position','skinIndex','skinWeight'])assert.deepEqual(o.geometry.attributes[attr].array,base.geometry.attributes[attr].array,'unchanged '+attr);
    assert.deepEqual(o.geometry.index.array,base.geometry.index.array,'unchanged topology');
    assert(o.geometry.attributes.uv.array.every(Number.isFinite));
   }
   assert(gloves>0);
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
 console.log('PASS '+count+' original mesh / style combinations (both sexes, both hands, 120/24 bones, finite poses and unchanged third-person topology/weights)');
})().catch(e=>{console.error(e);process.exitCode=1;});
