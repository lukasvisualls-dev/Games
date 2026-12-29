const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=__dirname;
const canvas=()=>({width:160,height:160,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})});
const sources=['engine/three.min.js','costa-assets.js','costa-motion.js','costa-extra-sheep.js','costa-extra-goat.js','costa-extra-pig.js','costa-extra-wild-boar.js','costa-extra-border-collie.js','costa-extra-domestic-cat.js','costa-extra-wild-rabbit.js','costa-extra-hen.js','costa-extra-mallard.js','costa-extra-song-thrush.js','costa-extra-common-frog.js','costa-extra-fire-salamander.js','costa-extra-small-white.js','costa-effects.js','costa-biomes.js','arena-content.js','world.js','arena-world.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const result=new Function('document','atob','module','exports', sources+'\n'+`
function circleRectOverlapXZ(x,z,r,a){let dx=x-Math.max(a.minX,Math.min(a.maxX,x)),dz=z-Math.max(a.minZ,Math.min(a.maxZ,z));return dx*dx+dz*dz<r*r}
const verify=(a,m)=>{if(!a)throw Error(m)};
verify(Costa.weights(0,-1800,2000).snow>.95,'north');verify(Costa.weights(-1800,0,2000).lava>.95,'west');verify(Costa.weights(1800,0,2000).forest>.95,'east');
for(const group of Object.values(CostaAssets))for(const a of Object.values(group)){let g=Costa.decode(a),len=g.attributes.position.count;verify(g.attributes.color.count===len,'color count');verify(g.index.array.every(i=>i<len),'index bound');verify(g.boundingSphere.radius>0,'geometry');g.dispose()}
selectBattleMap('costa');verify(WORLD_SIZE===4000,'map size');let scene=new THREE.Scene(),world=buildArenaWorld(scene),biomes=Costa.setup(scene,world,HALF_WORLD);verify(biomes.groups.length>0,'plant groups');verify(new Set(biomes.animals.map(a=>a.key)).size===17,'all 17 species');
for(const [x,z]of [[-1200,0],[1000,600],[0,-1400],[0,1550]]){let pos=new THREE.Vector3(x,terrainHeight(x,z)+5,z);biomes.update(10+z/1000,.016,pos)}
for(const a of biomes.animals){for(const key of ['walk','run','feed','idle','rest']){a.rig.pose(key,.5);verify(a.mesh.skeleton.boneMatrices.every(Number.isFinite),'native motion finite');}verify(a.mesh.isSkinnedMesh,'skinned mesh');verify(!isBlockedAt(a.x,a.z,.2,world.colliders),'wildlife initial collision');}
verify(buildBattleMapTexture().width===160,'minimap');selectBattleMap('classic');verify(WORLD_SIZE===800,'old map preserved');return JSON.stringify({chunks:biomes.groups.length,animals:biomes.animals.length,species:new Set(biomes.animals.map(a=>a.key)).size,colliders:world.colliders.length,status:'PASS'})
`)({createElement:canvas},atob,undefined,undefined);
console.log(result);assert.equal(JSON.parse(result).status,'PASS');
