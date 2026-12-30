const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>{console.log('ERROR',String(e).slice(0,200));errors.push(String(e))});host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 await host.evaluate(()=>{renderer.setPixelRatio(.25);renderer.setSize(480,270,false);document.getElementById('chooseArena').click()});
 await host.waitForFunction(()=>!document.getElementById('playBtn').disabled,null,{timeout:180000});
 host.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,180))});
 await host.evaluate(()=>{
 const start=window.startMatchResponsive;
 window.startMatchResponsive=(options,notify,signal)=>start(options,label=>{console.log('CHECK '+label);notify(label)},signal);
 document.querySelector('#fpsLaunch button').click();
 console.log('CHECK click '+[matchPreparing,typeof Lab308,game?.mapId,document.getElementById('playBtn').disabled]);
 if(!matchPreparing)throw Error('launch failed')
 });
 await host.waitForFunction(()=>!!game?.lab?.g||!!document.querySelector('#lobbyStatusSlot.error'),null,{timeout:750000});
 console.log(await host.evaluate(()=>{
 const $=n=>document.getElementById('fps'+n);
 if(!game?.lab?.g)throw Error(document.getElementById('assetStatus').textContent)
 const a=game.lab;if(game.mapId!=='costa'||game.bots.length!==75||game.training||$('Panel').hidden)throw Error('start');
 const counts=Object.fromEntries(Object.entries(a.groups).map(([k,s])=>[k,s.size]));
 console.log('CHECK '+JSON.stringify(counts));
 for(const k of ['trees','homes','grass','build','land','props','cars'])if(!counts[k])throw Error(k);
 const h=game.world.houses.find(h=>h.fieldKit),near=()=>nearbyColliders(game.worldColliders,h.x,h.z,8).filter(c=>c.labHome).length;
 const w=game.worldColliders,f=frameCollisionList(w),grid=treeColliderIndexes.get(w);
 const ref=(list,x,z,r)=>{
 const out=(treeColliderNonTrees.get(list)||list).filter(c=>c.minX<=x+r&&c.maxX>=x-r&&c.minZ<=z+r&&c.maxZ>=z-r),seen=new Set();
 for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++)
 for(const c of grid.get(i+','+j)||[])if(!c.removed&&!seen.has(c)){seen.add(c);out.push(c)}
 return out
 };
 const samples=[];
 for(let i=0;i<1500;i++){
 const c=f[i*127%f.length],x=i%3?c.minX:h.x+i%17-8,z=i%3?c.minZ:h.z+i%17-8,r=i%21===0?22:.46;
 if(!Number.isFinite(x+z))continue;
 const q=[i%2?w:f,x,z,r],before=ref(...q),after=nearbyColliders(...q);
 if(before.length!==after.length||before.some((v,k)=>v!==after[k]))throw Error('contact mismatch '+i+' '+before.length+' '+after.length);
 samples.push(q)
 }
 const time=fn=>{let sum=0;const t=performance.now();for(const q of samples)sum+=fn(...q).length;return [performance.now()-t,sum]};
 const old=time(ref),now=time(nearbyColliders);
 console.log('CHECK queries '+JSON.stringify({extras:f.length,count:samples.length,old,now}));
 if(samples.length<1000||old[1]!==now[1])throw Error('collision samples');
 const player=game.player,original=player.pos.clone(),phase=player.phase,cam=camera.position.clone(),level=graphics300.level;
 const ground=arenaMeshHeight(h.x,h.z);
 graphics300.level=3;player.phase='playing';player.pos.set(h.x,ground+2,h.z);camera.position.copy(player.pos);
 const fx=game.detail300??=field300(game);
 fx.step(.016,1);
 if(!fx.haze.visible||fx.haze.material.uniforms.steps.value!==4)throw Error('near volume');
 renderer.render(game.scene,camera);
 player.pos.y=ground+90;camera.position.copy(player.pos);fx.step(.016,2);
 if(fx.haze.visible)throw Error('high volume');
 player.pos.copy(original);camera.position.copy(cam);player.phase=phase;graphics300.level=level;fx.root.visible=false;
 console.log('CHECK volume distance OK');
 if(!near())throw Error('home index');
 $('homes').click();if(near())throw Error('home collision');
 Lab308.render(()=>{for(const o of a.groups.homes)if(o.visible)throw Error('visible')},16);
 $('homes').click();if(!near())throw Error('restore');
 for(const n of [1,0]){$('Quick').children[n].click();if(game.bots.length!==n||game.botLOD.count!==n)throw Error('count')}
 for(const c of $('Body').querySelectorAll('[type=checkbox]'))c.click();
 $('Far').value='600';$('Far').dispatchEvent(new Event('change'));
 return 'solo OK'
 }));
 await host.waitForTimeout(4500);
 await host.keyboard.press('F8');
 await host.evaluate(()=>{if(game.victory||game.lab.open||game.bots.length||camera.far!==600)throw Error('zero or f8 '+camera.far);});
 await host.keyboard.press('F8');
 await host.evaluate(()=>{document.querySelector('#fpsReset').click();if(game.bots.length!==75||!game.lab.homes||!game.lab.cars||!game.lab.open)throw Error('reset');});
 await host.waitForTimeout(2000);
 await host.evaluate(()=>{quitToMenu();if(!document.getElementById('fpsPanel').hidden)throw Error('cleanup')});
 assert.deepEqual(errors,[]);console.log('CHECK lab passed')
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
