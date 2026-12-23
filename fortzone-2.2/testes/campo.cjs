const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'../jogo'));
const read=f=>fs.readFileSync(f,'utf8');
const ctx={assert,console,THREE:require(path.resolve('engine/three.min.js')),performance,game:{events:{time:20},pickups:[]},document:{getElementById(){return {hidden:true}}}};
ctx.window=ctx;
vm.createContext(ctx);
const run=(s,f)=>vm.runInContext(s,ctx,{filename:f||'test'});
const js=[...read('index.html').matchAll(/'([\w./-]+\.js)'/g)].map(m=>m[1]);
for(const f of js)new vm.Script(read(f),{filename:f});
console.log('Scripts analisados',js.length);
for(const f of ['fortzone-skins','operator-kit','arena-content','fz2-maps','weapons','campo','bots','fz2-bots','player'])run(read(f+'.js'),f);
run(`
for(let i=0;i<4;i++){
 const pref=battleCosmetics({shirtSkin:'campo'+i+'shirt',pantsSkin:'campo'+i+'pants',maskSkin:'campo'+i+'mask',headwearSkin:'campo'+i+'cap'});
 assert.equal(pref.shirtSkin,'campo'+i+'shirt');assert.equal(pref.headwearSkin,'campo'+i+'cap');
 assert.equal(pref.pantsSkin,'campo'+i+'pants');assert.equal(pref.maskSkin,'campo'+i+'mask');
}
assert.ok(fortzoneSkin("shirt",botOutfit(3,12).shirtSkin).colors[0]);
assert.equal(battleCosmeticId('abismo21'),'abismo21');
assert.equal(Object.keys(BATTLE_MAPS).length,6);
const player=game.player={activeSlot:0,slots:[makeWeapon('fuzil',RARITIES[1]),makeWeapon('akm',RARITIES[1])],alive:true,phase:'playing'};
player.quickKit=Player.prototype.quickKit;
const input={slotQueued:-1},canvas={addEventListener(k,cb){this.wheel=cb}},BattleVehicles={current:()=>null},sniperAiming=()=>zoom,releaseSniper=()=>{},matchPreparing=false,bigMapOpen=false;
opticSteps=()=>[2,4,6];let invOpen=false,scopeZoom=4,zoom=false;
`);
const gamejs=read('game.js');
run(gamejs.slice(gamejs.indexOf('let lastScroll'),gamejs.indexOf('function renderSniper')));
run(gamejs.slice(gamejs.indexOf('function lootInfo'),gamejs.indexOf('function renderNearbyInventory')));
run(`
const wheel={deltaY:100,preventDefault(){}};
canvas.wheel(wheel);assert.equal(input.slotQueued,1);
input.slotQueued=-1;zoom=true;canvas.wheel(wheel);assert.equal(scopeZoom,2);assert.equal(input.slotQueued,-1);
zoom=false;invOpen=true;lastScroll=-Infinity;canvas.wheel(wheel);assert.equal(input.slotQueued,-1);
const inv=Object.create(Player.prototype);
Object.assign(inv,{slots:[makeWeapon('fuzil',RARITIES[1]),null,makeAttachment('dot'),makeHeal('medkit')],activeSlot:0,hp:40,shield:0,healing:null,alive:true,phase:'playing',refreshHeld(){}});
Object.defineProperty(inv,'weapon',{get(){return this.slots[this.activeSlot]}});
assert.ok(inv.inventoryAction({kind:'attach',from:2,to:0}));assert.ok(inv.weapon.attachments&attachmentBit('dot'));
inv.slots[2]=makeAttachment('optic');assert.ok(inv.inventoryAction({kind:'attach',from:2,to:0}));assert.equal(inv.slots[2].id,'dot');assert.ok(inv.weapon.attachments&attachmentBit('optic'));
assert.ok(inv.inventoryAction({kind:'useHeal',from:3}));assert.ok(inv.healing);
assert.equal(Campo.nextWeapon({activeSlot:1,slots:player.slots},-1),0);
assert.equal(Campo.nextWeapon({activeSlot:0,slots:[player.slots[0],null]},1),-1);
assert.match(lootInfo(player,makeAmmo('scar')),/Serve em/);
assert.match(lootInfo(player,makeAmmo('pistola')),/Sem arma/);
const b=Object.create(Bot.prototype);
Object.assign(b,{alive:true,mesh:{},shadow:{},index:1,pos:new THREE.Vector3(0,0,0),armor:{helmet:makeArmor('helmet',2,43),vest:makeArmor('vest',1)},backpackLevel:2,weapon:player.slots[0],lootWeapon:{...player.slots[0]},rounds:85,healItem:makeHeal('bandagem'),grenade:3});
b.weapon.ammo=7;
botClear=(x,z)=>!(Math.abs(x)<.55&&z>.5);
spawnPickup=(g,x,z,item,y)=>{const pk={x,z,item,y};g.pickups.push(pk);return pk;};
const groundAt=()=>0,CITIES=[],HALF_WORLD=4000,terrainHeight=()=>2;
assert.ok(Math.abs(Campo.steer(b,0,.1))>.5);
b.lastSeen={until:24,x:15,z:16};assert.equal(Campo.patrol(b,{}).x,15);
b.lastSeen=null;for(let i=0;i<100;i++){const q=Campo.patrol(b,{contains:()=>true,targetX:0,targetZ:0});assert.ok(Math.hypot(q.x,q.z)<=52.001);}
b.die();b.die();assert.equal(game.pickups.length,7);assert.ok(game.pickups.every(k=>k.fromBot&&botClear(k.x,k.z)));
assert.equal(game.pickups[0].item.ammo,7);
assert.equal(game.pickups.find(k=>k.item.kind==='ammo').item.usesLeft,85);
assert.equal(game.pickups.find(k=>k.item.kind==='helmet').item.durability,43);
const actor={walking:true,onGround:true,pos:{x:0,z:0}};
let steps=0;for(let i=0;i<101;i++){actor.pos.z=i*.1;if(Campo.stride(actor,i*20))steps++;}
assert.equal(steps,6);assert.equal(Campo.stride(actor,2100),false);
let move;for(let i=0;i<45;i++)move=Campo.motion(actor,1,0,1/60);assert.ok(move[0]>.99&&move[0]<=1);assert.ok(Campo.motion(actor,-1,0,1/60)[0]>0);
console.log("OK · mapas, skins, roda, zoom, inventário, navegação, loot, passos e movimento");
`);
