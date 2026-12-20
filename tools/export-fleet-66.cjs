// Standalone editable GLB of the original parts, exported from the shipped meshes.
// node tools/export-fleet-66.cjs battle-package FORTZONE-1.5.66-frota.glb
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'battle-package'),output=process.argv[3]||'FORTZONE-1.5.66-frota.glb';
const THREE=require(root+'/engine/three.min.js'),read=f=>fs.readFileSync(root+'/'+f,'utf8');
const c=vm.createContext({THREE});
vm.runInContext(read('fleet-models.js')+';this.art=FleetArt;',c);
vm.runInContext(read('battle-vehicles.js').replace('return {spawn,fit,wave};','return {craft,spawn,fit,wave};')+';this.launch=CostaBoats.craft();',c);
const items=c.art.fleet().map(t=>t.model);
c.launch.name='Maré 520';items.push(c.launch);
assert.equal(items.length,16);
for(const [i,item] of items.entries())item.position.set(10*(i%4),0,9*Math.floor(i/4));
const plane=c.art.plane();plane.position.set(16,4,51);items.push(plane);
for(let i=0;i<8;i++){const station=c.art.station(i);station.position.set(60+i%2*20,0,17*Math.floor(i/2));items.push(station);}
const gltf={asset:{version:'2.0',generator:'FORTZONE 1.5.66'},scene:0,scenes:[{name:'Costa Boreal',nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],accessors:[],bufferViews:[],buffers:[]};
const bin=[],materials=new Map();let len=0;
function view(data){
 const offset=len,pad=Buffer.alloc((4-data.byteLength%4)%4);
 bin.push(data,pad);len+=data.byteLength+pad.byteLength;
 return gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.byteLength})-1;
}
for(const name of ['enamel','relief','abrasion']){
 const bufferView=view(fs.readFileSync(root+'/assets/fleet/'+name+'.jpg'));
 gltf.textures.push({source:gltf.images.push({name,mimeType:'image/jpeg',bufferView})-1});
}
function material(m){
 if(materials.has(m))return materials.get(m);
 const p={baseColorFactor:[...m.color.toArray(),m.opacity],metallicFactor:m.metalness,roughnessFactor:m.roughness};
 const entry={name:m.name||'Casco',pbrMetallicRoughness:p,doubleSided:true};
 if(m.transparent)entry.alphaMode='BLEND';
 if(['paint','steel'].includes(m.name)){
  p.baseColorTexture={index:0};entry.normalTexture={index:1,scale:.44};p.metallicRoughnessTexture={index:2};
 }
 if(m.emissive)entry.emissiveFactor=m.emissive.toArray();
 const i=gltf.materials.push(entry)-1;materials.set(m,i);return i;
}
function accessor(attr,name){
 const data=attr.array.slice(),size=attr.itemSize;
 assert(data.every(Number.isFinite),name);
 if(name==='uv')for(let i=1;i<data.length;i+=2)data[i]=1-data[i];
 if(name==='normal')for(let i=0;i<data.length;i+=3){
  const d=Math.hypot(data[i],data[i+1],data[i+2]);
  if(d<1e-6)data[i+1]=1;else for(let k=0;k<3;k++)data[i+k]/=d;
 }
 const a={componentType:data instanceof Float32Array?5126:data instanceof Uint16Array?5123:5125,
   bufferView:view(Buffer.from(data.buffer)),count:attr.count,type:['','SCALAR','VEC2','VEC3','VEC4'][size]};
 if(name==='position'){
  a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(v=>-v);
  for(let i=0;i<data.length;i++){a.min[i%3]=Math.min(a.min[i%3],data[i]);a.max[i%3]=Math.max(a.max[i%3],data[i]);}
 }
 return gltf.accessors.push(a)-1;
}
function emit(o){
 const n={name:o.name||'Componente',translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()};
 const i=gltf.nodes.push(n)-1;
 if(o.isMesh){
  const g=o.geometry,attributes={},p={attributes,material:material(o.material)};
  for(const [k,semantic] of Object.entries({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0',color:'COLOR_0'}))
    if(g.attributes[k])attributes[semantic]=accessor(g.attributes[k],k);
  if(g.index){assert(g.index.array.every(v=>v<g.attributes.position.count));p.indices=accessor(g.index,'index');}
  n.mesh=gltf.meshes.push({name:n.name,primitives:[p]})-1;
 }
 if(o.children.length)n.children=o.children.map(emit);
 return i;
}
gltf.scenes[0].nodes=items.map(emit);gltf.buffers.push({byteLength:len});
const json=Buffer.from(JSON.stringify(gltf)),pad=Buffer.alloc((4-json.length%4)%4,32);
const size=28+json.length+pad.length+len;
function uint(...ns){const b=Buffer.alloc(4*ns.length);ns.forEach((v,i)=>b.writeUInt32LE(v,4*i));return b;}
const result=Buffer.concat([uint(0x46546c67,2,size,json.length+pad.length,0x4e4f534a),json,pad,uint(len,0x004e4942),...bin]);
assert.equal(result.length,size);fs.writeFileSync(output,result);
console.log('GLB',items.length,'roots,',gltf.meshes.length,'meshes,',size,'bytes');
