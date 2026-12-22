const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'real/pkg');
const THREE=require(root+'/engine/three.min.js');
const ctx=vm.createContext({THREE,console});ctx.window=ctx;
for(const name of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','field-wrap','operator-motion','fortzone-human','kinemiq'])
 vm.runInContext(fs.readFileSync(root+'/'+name+'.js','utf8'),ctx,{filename:name});
const {kit,lib,controller,motion}=vm.runInContext('({kit:OperatorKit,lib:OperatorSurface.lib,controller:OperatorMotion,motion:KinemIQ})',ctx);
motion.install(JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/kiq/motion.gz'))));
const V=(...x)=>new THREE.Vector3(...x),pos=b=>b.getWorldPosition(V());
assert.equal(Object.keys(kit.roster).length,4);
for(const [id,{file}] of Object.entries(kit.variants)){
 const data=lib[id]=JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/operators/'+file+'.bin')));data.file=file;data.images={};
 for(const key of ['body_color','body_normal','head_color','head_normal','hair'])data.images[key]=new THREE.Texture();
 const c=controller.create(id);assert.equal(c.nativeClips.length,35);
 const dt=1/60;
 const tick=(o={})=>{c.animate({dt,...o});assert(c.bones.every(b=>Number.isFinite(pos(b).length()))&&Number.isFinite(c.gunMount.quaternion.length()),JSON.stringify(o));};
 const r=c.rig;
 console.log(id,c.bones.length,pos(r.head).toArray(),pos(r.R.hand).toArray(),pos(r.L.foot).toArray());
 for(let j=0;j<5;j++)c.setCosmetics({...kit.defaults(id),...kit.outfit(id,j)});
 for(const opts of [{},{crouch:true},{running:true},{prone:true},{grounded:false,phase:'glider'},{grounded:false,phase:'freefall'},{swimming:true},{seated:true},{guard:true},{emote:'dance'},{pickup:.9},{grounded:false,vy:3},{},{}])for(let i=0;i<30;i++)tick(opts);
 const start=performance.now();
 for(const speed of [1.7,6.5,10.075,3.25]){
  let maxSlide=0,contact=0,min=100,prior,priorY;
  for(let j=0;j<8;j++)for(let i=0;i<75;i++){
   c.group.position.addScaledVector(V(Math.sin(j*Math.PI/4),0,Math.cos(j*Math.PI/4)),speed*dt);
   tick({moving:true,crouch:speed===3.25,running:speed>7,floor:(x,z)=>j===0?0:-z*.12});
   const foot=pos(r.L.foot),sole=foot.y-data.landmarks['L Foot'][1]*c.model.scale.y;
   if(i>20&&j===0){
    min=Math.min(min,sole);
    if(sole<.04&&priorY<.04){maxSlide=Math.max(foot.distanceTo(prior),maxSlide);contact++;}
   }
   prior=foot;priorY=sole;
  }
  console.log(speed,'min',min.toFixed(3),'drift/frame',maxSlide.toFixed(3),'contact',contact);
 }
 console.log('ms/frame (including pose assertions)',(performance.now()-start)/2400);
 for(let i=0;i<=60;i++){
  const t=i/60;
  tick({ledge:{t,kind:'climb',weight:Math.sin(t*Math.PI),y:2.7*(1-t),z:.5-t},grounded:false});
 }
}
