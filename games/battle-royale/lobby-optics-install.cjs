const fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n');
function patch(f,...rules){let s=read(f);for(const [a,b] of rules){const n=typeof a==='string'?s.replace(a,()=>b):s.replace(a,b);if(n===s)throw Error(f+' missing '+a);s=n}fs.writeFileSync(f,s)}
patch('index.html',[/class="lobbyVersion">FORTZONE [\d.]+/,'class="lobbyVersion">FORTZONE 2.8.2'],
 [/<label class="lobbyCamera">Perspectiva inicial <select id="lobbyCamera">.*?<\/select><\/label>/,'']);
patch('battle-lobby.js',
 ["const cameraSelect=document.getElementById('lobbyCamera'),sens=",'const sens='],
 ["cameraSelect.value='first';sens.value=",'sens.value='],
 [/ cameraSelect\.addEventListener\('change',.*?\);\n/,''],
 ["['music','Músicas'],",''],
 [/  if\(field24==='music'\).*?\n/,''],
 ["pilotPerspective.setAttribute('aria-label','Perspectiva da Anime Pilot');","pilotPerspective.setAttribute('aria-label','Perspectiva da partida');"],
 ["document.getElementById('characterChoices').after(pilotPerspective);","document.getElementById('arenaCard').before(pilotPerspective);"],
 ["[['first','Primeira pessoa'],['third','Terceira pessoa']]","[['third','TERCEIRA PESSOA'],['first','PRIMEIRA PESSOA']]"],
 ["AnimePilot.setPreference(id);selected();showCharacter();","AnimePilot.setPreference(id);selected();"],
 ["b.textContent=label;\n  b.onclick=()=>{AnimePilot.setPreference","b.textContent=label;b.title=id==='first'?'Somente primeira pessoa':'Terceira pessoa, com opção de alternar para primeira';\n  b.onclick=()=>{AnimePilot.setPreference"]);
patch('lobby25.css', [/$/,'\n#menu #animePilotPerspective:not([hidden]){min-height:52px;align-items:stretch;background:#0b0d0fee;border:1px solid #ffffff35;padding:4px;gap:4px}#menu #animePilotPerspective button{font-size:clamp(12px,1vw,17px);padding:9px 3px}#menu #animePilotPerspective button[aria-pressed=true]{background:#f4b733;color:#141414}\n']);
patch('fortzone-settings.js',
 ["music:['Volume da música','audio',55,0,100,5,'%'],","musicTrack:['Música (lobby e partida)','audio','auto',['auto','0','1'],['Em sequência','1 · PUBG — Main Theme','2 · My Heart Full of Flames']],\n  music:['Volume da música no lobby','audio',55,0,100,1,'%'],\n  matchMusic:['Volume da música na partida','audio',8,0,100,1,'%'],"],
);
patch('fortzone-settings.js',
 ["const state=Object.fromEntries","if(!stored.musicTrack){const legacyTrack=read('fz.lobbyMusic');if(legacyTrack)stored.musicTrack=legacyTrack;}\n const state=Object.fromEntries"],
 ["camera:['lobbyCamera'],",""],
 [",camera=document.getElementById('lobbyCamera').parentElement",""],
 ["pages.camera.prepend(camera);",""],
 [/('audio',\d+,0,100),5,'%'/g,"$1,1,'%'"]);
