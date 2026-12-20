// FORTZONE 1.5.63. Export the four rigged actors from an extracted game ZIP.
// Usage: node exportar.cjs path-to-game [destination]. No package install.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'battle-package'),out=path.resolve(process.argv[3]||'.');
const dir=path.join(root,'assets/operators');
const THREE=require(path.join(root,'engine/three.min.js')),ctx=vm.createContext({THREE,console});
ctx.window=ctx;
for(const name of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','operator-motion']){
 vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),ctx);
}
const kit=vm.runInContext('OperatorKit',ctx),lib=vm.runInContext('OperatorSurface.lib',ctx),controller=vm.runInContext('OperatorMotion',ctx);
fs.mkdirSync(out,{recursive:true});
const fps=24;
const shots=[
 ['Repouso',4,{}],['Caminhar',2*Math.PI/7.54,{moving:true}],['Correr',2*Math.PI/11.2,{moving:true,running:true}],
 ['Agachar',1.3,t=>({crouch:t>.16&&t<1.03})],['Andar agachado',2*Math.PI/5.69,{moving:true,crouch:true}],
 ['Pular',1.35,t=>({grounded:t<.14||t>1,vy:6-14*(t-.14)})],['Rastejar',2*Math.PI/4.64,{moving:true,prone:true}],
 ['Mergulhar',1.7,{phase:'freefall',airBoost:true,grounded:false}],['Paraquedas',2.1,{phase:'glider',grounded:false}],
 ['Nadar',2*Math.PI/4.18,{swimming:true,moving:true}],['Mirar',1.7,{weapon:true}],['Recarregar',1.6,t=>({weapon:true,reload:Math.max(0,1.3-t)})],
 ['Defender',1.55,t=>({guard:t>.23&&t<1.18})],['Socar',1.1,t=>({guard:true,punch:Math.max(0,.32-t%.55),punchSide:t<.55?1:2})],
 ['Apontar',1.6,{emote:'signal'}],['Alto',1.5,{emote:'halt'}],['Venha',2.56,{emote:'rally'}],['Abrir e fechar as mãos',2.56,{emote:'flex'}]
];
for(const [id,{file,name}]of Object.entries(kit.roster)){
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir,file+'.bin'))));
 data.file=file;data.images={};
 for(const k of ['head_color','body_color','head_normal','body_normal','hair'])data.images[k]=new THREE.Texture();
 lib[id]=data;
 const doc={asset:{version:'2.0',generator:'FORTZONE 1.5.63',copyright:'Microsoft Rocketbox © 2020 Microsoft (MIT). Custom skeleton and motion for FORTZONE.'},
  scene:0,scenes:[{name,nodes:[]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],meshes:[],images:[],textures:[],animations:[]};
 let offset=0;const stream=[];
 function store(arr){
  const bytes=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-bytes.length%4)%4;
  const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;
  stream.push(bytes,Buffer.alloc(pad));offset+=bytes.length+pad;return index;
 }
 function attr(values,type,componentType=5126,bounds=false){
  const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type],buffer=componentType===5123?new Uint16Array(values):new Float32Array(values);
  assert(buffer.every(Number.isFinite));assert.equal(buffer.length%size,0);
  const entry={bufferView:store(buffer),componentType,count:buffer.length/size,type};
  if(bounds){
   entry.min=[];entry.max=[];
   for(let i=0;i<size;i++){
    const a=buffer.filter((_,j)=>j%size===i);entry.min.push(Math.min(...a));entry.max.push(Math.max(...a));
   }
  }
  return doc.accessors.push(entry)-1;
 }
 function image(s){
  const png=s==='hair';
  const index=doc.images.push({name:s,bufferView:store(fs.readFileSync(path.join(dir,file+'-'+s+(png?'.png':'.jpg')))),mimeType:png?'image/png':'image/jpeg'})-1;
  return {index:doc.textures.push({source:index})-1};
 }
 const c=controller.create(id),s=c.surfaces.body.skeleton;
 const rest=s.boneInverses.map(m=>m.clone().invert());
 for(const [i,b] of c.bones.entries()){
  const parent=c.bones.indexOf(b.parent),node={name:b.name};
  const p=new THREE.Vector3().setFromMatrixPosition(rest[i]);
  if(parent>=0)p.sub(new THREE.Vector3().setFromMatrixPosition(rest[parent]));
  node.translation=p.toArray();
  const children=b.children.filter(o=>o.isBone).map(o=>c.bones.indexOf(o));
  if(children.length)node.children=children;
  doc.nodes.push(node);if(parent===-1)doc.scenes[0].nodes.push(i);
 }
 doc.skins.push({name:name+' · Rig',joints:c.bones.map((_,i)=>i),skeleton:0,inverseBindMatrices:attr(s.boneInverses.flatMap(m=>m.toArray()),'MAT4')});
 const blinking=[];
 for(const [k,m] of Object.entries(c.surfaces)){
  if(k==='bare')continue;
  const g=m.geometry,a=g.attributes;
  const material={name:k,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:k==='head'?.68:.82,baseColorTexture:image(k==='opacity'?'hair':k+'_color')}};
  if(k==='opacity')Object.assign(material,{alphaMode:'MASK',alphaCutoff:.39,doubleSided:true});
  else material.normalTexture={...image(k+'_normal'),scale:k==='head'?.66:.81};
  // Convert UV orientation before deriving the tangent frame used by glTF.
  for(let i=0;i<a.uv.count;i++)a.uv.setY(i,1-a.uv.getY(i));
  g.computeTangents();
  for(let j=0;j<a.tangent.count;j++){
   const t=new THREE.Vector3().fromBufferAttribute(a.tangent,j);
   if(t.lengthSq()<.000001){
    const n=new THREE.Vector3().fromBufferAttribute(a.normal,j);
    t.set(1,0,0);if(Math.abs(n.x)>.8)t.set(0,1,0);
    t.projectOnPlane(n).normalize();a.tangent.setXYZW(j,t.x,t.y,t.z,1);
   }
  }
  const primitive={attributes:{
    POSITION:attr(a.position.array,'VEC3',5126,true),NORMAL:attr(a.normal.array,'VEC3'),
    TEXCOORD_0:attr(a.uv.array,'VEC2'),TANGENT:attr(a.tangent.array,'VEC4'),
    JOINTS_0:attr(a.skinIndex.array.map((x,i)=>a.skinWeight.array[i]?x:0),'VEC4',5123),WEIGHTS_0:attr(a.skinWeight.array,'VEC4')
   },indices:attr(g.index.array,'SCALAR',5123),material:doc.materials.push(material)-1};
  const mesh={name:name+'_'+k,primitives:[primitive]};
  if(g.morphAttributes.position?.length){
   primitive.targets=[{POSITION:attr(g.morphAttributes.position[0].array,'VEC3',5126,true)}];
   mesh.weights=[0];mesh.extras={targetNames:['Piscar']};blinking.push(doc.nodes.length);
  }
  for(const i of [...Object.values(primitive.attributes),...(primitive.targets||[]).map(t=>t.POSITION)])doc.bufferViews[doc.accessors[i].bufferView].target=34962;
  doc.bufferViews[doc.accessors[primitive.indices].bufferView].target=34963;
  doc.scenes[0].nodes.push(doc.nodes.push({mesh:doc.meshes.push(mesh)-1,name:mesh.name,skin:0})-1);
 }
 for(const [label,duration,config] of shots){
  const a=controller.create(id),anim={name:label,channels:[],samplers:[]},n=Math.round(duration*fps),step=duration/n;
  const times=Array.from({length:n+1},(_,i)=>step*i),input=attr(times,'SCALAR',5126,true);
  const sample=t=>typeof config==='function'?config(t):config;
  a.animate({...sample(0),dt:0});
  const rotations=a.bones.map(()=>[]),hips=[],blink=[];
  for(const t of times){
   a.animate({...sample(t),dt:step});
   hips.push(...a.bones[0].position.toArray());
   blink.push(a.surfaces.head.morphTargetInfluences[0]);
   a.bones.forEach((b,i)=>{
    const r=rotations[i],q=b.quaternion.clone();
    if(r.length&&q.dot(new THREE.Quaternion().fromArray(r,r.length-4))<0)q.set(-q.x,-q.y,-q.z,-q.w);
    r.push(...q.toArray());
   });
  }
  function channel(node,path,values,type){
   const sampler=anim.samplers.push({input,output:attr(values,type),interpolation:'LINEAR'})-1;
   anim.channels.push({sampler,target:{node,path}});
  }
  rotations.forEach((r,i)=>{if(r.some((v,k)=>k%4!==3&&Math.abs(v)>1e-6))channel(i,'rotation',r,'VEC4');});
  channel(0,'translation',hips,'VEC3');
  for(const i of blinking)channel(i,'weights',blink,'SCALAR');
  doc.animations.push(anim);
 }
 doc.buffers.push({byteLength:offset});
 const json=Buffer.from(JSON.stringify(doc)),j=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const h=Buffer.alloc(20),b=Buffer.alloc(8);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+offset,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);
 b.writeUInt32LE(offset);b.write('BIN',4);
 const glb=Buffer.concat([h,j,b,...stream]);fs.writeFileSync(path.join(out,name+'.glb'),glb);
 console.log(name,glb.length,c.bones.length,doc.animations.length);
}
fs.copyFileSync(path.join(dir,'LICENSE.txt'),path.join(out,'LICENSE.txt'));
