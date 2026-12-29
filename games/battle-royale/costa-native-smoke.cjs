const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=__dirname,three=fs.existsSync(path.join(root,'engine/three.min.js'))?'engine/three.min.js':'three-smoke.min.js';
const list=[three,'costa-assets.js','costa-motion.js',...fs.readdirSync(root).filter(f=>/^costa-extra-.*\.js$/.test(f)).sort(),'costa-effects.js','costa-nature.js','fortzone-coast.js'];
const src=list.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const result=new Function('atob','module','exports','window',src+`
const FortzoneCoast=window.FortzoneCoast,HALF_WORLD=4000;
const arenaMeshHeight=(x,z)=>FortzoneCoast.height(x,z);
const scene=new THREE.Scene(),colliders=[];
const env={scene,roadDistance:FortzoneCoast.roadDistance,colliders,towns:FortzoneCoast.layout().towns,solid(x,y,z,w,h,d){colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h});}};
const layer=CostaNature.install(env,{occupied:()=>false});
if(CostaNature.region(0,-2500).snow<.95||CostaNature.region(-2800,0).lava<.95||CostaNature.region(2500,0).forest<.95)throw Error('regions');
for(const a of layer.animals){for(const mode of ['walk','run','feed','idle','rest']){a.r.pose(mode,.5);if(!a.m.skeleton.boneMatrices.every(Number.isFinite))throw Error(a.key+' rig');}}
if(new Set(layer.animals.map(a=>a.key)).size!==17)throw Error('expected 17 species; actual '+[...new Set(layer.animals.map(a=>a.key))]);
for(const a of layer.animals)layer.update(a.m.position.clone().add(new THREE.Vector3(0,1,1)),10);
return {animals:layer.animals.length,species:new Set(layer.animals.map(a=>a.key)).size,chunks:layer.chunks.length,vents:layer.vents.length,colliders:colliders.length};
`)(atob,undefined,undefined,{});
console.log(result);assert.equal(result.species,17);assert.ok(result.vents>0);
