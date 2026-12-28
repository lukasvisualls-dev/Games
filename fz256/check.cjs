const {chromium}=require('playwright');(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{let p=await b.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(100000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-340))});await p.goto('http://127.0.0.1:8822');await p.waitForFunction(()=>document.querySelector('#menu').dataset.ready==='true');console.log('menu');
await p.locator('button').getByText('Inventário',{exact:true}).first().click();
await p.locator('#cabinet24 nav button').getByText('Músicas',{exact:true}).click();
const playing=async i=>p.waitForFunction(i=>{const a=document.querySelector('#fzLobbyAudio');return a.src.endsWith(i+'.mp3')&&!a.paused&&a.currentTime>0&&a.readyState>=2},i,{timeout:15000});
await playing(1);
const end=()=>p.evaluate(()=>{const a=document.querySelector('#fzLobbyAudio');a.currentTime=a.duration-.3});
await end();await playing(2);await end();await playing(1);
await p.locator('#cabinet24 button').getByText('2 • My Heart Full of Flames',{exact:true}).click();await playing(2);
await end();await p.waitForTimeout(1000);await playing(2);
await p.reload();await p.waitForFunction(()=>document.querySelector('#menu').dataset.ready==='true');await p.mouse.click(12,12);await playing(2);
await p.evaluate(()=>{AudioSys.stopLobbyMusic();if(!document.querySelector('#fzLobbyAudio').paused)throw Error('pause')});
console.log('playlist OK');await p.evaluate(()=>localStorage.setItem('br3d_setup',JSON.stringify({characterId:'anime-pilot',pilot_gloves:4,pilotCoat:false,pilot_hair:2,pilot_eyes:3,pilot_pants:3,pilot_shirt:1,pilot_boots:2,styleSavedAt:Date.now()})));await p.reload();await p.waitForFunction(()=>document.querySelector('#menu').dataset.ready==='true');
let shots=await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;await FortzoneCoast.load();startMatch({mapId:'costa',training:true,characterId:'anime-pilot'});let p=game.player;console.log('match');p.phase='playing';p.onGround=true;game.pilotFirst=true;game.camYaw=game.camPitch=0;let r=new THREE.WebGLRenderer({preserveDrawingBuffer:true});r.setSize(640,360);let scene=new THREE.Scene();scene.background=new THREE.Color(0x91acc3);scene.add(new THREE.HemisphereLight(0xffffff,0x888888,2));let images=[];
for(let aim of [false]){scopeHeld=aim;scopeItem=p.weapon;for(let i=0;i<18;i++){p.syncMesh(!aim,.035);updateCamera(.035);updateFirstPersonView(.035)}
let g=game.fpView.group;scene.add(g);g.traverse(m=>{if(m.name==="Torso")images.push([m.geometry.index.count,m.visible])});camera.aspect=16/9;camera.updateProjectionMatrix();r.render(scene,camera);images.push(r.domElement.toDataURL());}return {out:[images.shift(),PilotStyle.clean(p.cosmetics),Object.keys(BATTLE_CHARACTERS)],images}});console.log(shots.out);
const [mesh,style,ids]=shots.out;
if(errors.length||!mesh[0]||!mesh[1]||ids.join()!=='anime-pilot'||style.pilotCoat||style.pilot_gloves!==4||style.pilot_hair!==2||style.pilot_eyes!==3||style.pilot_shirt!==1||style.pilot_pants!==3||style.pilot_boots!==2)throw Error('Falha na validação '+JSON.stringify(errors));shots.images.forEach((s,i)=>require('fs').writeFileSync('/tmp/a'+i+'.png',Buffer.from(s.split(',')[1],'base64')))}finally{await b.close()}})()