patch('audio.js',
 [/  let mode=localStorage.getItem\('fz.lobbyMusic'\)[\s\S]*?(?=  \/\/ chamado a cada frame)/,`  let mode='auto',current=0,active=false,watcher,context='lobby';
  function updateMusic(){
    const menu=document.getElementById('menu');
    const next=menu?.classList.contains('hidden')?'match':'lobby';
    if(next==='match'&&(!game||game.matchEnded||matchPreparing)){player.pause();return;}
    context=next;
    const choice=FortzoneSettings.get('musicTrack');
    if(choice!==mode){mode=choice;current=mode==='1'?1:0;player.currentTime=0;}
    player.volume=Math.min(1,volume*FortzoneSettings.get(context==='match'?'matchMusic':'music')/100*.85);
    if(!player.volume){player.pause();return;}
    const path='assets/music/'+(current+1)+'.mp3';
    if(player.getAttribute('src')!==path)player.src=path;
    if(player.paused)player.play().catch(()=>{});
  }
  function startLobbyMusic(){
    if(!active){active=true;watcher=setInterval(updateMusic,200);}
    updateMusic();
  }
  function stopLobbyMusic(){player.pause();}
  player.onended=()=>{if(!active)return;if(mode==='auto')current=1-current;player.currentTime=0;updateMusic();};
  for(const name of ['pointerdown','keydown'])window.addEventListener(name,e=>{if(active&&e.isTrusted)updateMusic();},{passive:true});
  `],
 ["startLobbyMusic, stopLobbyMusic, musicPanel,","startLobbyMusic, stopLobbyMusic,"]);
patch('fz2-audio.js',
 [/ const N=m=>[\s\S]*?(?= function ambience\(\))/, ` let heat=0,want=0;
 function start(){AudioSys.startLobbyMusic();}
 function stop(){}
 function stinger(){}
`],
 [/  if\(!timer\)start\('jogo'\);mood='jogo';const live=.*?;\n/,'  AudioSys.startLobbyMusic();\n']);
