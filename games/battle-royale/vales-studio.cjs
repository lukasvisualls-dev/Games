const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 await host.evaluate(async()=>{await FortzoneCoast.load();await FieldKit.preload();renderer.setPixelRatio(.5);if(!document.querySelector('#costaStudio'))throw Error('Missing studio');
 });
 host.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,250))});
 host.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.url())});host.on('pageerror',e=>console.log('browser failure',String(e)));
 await host.click('#costaStudio',{timeout:60000});
 await host.waitForFunction(()=>CostaStudio.editing||document.querySelector('#lobbyStatusSlot')?.classList.contains('error'),{},{timeout:240000});
 await host.evaluate(()=>{if(!CostaStudio.editing)throw Error(document.querySelector('#assetStatus').textContent);const city=document.querySelector('#cscity');if(city.options.length<200||!Array.from(city.options).some(o=>o.text.startsWith('Fazenda do Arroz')))throw Error('destinations '+city.options.length);
 city.value='39';document.querySelector('[data-k=fly]').click();
 if(camera.position.x!==12000)throw Error('far location');
 camera.position.set(12065,115,795);
 document.querySelector('[data-type=warehouse]').click()});
 await host.mouse.click(480,330);console.log('edit',await host.evaluate(()=>document.querySelector('#csmsg').textContent));await host.evaluate(()=>{
 const q=s=>document.querySelector(s);
 const model=game.scene.getObjectByName('Costa • warehouse');
 if(!model||model.children.length<3)throw Error('warehouse geometry '+q('#csmsg').textContent);
 q('#csa').value=73;q('#csa').dispatchEvent(new Event('change'));q('#cscolor').value='#be3456';q('#cscolor').dispatchEvent(new Event('input'));
 if(Math.abs(game.scene.getObjectByName('Costa • warehouse').rotation.y-73*Math.PI/180)>.001)throw Error('rotation');
 const n=q('[data-type=house] canvas');if(!n.getContext('2d').getImageData(0,0,212,128).data.some(c=>c))throw Error('empty thumbnail');
 const cards=new Set();
 for(const b of document.querySelectorAll('#cstabs button')){b.click();for(const card of document.querySelectorAll('#csitems [data-type]'))cards.add(card.dataset.type);for(const cv of document.querySelectorAll('#csitems canvas'))if(!cv.getContext('2d').getImageData(0,0,212,128).data.some(c=>c))throw Error('missing thumbnail '+cv.parentElement.textContent+' '+q('#csmsg').textContent)}
 for(const k of [...Object.keys(Costa32.designs),...Object.keys(Costa32.species)])if(!cards.has(k))throw Error('Missing card '+k)
 console.log('CHECK all 38 new gallery cards')
 q('#cstabs button').click();
 const y=camera.rotation.y;document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',bubbles:true}));CostaStudio.frame(.045,2);document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight',bubbles:true}));if(y===camera.rotation.y)throw Error('camera');
 q('[data-k=walk]').click();if(!CostaStudio.walking)throw Error('walk '+q('#csmsg').textContent);
 const p=game.player.pos.clone();input.keys.KeyW=true;for(let i=0;i<4;i++)game.player.update(.05);input.keys.KeyW=false;
 console.log('foot',p.distanceTo(game.player.pos));if(p.distanceTo(game.player.pos)<.01)throw Error('no walking');CostaStudio.frame(.02,3);
 q('#csback button').click();if(CostaStudio.walking)throw Error('return');
 });
 await host.click('[data-k=save]');await host.waitForTimeout(600);
 await host.screenshot({path:'/tmp/costa-real-editor.png'});
 await host.evaluate(()=>{const q=s=>document.querySelector(s);if(!q('#csmsg').textContent.includes('Salvo'))throw Error(q('#csmsg').textContent);
 q('[data-k=undo]').click();q('[data-k=redo]').click();const key='fortzone.costa.studio.v1',stored=JSON.parse(localStorage.getItem(key)),items=stored[0][1].now.items;
 if(items[0]?.x<11000||items[0]?.t!=='warehouse'||items[0].a!==73||items[0].color!=='#be3456')throw Error('missing saved placement '+q('#csmsg').textContent);
 const add=(t,x,z,r=45,X=x,Z=z)=>items.push({t,x,z,r,h:6,v:3,a:0,X,Z});
 add('post-rail',604,610);add('grove4',600,625);add('snow',920,120);add('lake',860,450,80);add('road',200,220,8,260,280);add('fence',220,200,3,270,200);add('tree',540,610);add('chest',100,140);add('spawn',100,150);add('bot',70,150);add('cargo',520,600);add('sedan25',505,600);
 localStorage.setItem(key,JSON.stringify(stored));q('#csmaps').selectedIndex=1;q('#csmaps').dispatchEvent(new Event('change'));CostaStudio.close();CostaStudio.begin('test');
 if(CostaStudio.items[0]?.t!=='warehouse')throw Error('placement '+JSON.stringify(CostaStudio.items));const {x,z}=CostaStudio.items[0];startMatch({studio:'test',mapId:'costa',characterId:'anime-pilot'});for(const t of ['grove4','post-rail'])if(!game.scene.getObjectByName('Costa • '+t)||!game.worldColliders.some(b=>b.borealProp===t))throw Error('Missing model or collision '+t);if(!game.world.urban.buildings.some(b=>b.kind==='warehouse'&&b.x===x&&b.z===z))throw Error('missing warehouse');if(arenaMeshHeight(860,450)>=0||CostaNature.region(920,120).snow!==1||game.player.phase!=='playing')throw Error('terrain/biome/spawn');game.world.update(camera.position,2,false,camera);renderer.render(game.scene,camera);if(renderer.getContext().getError())throw Error('webgl');});
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});



