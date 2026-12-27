const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const context=vm.createContext({});
const source=fs.readFileSync(process.argv[2]||'doors.js','utf8').split('/* Costa Boreal. Metres')[0];
vm.runInContext(source,context);
const {registerDestructibleDoor:register,arcadePenetrate:penetrate}=context;
function mock(hp=100){
 const bounds=[{removed:false},{removed:true}],spots=[{gone:false}],marks=[],animations=new Set();
 let n=0;const d=register({open:false,set(v){this.open=v;bounds[0].removed=v;bounds[1].removed=!v;animations.add(this);}},bounds,spots,marks,()=>n++,animations,'wood',hp);
 return {d,bounds,spots,animations,invalidations:()=>n};
}
const a=mock(),b=mock();a.d.set(true);assert.equal(a.bounds[0].removed,true);assert.equal(a.bounds[1].removed,false);
a.d.damage(30);assert.equal(a.d.hp,70);b.d.applyDoorState(-70);assert.equal(b.d.open,true);assert.equal(b.d.hp,70);
a.d.damage(100);assert(a.d.destroyed);assert(a.bounds.every(x=>x.removed));assert(a.spots.every(x=>x.gone));assert.equal(a.animations.size,0);
a.d.set(false);assert(a.d.open);assert.equal(a.d.damage(5),false);b.d.applyDoorState(0);assert(b.d.destroyed);b.d.applyDoorState(100);assert(b.d.destroyed);
const p={stats:{},damage:80},wood={door:{material:'wood'}},metal={arcadeMaterial:'metal'};
assert(penetrate(p,wood,'wood'));const remain=p.damage;assert(penetrate(p,wood,'wood'));assert.equal(p.damage,remain);
assert(!penetrate({stats:{},damage:30},metal,'metal'));assert(!penetrate({stats:{},damage:200},{arcadeMaterial:'stone'},'stone'));
console.log('Door collisions, state replication and game material rules passed');
