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
  assert.equal(result.deformationBones.length,126);
  const find=(g,n)=>g.getObjectByProperty('name',n);
  let head;
  group.traverse(o=>{if(o.userData.anatomicalLayer==='body:skin:0')head=o;});
  assert(head.material.map.isDataTexture);
  const clothed=head.geometry;
  result.setCosmetics({clothesMask:0});
  assert.notDeepEqual(clothed.attributes.color.array,head.geometry.attributes.color.array);
  assert.deepEqual(clothed.index.array,head.geometry.index.array);
  for(const bootsSkin of ['original','tactical'])for(const mask of [8,15]){
   result.setCosmetics({clothesMask:mask,bootsSkin,shirtSkin:'blue',pantsSkin:'tactical'});
   let boot,leg;
   group.traverse(o=>{
    if(o.userData.anatomicalLayer==='garment:boots')boot=o;
    if(o.userData.anatomicalLayer?.endsWith('body:skin:2'))leg=o;
   });
   assert.equal(boot.geometry.userData.cuff.length,80);
   assert.equal(boot.material.map,boot.material.bumpMap);
   const {width,height,data:pixels}=boot.material.map.image;
   assert(boot.geometry.attributes.uv.array.every(Number.isFinite));
   const brightness=(x,y)=>pixels[4*(Math.floor(width*(.5+x/.18))+width*Math.floor(height*((y+.15)/.40)))];
   for(let j=0;j<4;j++){
    const y=.027+.033*(j+.5);
    assert(brightness(0,y)>brightness(.012,y)+40,'lace contrasts with the tongue');
   }
   for(const angle of [0,.6,1.15]){
    rig.L.calf.rotation.x=angle;rig.R.foot.rotation.x=-angle*.4;
    group.updateMatrixWorld(true);
    const point=(o,k)=>o.boneTransform(k,new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.position,k));
    for(const [i,j] of boot.geometry.userData.cuff)assert(point(boot,i).distanceTo(point(leg,j))<1e-6,'ankle seam');
   }
  }
  result.setCosmetics({});
  assert.equal(clothed,head.geometry);
  const hair=find(group,'FZ_hair');
  assert(hair.isMesh&&hair.geometry.index.count>1000);
  const other=fixture(data,sex);
  const before=clothed.attributes.position.array.slice();
  const shape=vm.runInContext('fortzoneEncode(Object.fromEntries(FZ_KEYS.map(k=>[k,84])))',ctx);
  assert.equal(shape.length,62);
  for(const invalid of [null,42,[],{},'a1x','a1'.repeat(1000)])assert.equal(ctx.fortzoneCosmetics({appearance:invalid}).appearance,'');
  result.setCosmetics({appearance:shape});
  finite(group);
  assert.notEqual(head.geometry,clothed);
  assert.notDeepEqual(head.geometry.attributes.position.array,before);
  assert.deepEqual(clothed.attributes.position.array,before);
  assert.deepEqual(head.geometry.attributes.skinIndex.array,clothed.attributes.skinIndex.array);
  assert.deepEqual(head.geometry.attributes.skinWeight.array,clothed.attributes.skinWeight.array);
  const editedHead=head.geometry;
  result.setHelmet(1);assert.equal(editedHead,head.geometry);
  result.setHelmet(0);
  let boots,shin;
  group.traverse(o=>{
   if(o.userData.anatomicalLayer==='garment:boots')boots=o;
   if(o.userData.anatomicalLayer?.endsWith('body:skin:2'))shin=o;
  });
  for(const [i,j] of boots.geometry.userData.cuff)
   assert(new THREE.Vector3().fromBufferAttribute(boots.geometry.attributes.position,i).distanceTo(new THREE.Vector3().fromBufferAttribute(shin.geometry.attributes.position,j))<1e-6);
  // Face edits leave the outfit, boot seam and groom intact. Moving a
  // different slider and returning to the original must never accumulate drift.
  let jacket;
  group.traverse(o=>{if(o.userData.anatomicalLayer==='garment:shirt:body:skin:1')jacket=o;});
  for(const [layer,h] of [[jacket,1024],[shin,2048]]){
   const map=layer.material.map;
   assert.equal(map,layer.material.bumpMap);
   assert.equal(map.image.height,h);
   assert.equal(map.image.width,1024);
   assert(layer.geometry.attributes.uv.array.every(Number.isFinite));
   const texels=map.image.data;
   assert(texels.some(v=>v<85)&&texels.some(v=>v>210&&v<255));
  }
  const outfit=shin.geometry,bootShape=boots.geometry,locks=hair.geometry;
  const ref=editedHead.attributes.position.array.slice(),profile=ctx.fortzoneProfile(shape);
  const samples=[];
  let disposed=0;
  editedHead.addEventListener('dispose',()=>disposed++);
  for(let j=-12;j<12;j++){
   const appearance=ctx.fortzoneEncode({...profile,cheeks:j});
   const t=performance.now();result.setCosmetics({appearance});samples.push(performance.now()-t);
   assert.equal(outfit,shin.geometry);assert.equal(bootShape,boots.geometry);assert.equal(locks,hair.geometry);
   assert.notDeepEqual(ref,head.geometry.attributes.position.array);
  }
  assert.equal(disposed,1);samples.sort((a,b)=>a-b);
  console.log('Editor CPU (warm, ms)',sex,JSON.stringify({samples:samples.length,median:samples[12],p95:samples[22]}));
  const cheeks=head.geometry;
  result.setCosmetics({appearance:ctx.fortzoneEncode({...profile,cheeks:11,eyes:-45,tone:-35})});
  assert.equal(cheeks,head.geometry);
  result.setCosmetics({appearance:shape});assert.deepEqual(ref,head.geometry.attributes.position.array);
  result.setCosmetics({appearance:ctx.fortzoneEncode({...profile,calf:-100,ankle:-100})});
  assert.notEqual(shin.geometry,outfit);assert.notEqual(bootShape,boots.geometry);
  for(const [i,j] of boots.geometry.userData.cuff)
   assert(new THREE.Vector3().fromBufferAttribute(boots.geometry.attributes.position,i).distanceTo(new THREE.Vector3().fromBufferAttribute(shin.geometry.attributes.position,j))<1e-6);
  result.setCosmetics({appearance:shape});
  assert.deepEqual(ref,head.geometry.attributes.position.array);
  result.setWeather(1,1);assert(head.material.roughness<.5);
  result.setWeather(0,0);assert.equal(head.material.roughness,.87);
  const hand=api.createViewHand('L',sex,true,0x353535,true,0x676755,shape);hand.setGrip(.88);finite(hand);
  result.setCosmetics({});assert.equal(head.geometry,clothed);
  const second=find(other.group,'FZ_hair');
  assert.equal(second.geometry,hair.geometry);
  assert.notEqual(second.morphTargetInfluences,hair.morphTargetInfluences);
  assert.deepEqual(Object.keys(head.morphTargetDictionary),['blink','jaw']);
  for(const [obj,lim] of [[head,.013],[hair,1.6]]){
   for(const attr of obj.geometry.morphAttributes.position){
    let max=0;
    for(const x of attr.array)max=Math.max(max,Math.abs(x));
    assert(max>.001&&max<lim,'finite bounded deformation '+max);
   }
  }
  const side=hair.geometry.morphAttributes.position[0];
  const idx=hair.geometry.index.array;
  let roots=0;
  for(let i=0;i<idx.length;i+=6){
   if(i>0&&idx[i]===idx[i-6]+2)continue;
   assert.equal(side.getX(idx[i]),0);assert.equal(side.getX(idx[i]+1),0);roots++;
  }
  assert(roots>100);
  let shut=0,open=0,smile=0,wind=0;
  for(let i=0;i<420;i++){
   result.setBodyPose({stride:Math.sin(i*.18)*.6,run:1},1/60,true);
   const [b,j]=head.morphTargetInfluences;
   assert(b>=0&&b<=1&&j>=0&&j<=1);
   if(b>.97)shut++;if(!b)open++;if(j>.7)smile++;
   wind=Math.max(wind,Math.abs(hair.morphTargetInfluences[0]));
  }
  assert(shut>=1&&open>350&&smile>0&&wind>.005);
  assert.equal(second.morphTargetInfluences[0],0);
  result.setHelmet(2);result.setBodyPose({},.1,true);assert(!hair.visible);
  result.setHelmet(0);result.setBodyPose({},.1,false);
  assert(!hair.visible&&head.morphTargetInfluences.every(x=>x===0));
  result.setBodyPose({},.1,true);assert(hair.visible);finite(group);
  console.log('PASS expressions',sex,{shut,open,roots,wind});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
