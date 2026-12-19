/* Real WebGL smoke test against the original anatomical hand data.
 * The game/GLB regression suite is separate. This intentionally isolates the
 * hands so rendering failures cannot be hidden by scenery or HUD. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package');
const html='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#53606a}canvas{display:block}</style><script src="/engine/three.min.js"></script><script src="/fortzone-skins.js"></script><script src="/fortzone-human.js"></script>';
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end(html);}
 const file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1200,height:600}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  const result=await page.evaluate(async()=>{
   await FortzoneHuman.load();
   const scene=new THREE.Scene();scene.background=new THREE.Color(0x53606a);
   const camera=new THREE.PerspectiveCamera(40,2,.01,10);camera.position.set(0,0,1.25);camera.lookAt(0,0,0);
   scene.add(new THREE.HemisphereLight(0xf8faff,0x586774,1.2));const sun=new THREE.DirectionalLight(0xfff0d9,2);sun.position.set(1,3,4);scene.add(sun);
   const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1200,600);document.body.appendChild(renderer.domElement);
   const colors=[0x24282a,0x46523c,0x947655],hands=[];
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const h=FortzoneHuman.createViewHand(j?'R':'L',i===1?'female':'male',true,colors[i],true,0x545c51);
    h.position.set((i-1)*.5+(j?.1:-.1),-.02,0);h.scale.x=h.userData.palmParity;h.setGrip(j?1:[.08,.12,.20,.24,.29],0,true);h.setForearm(new THREE.Vector3(0,-.21,0));scene.add(h);hands.push(h);
   }
   function snapshot(){
    renderer.render(scene,camera);
    const gl=renderer.getContext(),pixels=new Uint8Array(1200*600*4);
    gl.readPixels(0,0,1200,600,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const bg=[pixels[0],pixels[1],pixels[2]];let visible=0,hash=2166136261;
    for(let k=0;k<pixels.length;k+=4){if(Math.abs(pixels[k]-bg[0])+Math.abs(pixels[k+1]-bg[1])+Math.abs(pixels[k+2]-bg[2])>20)visible++;hash=Math.imul(hash^pixels[k],16777619);}
    return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,visible,hash,error:gl.getError()};
   }
   const open=snapshot();
   hands.forEach((h,i)=>h.setGrip(i%2?0:1,0,true));const swapped=snapshot();
   hands.forEach((h,i)=>h.setGrip(i%2?1:[.08,.12,.20,.24,.29],0,true));snapshot();
   return {open,swapped};
  });
  assert.deepEqual(errors,[]);for(const frame of [result.open,result.swapped]){assert.equal(frame.error,0);assert(frame.triangles>1000);assert(frame.visible>3000,'non-background glove pixels');}
  assert.notEqual(result.open.hash,result.swapped.hash,'different poses change rendered pixels');
  await page.screenshot({path:'fortzone-gloves-webgl-59.png'});
  console.log('PASS real WebGL isolated original hands, 3 colorways, open/closed poses',JSON.stringify(result));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
