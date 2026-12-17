import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=process.argv[2]||'games/battle-royale';
class Stub{constructor(){}}
const ctx=vm.createContext({console,assert,THREE:{Frustum:Stub,Matrix4:Stub,Sphere:Stub,Vector3:Stub},window:{},document:{getElementById:()=>({addEventListener(){}})},game:null});
const source=['weapons.js','battle-events.js','audio.js'].map(n=>fs.readFileSync(root+'/'+n,'utf8')).join('\n');
vm.runInContext(source+`
let min=99,max=0,fifth=0;const masks=new Set(),slots=new Set(),levels=new Set(),rarities=new Set();
for(let i=0;i<1000;i++){
 const p=BattleEvents.airdropPlan(),total=p.flat().length;
 assert.equal(p.length,5);assert(p[1].length===2||p[2].length===2);assert.equal(p[3].length,1);assert.equal(p[4].join(','),'1');assert(total>=6&&total<=8);
 min=Math.min(min,total);max=Math.max(max,total);p.forEach(x=>slots.add(x.join(',')));
 for(let n=1;n<=8;n++){const items=BattleEvents.dropLoot(n,Math.imul(i+1,2654435761));const gear=items.filter(x=>['helmet','vest','backpack'].includes(x.kind));assert(gear.length>=1&&gear.length<=3);assert.equal(new Set(gear.map(x=>x.kind)).size,gear.length);gear.forEach(x=>{assert(x.level>=1&&x.level<=3);levels.add(x.level);});masks.add(gear.map(x=>x.kind).join(','));
 for(const id of ['bandagem','medkit','escudo'])assert(items.some(x=>x.id===id));
 const w=items.find(x=>x.kind==='weapon');if(w){assert(w.rarity.idx===3||w.rarity.idx===4);rarities.add(w.rarity.idx);if(n<=2)assert.equal(w.typeId,'fuzil');if(n===5||n===6)assert.equal(w.typeId,'sniper');if(n===5)fifth++;}
 if(n===6)assert(w);if(n>=7)assert(!w);
 }
}
assert.equal(min,6);assert.equal(max,8);assert.equal(masks.size,7);assert.equal(levels.size,3);assert.equal(rarities.size,2);assert(fifth>400&&fifth<600);assert.equal(slots.size,6);
const p={x:0,y:0,z:0},right=[1,0,0];
for(const [type,range] of Object.entries({pistola:350,fuzil:700,sniper:1000,grenadeBlast:1200,vehicle:180,steps:35,glider:60,airplane:1500})){
 assert.equal(AudioSys.spatial(type,{x:range,y:0,z:0},p,right),null);
 const near=AudioSys.spatial(type,{x:range*.25,y:0,z:0},p,right),far=AudioSys.spatial(type,{x:-range*.75,y:0,z:0},p,right);assert(near.gain>far.gain);assert.equal(near.pan,1);assert.equal(far.pan,-1);
}
const scene={add(o){o.parent=this;},remove(o){o.parent=null;}};
const pk=Object.assign(Object.create(Pickup.prototype),{x:0,z:0,baseY:0,scene,group:{parent:null,visible:false},rarityRing:{visible:false},spin:{position:{},rotation:{y:0},scale:{setScalar(n){this.value=n;}}},phase:0});
for(const d of [45,40,39,35,5,5.01,0,41,20]){
 const rot=pk.spin.rotation.y;pk.update(.1,1,{x:d,y:0,z:0});assert.equal(!!pk.group.parent,d<40);assert.equal(pk.group.visible,d<40);assert.equal(pk.rarityRing.visible,d<=5);if(d>=40)assert.equal(pk.spin.rotation.y,rot);else assert(pk.spin.scale.value>0&&pk.spin.scale.value<=1.6);
}
console.log('PASS: scene detach at 40m, stop animation, reattach, smooth transition and 5m ring');
console.log('PASS: 1000 airdrop plans, 8000 loot rolls, sixth guaranteed sniper, fifth 50%, all gear and rarity combinations, positional audio distance and pan');
`,ctx);
