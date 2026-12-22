const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'battle-package'),THREE=require(root+'/engine/three.min.js'),ctx=vm.createContext({THREE,console});ctx.window=ctx;
for(const n of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','field-wrap','operator-motion','fortzone-human','kinemiq'])vm.runInContext(fs.readFileSync(root+'/'+n+'.js','utf8'),ctx,{filename:n});
const {kit,lib,controller,motion}=vm.runInContext('({kit:OperatorKit,lib:OperatorSurface.lib,controller:OperatorMotion,motion:KinemIQ})',ctx);
const bank=JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/kiq/motion.gz')));motion.install(bank);
const ref=JSON.parse(fs.readFileSync(root+'/assets/kiq/reference-76.json'));
assert.deepEqual(bank.clips.Walk_forwards,ref.clips.Reference_walk);
assert.deepEqual(bank.clips.Punch_jab_left_2,ref.clips.Reference_jab);
assert.deepEqual(bank.clips.Reference_crouch_back,ref.clips.Reference_crouch_back);
assert.deepEqual(bank.clips.Reference_walk_back,ref.clips.Reference_turn.slice(10,41));
assert.equal(bank.clips.Reference_turn_forward.length,43);
const V=(...v)=>new THREE.Vector3(...v),pos=b=>b.getWorldPosition(V());
for(const [id,{file}] of Object.entries(kit.variants)){
 const d=lib[id]=JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/operators/'+file+'.bin')));d.file=file;d.images={};for(const k of ['body_color','body_normal','head_color','head_normal','hair'])d.images[k]=new THREE.Texture();
 const c=controller.create(id);const dt=1/60,seen=new Set();let prev,frame=0;
 function tick(x,z,crouch=false,weapon=false){
  c.group.position.add(V(x*dt,0,z*dt));const expected=c.group.position.clone();
  c.animate({dt,crouch,weapon,moving:!!(x||z),floor:()=>0});
  assert(c.group.position.distanceTo(expected)<1e-9,'root motion escaped collision system');
  for(const b of c.bones)assert(Number.isFinite(pos(b).length()),'nonfinite bone');
  seen.add(c.referenceMotion);
  const h=pos(c.rig.head);frame++;if(prev)assert(h.distanceTo(prev)<.18,'pose jumps '+JSON.stringify({frame,x,z,crouch,head:h.toArray(),previous:prev.toArray(),dist:h.distanceTo(prev),motion:c.referenceMotion}));prev=h;
 }
 for(const [x,z,crouch,weapon] of [[0,1.7,false],[0,-1.7,false],[0,1.7,false],[0,0,false],[0,1.35,true],[0,-1.35,true],[1.35,0,true],[0,0,true],[0,0,false],[0,1.7,false,true]])for(let i=0;i<120;i++)tick(x,z,crouch,weapon);
 for(const s of ['Walk_forwards','Reference_walk_back','Reference_turn_forward','Reference_crouch_back','Reference_swat_walk'])assert(seen.has(s),s);
 console.log(id,'referências, direção, transição, sem deslocamento de root', [...seen]);
}
