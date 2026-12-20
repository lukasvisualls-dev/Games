/* Capture the production actors in a fixed WebGL inspection scene. */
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
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))errors.push(msg.text());});
  const frames=await page.evaluate(()=>{
   const render=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   render.setSize(420,420);
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.01,10);
   scene.background=new THREE.Color(0x344452);
   const sun=new THREE.DirectionalLight(0xffeddc,1.35);sun.position.set(-2,3,4);
   scene.add(sun,new THREE.HemisphereLight(0xe4edff,0xc3aa90,.86));
   const images={};
   for(const sex of ['male','female']){
    const actor=buildImportedCharacter('soldier-'+sex),g=actor.group;
    scene.add(g);actor.animate({dt:.016});g.updateMatrixWorld(true);
    let eye,head;
    g.traverse(o=>{if(o.userData.anatomicalLayer==='eye:l')eye=o;if(o.userData.anatomicalLayer==='body:skin:0')head=o;});
    const p=eye.geometry.attributes.position,center=new THREE.Vector3();
    for(let k=0;k<p.count;k++)center.add(eye.boneTransform(k,new THREE.Vector3().fromBufferAttribute(p,k)));
    center.divideScalar(p.count);eye.localToWorld(center);center.x=0;center.z-=.1;
    const capture=(tag,x,z)=>{
     camera.position.copy(center).add(new THREE.Vector3(x,.016,z));camera.lookAt(center);
     render.render(scene,camera);images[sex+'-'+tag]=render.domElement.toDataURL().split(',')[1];
    };
    let closed=false;
    for(let n=0;n<360;n++){
     actor.animate({dt:1/60});
     if(head.morphTargetInfluences[0]>.98){capture('blink',0,.68);closed=true;break;}
    }
    if(!closed)throw Error('No blink '+sex);
    for(let i=0;i<18;i++)actor.animate({dt:1/60});
    capture('open',0,.68);capture('profile',.68,-.28);
    const eyeY=center.y;center.y=eyeY*.52;
    capture('full',0,eyeY*2.08);capture('back',.35,-eyeY*2.1);
    center.y=.18;center.z=.07;
    capture('boots',.28,.98);center.y=eyeY*.52;
    for(let i=0;i<24;i++)actor.animate({dt:1/60,moving:true,running:true});
    capture('stride',eyeY*1.99,.58);scene.remove(g);
   }
   render.dispose();return images;
  });
  for(const [name,base64] of Object.entries(frames)){
   const bytes=Buffer.from(base64,'base64');assert(bytes.length>10000);
   fs.writeFileSync('face-'+name+'-61.png',bytes);
  }
  assert.deepEqual(errors,[]);console.log('PASS WebGL head closeups and motion',Object.keys(frames));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
