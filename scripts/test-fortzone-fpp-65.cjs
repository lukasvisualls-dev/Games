/* Render first-person equipment through the shipping hand and lens controllers. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({executablePath:process.env.FZ_CHROME||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text());});
  const results=await page.evaluate(async()=>{
   await BattleAssets.ready;await registerImportedWeapons();
   const T=THREE,V=(...p)=>new T.Vector3(...p),scene=new T.Scene(),cam=new T.PerspectiveCamera(75,16/9,.1,200);
   const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   r.outputEncoding=T.sRGBEncoding;r.setSize(1280,720);
   const sun=new T.DirectionalLight(0xffffff,.9);sun.position.set(15,35,10);
   scene.add(sun,new T.HemisphereLight(0xbfe3ff,0x4a7d3a,.85));scene.background=new T.Color(0xb8d6e1);
   const images={},report=[],check=(v,key)=>{if(!v)throw Error(key);};
   check(FortzoneSettings.get('fpp')===75,'default FPP');
   function mount(id,item,bare=false,bits=0){
    const name='soldier-'+id,group=new T.Group(),it=Number.isInteger(item)?makeGrenade(item):item?makeWeapon(item,RARITIES[2]):null;
    if(it?.kind==='weapon'&&typeof bits==='number')it.attachments=bits;
    const held=it?buildItemMesh(it):new T.Group();group.add(held);scene.add(group);
    const prefs=battleCosmetics({...OperatorKit.defaults(name),glovesSkin:'gloves1',shirtSkin:'shirt6',clothesMask:bare?11:15});
    const h=FortzoneModels.viewHands(group,held,it,prefs,name);
    const samples=[];
    h.traverse(m=>{
     if(!m.isSkinnedMesh)return;
     const g=m.geometry,set=new Set(g.index.array),attr=g.attributes.position;
     const wp=h.actor?.rig.L.hand;
     if(!wp&&m.name!=='FZ_view_shirt')return;
     if(wp&&bare)check(g.attributes.nailFrame?.count===attr.count,'nail frames');
     const axis=wp?.position.clone().normalize();
     const origin=wp?V().setFromMatrixPosition(m.skeleton.boneInverses[m.skeleton.bones.indexOf(wp)].clone().invert()):null;
     for(const i of set){
      const p=V().fromBufferAttribute(attr,i);
      if(wp&&V(Math.abs(p.x),p.y,p.z).sub(origin).dot(axis)>-.054)continue;
      samples.push([m,i,p]);
     }
    });
    function frame(key,fov=75,opts={}){
     const o={dt:0,fov,weapon:it?.kind==='weapon',...opts};
     cam.fov=fov*(o.aim?49/75:1);cam.updateProjectionMatrix();
     const pose=battleViewPose({ads:o.aim?1:0,raise:0},o);
     applyViewFrame(group,h,pose,o,cam,it);group.updateMatrixWorld(true);
     const point=V();let y=-10;
     for(const [m,i,p] of samples){
      m.boneTransform(i,point.copy(p)).applyMatrix4(m.matrixWorld);
      if(point.z<-.1){
       point.project(cam);if(Math.abs(point.x)<1)y=Math.max(y,point.y);
      }
     }
     if(key){
      r.render(scene,cam);check(r.getContext().getError()===0,key+' GL');
      check(r.info.render.triangles>200,key+' geometry');
      images[key]=r.domElement.toDataURL().split(',')[1];
      report.push([key,+y.toFixed(3)]);
     }
     return y;
    }
    return {frame,h,held,close(){scene.remove(group);disposeScene(group);}};
   }
   const hand=mount('caio');
   const bounds=[55,75,100,105].map(f=>hand.frame('free-'+f,f));
   const joint=hand.h.actor.fingerBones.R[2][1].bone,start=joint.quaternion.clone();
   for(let i=0;i<30;i++)hand.h.animate({dt:1/30});
   check(start.angleTo(joint.quaternion)>.03,'idle finger flexion');
   hand.frame('guard',75,{guard:true});
   hand.frame('punch',75,{guard:true,punchSide:1,punch:.16});
   hand.close();
   for(const [id,item,tag,bare] of [['nara',null,'bare',true],['ren','fuzil','rifle'],['male','fuzil','classic'],['female',null,'classic-guard'],['lia',0,'smoke'],['caio',1,'flash'],['nara',2,'decoy'],['ren',3,'frag']]){
    const m=mount(id,item,bare);
    m.frame(tag,75,{guard:tag==='classic-guard'});
    if(tag==='rifle'){m.frame('ads',75,{aim:true});m.frame('wide',105);}
    m.close();
   }
   for(const id of WEAPON_TYPES.map(t=>t.id)){
    const {frame,h,held,close}=mount('caio',id),track=h.magazine;
    frame('arsenal-'+id,75,{});
    if(!track){check(['kar98','mosin','win94','s686','s1897','revolver','r45','sawed','flare','knife','karambit','pan','besta'].includes(id),'missing magazine '+id);close();continue;}
    let start;
    for(const p of [0,.21,.35,.5,.65,.79,1]){
     frame(id==='pistola'?'pistol-'+Math.round(p*100):id==='fuzil'&&p===.5?'rifle-extract':'',75,{reload:1.3*(1-p)});
     const offset=track.node.position.clone().sub(track.rest);
     if(p===0||p===1)check(offset.length()<1e-5,'magazine seated '+id);
     if(p===.5)check(offset.length()>1e-6,'magazine extracted '+id);
     if(p>=.21&&p<=.79){
      const relative=track.node.parent.localToWorld(track.node.position.clone()).sub(track.node.parent.localToWorld(track.rest.clone()));
      const center=held.localToWorld(track.socket.clone()).add(relative);
      const local=held.parent.worldToLocal(center);
      const delta=h.contacts.L.wrist.clone().sub(local);
      if(!start)start=delta;
      check(delta.distanceTo(start)<1e-5&&delta.length()<.106,'support hand lost magazine '+id);
     }
    }
    close();
   }
   for(const optic of opticIDs){
    const id=opticPowers[optic]>6?'sniper':'akm';
    const {frame,held,close}=mount('caio',id,false,attachmentBit(optic));
    check(held.getObjectByName('Vidro'),'lente '+optic);
    frame('mira-'+optic,75,{});
    close();
   }
   r.dispose();return {images,report,bounds};
  });
  for(const [id,data] of Object.entries(results.images))fs.writeFileSync('fpp-65-'+id+'.png',Buffer.from(data,'base64'));
  console.log(JSON.stringify(results.report));
  assert.deepEqual(errors,[]);
  const [tight,normal,wide,max]=results.bounds;
  for(const [name,y] of results.report)if(!/100|105|wide/.test(name))assert(y<=-1,name+" sleeve visible "+y);
  assert(tight<normal&&normal<=-1&&wide>-1&&max>wide,'projected sleeve and FPP');
  console.log('PASS FPP, finger flexion, glove geometry, 13 magazine tracks, four throwables');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
