const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});

 const wss=require('./rivals-server.cjs')
 try{
 const guest=await browser.newPage({viewport:{width:640,height:480}});
 guest.on('pageerror',e=>errors.push(String(e)));
 await guest.goto(host.url(),{waitUntil:'domcontentloaded',timeout:120000});
 const pages=[host,guest];
 for(const p of pages){
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,270))});
 await p.waitForFunction(()=>window.queue300,{},{timeout:150000});
 await p.evaluate(()=>{renderer.setPixelRatio(.35);document.querySelector('input[aria-label="Fila"]').nextElementSibling.click()})
 }
 for(let i=0;i<80;i++){
 await host.waitForTimeout(2500);
 const phases=await Promise.all(pages.map(p=>p.evaluate(()=>[queue300(),document.querySelector('#fortzoneNetwork p')?.innerText,window.__jarvisFriendDebug?.lastState,typeof friendBattle!=='undefined'?friendBattle?.rtt:null])));
 console.log(JSON.stringify(phases).slice(0,420));if(phases.some(a=>a[0]==='error'))throw Error('queue failure');
 if(phases.every(a=>a[0]==='play'&&a[3]>0))break;
 if(i===79)throw Error('pair timeout')
 }
 await guest.evaluate(()=>{input.jumpQueued=true});
 await host.waitForTimeout(3500);
 for(const p of pages)console.log(await p.evaluate(()=>[friendBattle.role,friendBattle.ack,friendBattle.rtt,friendBattle.humans[1].phase,friendBattle.lastState]));
 assert.deepEqual(errors,[])
 }finally{for(const s of wss.clients)s.terminate();wss.close()}
 }finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1})