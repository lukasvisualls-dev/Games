const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('battle-package/zone.js','utf8');
class Mesh{constructor(){this.scale=this.position={set(){}}}}
for(const [activeMapId,WORLD_SIZE] of [['classic',800],['serra',3200],['costa',8000]]){
 const Zone=vm.runInNewContext(source+';Zone',{activeMapId,WORLD_SIZE,HALF_WORLD:WORLD_SIZE/2,THREE:new Proxy({},{get(){return Mesh}})});
 const scene={add(){}};
 const z=new Zone(scene);
 for(const [i,secs] of [360,300,240,180,120].entries()){
  assert.equal(z.phaseIndex,i);assert.equal(z.dps,[.5,1,2,6,12][i]);assert.equal(z.state,'waiting');
  z.update(z.phases[i].wait);assert.equal(z.state,'shrinking');
  z.update(secs-z.phases[i].wait);
 }
 assert.equal(z.state,'done');assert.equal(z.radius,0);assert.equal(z.contains(z.x,z.z),false);assert.equal(z.dps,12);
 for(const fps of [30,60,144]){
  const a=new Zone(scene);for(let j=0;j<1200*fps-1;j++)a.update(1/fps);
  assert.equal(a.state,'shrinking');a.update(1/fps);assert.equal(a.state,'done');
 }
 const b=new Zone(scene);b.update(1200);assert.equal(b.state,'done');
 console.log(activeMapId,'OK');
}
