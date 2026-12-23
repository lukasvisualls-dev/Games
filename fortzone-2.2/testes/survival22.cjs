const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
process.chdir(path.join(__dirname,'../jogo'));
function node(){const els={};return {hidden:true,children:[],style:{},append(...a){this.children.push(...a)},querySelector(k){return els[k]??=node()},querySelectorAll(){return [node(),node()]},set innerHTML(v){this.html=v},get innerHTML(){return this.html}}}
const nodes={},data=new Map(),ctx={THREE:require(path.resolve('engine/three.min.js')),console,assert,document:{createElement:node,getElementById(k){return nodes[k]??=node()}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},addEventListener(){},friendBattle:null};ctx.window=ctx;vm.createContext(ctx);
const run=(s)=>vm.runInContext(s,ctx);run(`
const CITIES=[{x:60,z:60},{x:200,z:200}],HALF_WORLD=4000;
const terrainHeight=(x,z)=>z>4&&z<12?-1:2,groundAt=()=>2;
const nearbyColliders=()=>[],circleRectOverlapXZ=()=>false,prepareWorldCollisionIndex=()=>{},BattleVehicles={current:()=>null},FZ2HUD={toast(){}},ARMORY=new Map();
const scene=new THREE.Scene(),player={pos:new THREE.Vector3(),slots:[null,null,null],alive:true,phase:'playing',vehicleId:-1,hp:100,backpackLevel:0,cosmetics:{},setCosmetics(v){this.cosmetics=v},resizeInventory(){},refreshHeld(){},refreshArmor(){}};
let game={player,scene,worldColliders:[],harvestables:[{kind:'tree',x:1,z:1,hp:100},{kind:'rock',x:2,z:1,hp:100}],mapId:'costa',world:{lootSpots:Array.from({length:40},(_,i)=>({x:60+i,z:60,y:2}))},bots:[{pos:new THREE.Vector3()}],fz2Mode:{openWorld:true},zone:{updateMeshes(){}},events:{flights:[]},bus:{group:new THREE.Group()},pickups:[],camYaw:Math.PI/2};
const spawnPickup=(g,x,z,item,y)=>g.pickups.push({item,x,z,y}),damageEntity=(p,n)=>{p.alive=false};
const spawn=(x,z)=>new THREE.Vector3(x,2,z),place=(p,s)=>{p.pos.copy(s);p.alive=true;p.phase='playing'};
`);
run(fs.readFileSync('fz22-survival.js','utf8'));run(fs.readFileSync('fz2-modes.js','utf8'));
run(`
assert.equal(FZ2Modes.rules({mode:'terra'}).storm,false);assert.equal(FZ2Modes.rules({mode:'terra'}).bots,36);
FZ22Survival.setup(game,spawn,place);assert.equal(game.zone.state,'done');assert.ok(game.pickups.length>=10);
const s=game.survival;player.pos.set(0,2,0);
assert.ok(FZ22Survival.take(player,FZ22Survival.item('rod',1,'test')));assert.ok(s.looted.has('test'));
assert.ok(FZ22Survival.shore(player.pos));FZ22Survival.action('fish');FZ22Survival.update(8);assert.equal(s.bag.fish,1);
FZ22Survival.action('wood');FZ22Survival.update(4);assert.equal(s.bag.wood,2);
FZ22Survival.action('stone');FZ22Survival.update(4);assert.equal(s.bag.stone,2);
FZ22Survival.action('fire');assert.equal(s.buildings.length,1);assert.equal(s.bag.wood,0);
FZ22Survival.action('cook');assert.equal(s.bag.cooked,1);FZ22Survival.action('eat');assert.equal(s.bag.cooked,0);
assert.ok(FZ22Survival.take(player,FZ22Survival.item('jacket')));FZ22Survival.action('jacket');assert.equal(player.cosmetics.shirtSkin,'blue');
const thirst=s.thirst;FZ22Survival.update(30);assert.ok(s.thirst<thirst);FZ22Survival.action('drink');assert.ok(s.thirst>thirst);
player.pos.set(20,2,20);s.bag.wood=8;s.bag.stone=3;FZ22Survival.action('shelter');assert.equal(s.buildings.length,2);assert.ok(game.worldColliders.length>=5);
FZ22Survival.save(game);game.pickups=[];game.worldColliders=[];FZ22Survival.setup(game,spawn,place);assert.equal(game.survival.buildings.length,2);assert.ok(game.survival.looted.has('test'));assert.equal(player.cosmetics.shirtSkin,'blue');
player.alive=false;FZ22Survival.save(game);assert.equal(localStorage.getItem('fz22_terra_costa'),null);
console.log('OK · modo sem zona, pesca, coleta, fogueira, comida, roupa, hidratação, construção, persistência e reinício');
`);
