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
 const c=controller.create(id);assert.equal(c.nativeClips.length,39);
 const dt=1/60;
 const tick=(o={})=>{c.animate({dt,...o});assert(c.bones.every(b=>Number.isFinite(pos(b).length()))&&Number.isFinite(c.gunMount.quaternion.length()),JSON.stringify(o));};
 const r=c.rig;
 assert.equal(c.bones.length,95);

 const measure=()=>[pos(r.head),pos(r.L.thigh.parent),pos(r.L.foot),pos(r.R.foot),pos(r.L.hand),pos(r.R.hand)].map(v=>v.toArray().map(x=>+x.toFixed(3)));
 for(const [label,y,opt] of [['swim',-1.12,{swimming:true,moving:true}],['idle',-1.12,{swimming:true}],['dive',-2.3,{swimming:true,moving:true,submerged:true}],['upright',0,{}],['jump',.5,{grounded:false,vy:3}],['crawl',0,{prone:true,moving:true}]]){
  c.group.position.set(0,y,0);
  for(let i=0;i<90;i++){if(opt.moving)c.group.position.z+=.025;tick(opt);}
  const [head,hip,lf,rf,lh,rh]=measure();
  if(label==='swim'){assert(head[1]>.08&&head[1]<.55);assert(head[2]-hip[2]>.55&&hip[2]-lf[2]>.55&&hip[2]-rf[2]>.55);}
  if(label==='idle')assert(head[1]>.15&&head[1]<.75);
  if(label==='dive')assert(head[1]<-.4&&Math.abs(head[1]-hip[1])<.35);
  if(label==='upright')assert(head[1]>1.6);
  if(label==='jump')assert(Math.abs(lh[0]-hip[0])<.48&&Math.abs(rh[0]-hip[0])<.48);
  if(label==='crawl')assert(head[1]<.65&&lf[1]<.36&&rf[1]<.36&&head[2]-hip[2]>.55);
  console.log(id,label,JSON.stringify(measure()));
 }
}