patch('style.css',
 [/background:radial-gradient\(circle at center,transparent 0,transparent calc\(min\(43vh,43vw\) - 12px\),#05070988 calc\(min\(43vh,43vw\) - 3px\),#030507 calc\(min\(43vh,43vw\) \+ 1px\)\)/,'background:transparent'],
 ['width:min(86vh,86vw);height:min(86vh,86vw);filter:drop-shadow(0 0 3px #0d1416)','width:min(70vh,70vw);height:min(70vh,70vw);filter:drop-shadow(0 0 5px #0d1416)']);
patch('game.js',
 ['function renderSniper(dt)',`function scopeOpticalFov(){const base=FortzoneSettings.get(game?.player?.firstPerson?'fpp':'tpp');return sniperAiming()?THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(base)/2)/scopeZoom)):camera.fov;}
function renderSniper(dt)`],
 ['fov=active?THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(base)/2)/scopeZoom)):standardAiming()?','fov=active?base:standardAiming()?'],
 ['75/Math.max(12,camera.fov)','75/Math.max(12,scopeOpticalFov())'],
 ['FZ2Render.render(game.scene,camera,elapsed);','FZ2Render.render(game.scene,camera,elapsed);if(sniperAiming())FZ2Render.opticalLens(game.scene,camera,scopeZoom);'],
 ['if(vehicle){\n    p.char.firstPerson?.(false);p.mesh.visible=true;',`if(vehicle){
    if(AnimePilot.preference()==='first'){
      p.firstPerson=true;p.vehicleFirstPerson=true;p.char.firstPerson?.(true);p.mesh.visible=false;
      const eye=p.char.rig?.head?.getWorldPosition(new THREE.Vector3())||target.clone();
      eye.y+=.12;camera.position.copy(eye);camera.lookAt(eye.clone().addScaledVector(f,10));return;
    }
    p.char.firstPerson?.(false);p.mesh.visible=true;`]);
patch('fz2-terrain.js',["const fov=typeof camera!=='undefined'?camera.fov:75","const fov=typeof scopeOpticalFov==='function'&&typeof game!=='undefined'&&game?scopeOpticalFov():typeof camera!=='undefined'?camera.fov:75"]);
patch('fz2-bosque.js',["Math.tan(camera.fov*Math.PI/360)","Math.tan((typeof scopeOpticalFov==='function'&&typeof game!=='undefined'&&game?scopeOpticalFov():camera.fov)*Math.PI/360)"]);
patch('fz2-render.js',
 [' const smooth=v=>',` // Independent optical camera. The screen scene keeps its normal FOV.
 let opticalTarget=null,opticalCamera=null,opticalScene=null,opticalQuad=null,opticalScreen=null;
 function opticalLens(scene,cam,zoom){
  const size=renderer.getSize(new THREE.Vector2()),side=Math.min(size.x,size.y)*.70;
  const resolution=Math.max(256,Math.min(768,Math.ceil(side*renderer.getPixelRatio())));
  if(!opticalTarget){
   opticalCamera=new THREE.PerspectiveCamera();
   opticalTarget=new THREE.WebGLRenderTarget(resolution,resolution,{type:THREE.HalfFloatType,depthBuffer:true});
   opticalScene=new THREE.Scene();opticalScreen=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
   opticalScreen.position.z=1;
   opticalQuad=new THREE.Mesh(new THREE.CircleGeometry(1,96),new THREE.MeshBasicMaterial({map:opticalTarget.texture,depthTest:false,depthWrite:false,toneMapped:true}));opticalScene.add(opticalQuad);
  }
  if(Math.abs(opticalTarget.width-resolution)>64)opticalTarget.setSize(resolution,resolution);
  opticalCamera.copy(cam);opticalCamera.aspect=1;opticalCamera.fov=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*(side/size.y)/Math.max(1,zoom))*180/Math.PI;opticalCamera.updateProjectionMatrix();opticalCamera.updateMatrixWorld(true);
  const auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,tone=renderer.toneMapping,exposure=renderer.toneMappingExposure;
  try{
   renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;renderer.toneMapping=THREE.NoToneMapping;
   renderer.setRenderTarget(opticalTarget);renderer.render(scene,opticalCamera);
   renderer.setRenderTarget(null);renderer.autoClear=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=sky.exposure*.86;
   opticalQuad.scale.set(side/size.x,side/size.y,1);renderer.render(opticalScene,opticalScreen);
  }finally{renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;}
 }
 const smooth=v=>`],
 ['atmosphere,render,sync','atmosphere,render,opticalLens,get opticalCamera(){return opticalCamera},sync']);
patch('fortzone-models.js',
 ["const wrist=support.clone().add(offset(-.048,short?-.036:-.05,.046));","const wrist=support.clone().add(offset(short?-.048:-.030,short?-.036:-.066,short?.046:.024));"],
 ["offset(.43,.64,-.72)","offset(.40,.42,-.81)"],
 ["offset(.78,.57,.52)","offset(.60,.73,.30)"],
 ["const curl=[.66,.59,.64,.68,.7];","const curl=short?[.66,.59,.64,.68,.7]:[.49,.72,.79,.83,.85];"]);
patch('game.js',
 ['function updateFirstPersonView(dt=.016){',`// Use the same terrain and solid colliders as movement (not a screen-space guess).
function equipmentBlocked(q,baseY,r=.065){
 if(q.y-r<groundAt(q.x,q.z,baseY+.22))return true;
 return BattleAssets.solidAt(q.x,q.z,q.y,r)||nearbyColliders(game.worldColliders,q.x,q.z,r).some(a=>!a.removed&&!a.supportOnly&&q.y-r<coastContact(a,q.x,q.z,r)&&q.y+r>=(a.bottom??-Infinity)&&circleRectOverlapXZ(q.x,q.z,r,a));
}
function equipmentLineClear(a,b,baseY,r=.055){
 const q=new THREE.Vector3(),steps=Math.max(1,Math.ceil(a.distanceTo(b)/.105));
 for(let i=0;i<=steps;i++)if(equipmentBlocked(q.copy(a).lerp(b,i/steps),baseY,r))return false;
 return true;
}
function updateFirstPersonView(dt=.016){`],
 ['game.fpView={group,hands,flash,key:viewKey','game.fpView={group,held,hands,flash,key:viewKey'],
 [/ if\(opt.weapon\)\{\n  const f=camera.getWorldDirection[\s\S]*?(?= const flash=game.fpView.flash;)/,` if(opt.weapon){
  const held=game.fpView.held,g=held.getObjectByName('FZ_grip'),m=held.getObjectByName('FZ_muzzle'),s=held.getObjectByName('FZ_support');
  const original=group.position.clone(),rotation=group.quaternion.clone(),back=camera.getWorldDirection(new THREE.Vector3()).negate(),q=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
  function clear(){
   group.updateMatrixWorld(true);
   if(g&&m&&!equipmentLineClear(g.getWorldPosition(a),m.getWorldPosition(b),p.pos.y,.055))return false;
   if(s&&equipmentBlocked(s.getWorldPosition(q),p.pos.y,.068))return false;
   for(const {wrist,axis} of [hands.contacts.L,hands.contacts.R]){
    a.copy(wrist);group.localToWorld(a);b.copy(wrist).addScaledVector(axis,-.18);group.localToWorld(b);
    if(!equipmentLineClear(a,b,p.pos.y,.045))return false;
   }
   return true;
  }
  let fit=false;
  // Raise the complete hands-and-weapon assembly, then fold it if a wall is close.
  for(let i=0;i<=8;i++){
   group.position.copy(original).addScaledVector(back,i*.028);group.position.y+=i*.045;
   group.quaternion.copy(rotation);group.rotateX(-i*.105);
   if(clear()){fit=true;break;}
  }
  group.visible=fit;
 }
`]);
patch('anime-pilot.js',
 ['          mount();\n          const hand=wp(handle),front=wp(support);',`          mount();
          let contactOK=true;
          if(o.phase==='playing'&&!o.preview&&typeof game!=='undefined'&&game&&typeof equipmentLineClear==='function'){
            const muzzle=gun.getObjectByName('FZ_muzzle'),baseY=wp(group).y,home=origin.clone(),orientation=q.clone();
            if(muzzle){
              contactOK=false;
              for(let i=0;i<=7;i++){
                origin.copy(home);origin.y+=i*.038;origin.add(local(0,0,-i*.019));
                q.copy(orientation).multiply(new Quaternion().setFromAxisAngle(axisX,-i*.13));
                mount();
                if(equipmentLineClear(wp(handle),wp(muzzle),baseY,.055)&&!equipmentBlocked(wp(support),baseY,.07)){contactOK=true;break;}
              }
            }
          }
          const hand=wp(handle),front=wp(support);`],
 ['          mount();\n        }\n        let shotTime','          mount();\n          return contactOK;\n        }\n        let shotTime'],
 ['          if(rifle)twoHands(o,gunMount.children[0]);','          let contactOK=true;if(rifle)contactOK=twoHands(o,gunMount.children[0])!==false;'],
 ['gunMount.visible = !o.swimming && !!(raised','gunMount.visible = contactOK && !o.swimming && !!(raised']);
patch('pilot-motion.js',
 ['if(seated||!isGround(o)||o.prone&&!stanceFrom)return;','if(seated||!isGround(o))return;'],
 ['for(const [i,sole] of [[9,.075],[10,.025],[19,.075],[20,.025]]){','for(const [i,sole] of (o.prone?[[0,.10],[2,.12],[9,.065],[19,.065],[12,.075],[13,.048],[22,.075],[23,.048]]:[[9,.075],[10,.025],[19,.075],[20,.025]])){'],
 ['if(Number.isFinite(gap))model.position.y-=clamp(gap,-.42,.42);','if(Number.isFinite(gap))model.position.y-=o.prone?clamp(gap,-.28,.035):clamp(gap,-.42,.42);']);
patch('battle-vehicles.js',['value-Math.abs(distance)*.02','value-Math.abs(distance)*.002']);
patch('battle-lobby.js',["#characterChoices button,#animePilotPerspective button","#characterChoices button"],
 [/     if\(b.parentElement===pilotPerspective\)\{[\s\S]*?\n     \}\n/,'']);
patch('audio.js',["if(next==='match'&&(!game||game.matchEnded||matchPreparing))","if(menu?.classList.contains('preparing')||next==='match'&&(!game||game.matchEnded||matchPreparing))"]);
