// Testa os planos de construção e coordenadas. Substitui apenas malhas, modelos e serviços gráficos.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/../jogo');
const THREE=require('../jogo/engine/three.min.js'),ctx={THREE,assert,game:{training:false},console,OperatorKit:{models:{}},FleetArt:{station:()=>new THREE.Group()},FZ2Terrain:{surface:()=>({map:new THREE.Texture(),normalMap:new THREE.Texture()})},addBattleLocationLabel(){}};
ctx.window=ctx;
vm.createContext(ctx);
for(const f of ['world','arena-content','fz2-maps','fortzone-coast','costa-districts'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),ctx,{filename:f});
vm.runInContext(`
addBattleLocationLabel=()=>{};
for(const id of Object.keys(BATTLE_MAPS)){
 selectBattleMap(id);
 const theme=FortzoneCoast.theme;
 let seed=theme?.seed??0xba596a1;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const blank=()=>{},m=new THREE.MeshStandardMaterial(),houses=[],lootSpots=[],doors=[],details={shrubs:0,farms:0,grass:0},scene=new THREE.Scene();
 let collisions=0;
 const env={theme,scene,...FortzoneCoast.layout(),random,roadDistance:FortzoneCoast.roadDistance,
 piece:()=>({}),solid(x,y,z,w,h,d,more){assert.ok([x,y,z,w,h,d].every(Number.isFinite));collisions++;return {minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top:y+h,bottom:y,...more}},
 prop:blank,cottage:(x,z)=>houses.push({x,z,y:7,width:12,depth:10}),tree:blank,wall:m,oak:m,tile:m,trim:m,slate:m,mats:Array(20).fill(m),wedge:{},mtx:blank,doors,houses,details,lootSpots,chestSpots:[],streams:[],assets:[],models:{},water:{},visibility:[],colliders:[],harvestables:[],color:()=>m,invalidate:blank};
 const urban=buildCoastDistricts(env);
 assert.ok(lootSpots.every(p=>[p.x,p.z,p.y].every(Number.isFinite)));
 console.log(id,urban.buildings.length,'edificações',lootSpots.length,'pontos',collisions,'colisores');
}
`,ctx);
