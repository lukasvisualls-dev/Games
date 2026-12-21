import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const root=path.resolve(process.argv[2]||'battle-package');
const types={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/games/progress/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({snapshot:null,ok:true}));return}const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[];
try {
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-sandbox']});
 const pages=await Promise.all(['host','guest'].map(async role=>{
  const page=await browser.newPage({viewport:{width:760,height:460}});
  page.setDefaultTimeout(160000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(role,e.stack);});
  page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('RTC:'))console.log(role,m.text().slice(0,400));});
  await page.addInitScript(([role,mapId])=>{
   const host=role==='host';
   localStorage.setItem('br3d_setup',JSON.stringify({mapId:host?mapId:'islands',appearance:mapId==='costa'?('a1'+(host?'72':'56')+'64'.repeat(29)):'',characterId:mapId==='costa'?(host?'soldier-ren':'soldier-lia'):(host?'soldier-male':'soldier-female'),maskSkin:host?'mask3':'mask1',pantsSkin:host?'shorts2':'pants6'}));
   window.early=false;window.sent={};window.liveFrames=0;window.violations=[];window.block=false;
   const pc=window.pc=new RTCPeerConnection({iceServers:[]});
   const reliable=window.link=pc.createDataChannel('control',{negotiated:true,id:0});
   const live=window.live=pc.createDataChannel('frames',{negotiated:true,id:1,ordered:false,maxRetransmits:0});
   let parts=[],seq=0;
   window.sdp=async desc=>{
    if(desc)await pc.setRemoteDescription(desc);
    await pc.setLocalDescription(await (desc?pc.createAnswer():pc.createOffer()));
    if(pc.iceGatheringState!=='complete')await new Promise(r=>pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')r();});
    return pc.localDescription.toJSON();
   };
   function receive(raw){
    const packet=JSON.parse(raw);
    if(packet.body.type==='frame')window.liveFrames++;
    window.session?.receive(packet);
   }
   reliable.onmessage=e=>{const f=JSON.parse(e.data);parts.push(f.data);if(parts.length===f.total){receive(parts.join(''));parts=[];}};
   live.onmessage=e=>receive(e.data);
   const attach=setInterval(()=>{
    if(!window.JarvisFriendMultiplayer)return;
    clearInterval(attach);
    window.early=!window.__jarvisGameReady;
    window.session=JarvisFriendMultiplayer.connect({role,room:'fortzone-e2e',name:role,remoteName:host?'guest':'host',onEnd(){violations.push('unexpected end');},
     async send(kind,body){
      const t=body.type;sent[t]=(sent[t]||0)+1;
      if(t==='ready'||t==='world'){if(sent[t]===1)console.log('RTC: chests and drops',game.chests.length,game.events.drops.length);}
      if(sent[t]===1)console.log('RTC:',t,'phase',window.session?.phase,'loot',body.loot?.length);
      if(t==='frame'&&window.session.phase!=='play')violations.push('premature frame');
      if(link.readyState!=='open'||window.block)return;
      if(['join','map','start','world'].includes(t)&&!sent['drop-'+t]){sent['drop-'+t]=1;return;}
      const raw=JSON.stringify({kind,room:'fortzone-e2e',v:1,game:'battle-royale',seq:++seq,body});
      if(t==='frame'){
       if(new TextEncoder().encode(raw).length>48000)violations.push('large frame');
       if(live.readyState==='open'&&live.bufferedAmount<32768)live.send(raw);
       return;
      }
      const total=Math.ceil(raw.length/4096);
      for(let i=0;i<total;i++){
       while(link.bufferedAmount>65536)await new Promise(r=>setTimeout(r,10));
       link.send(JSON.stringify({index:i,total,data:raw.slice(i*4096,i*4096+4096)}));
      }
     }});
   },5);
  },[role,process.env.FZ_MAP||'classic']);
  await page.route('**/engine/three.min.js',async route=>{await new Promise(r=>setTimeout(r,role==='guest'?2200:500));await route.continue();});
  await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
  return page;
 }));
 const [a,b]=pages;
 const offer=await a.evaluate(()=>window.sdp());
 const answer=await b.evaluate(desc=>window.sdp(desc),offer);
 await a.evaluate(desc=>pc.setRemoteDescription(desc),answer);
 const both=fn=>Promise.all(pages.map(p=>p.evaluate(fn)));
 try{
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.session?.phase==='error'||(window.session?.phase==='play'&&window.liveFrames>2&&
   (friendBattle.role==='host'?friendBattle.lastInput>0:friendBattle.lastState>0)),null,{polling:250})));
  const data=await both(()=>({phase:session.phase,early,chars:window.__jarvisFriendDebug?.characters,map:window.__jarvisFriendDebug?.mapId,bots:game?.bots.length,errors:violations,frames:liveFrames,sent}));
  console.log(JSON.stringify(data));
  for(const x of data){assert.equal(x.phase,'play');assert(x.early);assert.equal(x.map,process.env.FZ_MAP||'classic');assert.equal(x.bots,75);assert.deepEqual(x.errors,[]);}
  assert.deepEqual(data[0].chars,process.env.FZ_MAP==='costa'?['soldier-ren','soldier-lia']:['soldier-male','soldier-female']);assert.deepEqual(data[1].chars,data[0].chars.slice().reverse());
  if(process.env.FZ_MAP==='costa'){
   const kits=await both(()=>friendBattle.humans.map(p=>[p.char.source,p.cosmetics.maskSkin,p.cosmetics.pantsSkin]));
   for(const kit of kits)assert.deepEqual(kit,[['Male_Adult_11','mask3','shorts2'],['Female_Adult_08','mask1','pants6']]);
   const fleet=await both(()=>game.vehicles.filter(v=>v.watercraft).map(v=>[v.index,v.home.x,v.home.z,v.seats]));
   assert.equal(fleet[0].length,12);assert.deepEqual(fleet[0],fleet[1]);
   await a.evaluate(()=>{game.vehicles.find(v=>v.watercraft).fuel=64.375;});
   await b.waitForFunction(()=>game.vehicles.find(v=>v.watercraft).fuel===64.375);
   console.log('PASS: synchronized moorings, seats and boat fuel over WebRTC');
   const tones=await both(()=>friendBattle.humans.map(p=>fortzoneProfile(p.cosmetics.appearance).tone));
   assert.deepEqual(tones,[[14,-14],[14,-14]]);
   const signatures=await both(()=>game.world.doors.map(d=>[d.x,d.z]));
   assert.deepEqual(signatures[0],signatures[1]);
   await b.evaluate(()=>{window.initialItems=game.pickups.slice();});
   await a.evaluate(()=>game.world.doors[0].set(true));
   await b.waitForFunction(()=>game.world.doors[0].open);
   await a.evaluate(()=>game.world.doors[0].set(false));
   await b.waitForFunction(()=>!game.world.doors[0].open);
   assert(await b.evaluate(()=>initialItems.length>0&&initialItems.every(item=>game.pickups.includes(item))),'replicating doors must preserve unchanged items');
   await b.evaluate(()=>{delete window.initialItems;});
   for(const open of [true,false]){
    await a.evaluate(v=>{for(const d of game.world.urban.containers.at(-1).leaves)d.set(v);},open);
    await b.waitForFunction(v=>game.world.urban.containers.at(-1).leaves.every(d=>d.open===v),open);
   }
   console.log('PASS: both leaves of container 300 replicated over WebRTC');
  }
  await a.evaluate(()=>{friendBattle.humans[1].hp=73;});
  await b.waitForFunction(()=>game.player.hp===73);
  await b.evaluate(()=>{game.camYaw=1.345;});
  await a.waitForFunction(()=>friendBattle.yaw===1.345);
  await both(()=>{window.block=true;});
  await Promise.all(pages.map(p=>p.waitForFunction(()=>matchPreparing&&document.querySelector('#fortzoneNetwork').textContent.includes('Sem resposta'),null,{polling:250,timeout:45000})));
  await both(()=>{window.block=false;});
  await Promise.all(pages.map(p=>p.waitForFunction(()=>!matchPreparing&&window.session.phase==='play',null,{polling:250,timeout:45000})));
  await Promise.all(pages.map((p,i)=>p.screenshot({path:'battle-rtc-'+i+'.png'})));
  if(process.env.FZ_MAP==='costa'){
   // Position the two swimmers beside the same hull. From here on use
   // real interactions, the host simulation and the guest input stream.
   const initial=await a.evaluate(()=>{
    const v=game.vehicles.find(v=>v.watercraft);
    for(const [slot,p] of friendBattle.humans.entries()){
     p.phase='playing';p.pos.set(v.group.position.x+(slot?-3.6:3.6),-1.12,v.group.position.z);
     p.vy=0;p.onGround=true;
     if(!BattleVehicles.interact(p)||p.vehicleSeat!==slot)throw Error('embarque em Rivais');
    }
    return {id:v.index,x:v.group.position.x,z:v.group.position.z};
   });
   await b.waitForFunction(id=>{
    const v=game.vehicles[id];
    return v.driver===friendBattle.humans[0]&&v.passenger===game.player&&game.player.vehicleSeat===1;
   },initial.id,{polling:175});
   assert(await a.evaluate(()=>BattleVehicles.leave(game.player)),'host can leave a stationary vessel');
   await b.waitForFunction(id=>!game.vehicles[id].driver&&game.player.vehicleSeat===1,initial.id,{polling:175});
   await b.keyboard.press('Control+1');
   await b.waitForFunction(id=>game.vehicles[id].driver===game.player&&game.player.vehicleSeat===0,initial.id,{polling:175});
   await b.evaluate(()=>{input.keys.KeyW=true;});
   try{
    await Promise.all(pages.map(p=>p.waitForFunction(({id,x,z})=>{
     const v=game.vehicles[id];
     return v.fuel<100&&Math.hypot(v.group.position.x-x,v.group.position.z-z)>.005;
    },initial,{polling:175,timeout:75000})));
   }finally{await b.evaluate(()=>{input.keys.KeyW=false;});}
   console.log('PASS: boat boarding, guest takes the free driver seat, throttle and movement received on both peers');
  }
  if(process.env.FZ_MAP!=='costa'){
   // Request from the guest's controls. Let each side render the same
   // event, then advance only the authoritative clock to the landing.
   await a.evaluate(()=>{
    const p=friendBattle.humans[1],site=game.events.drops.find(c=>c.site).site;
    p.phase='playing';p.pos.set(site.x,site.y,site.z);p.vy=0;p.onGround=true;
    p.slots[0]=makeWeapon('flare',RARITIES[0]);p.activeSlot=0;p.refreshHeld();
   });
   await b.waitForFunction(()=>game.player.weapon?.typeId==='flare');
   await b.evaluate(()=>{game.camPitch=1.27;input.mouseDown=true;});
   try{
    await b.waitForFunction(()=>game.events.signals[1]?.beacon.visible&&game.player.weapon?.ammo===0);
   }finally{await b.evaluate(()=>{input.mouseDown=false;});}
   const sites=await both(()=>game.events.signals[1].site);assert.deepEqual(sites[0],sites[1]);
   await a.evaluate(()=>{game.events.time=game.events.signals[1].eventAt+.1;});
   await b.waitForFunction(()=>{const c=game.events.signals[1];return !c.beacon.visible&&c.canopy.visible&&c.group.visible;});
   const expected=await a.evaluate(()=>{
    const c=game.events.signals[1],p=friendBattle.humans[1];
    game.events.time=c.eventAt+12;p.pos.set(c.x,c.baseY,c.z);
    const from=game.pickups.length;
    if(!BattleEvents.chest(p,c)||BattleEvents.chest(game.player,c))throw Error('duplicate opening');
    const pk=game.pickups.slice(from).find(pk=>pk.item.kind==='ammo');
    return [pk.x,pk.z,pk.item.id];
   });
   await b.waitForFunction(([x,z,id])=>game.events.signals[1].opened&&game.pickups.some(pk=>Math.abs(pk.x-x)<.01&&Math.abs(pk.z-z)<.01&&pk.item.kind==='ammo'&&pk.item.id===id&&pk.item.usesLeft===60),expected);
   console.log('PASS: guest flare, host delivery, beacon off on release, shared crate and exact ammo');
  }
  for(const ok of await both(()=>{session.close();session.close();pc.close();return !friendBattle&&!game&&!matchPreparing&&!violations.length&&!document.querySelector('#fortzoneNetwork');}))assert(ok);
  assert.deepEqual(errors,[]);
  console.log('PASS: two WebRTC peers, early attach, packet loss, host map, 75 bots, two-way state, stall recovery and teardown');
 }catch(e){
  console.error(await both(()=>({phase:window.session?.phase,status:document.querySelector('#fortzoneNetwork')?.textContent,ready:window.__jarvisGameReady,net:pc.connectionState,sent,frames:liveFrames,violations})));
  throw e;
 }
}finally{await browser?.close();server.close();}
