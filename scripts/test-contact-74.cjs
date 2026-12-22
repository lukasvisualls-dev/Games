// Regression for user-recorded lean, prone and contact errors in 1.5.73.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'battle-package'),THREE=require(root+'/engine/three.min.js'),ctx=vm.createContext({THREE,console});ctx.window=ctx;
for(const n of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','field-wrap','operator-motion','fortzone-human','kinemiq'])vm.runInContext(fs.readFileSync(root+'/'+n+'.js','utf8'),ctx,{filename:n});
const {kit,lib,controller,motion}=vm.runInContext('({kit:OperatorKit,lib:OperatorSurface.lib,controller:OperatorMotion,motion:KinemIQ})',ctx);
motion.install(JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/kiq/motion.gz'))));
const V=(...v)=>new THREE.Vector3(...v),pos=b=>b.getWorldPosition(V());
for(const [id,{file}] of Object.entries(kit.variants)){
 const d=lib[id]=JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/operators/'+file+'.bin')));d.file=file;d.images={};
 for(const k of ['body_color','body_normal','head_color','head_normal','hair'])d.images[k]=new THREE.Texture();
 const c=controller.create(id);
 const tick=(o,n=90)=>{for(let j=0;j<n;j++)c.animate({dt:1/60,...o});};
 const head=()=>pos(c.rig.head),hip=()=>pos(c.rig.L.thigh.parent);
 tick({});const standing=head().y;
 for(const crouch of [false,true]){
   tick({crouch});const middle=head();for(const lean of [-1,1]){
    tick({crouch,lean});const h=head();
    assert(Math.abs(h.x-middle.x)<.29,'lean too far '+id);
    assert((h.x-middle.x)*lean>.06,'lean wrong direction '+id);
    assert(Math.abs(h.y-middle.y)<.15,'lean collapses posture '+id);
   }
   tick({crouch});assert(Math.abs(head().x-middle.x)<.025);
 }
 assert(head().y<standing-.25,'crouch height');
 let maxHip=0,maxFoot=0;
 for(const floor of [()=>0,(x,z)=>z*.10]){
   for(let j=0;j<120;j++){c.group.position.z+=.014;c.animate({dt:1/60,prone:true,moving:true,floor});
    if(j>45){maxHip=Math.max(maxHip,hip().y);maxFoot=Math.max(maxFoot,pos(c.rig.L.foot).y,pos(c.rig.R.foot).y);}
   }
 }
 assert(maxHip<.32&&maxFoot<.28,JSON.stringify({id,maxHip,maxFoot}));
 tick({});assert(head().y>standing-.07);
 console.log(id,JSON.stringify({standing,maxHip,maxFoot,crouch:true,lean:true,recovery:true}));
}
const build=fs.readFileSync(root+'/build.js','utf8'),player=fs.readFileSync(root+'/player.js','utf8');
const limit=vm.runInNewContext('const treeColliderIndexes=new WeakMap();'+build.slice(build.indexOf('function nearbyColliders'),build.indexOf('function prepareWorldCollisionIndex'))+build.match(/function coastContact[^]*?\n}/)[0]+build.match(/function circleRectOverlapXZ[^]*?\n}/)[0]+player.slice(player.indexOf('function primaryLeanLimit'),player.indexOf('function planLedge'))+';primaryLeanLimit',{THREE,clamp:THREE.MathUtils.clamp});
const p={pos:V(),crouching:false,prone:false};
const wall={minX:.26,maxX:1,minZ:-1,maxZ:1,bottom:0,top:3};
assert.equal(limit(p,1,0,[],()=>false),1);
assert(limit(p,1,0,[wall],()=>false)<.5);
assert.equal(limit(p,-1,0,[wall],()=>false),-1);
assert.equal(limit(p,1,0,[{...wall,removed:true}],()=>false),1);
console.log('OK: primary lean clearance, open side, removed obstacle');
