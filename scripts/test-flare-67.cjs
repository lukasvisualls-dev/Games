const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'games/battle-royale'),THREE=require(root+'/engine/three.min.js');
function client(){
 const c=vm.createContext({assert,THREE,console,document:{getElementById:()=>({style:{},addEventListener(){},replaceChildren(){}})}});
 vm.runInContext(['weapons.js','battle-events.js'].map(n=>fs.readFileSync(root+'/'+n,'utf8')).join('\n')+`
 const camera=new THREE.PerspectiveCamera(),renderer={setClearColor(){}},invOpen=false,bigMapOpen=false;
 const FortzoneCoast={crate:c=>{c.lid=new THREE.Group();c.group.add(c.lid);}},activeMapId='costa',HALF_WORLD=400,terrainHeight=()=>1,groundAt=()=>1,nearbyColliders=()=>[],Bot=class Bot{};
 let blocked=false;
 const battleCosmeticId=()=>'original',BATTLE_COSMETIC_PALETTES={original:{}}; const BattleAssets={solidAt:()=>false,blockedAt:()=>blocked},makeBus=(s)=>{const g=new THREE.Group();s.add(g);return g;},makeGlider=()=>new THREE.Group();
 const human=()=>({alive:true,pos:new THREE.Vector3(0,1,0),phase:'playing',weapon:makeWeapon('flare',RARITIES[0]),fireCooldown:0});
 const p=human(),q=human(),friendBattle={role:'host',humans:[p,q]};
 const game={training:true,scene:new THREE.Scene(),player:p,chests:[],pickups:[],build:{structures:[]},camPitch:1.1};
 BattleEvents.init(game);
 const e=game.events,from={x:0,y:2,z:0},sky={y:40};
 const check=(ok,label)=>assert(ok,label);
 `,c);
 return src=>vm.runInContext(src,c);
}
const host=client(),guest=client();
host(`
 const gun=makeWeapon('flare',RARITIES[0]);
 spawnLoot(game,1,1,gun,1);
 const box=game.pickups[1].item;
 assert.equal(gun.ammo,0);assert.equal(box.usesLeft,1);assert.equal(box.id,'flare');
 p.weapon=gun;p.slots=[gun,null,box];
 check(!BattleEvents.requestSupply(p,from,sky),'empty');
 finishLoad(p,gun);assert.equal(gun.ammo,1);assert.equal(reserveAmmo(p,gun),0);
 game.camPitch=0;check(!BattleEvents.requestSupply(p,from,sky),'horizontal');
 game.camPitch=1.2;check(!BattleEvents.requestSupply(p,from,{y:4}),'ceiling');
 blocked=true;check(!BattleEvents.requestSupply(p,from,sky),'blocked');blocked=false;
 check(BattleEvents.requestSupply(p,from,sky),'first');
 check(!BattleEvents.requestSupply(p,from,sky),'pending');
 check(BattleEvents.requestSupply(q,from,sky),'second');
 const [c,d]=e.signals;
 check(Math.hypot(c.x-d.x,c.z-d.z)>=9,'separate drops');
 assert.equal(e.drops.length,0);assert.equal(game.chests.length,0);
`);
guest(`friendBattle.role='guest';check(!BattleEvents.requestSupply(p,from,sky),'guest cannot spawn');`);
function sync(){
 const msg=JSON.stringify(host('BattleEvents.wire()'));
 guest('check(BattleEvents.receive('+msg+'),"replicate");BattleEvents.render(.03);');
}
for(const time of [0,1,6.99,7,13,18.99,19]){
 host('e.time='+time+';BattleEvents.render(.03);');sync();
 for(const run of [host,guest])run(`
  for(const drop of e.signals){
   assert.equal(drop.beacon.visible,e.time<7);
   assert.equal(drop.canopy.visible,e.time>=7&&e.time<19);
   assert.equal(drop.group.visible,e.time>=7);
   assert.equal(BattleEvents.active(drop),e.time>=19);
   if(e.time===7){assert.equal(drop.plane.position.x,drop.x);assert.equal(drop.group.position.y,drop.route.alt);}
   if(e.time<19)assert.equal(BattleEvents.chest(p,drop),false);
  }`);
}
host(`
 check(!BattleEvents.chest(q,c),'too far');q.pos.set(c.x,c.baseY,c.z);check(BattleEvents.chest(q,c),'open');
 check(!BattleEvents.chest(p,c),'not twice');
 const prize=game.pickups.find(pk=>pk.airdrop&&pk.item.kind==='weapon').item;
 check(prize.ammo===0&&game.pickups.some(pk=>pk.airdrop&&pk.item.kind==='ammo'&&pk.item.usesLeft===60&&pk.item.id===prize.typeId),'matching 60');
`);sync();
guest(`
 check(e.signals[0].opened&&!e.signals[1].opened,'only first opened');
 const bad=JSON.parse(JSON.stringify(BattleEvents.wire()));bad.signals[0].site.x=99999;
 assert(!BattleEvents.receive(bad));bad.signals.push(null);assert(!BattleEvents.receive(bad));
`);
host(`
 // Fractional event times must agree on the exact landing frame.
 for(let i=1;i<=400;i++){
  d.eventAt=7+i*.05;e.time=d.eventAt+12;
  BattleEvents.render(0);
  assert(BattleEvents.active(d)&&!d.canopy.visible&&d.group.position.y===d.baseY,'landing '+d.eventAt);
 }
 const children=game.scene.children.length;
 for(let i=0;i<60;i++){
  check(BattleEvents.requestSupply(p,from,sky),'reuse');
  e.time+=20;BattleEvents.render(.05);assert.equal(e.signals[0],c);
  c.opened=true;
 }
 assert.equal(game.scene.children.length,children);
`);
console.log('PASS one flare, separate callers, denial, synchronized light and parachute, one reward, bounded reuse');
