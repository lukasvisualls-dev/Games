// game.js — loop principal: cena, câmera, entrada (teclas configuráveis), ônibus,
// projéteis, inventário, HUD, minimapa e fim de jogo

const canvas = document.getElementById('game');
let friendBattle = null;

if (typeof THREE === 'undefined') {
  document.getElementById('overlay').classList.remove('hidden');
  document.getElementById('overlayTitle').textContent = '⚠️ Erro';
  document.getElementById('overlaySub').textContent =
    'Não foi possível carregar o Three.js. Verifique sua conexão com a internet e recarregue.';
  throw new Error('THREE não carregado');
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: FortzoneSettings.get('aa')==='on' });
const BattlePerformance=(()=>{
 const allowed=['auto','1','0.9','0.75','0.5'],read=k=>{try{return localStorage.getItem(k);}catch{return null;}},write=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
 const toggle=document.getElementById('battlePerformanceToggle'),quality=document.getElementById('battleResolution'),out=document.getElementById('battlePerformance');
 const value=read('br3d_render_scale');quality.value=allowed.includes(value)?value:'auto';toggle.checked=read('br3d_perf')!=='0';
 function ratio(v,dpr){return v==='auto'?Math.min(dpr,2):allowed.includes(v)?Number(v):Math.min(dpr,2);}
 function summary(values){const samples=values.filter(v=>Number.isFinite(v)&&v>0&&v<=1000);if(!samples.length)return null;const sorted=[...samples].sort((a,b)=>a-b),mean=samples.reduce((a,b)=>a+b,0)/samples.length,p95=sorted[Math.ceil(sorted.length*.95)-1];return {fps:Math.round(1000/mean),meanMs:Math.round(mean*10)/10,p95Ms:Math.round(p95*10)/10};}
 function apply(){frames.length=0;renderer.setPixelRatio(ratio(quality.value,window.devicePixelRatio));renderer.setSize(window.innerWidth,window.innerHeight);write('br3d_render_scale',quality.value);}
 quality.onchange=apply;toggle.onchange=()=>{write('br3d_perf',toggle.checked?'1':'0');if(!toggle.checked)out.hidden=true;};
 const frames=[];let lastReport=0;
 function sample(now,ms,active){if(!active||!toggle.checked||document.hidden){out.hidden=true;frames.length=0;lastReport=0;return;}if(ms>1000||ms<=0)return;frames.push(ms);if(frames.length>180)frames.shift();if(now-lastReport<500)return;lastReport=now;const s=summary(frames);if(!s)return;out.textContent=s.fps+' FPS · '+s.meanMs+' ms';out.hidden=false;}
 return {ratio,summary,apply,sample};
})();
renderer.setPixelRatio(BattlePerformance.ratio(document.getElementById('battleResolution').value,window.devicePixelRatio));
renderer.outputEncoding=THREE.sRGBEncoding;

const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 6500);
const UP = new THREE.Vector3(0, 1, 0);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- utilidades ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function forwardVec(yaw, pitch) {
  return new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch)
  );
}

function applySpread(dir, spread) {
  dir.x += (Math.random() - 0.5) * 2 * spread;
  dir.y += (Math.random() - 0.5) * 2 * spread;
  dir.z += (Math.random() - 0.5) * 2 * spread;
  dir.normalize();
}

// mira precisa: caminha pelo raio da câmera até bater em terreno, construção,
// prédio ou inimigo — o tiro sai do cano APONTANDO para esse ponto exato
function aimRaycast() {
  const f = forwardVec(game.camYaw, game.camPitch);
  const p=(sniperAiming()||standardAiming()||game.player.eyeShift)?game.player.pos.clone().add(new THREE.Vector3(0,game.player.eyeHeight??1.55,0)):camera.position.clone();
  if(game.player.eyeShift)p.addScaledVector(new THREE.Vector3(Math.cos(game.camYaw),0,-Math.sin(game.camYaw)),game.player.eyeShift);
  const step = f.clone().multiplyScalar(0.25);
  for (let i = 0; i < 1008; i++) {
    p.add(step);
    if (p.y <= (activeMapId==='serra'?arenaGroundBase(p.x,p.z):terrainHeight(p.x,p.z)) || BattleAssets.solidAt(p.x,p.z,p.y)) return p;
    for (const a of nearbyColliders(game.worldColliders,p.x,p.z)) {
      if (p.y <= a.top && (!(a.coastRock||a.mineRoof)||p.y<=a.surfaceY(p.x,p.z)) && (!Number.isFinite(a.bottom)||p.y>=a.bottom) && p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ) return p;
    }
    for (const e of livingEntities()) {
      if (e === game.player) continue;
      const dh = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      if (dh < e.radius + 0.3 && p.y >= e.pos.y && p.y <= e.pos.y + e.height) return p;
    }
  }
  return p;
}

// ---------- teclas configuráveis (menu.js carrega/salva) ----------
const binds = {
  moveForward:'KeyW',moveBack:'KeyS',moveLeft:'KeyA',moveRight:'KeyD',
  jump: 'Space',
  crouch: 'ControlLeft',prone:'KeyX',
  sprint: 'ShiftLeft',
  freeLook:'AltLeft',leanLeft:'KeyQ',
  map: 'KeyM',      // abrir o mapa grande
  pickup:'KeyF',interact:'KeyE',inventory:'Tab',slot1:'Digit1',slot2:'Digit2',heal:'Digit0',shield:'Digit9',camera:'KeyV',contract:'KeyJ',ping:'Mouse1',grenadeCycle:'KeyU',grenade:'KeyG',reload:'KeyR',
};

const defaultBinds=Object.freeze({...binds});
function bindMatches(action,code){const b=binds[action];return b===code||(b==='Digit0'&&code==='Numpad0')||(b==='Digit9'&&code==='Numpad9');}
// ---------- entrada ----------
const input = {
  keys: {},
  mouseDown: false,
  punchQueued:false,kickQueued:false,
  interactQueued: false,vehicleAction:null,driveKeys:null,boostOn:false,
  pickupQueued: false,
  slotQueued: -1,
  jumpQueued: false,
  cutGliderQueued: false,
};
let invOpen = false;
let bigMapOpen = false;
// Actual pointer lock, not a cosmetic cursor hide.
let mouseCapturePreparing=false;
function canCaptureGameMouse(){
  return !!(game?.player?.alive&&!game.victory&&!game.matchEnded&&!invOpen&&!bigMapOpen&&document.getElementById('menu').classList.contains('hidden'));
}
function syncGameMouse(){
  const active=canCaptureGameMouse(),locked=document.pointerLockElement===canvas;
  document.documentElement.classList.toggle('fortzone-mouse-locked',active&&locked);
  document.getElementById('lockHint').classList.toggle('hidden',!active||locked);
  if(locked&&!active&&!mouseCapturePreparing)document.exitPointerLock();
}
function captureGameMouse(){
  if(!canCaptureGameMouse()&&!mouseCapturePreparing){syncGameMouse();return;}
  canvas.tabIndex=0;canvas.focus({preventScroll:true});
  if(document.pointerLockElement===canvas){syncGameMouse();return;}
  try{const pending=canvas.requestPointerLock();pending?.catch(()=>syncGameMouse());}
  catch{syncGameMouse();}
  syncGameMouse();
}
function beginGameMouseCapture(){mouseCapturePreparing=true;captureGameMouse();}
function finishGameMouseCapture(){mouseCapturePreparing=false;captureGameMouse();}
document.getElementById('lockHint').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();captureGameMouse();});
document.addEventListener('pointerlockerror',syncGameMouse);

let scopeHeld=false,scopeItem=null,scopeZoom=4;
function sniperEligible(p=game?.player){return !!(p?.alive&&!(game.mapId==='costa'&&p.pos.y<-.87)&&p.phase==='playing'&&sightPower(p.weapon)>1&&!game.victory&&!invOpen&&(p.friendRemote||!bigMapOpen)&&!BattleVehicles.current(p));}
function sniperAiming(){const p=game?.player;return sniperEligible(p)&&(p.friendRemote?!!input.remoteScope:scopeHeld&&p.weapon===scopeItem);}
function standardAimEligible(p=game?.player){return !!(p?.alive&&!(game.mapId==='costa'&&p.pos.y<-.87)&&p.phase==='playing'&&p.weapon?.kind==='weapon'&&weaponClass(p.weapon)!=='melee'&&!sniperEligible(p)&&!game.victory&&!invOpen&&(p.friendRemote||!bigMapOpen)&&!BattleVehicles.current(p));}
function standardAiming(){const p=game?.player;return standardAimEligible(p)&&(p.friendRemote?!!input.remoteScope:scopeHeld&&p.weapon===scopeItem);}
function releaseSniper(){scopeHeld=false;scopeItem=null;scopeZoom=4;}
let lastWeaponWheel=-Infinity;
canvas.addEventListener('wheel',e=>{
  if(!e.deltaY||e.ctrlKey||!canCaptureGameMouse()||!document.getElementById('matchOptionsPanel').hidden)return;
  const p=game.player;
  if(p.phase!=='playing'||BattleVehicles.current(p))return;
  e.preventDefault();
  if(sniperAiming()){
    const values=opticSteps(p.weapon);
    scopeZoom=values[Math.max(0,Math.min(values.length-1,values.indexOf(scopeZoom)+(e.deltaY<0?1:-1)))];
    return;
  }
  if(input.slotQueued>=0||e.timeStamp-lastWeaponWheel<85)return;
  const kit=p.quickKit(),direction=e.deltaY>0?1:-1;
  const current=p.activeSlot<0?-1:kit.indexOf(p.activeSlot);
  let next=current<0?(direction>0?-1:0):current;
  for(let step=0;step<kit.length;step++){
    next=(next+direction+kit.length)%kit.length;
    if(p.slots[kit[next]]?.kind==='weapon')break;
  }
  if(!p.slots[kit[next]]||(next===current&&!BattleEvents.equipped(p)))return;
  releaseSniper();
  input.slotQueued=next;
  lastWeaponWheel=e.timeStamp;
},{passive:false});
function renderSniper(dt){if((!sniperEligible()&&!standardAimEligible())||game.player.weapon!==scopeItem)releaseSniper();const active=sniperAiming();
 if(active&&!opticSteps(game.player.weapon).includes(scopeZoom))scopeZoom=sightPower(game.player.weapon);
 const base=FortzoneSettings.get((BattleVehicles.current(game.player)?game.player.vehicleFirstPerson:game.player.firstPerson)?'fpp':'tpp'),fov=active?THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(base)/2)/scopeZoom)):standardAiming()?base*(weaponClass(game.player.weapon)==='pistola'?60:49)/75:base;if(camera.fov!==fov){camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*22));if(Math.abs(fov-camera.fov)<.05)camera.fov=fov;camera.updateProjectionMatrix();}document.getElementById('sniperScope').classList.toggle('hidden',!active);if(active)document.querySelector('.sniperCaption').textContent='MIRA TELESCÓPICA · '+scopeZoom+'×'+(opticSteps(game.player.weapon).length>1?' · RODA DO MOUSE':'');document.getElementById('hud').classList.toggle('sniperAiming',active);}

function heldBind(action){const code=binds[action];return !!(input.keys[code]||(code==='ShiftLeft'&&input.keys.ShiftRight)||(code==='ControlLeft'&&input.keys.ControlRight));}
function handleBindPress(code) {

  if (code === binds.jump) input.jumpQueued = true;
  if (code === binds.map) toggleBigMap();
}

function toggleBigMap(recapture=true) {
  if (!game||game.victory||!game.player.alive||invOpen) return;
  bigMapOpen = !bigMapOpen;
  el.bigMap.classList.toggle('hidden', !bigMapOpen);
  releaseSniper();input.keys={};input.kickQueued=false;input.vehicleAction=null;input.boostOn=false;input.punchQueued=false;input.mouseDown=false;input.pickupQueued=input.interactQueued=input.jumpQueued=input.cutGliderQueued=false;input.slotQueued=-1;
  if(bigMapOpen){document.exitPointerLock();document.getElementById('lockHint').classList.add('hidden');BattleTacticalMap.overview();}
  else if(recapture)captureGameMouse();
  syncGameMouse();

}

window.addEventListener('keydown', (e) => {
  if (window.captureBind) return; // menu está capturando uma tecla
  if(game&&(game.victory||!game.player.alive)&&bindMatches('inventory',e.code))return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (!game || matchPreparing) return;
  if(game.victory||!game.player.alive){if(e.code==='KeyP'&&!e.repeat&&!friendBattle){e.preventDefault();startMatch(replayBattleOptions());}return;}
  if(e.code==='Escape'&&!bigMapOpen&&!e.repeat){e.preventDefault();const panel=document.getElementById('matchOptionsPanel');if(!panel.hidden)panel.querySelector('[data-resume]').click();else openMatchOptions();return;}
  if(!document.getElementById('matchOptionsPanel').hidden)return;
  if((e.code==='KeyF'||bindMatches('pickup',e.code))&&consumeCancelKey(e))return;
  if(game.player.phase==='freefall'&&e.code==='KeyF'&&!game.player.gliderCut&&!bigMapOpen&&!invOpen){e.preventDefault();if(!e.repeat)input.jumpQueued=true;return;}
  if(game.player.phase==='glider'&&e.code==='KeyF'&&!bigMapOpen&&!invOpen){e.preventDefault();if(!e.repeat)input.cutGliderQueued=true;return;}
  if(['freeLook','leanLeft','interact'].some(act=>bindMatches(act,e.code)))e.preventDefault();
  if(bindMatches('freeLook',e.code)&&!invOpen){releaseSniper();input.mouseDown=false;BattleEvents.aim(false);}
  if(FleetControls.press(e,game.player))return;
  if(bindMatches('heal',e.code)||bindMatches('shield',e.code)){e.preventDefault();if(!e.repeat&&!bigMapOpen)useQuickHeal(bindMatches('heal',e.code)?'hp':'shield');return;}
  if(bindMatches('map',e.code)){e.preventDefault();if(!e.repeat)toggleBigMap();return;}
  if(bigMapOpen){if(e.code==='Escape'&&!e.repeat)toggleBigMap();return;}
  input.keys[e.code] = true;
  if(bindMatches('camera',e.code)){
    if(game.player.fppOnly){e.preventDefault();return;}
    e.preventDefault();
    if(!e.repeat&&!invOpen&&!sniperAiming()&&!standardAiming()&&game.player?.alive&&game.player.phase==='playing'){
      const p=game.player;
      if(BattleVehicles.current(p))p.vehicleFirstPerson=!p.vehicleFirstPerson;
      else p.firstPerson=!p.firstPerson;
      updateCamera();
    }
    return;
  }
  if(bindMatches('inventory',e.code)){e.preventDefault();if(!e.repeat)toggleInventory();return;}
  if(invOpen)return;
  if(BattleEvents.keys(e)){e.preventDefault();return;}
  if(e.code==='KeyN'&&!Object.values(binds).includes(e.code)&&!e.repeat&&game.player.phase==='playing'&&game.player.onGround&&!BattleVehicles.current(game.player)&&game.player.characterId.startsWith('soldier-')){e.preventDefault();if(game.player.playEmote()&&friendBattle?.role==='guest')friendBattle.sendEmote();return;}
  if (!e.repeat) handleBindPress(e.code);
  if (bindMatches('interact',e.code) && !e.repeat) input.interactQueued = true;
  if (bindMatches('pickup',e.code) && !e.repeat) input.pickupQueued = true;
  if(!e.repeat&&!invOpen&&!Object.values(binds).includes(e.code)&&['Digit3','Digit4'].includes(e.code))input.slotQueued=Number(e.code.slice(-1))-1;
  if (!e.repeat && bindMatches('slot1',e.code)) input.slotQueued = 0;
  if (!e.repeat && bindMatches('slot2',e.code)) input.slotQueued = 1;
  if (e.code === 'KeyP' && !e.repeat && !invOpen && !friendBattle){e.preventDefault();startMatch(replayBattleOptions());}
});
window.addEventListener('keyup', (e) => {
  if(game&&bindMatches('freeLook',e.code))e.preventDefault();
  input.keys[e.code] = false;
});
window.addEventListener('blur', () => {
  input.pickupQueued=input.interactQueued=input.cutGliderQueued=false;
  releaseSniper();input.keys={};input.kickQueued=false;input.punchQueued=false;
  input.mouseDown = false;
});

canvas.addEventListener('mousedown', (e) => {
  canvas.tabIndex = 0;
  canvas.focus();
  if (!game || invOpen || bigMapOpen || game.victory || !game.player.alive) return;
  if (document.pointerLockElement !== canvas) captureGameMouse();
  if(game.player.canKick()&&[0,2].includes(e.button)){
    e.preventDefault();input.mouseDown=false;input.keys['Mouse'+e.button]=true;
    if(input.keys.Mouse0&&input.keys.Mouse2)input.kickQueued=true;
    return;
  }
  if(game.player.lookingAway()&&[0,2].includes(e.button))return;
  if(BattleEvents.equipped(game.player)&&[0,2].includes(e.button)){e.preventDefault();input.mouseDown=false;if(e.button===2)BattleEvents.aim(true);else BattleEvents.request({kind:'grenade'});return;}
  if(e.button===2&&(sniperEligible()||standardAimEligible())){e.preventDefault();scopeHeld=true;scopeItem=game.player.weapon;scopeZoom=sightPower(scopeItem)||1;updateCamera();return;}
  if(e.button===2&&game.player.canGuard()){e.preventDefault();input.keys.Mouse2=true;return;}
  if (e.button === 0){input.mouseDown=true;if(game.player.canGuard()&&input.keys.Mouse2)input.punchQueued=true;}
  else {
    const code = 'Mouse' + e.button;
    if(BattleEvents.keys({code,repeat:false})){e.preventDefault();return;}
    input.keys[code] = true;
    handleBindPress(code);
  }
  if (e.button === 3 || e.button === 4) e.preventDefault();
});
window.addEventListener('mouseup', (e) => {
  if(e.button===2){releaseSniper();BattleEvents.aim(false);input.punchQueued=false;if(game?.player){game.player.fistGuard=false;game.player.punchT=0;}}
  if(e.button===0){input.mouseDown=false;input.keys.Mouse0=false;}
  else input.keys['Mouse' + e.button] = false;
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
// impede voltar/avançar página com os botões laterais do mouse
window.addEventListener('auxclick', (e) => e.preventDefault());

// mouse na MESMA direção da câmera (não invertido):
// mouse p/ direita gira a câmera p/ direita
document.addEventListener('mousemove', (e) => {
  if (!canCaptureGameMouse() || document.pointerLockElement !== canvas) return;
  const mode=sniperAiming()?('zoom'+(scopeZoom<3?2:scopeZoom<6?4:8)):standardAiming()?(game.player.weapon.attachments&1?'zoom2':'redDot'):'hip',sensitivity=clamp(Number(localStorage.getItem('br3d_sensitivity'))||100,25,200)/100*FortzoneSettings.get(mode)/100,horizontal=sensitivity*FortzoneSettings.get('horizontal')/100,vertical=sensitivity*FortzoneSettings.get('vertical')/100;
  if(game.player?.phase==='bus'){
    game.flightView.yaw=(game.flightView.yaw-e.movementX*.0026*horizontal)%(Math.PI*2);
    game.flightView.pitch=clamp(game.flightView.pitch-e.movementY*.0026*vertical,-1.0,1.0);
    return;
  }
  if(game.player.lookAround(-e.movementX*.0026*horizontal,-e.movementY*.0026*vertical))return;
  game.camYaw -= e.movementX * 0.0026 * horizontal;
  game.camPitch = clamp(game.camPitch - e.movementY * 0.0026 * vertical, -1.15, 1.3);
});
document.addEventListener('pointerlockchange', () => {
  if(document.pointerLockElement!==canvas){releaseSniper();BattleEvents.aim(false);input.mouseDown=false;input.keys={};input.kickQueued=false;input.vehicleAction=null;input.boostOn=false;input.punchQueued=false;}
  syncGameMouse();
});

// ---------- HUD (elementos do DOM) ----------
const el = {
  zoneStatus: document.getElementById('zoneStatus'),
  playersCount: document.getElementById('playersCount'),
  killfeed: document.getElementById('killfeed'),
  healthFill: document.getElementById('healthFill'),
  healthText: document.getElementById('healthText'),
  shieldFill: document.getElementById('shieldFill'),
  shieldText: document.getElementById('shieldText'),
  bigMap: document.getElementById('bigMap'),
  vignette: document.getElementById('vignette'),
  overlay: document.getElementById('overlay'),
  overlayTitle: document.getElementById('overlayTitle'),
  overlaySub: document.getElementById('overlaySub'),
  interactPrompt: document.getElementById('interactPrompt'),
  airPrompt: document.getElementById('airPrompt'),
  crosshair: document.getElementById('crosshair'),
  healBar: document.getElementById('healBar'),
  healArc: document.getElementById('healArc'),
  inventory: document.getElementById('inventory'),
  invSlots: document.getElementById('invSlots'),
  slots: [0, 1].map((i) => document.getElementById('slot' + i)),
};
const minimapCtx = document.getElementById('minimap').getContext('2d');


// ---------- estado do jogo ----------
let game = null;
const MAT_MAX = 300;

function addMaterial(mat, n) {
  game.materials[mat] = Math.min(MAT_MAX, game.materials[mat] + n);
}

function disposeScene(scene) {
  scene.traverse((obj) => {
    if (obj.geometry&&!obj.userData.sharedBattleGeometry) obj.geometry.dispose();
    if(obj.isSkinnedMesh)obj.skeleton.dispose();
    if (obj.material&&!obj.userData.sharedBattleMaterial) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {if(obj.userData.ownedLocationTexture)m.map?.dispose();m.dispose();}
    }
  });
}

function disposeBattleScene(g){g.world?.dispose?.();for(const pk of g.pickups||[])pk.remove(g.scene);disposeScene(g.scene);}

// ---------- ônibus de batalha ----------
function makeBus(scene,modelOnly=false) {
  const group=FleetArt.plane();
  scene.add(group);

  if(modelOnly)return group;
  // rota: atravessa o mapa em linha reta numa direção aleatória
  const ang = Math.random() * Math.PI * 2;
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
  const offset = (Math.random() - 0.5) * 160;
  const altitude=activeMapId==='classic'?110:300;
  const start = new THREE.Vector3(-dir.x * (HALF_WORLD + 50) - dir.z * offset, altitude, -dir.z * (HALF_WORLD + 50) + dir.x * offset);
  group.position.copy(start);
  group.rotation.y = Math.atan2(dir.x, dir.z);

  return { group, start, dir, speed: 40*WORLD_SIZE/800, t: 0, len: (HALF_WORLD + 50) * 2, done: false };
}

function updateBus(dt) {
  const bus = game.bus;
  if (bus.done) return;
  bus.t += dt;
  const dist = bus.speed * bus.t;
  bus.group.position.copy(bus.start).addScaledVector(bus.dir, dist);

  // bots pulam nos seus momentos
  for (const b of game.bots) {
    if (b.phase === 'bus' && dist >= b.dropT * bus.len) b.startAir(bus.group.position);
  }
  // fim da rota: quem não pulou é obrigado a pular
  if (dist >= bus.len) {
    if (game.player.phase === 'bus') game.player.startFreefall();
    for (const b of game.bots) if (b.phase === 'bus') b.startAir(bus.group.position);
    bus.done = true;
    game.scene.remove(bus.group);
  }
}

// ---------- início de partida ----------
let matchPreparing=false;
function normalizeCustomRules(value){if(!value||typeof value!=='object')return null;return {bots:[10,25,50,75].includes(Number(value.bots))?Number(value.bots):75,storm:value.storm!==false,building:value.building!==false};}
function replayBattleOptions(){return game?.customRules?{mapId:game.mapId,characterId:game.player.characterId,customRules:{...game.customRules}}:game?.training?{mapId:'costa',training:true}:{mapId:game?.mapId,characterId:game?.player?.characterId,ranked:!!game?.ranked};}
function* buildMatchSteps(options={}) {
  if(friendBattle||!battleBridgeCompatible())return;
  releaseSniper();camera.fov=75;camera.updateProjectionMatrix();
  if (game){window.dispatchEvent(new Event('jarvis-battle-coins-change'));disposeBattleScene(game);}
  const preferences=battlePreferences();selectBattleMap(options.mapId||preferences.mapId);
  el.overlay.classList.add('hidden');BattleResults.reset();

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x9fd6f2, activeMapId==='classic'?260:900, activeMapId==='classic'?780:4600);
  renderer.setClearColor(0x9fd6f2);

  scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x4a7d3a, activeMapId==='classic'?.85:.65));
  const sun = new THREE.DirectionalLight(0xffffff, activeMapId==='classic'?.9:.65);
  sun.position.set(100, 180, 80);
  scene.add(sun);

  game = {
    scene,ranked:options.ranked!==false,training:options.training===true,customRules:options.training?null:normalizeCustomRules(options.customRules),
    camYaw: 0,
    camPitch: -0.1,
    flightView: {yaw:0,pitch:0},
    zone: null,
    player: null,
    bots: [],
    bus: null,
    projectiles: [],
    particles: [],
    pickups: [],
    chests: [],
    killfeed: [],
    killfeedDirty: true,
    victory: false,
    matchEnded: false,
    playerPlacement: 0,
    worldColliders: [],
    harvestables: [],
    frameColliders: [],
    interactTarget: null,
    materials: { wood: 0, stone: 0, metal: 0 },
  };

  yield 'Preparando terreno e colisões';
  options.rivalStage?.(1);
  arenaHeightCache=null;
  const world = buildWorld(scene);
  yield 'Preparando veículos e recursos';
  game.mapId=activeMapId;game.world=world;
  
  game.worldColliders = world.colliders;
  game.harvestables = world.harvestables;
  options.rivalStage?.(2);
  game.zone = new Zone(scene);
  options.rivalStage?.(3);
  if(activeMapId==="costa")prepareWorldCollisionIndex(game.worldColliders);
  game.vehicles=BattleVehicles.spawnAll(game);game.locationLabels=scene.children.filter(o=>o.userData.ownedLocationTexture);prepareWorldCollisionIndex(game.worldColliders);
  options.rivalStage?.(4);
  game.nCoins=game.training||game.customRules?[]:BattleCoins.spawn(game);

  options.rivalStage?.(5);
  game.bus = makeBus(scene);
  game.player = new Player(scene, game.bus.group.position.x, game.bus.group.position.y - 3.2, game.bus.group.position.z,options.characterId||preferences.characterId);
  game.camYaw = game.bus.group.rotation.y + Math.PI; // orientação inicial do salto, independente da câmera do avião

  yield 'Preparando adversários';
  const botCount=game.training?8:game.customRules?.bots??BATTLE_BOTS;
  const landingSites=botLandingSites(world,botCount),outfitSeed=Math.floor(Math.random()*1200);
  for (let i = 0; i < botCount; i++) {
    if(i>0&&i%8===0)yield `Preparando adversários ${i}/${BATTLE_BOTS}`;
    game.bots.push(new Bot(scene, i, 0.10 + i/BATTLE_BOTS*.78 + Math.random()*.01,landingSites[i],outfitSeed));
  }
  game.botLOD=new THREE.InstancedMesh(buildDistantOperatorGeometry(),new THREE.MeshLambertMaterial({color:0xffffff}),BATTLE_BOTS);game.botLOD.frustumCulled=false;
  const empty=new THREE.Matrix4().makeScale(0,0,0);game.bots.forEach((b,i)=>{game.botLOD.setColorAt(i,new THREE.Color(b.colorHex));game.botLOD.setMatrixAt(i,empty);});game.botLOD.count=game.bots.length;scene.add(game.botLOD);

  yield 'Distribuindo itens';
  let count=0;
  for (const s of world.chestSpots){game.chests.push(new Chest(scene,s.x,s.z,s.y));if(++count%24===0)yield 'Distribuindo baús';}
  for (const s of world.lootSpots){spawnLoot(game,s.x,s.z,randomLootItem(0),s.y);if(++count%(activeMapId==='costa'?110:24)===0)yield 'Distribuindo itens';}

  if(activeMapId==='costa'){
    // Outfitting supplies use existing inventory IDs and the host's item codec.
    const kit=[...partIDs,'bandagem','medkit','escudo'];let kitIndex=0;
    for(const [i,h] of world.houses.entries()){
      if(!h.classic&&i%4)continue;
      const id=kit[kitIndex++%kit.length],item=partIDs.includes(id)?makeAttachment(id):makeHeal(id);
      spawnPickup(game,h.x+2.84,h.z+1.2,item,h.y+.03);
    }
  }
  // Add a balanced extra collectible at every third existing loot location.
  // Preserve original loot and its walkable floor height.
  if(!game.training){let grenadeIndex=0;for(let i=0;i<world.lootSpots.length;i+=activeMapId==='costa'?9:3){const s=world.lootSpots[i],base=Number.isFinite(s.y)?s.y:terrainHeight(s.x,s.z);let x=s.x,z=s.z,y=base;
    for(let k=0;k<8;k++){const a=(i+k)*Math.PI/4,xx=s.x+Math.cos(a)*1.8,zz=s.z+Math.sin(a)*1.8;if(Math.abs(xx)>=HALF_WORLD-1||Math.abs(zz)>=HALF_WORLD-1)continue;const yy=groundAt(xx,zz,base+.35);if(Math.abs(yy-base)>.45||BattleAssets.solidAt(xx,zz,yy+.7,.2)||nearbyColliders(game.worldColliders,xx,zz,.2).some(c=>!c.supportOnly&&xx>=c.minX-.2&&xx<=c.maxX+.2&&zz>=c.minZ-.2&&zz<=c.maxZ+.2&&yy+.7<c.top&&yy+.7>=(c.bottom??-Infinity)))continue;x=xx;z=zz;y=yy;break;}
    spawnPickup(game,x,z,makeGrenade(grenadeIndex++%4),y);if(++count%24===0)yield 'Distribuindo granadas';
  }}
  // Distribuir o catálogo inteiro, mesmo em mapas menores.
  const imported=WEAPON_TYPES.filter(w=>w.assetId);
  if(imported.length!==44)throw Error('Arsenal incompleto');
  const sites=[...world.lootSpots,...world.chestSpots].filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.z));
  if(sites.length<12)throw Error('Pontos insuficientes para distribuir armas');
  for(const [i,id] of partIDs.entries()){
    const s=sites[Math.floor((i+.5)*sites.length/partIDs.length)];
    spawnPickup(game,s.x,s.z,makeAttachment(id),s.y);
  }
  const copies=2;
  for(let i=0;i<imported.length*copies;i++){
    const site=sites[Math.floor(i*sites.length/(imported.length*copies))],base=Number.isFinite(site.y)?site.y:terrainHeight(site.x,site.z);
    let x=site.x,z=site.z,y=base;
    for(let k=0;k<8;k++){
      const angle=(i+k)*Math.PI/4,xx=x+Math.cos(angle)*1.2,zz=z+Math.sin(angle)*1.2;
      if(Math.abs(xx)>=HALF_WORLD-1||Math.abs(zz)>=HALF_WORLD-1)continue;
      const yy=groundAt(xx,zz,base+.35);
      if(Math.abs(yy-base)>.45||BattleAssets.solidAt(xx,zz,yy+.7,.2)||nearbyColliders(game.worldColliders,xx,zz,.2).some(c=>!c.supportOnly&&circleRectOverlapXZ(xx,zz,.2,c)&&yy+.7<c.top&&yy+.7>=(c.bottom??-Infinity)))continue;
      x=xx;z=zz;y=yy;break;
    }
    spawnLoot(game,x,z,makeWeapon(imported[i%imported.length].id,rollRarity()),y);
    if(++count%24===0)yield 'Distribuindo armas e munição';
  }
  options.rivalStage?.(6);
  BattleEvents.init(game);if(game.training)BattleEvents.training(game);
  if (invOpen) toggleInventory();
  bigMapOpen = false;
  el.bigMap.classList.add('hidden');BattleTacticalMap.reset();
}

// Synchronous entry retained for existing multiplayer and engine callers.
function startMatch(options={}){if(matchPreparing)return;for(const stage of buildMatchSteps(options)){} }
window.startMatch = startMatch;
window.startMatchResponsive=async(options,onStage=()=>{},signal)=>{
 if(matchPreparing)throw Error('Aguarde o carregamento anterior.');
 void AudioSys.unlock();
 matchPreparing=true;
 const step=async label=>{
  onStage(label);
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  signal?.throwIfAborted();
 };
 try{
  const id='costa';
  await step('Preparando '+BATTLE_MAPS[id].name);
  if(id==='costa')await FortzoneCoast.load();

  signal?.throwIfAborted();
  for(const stage of buildMatchSteps(options))await step(stage);
  if(game&&renderer.compileAsync){onStage('Preparando materiais');await renderer.compileAsync(game.scene,camera);}
  signal?.throwIfAborted();
 }catch(e){
  if(game&&!friendBattle){disposeBattleScene(game);game=null;}
  throw e;
 }finally{matchPreparing=false;}
};
window.quitToMenu = function () {
  closeMatchOptions();
  if(invOpen)toggleInventory(false);else BattleInventoryArt.clear();
  if (game) {
    window.dispatchEvent(new Event('jarvis-battle-coins-change'));
    disposeBattleScene(game);
    game = null;
  }
  for(const id of ['eventSpectateBar','eventCompass','eventInfo','eventDropStatus','eventPingStatus','eventWorldMarkers'])document.getElementById(id).hidden=true;
  document.getElementById('grenadeFlash').style.opacity='0';BattleEvents.aim(false);releaseSniper();camera.fov=75;camera.updateProjectionMatrix();document.getElementById('sniperScope').classList.add('hidden');document.getElementById('hud').classList.remove('sniperAiming');
  bigMapOpen=false;el.bigMap.classList.add('hidden');BattleTacticalMap.reset();
  document.exitPointerLock();
  el.overlay.classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
  mouseCapturePreparing=false;syncGameMouse();
  AudioSys.startLobbyMusic();
};

function livingEntities() {
  const arr = [];
  for(const p of friendBattle?.humans||[game.player])if(p.alive)arr.push(p);
  for (const b of game.bots) if (b.alive) arr.push(b);
  return arr;
}

function matColor(mat) {
  return mat === 'wood' ? 0x9a6632 : mat === 'stone' ? 0x9a9da3 : 0xb8c4d0;
}

function destroyHarvestable(h) {
  if(h.collider?.tree||h.collider?.rock)h.collider.removed=true;
  h.onDestroy?.();
  for (const m of h.meshes) game.scene.remove(m);
  if (h.collider) {
    const i = game.worldColliders.indexOf(h.collider);
    if (i >= 0) game.worldColliders.splice(i, 1);
  }
  prepareWorldCollisionIndex(game.worldColliders);
  const j = game.harvestables.indexOf(h);
  if (j >= 0) game.harvestables.splice(j, 1);
  const cx = h.aabb ? (h.aabb.minX + h.aabb.maxX) / 2 : h.x;
  const cz = h.aabb ? (h.aabb.minZ + h.aabb.maxZ) / 2 : h.z;
  spawnParticles(cx, h.cy || terrainHeight(cx, cz) + 1, cz, matColor(h.material), 16, 9);
  AudioSys.play('break',{x:cx,y:h.cy||terrainHeight(cx,cz)+1,z:cz});
}

// ---------- projéteis ----------
const projectileShape=new THREE.LatheGeometry([[0,-.025],[.006,-.025],[.006,.003],[.004,.015],[.001,.024],[0,.025]].map(p=>new THREE.Vector2(...p)),12).rotateX(Math.PI/2);
const projectileFinish=new THREE.MeshStandardMaterial({color:0xb47743,metalness:.72,roughness:.29});
const _projGeo = new THREE.SphereGeometry(0.12, 6, 6);
const _projMats = {};
function projMat(colorHex) {
  if (!_projMats[colorHex]) {
    _projMats[colorHex] = new THREE.MeshBasicMaterial({ color: colorHex });
  }
  return _projMats[colorHex];
}

// Efeitos visuais independentes da simulação de colisões do anfitrião.
function tracer(mesh,dir,speed=95){
 if(!dir||dir.lengthSq()<1e-7)return;
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir.clone().normalize());
 mesh.scale.set(.128,.128,Math.min(6.6,speed*.038));
}
function localImpact(kind,x,y,z){
 if(!game?.player||game.player.pos.distanceToSquared(new THREE.Vector3(x,y,z))>120*120)return;
 const colors={metal:0xffbf50,stone:0xb5b2aa,wood:0xc09463,ground:0x90704b,shield:0x4cd4ff,cloth:0xe3ddd0};
 if(!Object.hasOwn(colors,kind))return;
 if(game.particles.length<540)spawnParticles(x,y,z,colors[kind],kind==='metal'?8:4,kind==='metal'?7:3.8);
 AudioSys.play('hit-'+kind,{x,y,z});
}
function recordImpact(kind,x,y,z){
 localImpact(kind,x,y,z);
 if(friendBattle?.role!=='host')return;
 const a=game.shotImpacts??=[];
 a.push([game.impactSerial=(game.impactSerial||0)+1,kind,x,y,z,game.events?.time??0]);
 if(a.length>24)a.shift();
}
function muzzleEffect(x,y,z,dir,id,muted=false){
 if(!game?.player||!dir||id==='besta'||game.particles.length>490)return;
 const pos=new THREE.Vector3(x,y,z);
 if(pos.distanceToSquared(game.player.pos)>80*80)return;
 const side=new THREE.Vector3(-dir.z,0,dir.x).normalize();
 const flash=new THREE.Mesh(_projGeo,new THREE.MeshBasicMaterial({color:muted?0xff9548:0xffde93,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 flash.position.copy(pos);game.scene.add(flash);
 game.particles.push({mesh:flash,vel:dir.clone().multiplyScalar(2),maxLife:.055,life:.055,flash:muted?.19:.64});
 if(ARMORY.get(id)?.profile==='drum'||id==='flare')return;
 const mesh=new THREE.Mesh(_brassGeo,new THREE.MeshStandardMaterial({color:0xc99a45,metalness:.65,roughness:.36,transparent:true}));
 mesh.position.copy(pos).addScaledVector(dir,-.33).addScaledVector(side,.115);
 const vel=side.multiplyScalar(1.65);vel.y=2.35;game.scene.add(mesh);
 game.particles.push({mesh,vel,maxLife:.62,life:.62,case:true});
}
const _brassGeo=new THREE.CylinderGeometry(.011,.012,.051,9);


function spawnProjectile(owner, muzzle, dir, weapon) {
  const mesh = new THREE.Mesh(projectileShape,projectileFinish);
  mesh.position.copy(muzzle);
  tracer(mesh,dir,weapon.speed);mesh.scale.setScalar(1);
  game.scene.add(mesh);
  game.projectiles.push({
    mesh,
    vel: dir.clone().multiplyScalar(weapon.speed),
    damage: weapon.damage,
    owner,weaponId:weapon.typeId,origin:muzzle.clone(),
    life: weapon.life || 2,
  });
}

// dispara uma arma: escopeta solta vários balins, as outras 1 projétil.
// spreadMult < 1 deixa o tiro mais preciso (usado pelo jogador)
function fireWeapon(owner, muzzle, baseDir, weapon, spreadMult = 1) {
  if(weaponClass(weapon)==='melee')return;
  const muted=!!(weapon.attachments&8)||weapon.typeId==='vss';
  muzzleEffect(muzzle.x,muzzle.y,muzzle.z,baseDir,weapon.typeId,muted);
  AudioSys.shot(weapon.typeId,owner===(friendBattle?.role==='host'?friendBattle.humans[0]:game.player)?null:muzzle,muted);const audible=game.audioShots??=[];audible.push({id:game.audioShotSerial=(game.audioShotSerial||0)+1,type:weapon.typeId,dir:baseDir.toArray(),muted,time:game.events?.time??0,x:muzzle.x,y:muzzle.y,z:muzzle.z});if(audible.length>48)audible.shift();
  const sounds=game.botSounds??=[];sounds.push({owner,x:owner.pos.x,z:owner.pos.z,until:performance.now()+1500});if(sounds.length>48)sounds.shift();
  // A sinalizadora usa o clarão e o áudio de disparo. O evento sincroniza
  // a ascensão da luz sem criar outro projétil ou registrar dano.
  if(weapon.typeId==='flare')return;
  const pellets = weapon.pellets || 1;
  BattleResults.shot(owner,pellets);
  const mult = pellets > 1 ? Math.max(spreadMult, 0.8) : spreadMult;
  for (let i = 0; i < pellets; i++) {
    const dir = baseDir.clone();
    applySpread(dir, weapon.spread * mult*((weapon.attachments&opticMask) ? .82 : 1)*(weapon.attachments&16?.91:1)*((weapon.attachments&4) ? .85 : 1));
    spawnProjectile(owner, muzzle, dir, weapon);
  }
}

function updateProjectiles(dt) {
  if(game.training){
    game.rangeClock=(game.rangeClock||0)+dt;
    for(const [i,t] of (game.rangeTargets||[]).entries()){
      const q=t.mesh.position;
      q.z=t.center+2.6*Math.sin(game.rangeClock*(1+i*.32)+i);
      q.y=terrainHeight(q.x,q.z)+1.27;
      t.mesh.material.emissive.setHex(t.flash>game.rangeClock?0x995018:0);
    }
  }
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.life -= dt;
    let dead = p.life <= 0;

    const steps = Math.max(1, Math.ceil((p.vel.length() * dt) / .25));
    const stepV = p.vel.clone().multiplyScalar(dt / steps);

    for (let s = 0; s < steps && !dead; s++) {
      p.mesh.position.add(stepV);
      const px = p.mesh.position.x;
      const py = p.mesh.position.y;
      const pz = p.mesh.position.z;

      if (Math.abs(px) > HALF_WORLD || Math.abs(pz) > HALF_WORLD || py <= (activeMapId==='serra'?arenaGroundBase(px,pz):terrainHeight(px, pz)) || BattleAssets.solidAt(px,pz,py)) {
        recordImpact('ground',px,py,pz);
        dead = true;
        break;
      }

      if(game.training&&p.owner===game.player&&game.rangeTargets?.some(t=>{
        const q=t.mesh.position;
        const hit=Math.abs(px-q.x)<.15&&Math.abs(py-q.y)<.85&&Math.abs(pz-q.z)<.53;
        if(hit)t.flash=game.rangeClock+.13;return hit;
      })){
        recordImpact('metal',px,py,pz);addKillfeed('Alvo · '+Math.round(p.damage)+' de dano');dead=true;break;
      }

      for (const a of nearbyColliders(game.worldColliders,px,pz,.15)) {
        if (py <= a.top && (!(a.coastRock||a.mineRoof)||py<=a.surfaceY(px,pz)) && (!Number.isFinite(a.bottom)||py>=a.bottom) && circleRectOverlapXZ(px, pz, 0.15, a)) {
          if(Number.isInteger(a.vehicleId))BattleVehicles.hit(game.vehicles[a.vehicleId],p.damage,px,py,pz);
          else if(a.pump)AudioSys.fleet('metal',{x:px,y:py,z:pz});
          recordImpact(Number.isInteger(a.vehicleId)||a.pump?'metal':a.tree?'wood':'stone',px,py,pz);
          dead = true;
          break;
        }
      }
      if (dead) break;

      for (const e of livingEntities()) {
        if (e === p.owner) continue;
        const dh = Math.hypot(e.pos.x - px, e.pos.z - pz);
        if (dh < e.radius + 0.25 && py >= e.pos.y && py <= e.pos.y + e.height) {
          recordImpact(e.shield>0?'shield':'cloth',px,py,pz);
          if(p.damage>0)damageEntity(e, p.damage, p.owner,true,p.weaponId,py>=e.pos.y+e.height*.82,p.origin);
          dead = true;
          break;
        }
      }
    }

    if (dead) {
      game.scene.remove(p.mesh);
      game.projectiles.splice(i, 1);
    }
  }

}

// ---------- dano e eliminações ----------
function jarvisShowBattleStats() {
  let stats;
  try { stats = JSON.parse(localStorage.getItem('br3d_stats') || '{}'); } catch { stats = {}; }
  const rank=document.getElementById('eventRank');if(rank){const n=BattleEvents.rank();BattleEvents.rankBadge(n);rank.textContent='Patente local: '+BattleEvents.rankName(n)+' · '+n+' RP';}
  const history=document.getElementById('rankHistoryRows');if(history){history.replaceChildren();for(const h of (Array.isArray(stats.rankHistory)?stats.rankHistory:[]).slice(0,10)){const row=document.createElement('p');row.textContent='#'+h.placement+' · '+h.kills+' eliminações · '+h.rp+' RP · '+h.mode;history.append(row);}if(!history.children.length)history.textContent='Nenhuma partida classificada registrada.';}
  BattleProfile.refresh();
  document.getElementById('jarvisBattleStats').textContent = `${stats.matches || 0} partidas · ${stats.wins || 0} vitórias${stats.bestPlacement ? ' · melhor colocação: ' + stats.bestPlacement + 'º' : ''}`;
}
BattleProfile.init();jarvisShowBattleStats();
function jarvisRecordBattle(won) {
  if (!game || game.training || game.customRules || game.jarvisRecorded) return;
  game.jarvisRecorded = true;
  let stats;
  try { stats = JSON.parse(localStorage.getItem('br3d_stats') || '{}'); } catch { stats = {}; }
  const rpGain=Math.min(75,game.player.matchStats?.kills||0)*10+(won?100:game.playerPlacement<=10?40:5);
  BattleProfile.record(stats,won,game.player.matchStats,game.playerPlacement,game.ranked?rpGain:0);
  stats.rankPoints=Math.max(0,(Number(stats.rankPoints)||0)+(game.ranked?rpGain:0));
  const rankEntry={placement:won?1:game.playerPlacement,kills:game.player.matchStats?.kills||0,rp:stats.rankPoints,mode:friendBattle?'Rivais':'Solo'};if(game.ranked)stats.rankHistory=[rankEntry,...(Array.isArray(stats.rankHistory)?stats.rankHistory:[])].slice(0,10);
  stats.matches = (stats.matches || 0) + 1;
  stats.wins = (stats.wins || 0) + (won ? 1 : 0);
  stats.bestPlacement = Math.min(stats.bestPlacement || 99, won ? 1 : game.playerPlacement);
  localStorage.setItem('br3d_stats', JSON.stringify(stats));
  jarvisShowBattleStats();
}
function damageEntity(ent, dmg, source, fx = true, weaponId='other', head=false,origin=null) {
  if (!ent.alive||game.training&&ent===game.player) return;
  if(source===ent||game.matchEnded||friendBattle?.role==='guest')return;
  const before=Math.max(0,ent.hp)+Math.max(0,ent.shield||0);
  if(source!=='storm'&&source!=='drowning'&&ent.armorDamage)dmg=ent.armorDamage(dmg,head);
  // escudo azul absorve o dano primeiro (a tempestade ignora escudo)
  if (source !== 'storm' && source !== 'drowning' && (ent.shield || 0) > 0) {
    const absorbed = Math.min(ent.shield, dmg);
    ent.shield -= absorbed;
    dmg -= absorbed;
    if (fx) spawnParticles(ent.pos.x, ent.pos.y + 1.4, ent.pos.z, 0x3ac6ff, 4, 4);
  }
  ent.hp -= dmg;
  if(source&&source.pos&&ent instanceof Bot)ent.reactToHit(source);
  if(fx&&source===game.player)AudioSys.play(head?'hitHead':'hitFlesh');
  BattleResults.impact(ent,source,Math.max(0,before-Math.max(0,ent.hp)-Math.max(0,ent.shield||0)),weaponId,head,ent.hp<=0,origin);
  if (fx) {
    ent.flash = 0.12;
    spawnParticles(ent.pos.x, ent.pos.y + 1.2, ent.pos.z, 0xffffff, 4, 4);
    if (ent === game.player) AudioSys.play('hurt');
  }
  if (ent.hp <= 0) {
    ent.hp = 0;
    BattleResults.elimination(ent,source,weaponId,origin);if(source?.matchStats)BattleEvents.credit(source,'kill',1);
    spawnParticles(ent.pos.x, ent.pos.y + 1, ent.pos.z, ent.colorHex || 0x3fa7ff, 20, 8);
    ent.die();if(ent.matchStats)ent.matchStats.placement=1+livingEntities().length;
    addKillfeed(
      source === 'storm'
        ? `☠️ A tempestade eliminou ${ent.name}`
        : source==='drowning'?`🌊 ${ent.name} se afogou`: `⚔️ ${source.name} eliminou ${ent.name}`
    );
    const own=friendBattle?.role==='host'?friendBattle.humans[0]:game.player;
    if (ent === own) {
      game.playerPlacement = ent.matchStats?.placement||1+livingEntities().length;
      if(!friendBattle)jarvisRecordBattle(false);
      AudioSys.play('lose');
    }
  }
}

// ---------- partículas ----------
const _partGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

function spawnParticles(x, y, z, colorHex, n, power = 6) {
  const quality=FortzoneSettings.get('particles'),cap=quality==='low'?100:quality==='high'?400:280;n=Math.min(cap-game.particles.length,Math.ceil(n*(quality==='low'?.4:1)));if(n<=0)return;
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(
      _partGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true })
    );
    mesh.position.set(x, y, z);
    const life = 0.35 + Math.random() * 0.3;
    game.particles.push({
      mesh,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * power,
        Math.random() * power * 0.8,
        (Math.random() - 0.5) * power
      ),
      life,
      maxLife: life,
    });
    game.scene.add(mesh);
  }
}

function updateParticles(dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.vel.y -= 18 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.life -= dt;
    const frac = Math.max(0, p.life / p.maxLife);
    p.mesh.material.opacity = frac;
    if(p.case){p.mesh.rotateX(dt*21);p.mesh.rotateZ(dt*16);}
    else p.mesh.scale.setScalar(p.flash?p.flash*frac:.4+frac);
    if (p.life <= 0) {
      game.scene.remove(p.mesh);
      p.mesh.material.dispose();
      game.particles.splice(i, 1);
    }
  }
}

// ---------- killfeed ----------
function addKillfeed(text) {
  game.killfeed.push({ text, t: 6 });
  if (game.killfeed.length > 5) game.killfeed.shift();
  game.killfeedDirty = true;
}

function updateKillfeed(dt) {
  const before = game.killfeed.length;
  for (const k of game.killfeed) k.t -= dt;
  game.killfeed = game.killfeed.filter((k) => k.t > 0);
  if (game.killfeed.length !== before) game.killfeedDirty = true;
}

function renderKillfeed() {
  if (game.killfeedDirty) {
    game.killfeedDirty = false;
    el.killfeed.innerHTML = '';
    for (const k of game.killfeed) {
      const div = document.createElement('div');
      div.className = 'kf';
      div.textContent = k.text;
      el.killfeed.appendChild(div);
    }
  }
  const kids = el.killfeed.children;
  for (let i = 0; i < kids.length; i++) {
    kids[i].style.opacity = clamp(game.killfeed[i] ? game.killfeed[i].t : 0, 0, 1);
  }
}

// ---------- interação (E) e coleta (F) ----------
function shutterInSight(p,d){
  if(!d.garage)return true;
  const ray=forwardVec(game.camYaw+(p.lookYaw||0),game.camPitch+(p.lookPitch||0));
  if(ray.y<.35||Math.abs(ray.z)<.08)return false;
  const eye=p.friendRemote?p.pos.clone().add(new THREE.Vector3(0,p.eyeHeight??1.55,0)):camera.position;
  const t=(d.z-eye.z)/ray.z;
  const y=eye.y+ray.y*t-d.y;
  return t>0&&Math.abs(eye.x+t*ray.x-d.x)<d.garage*.76&&y>=d.shutterHeight*.79&&y<=d.shutterHeight+.37;
}
function updateInteraction() {
  const p = game.player;
  game.interactTarget = null;
  if (!p.alive || p.phase !== 'playing' || invOpen) {
    input.pickupQueued = input.interactQueued = false;
    return;
  }

  if(input.vehicleAction){
    const a=input.vehicleAction;input.vehicleAction=null;
    BattleVehicles.command(p,a);input.pickupQueued=input.interactQueued=false;return;
  }
  if(BattleVehicles.current(p)||(!input.pickupQueued&&BattleVehicles.nearby(p,true))){
    if(input.interactQueued&&BattleVehicles.interact(p))p.usedInteract=true;input.pickupQueued=input.interactQueued=false;return;
  }
  let bestD = 3;
  if(!input.pickupQueued&&game.world?.doors)for(const door of game.world.urban?.doorsAt(p.pos.x,p.pos.z)||game.world.doors){
    const distance=Math.hypot(Math.max(0,Math.abs(door.x-p.pos.x)-(door.garage||0)),door.z-p.pos.z);
    if(distance<Math.min(2.3,bestD)&&Math.abs(p.pos.y-door.y)<1.7&&shutterInSight(p,door)){bestD=distance;game.interactTarget={kind:'door',obj:door};}
  }
  for (const c of BattleEvents.interactionChests()) {
    if (c.opened || !BattleEvents.active(c) || input.pickupQueued || Math.abs(c.baseY-p.pos.y)>2.2) continue;
    const d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z);
    if (d < bestD) {
      bestD = d;
      game.interactTarget = { kind: 'chest', obj: c };
    }
  }
  for (const pk of game.pickups) {
    if(input.interactQueued&&!input.pickupQueued||Math.abs(pk.baseY-p.pos.y)>2.2)continue;
    const d = Math.hypot(pk.x - p.pos.x, pk.z - p.pos.z);
    if (d < bestD) {
      bestD = d;
      game.interactTarget = { kind: 'pickup', obj: pk };
    }
  }

  if (game.interactTarget && (game.interactTarget.kind==='pickup'?input.pickupQueued:input.interactQueued)) {
    const t = game.interactTarget;
    if(input.interactQueued)p.usedInteract=true;
    if(t.kind==='door'){
      const d=t.obj;
      if(d.garage&&d.open&&game.vehicles.some(v=>{const a=v.collider;return !v.destroyed&&a.minX<=d.x+d.garage&&a.maxX>=d.x-d.garage&&a.minZ<d.z+.25&&a.maxZ>d.z-.25;})){input.interactQueued=false;return;}
      if(!d.open||![p,...(friendBattle?.humans||[]),...game.bots].some(a=>a.alive&&Math.abs(a.pos.x-d.x)<(d.garage?d.garage+.5:1.08)&&Math.abs(a.pos.z-d.z)<.58&&Math.abs(a.pos.y-d.y)<2))d.set(!d.open);
    }else if (t.kind === 'chest') {
      if(!BattleEvents.chest(p,t.obj)){input.pickupQueued=input.interactQueued=false;return;}
      spawnParticles(t.obj.x, t.obj.baseY + 1, t.obj.z, 0xffd94a, 12, 5);
      AudioSys.play('chest',{x:t.obj.x,y:t.obj.baseY,z:t.obj.z});
    } else if(p.pickupItem(t.obj.item)!==false) {
      p.pickupT=.52;
      t.obj.remove(game.scene);
      game.pickups.splice(game.pickups.indexOf(t.obj), 1);
      AudioSys.play('pickup');
    }
    game.interactTarget = null;
  }
  input.pickupQueued = input.interactQueued = false;
}

// ---------- inventário (TAB) ----------
function toggleInventory(recapture=true) {
  if (!game) return;
  hideTip();invOpen = !invOpen;if(!invOpen)closeMatchOptions();if(invOpen)bagFilter.value='';invPointer=null;clearInventoryDrag();document.getElementById('invItemMenu').hidden=true;
  el.inventory.classList.toggle('hidden', !invOpen);
  if (invOpen) {
    releaseSniper();input.mouseDown = false;input.keys={};input.kickQueued=false;input.vehicleAction=null;input.boostOn=false;input.punchQueued=false;
    document.exitPointerLock();
    renderInventory();
  } else {
    BattleInventoryArt.clear();if(recapture)captureGameMouse();
  }
  syncGameMouse();
}

let _dragFrom=-1,_dragItem=null,_dragPlayer=null,_dragEquipment=null,_invSignature='';
function clearInventoryDrag(){_dragFrom=-1;_dragItem=null;_dragPlayer=null;_dragEquipment=null;el.inventory.classList.remove('dragging-item');}
function proximityDrop(e){const panel=document.getElementById('invNearPanel');return !!panel&&(panel.contains(e.target)||(()=>{const r=panel.getBoundingClientRect(),i=el.inventory.getBoundingClientRect();return e.clientX>=i.left&&e.clientX<=r.right&&e.clientY>=i.top&&e.clientY<=i.bottom;})());}
function outsideInventory(e){const b=el.inventory.getBoundingClientRect();return e.clientX>=0&&e.clientY>=0&&e.clientX<innerWidth&&e.clientY<innerHeight&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom);}
document.addEventListener('dragover',e=>{if(invOpen&&(_dragFrom>=0||_dragEquipment)){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';}});
document.addEventListener('drop',e=>{
 if(!invOpen||(_dragFrom<0&&!_dragEquipment))return;
 e.preventDefault();const from=_dragFrom,gear=_dragEquipment,p=game?.player;
 const valid=p&&p===_dragPlayer&&(outsideInventory(e)||proximityDrop(e))&&(gear?p.equipmentLevel(gear.equipment)===gear.level:p.slots[from]===_dragItem);
 clearInventoryDrag();if(valid)applyInventoryAction(gear?{kind:'dropEquipment',...gear}:{kind:'drop',from});
});
function inventorySignature(p){return JSON.stringify([p.backpackLevel,p.activeSlot,p.armor,p.events?.grenade,p.events?.counts,p.slots.map(i=>i?[i.kind,i.name,i.usesLeft,i.durability,i.attachments]:null)]);}
function itemNotice(text){
 const msg=document.getElementById('partNotice');msg.textContent=text;msg.hidden=false;
 clearTimeout(msg.timer);msg.timer=setTimeout(()=>msg.hidden=true,2300);
}
function partProblem(p,it,to){
 const w=p.weapon,bit=attachmentBit(it.id);
 if(!w||to!==p.activeSlot)return 'Segure a arma que vai receber o acessório.';
 if(w.attachments&bit)return 'Esse acessório já está instalado.';
 if(!validParts(w,(bit&opticMask?w.attachments&~opticMask:w.attachments)|bit))return it.name+' incompatível com '+w.name+'.';
}
function applyInventoryAction(action){
 const p=game.player,part=p.slots[action.from];
 if(action.kind==='attach'){
  if(part?.kind!=='attachment')return;
  const reason=partProblem(p,part,action.to);if(reason)return itemNotice(reason);
 }
 if(action.kind==='useHeal'&&part?.kind==='heal'){
  if(p.healing)return itemNotice('Já está usando um item.');
  if(p[part.stat]>=part.cap)return itemNotice('Limite de '+(part.stat==='hp'?'vida':'escudo')+' atingido.');
 }
 if(friendBattle?.role==='guest'){friendBattle.sendInventory(action);return;}
 if(game.player.inventoryAction(action)){if(invOpen&&action.kind==='useHeal')itemNotice('Usando '+part.name+' · '+part.castTime+' s');renderInventory();}
}
function useQuickHeal(stat){const p=game?.player;if(!p?.alive||p.phase!=='playing')return;const i=p.slots.findIndex(w=>w?.kind==='heal'&&w.stat===stat&&w.usesLeft>0&&(stat==='hp'?p.hp:p.shield)<w.cap);if(i>=0)applyInventoryAction({kind:'useHeal',from:i});}
function attachmentArt(bit){
 if(bit>4){
  const label=({8:'SUP',16:'COR',32:'RD',64:'HOLO',128:'2×',256:'3×',512:'6×',1024:'8×',2048:'15×'})[bit]||'';
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="9" width="42" height="30" rx="6" fill="none" stroke="currentColor"/><text x="24" y="28" text-anchor="middle" font-size="13" font-weight="bold" fill="currentColor">'+label+'</text></svg>';
 }
 return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+({1:'<path d="M5 17h10l4 5h10l5-7h8v20h-8l-5-7H19l-4 5H5z"/><ellipse cx="6" cy="25" rx="3" ry="8"/><path d="M20 28v9h12v-9M19 17v-4h9v7"/>',2:'<path d="M13 6h20v6H13zM15 12h16c-2 13 1 21 9 28l-13 5C17 35 13 25 15 12z"/><path d="M20 14c-1 12 3 21 10 28M25 14c-1 11 3 19 10 26"/>',4:'<path d="M9 7h30v9H9zM17 16h14v24q0 5-7 5t-7-5z"/><path d="M18 22h12M18 28h12M18 34h12M18 40h12"/>'}[bit])+'</svg>';}
function itemArt(it,silhouette=false){
 if(!it)return '—';
 if(!silhouette&&invOpen&&['attachment','weapon','ammo','grenade','heal','helmet','vest','backpack'].includes(it.kind))return BattleInventoryArt.renderItem(it);
 if(it.kind==='ammo')return '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M6 17h52v26H6z" stroke="#dfbc72" fill="'+it.color+'"/><path d="M15 6v21m11-21v21M37 6v21M48 6v21" stroke="#f8d795" stroke-width="7"/><path d="M5 24h54v6H5z" fill="#765633"/></svg>';
 if(it.kind==='attachment')return attachmentArt(attachmentBit(it.id));
 const id=weaponClass(it)||it.id||it.kind,c=it.color||'#a0b5c1';
 const guns={melee:it.typeId==='pan'?'M58 22H115V26H58A20 20 0 1 1 58 22':'M19 22H68V13H74V18H141Q123 34 74 31V37H68V29H19Z',bow:'M20 19H87L68 4H76L103 18H141V25H103L76 42H68L87 25H20Z',fuzil:'M5 18H25V10H82V14H125V19H83V26H66L60 38H49L54 26H28L15 34H5Z',sniper:'M4 18H26V10H75V15H150V20H77V27H63L58 38H46L50 27H27L13 34H4Z M34 2H70V8H34Z',smg:'M9 17H30V10H80V15H108V22H68L62 38H49L54 25H30L17 33H9Z',pistola:'M35 7H112V20H84L70 42H52L58 21H35Z',revolver:'M25 12H48V7H78V12H113V19H76L65 39H47L51 21H25Z',escopeta:'M5 15H29V10H77V13H146V19H78V25H31L15 34H5Z',lmg:'M4 15H28V8H84V13H137V19H85V26H65L59 39H47L51 26H29L15 34H4Z M31 27H43V40H31Z'};
 let art='';
 if(guns[id])art='<path d="'+guns[id]+'" fill="#9baeb9" stroke="#293944" stroke-width="1.5"/><path d="M39 16H70" stroke="'+c+'" stroke-width="4"/>';
 else if(id==='bandagem')art='<g transform="rotate(-12 80 24)"><rect x="35" y="9" width="90" height="30" rx="9" fill="#c9aa8b" stroke="#f1dbc0"/><rect x="65" y="10" width="30" height="28" rx="4" fill="#ead6be"/><path d="M43 17H58M43 30H58M102 17H117M102 30H117" stroke="#94765f" stroke-dasharray="3 3"/></g>';
 else if(id==='medkit')art='<rect x="66" y="2" width="28" height="12" rx="4" fill="none" stroke="#c8d9df" stroke-width="4"/><rect x="40" y="10" width="80" height="35" rx="6" fill="#bb454d" stroke="#e5e8e8"/><path d="M75 16H85V23H94V32H85V40H75V32H66V23H75Z" fill="white"/>';
 else if(id==='mini'||id==='escudo')art='<path d="M70 9H90V18L'+(id==='mini'?98:108)+' 27V43Q80 49 '+(id==='mini'?62:52)+' 43V27L70 18Z" fill="#258bb8" stroke="#a0ebff" stroke-width="2"/><rect x="67" y="3" width="26" height="9" rx="3" fill="#a7c0ce"/><path d="M72 23V34" stroke="#b1f5ff" stroke-width="4"/>';
 else if(id==='helmet')art='<path d="M48 31V20Q48 3 80 3Q112 3 112 20V31L101 37 96 45H86L83 33H67L63 45H54L53 36Z" fill="'+c+'" stroke="#b7c9d2"/>';
 else if(id==='vest')art='<path d="M48 7L64 3 73 13H87L96 3 112 7V40L101 46H59L48 40Z" fill="'+c+'" stroke="#b7c9d2"/><path d="M65 22H95M65 30H95M65 38H95" stroke="#344652" stroke-width="5"/>';
 else art='<rect x="57" y="7" width="46" height="38" rx="7" fill="#687b63" stroke="#a7baa3"/><rect x="65" y="27" width="30" height="12" rx="3" fill="#354a39"/>';
 return '<svg viewBox="0 0 160 48" aria-hidden="true">'+art+'</svg>';
}
const itemTip=document.createElement('aside');
itemTip.id='itemTip';itemTip.hidden=true;itemTip.setAttribute('role','tooltip');document.body.append(itemTip);
function hideTip(){itemTip.hidden=true;}
function describeItem(node,it,floor=false){
 node.removeAttribute('title');
 const show=e=>{
  if(!invOpen||!it)return;
  const p=game.player,w=p.weapon;
  const lines=[];
  if(it.kind==='heal'){
   const stat=it.stat==='hp'?'vida':'escudo';
   lines.push('Recupera até '+it.heal+' de '+stat+' em '+String(it.castTime).replace('.',',')+' s. Limite de '+it.cap+'.',it.usesLeft+' uso(s) disponível(is).');
   if(!floor)lines.push('Botão direito para usar agora.');
  }else if(it.kind==='ammo'){
   lines.push('Calibre '+supplyTypes.get(it.id).label,'Compatível com '+[...ARMORY.values()].filter(t=>compatibleAmmo(t.id,it.id)).map(t=>t.name).join(', ')+'.');
  }else if(it.kind==='weapon'){
   lines.push('Raridade · '+it.rarity.name);
   if(supplyTypes.has(it.typeId))lines.push(supplyTypes.get(it.typeId).label+' · '+it.ammo+' / '+magazineSize(it));
   if(floor)lines.push('Arraste para um espaço de arma. A arma substituída fica no chão.');
  }else if(it.kind==='attachment'){
   const reason=partProblem(p,it,p.activeSlot);
   lines.push(reason||'Botão direito para '+(opticIDs.includes(it.id)&&opticID(w.attachments)?'trocar a mira de ':'instalar em ')+w.name+'.');
  }else if(it.level)lines.push('Nível '+it.level);
  if(floor)lines.push('Clique para coletar.');
  itemTip.replaceChildren();
  const title=document.createElement('strong');title.textContent=it.name;itemTip.append(title);
  itemTip.insertAdjacentHTML('beforeend',itemArt(it));
  for(const line of lines){const t=document.createElement('div');t.textContent=line;itemTip.append(t);}
  itemTip.hidden=false;place(e);
 };
 function place(e){
  const width=itemTip.offsetWidth,height=itemTip.offsetHeight;
  itemTip.style.left=Math.max(6,e.clientX+width+22>innerWidth?e.clientX-width-16:e.clientX+16)+'px';
  itemTip.style.top=Math.max(6,Math.min(innerHeight-height-8,e.clientY-32))+'px';
 }
 node.addEventListener('pointerenter',show);node.addEventListener('pointermove',place);
 for(const ev of ['pointerleave','pointerdown','dragstart','contextmenu'])node.addEventListener(ev,hideTip);
}
function showItemMenu(e,i,it){
 const p=game.player;if(!invOpen||it!==p.slots[i])return;
 if(it.kind==='heal')return applyInventoryAction({kind:'useHeal',from:i});
 if(it.kind==='attachment')return applyInventoryAction({kind:'attach',from:i,to:p.activeSlot});
 if(['helmet','vest'].includes(it.kind))return applyInventoryAction({kind:'equipArmor',from:i});
 const m=document.getElementById('invItemMenu');m.replaceChildren();
 const add=(label,action)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{m.hidden=true;if(p.slots[i]===it)applyInventoryAction(action);};m.append(b);};
 if(it.kind==='weapon'&&i>=2)for(let j=0;j<2;j++)add('Equipar no '+(j+1),{kind:'swap',from:i,to:j});
 add('Descartar',{kind:'drop',from:i});m.hidden=false;m.style.left=Math.max(0,Math.min(e.clientX,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(0,Math.min(e.clientY,innerHeight-m.offsetHeight-8))+'px';
}
let invPointer=null;
function syncInventoryHover(){if(!invOpen||!invPointer)return;const cell=document.elementFromPoint(invPointer.x,invPointer.y)?.closest('#invSlots .invCell,#bagInfo,.armorTarget');for(const prev of el.inventory.querySelectorAll('.item-hover'))if(prev!==cell)prev.classList.remove('item-hover');if(cell)cell.classList.add('item-hover');}
function trackInventoryPointer(e){if(!invOpen)return;invPointer={x:e.clientX,y:e.clientY};syncInventoryHover();}
document.addEventListener('pointermove',trackInventoryPointer,true);document.addEventListener('mousemove',trackInventoryPointer,true);
document.addEventListener('mouseleave',()=>{invPointer=null;for(const prev of el.inventory.querySelectorAll('.item-hover'))prev.classList.remove('item-hover');});
document.addEventListener('pointerdown',e=>{const m=document.getElementById('invItemMenu');if(!m.contains(e.target))m.hidden=true;});
function createWeaponAmmo(){
const ammo=document.createElement('div');ammo.className='slotAmmo';
        ammo.innerHTML='<div class="slotAmmoCount"><svg viewBox="0 0 16 20" aria-hidden="true"><path d="M5 8V4L8 1L11 4V8L13 9V17H3V9Z" fill="currentColor"/><path d="M3 19H13" stroke="currentColor" stroke-width="2"/></svg><strong data-ammo-count></strong></div><div class="slotReload"><kbd></kbd><span data-reload-label>recarregar</span></div><span class="slotReloadProgress" aria-hidden="true"></span>';
        ammo.querySelector('kbd').textContent=keyName(binds.reload);return ammo;
}
function syncWeaponAmmo(ammo,w){
    ammo.hidden=weaponClass(w)==='melee';if(ammo.hidden)return;
    const capacity=magazineSize(w),count=Number.isFinite(w.ammo)?w.ammo:capacity,reloading=w.reload>0;
    const countLabel=count+'/'+capacity,countNode=ammo.querySelector('[data-ammo-count]'),status=ammo.querySelector('[data-reload-label]');
    if(countNode.textContent!==countLabel)countNode.textContent=countLabel;
    const reserve=reserveAmmo(game.player,w);
    const message=reloading?'recarregando…':reserve?'reserva '+reserve:'sem reserva';
    ammo.title=w.name+' · '+reserve+' na reserva';if(status.textContent!==message)status.textContent=message;
    ammo.classList.toggle('isReloading',reloading);ammo.classList.toggle('lowAmmo',count<=Math.ceil(capacity*.2));
    ammo.style.setProperty('--reload-progress',reloading?Math.round(clamp(1-w.reload/1.3,0,1)*100)+'%':'0%');
    const hint=ammo.querySelector('kbd'),binding=keyName(binds.reload);if(hint.textContent!==binding)hint.textContent=binding;
}
function equipmentInventoryControls(target,p,kind){
 target.querySelector('.equipmentActions')?.remove();
 const level=p.equipmentLevel(kind);target.draggable=level>0;target.dataset.equipment=kind;target.dataset.equipped=String(level>0);
 target.ondragstart=e=>{
   if(!invOpen||!level||e.target.closest('button')){e.preventDefault();return;}
   clearInventoryDrag();_dragEquipment={equipment:kind,level};_dragPlayer=p;el.inventory.classList.add('dragging-item');document.getElementById('invItemMenu').hidden=true;
   if(e.dataTransfer){e.dataTransfer.setData('text/plain','equipment:'+kind);e.dataTransfer.effectAllowed='move';}
 };
 target.ondragend=clearInventoryDrag;
 if(!level)return;
 const actions=document.createElement('div');actions.className='invHoverActions equipmentActions';
 const button=document.createElement('button');button.type='button';button.textContent=({helmet:'Retirar capacete',vest:'Retirar colete',backpack:'Retirar mochila'})[kind];button.dataset.action='drop';button.draggable=false;
 button.title='Soltar equipamento no chão';
 button.onpointerdown=e=>e.stopPropagation();button.ondragstart=e=>e.preventDefault();button.onclick=e=>{e.stopPropagation();if(invOpen&&game?.player===p&&p.equipmentLevel(kind)===level)applyInventoryAction({kind:'dropEquipment',equipment:kind,level});button.blur();};
 actions.append(button);target.append(actions);
}
const BattleInventoryArt=(()=>{
 const cache=new Map(),cv=document.getElementById('invCharacter');let renderer3d=null,avatar=null,avatarKey='',orbit=-.28,drag=null;
 const lights=scene=>{scene.add(new THREE.HemisphereLight(0xe4f6ff,0x55634c,1.3));const l=new THREE.DirectionalLight(0xffffff,1);l.position.set(3,5,4);scene.add(l);};
 function getRenderer(){if(!renderer3d){renderer3d=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer3d.outputEncoding=THREE.sRGBEncoding;renderer3d.setClearColor(0,0);}return renderer3d;}
 function thumbnail(kind,level,skin='original'){
  const key=kind+':'+level+':'+skin;if(cache.has(key))return cache.get(key);
  const scene=new THREE.Scene();lights(scene);
  const mesh=kind==='backpack'?buildBackpackMesh(level||1,skin):buildArmorMesh(makeArmor(kind,level||1),skin);scene.add(mesh);mesh.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(mesh),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),span=Math.max(size.x,size.y,size.z)*1.38;
  const cam=new THREE.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,20);cam.position.copy(center).add(new THREE.Vector3(1,.55,kind==='backpack'?-1.65:1.65).multiplyScalar(Math.max(1,span)));cam.lookAt(center);
  const r=getRenderer();r.setSize(112,112,false);r.render(scene,cam);const url=r.domElement.toDataURL('image/png');cache.set(key,url);disposeScene(mesh);return url;
 }
 function icon(target,kind,level,prefs={}){
  let img=target.querySelector('.gearModel');if(!img){img=document.createElement('img');img.className='gearModel';img.alt='';target.prepend(img);}
  const skin=fortzoneGearSkin(prefs,kind,level),key=kind+':'+level+':'+skin;if(img.dataset.modelKey!==key){img.src=thumbnail(kind,level,skin);img.dataset.modelKey=key;img.dataset.empty=String(!level);}
 }
 function clear(){if(avatar){disposeScene(avatar.group);avatar=null;avatarKey='';}const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);}
 function draw(){
  if(!invOpen||!avatar)return;const rect=cv.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
  const d=Math.min(1.4,devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*d)),h=Math.max(1,Math.round(rect.height*d));cv.width=w;cv.height=h;
  const r=getRenderer(),cam=new THREE.PerspectiveCamera(35,w/h,.1,30);cam.position.set(0,1.48,Math.max(3.5,1.05/(w/h)));cam.lookAt(0,1.08,0);
  avatar.group.rotation.y=orbit;avatar.group.updateMatrixWorld(true);r.setSize(w,h,false);r.render(avatar.scene,cam);cv.getContext('2d').drawImage(r.domElement,0,0);
 }
 function sync(p){
  if(!invOpen)return;
  const levels=['helmet','vest','backpack'].map(k=>p.equipmentLevel(k)),key=JSON.stringify([p.characterId,...levels,battleCosmetics(p.cosmetics)]);
  if(key===avatarKey)return;clear();
  const c=buildImportedCharacter(p.characterId);if(!c)return;c.setCosmetics?.(p.cosmetics);
  const scene=new THREE.Scene();lights(scene);scene.add(c.group);c.animate({dt:0,weapon:false});
  for(const [i,kind]of ['helmet','vest','backpack'].entries())attachCharacterEquipment(c,kind,levels[i],p.cosmetics);
  avatar={group:c.group,scene,id:p.characterId,char:c};avatarKey=key;cv.dataset.character=p.characterId;cv.dataset.bakedArmor=String(!!c.bakedArmor);document.getElementById('invAvatarName').textContent=BATTLE_CHARACTERS[p.characterId]?.name||p.characterId;draw();
 }
 cv.addEventListener('pointerdown',e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(drag!==null){orbit+=(e.clientX-drag)*.014;drag=e.clientX;draw();}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>drag=null);
 document.getElementById('invRotate').onclick=()=>{orbit+=Math.PI;draw();};
 new ResizeObserver(()=>{if(invOpen)draw();}).observe(cv);
 function renderItem(it){
  const key=JSON.stringify([it.kind,it.typeId,it.id,it.attachments,it.level,it.rarity?.idx,game.player.cosmetics?.weaponSkin,game.player.cosmetics?.weaponPaint]);
  if(!cache.has(key)){
   const scene=new THREE.Scene();lights(scene);
   const prefs=game.player.cosmetics||{};
   const prop=it.kind==='weapon'?buildGunMesh(it,prefs.weaponSkin,true,prefs.weaponPaint):buildItemMesh(it);
   scene.add(prop);prop.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(prop),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const side=it.kind==='weapon'&&it.typeId!=='pan'||it.kind==='attachment'&&size.z>size.x;
   const span=Math.max(.06,size.y*1.26,(side?size.z:size.x)*.58,(side?size.x:size.z)*.62);
   const cam=new THREE.OrthographicCamera(-span,span,span/2,-span/2,.001,30);
   cam.position.copy(center).add(side?new THREE.Vector3(3,.48,.37):new THREE.Vector3(.84,.94,3));cam.lookAt(center);
   const r=getRenderer();r.setSize(448,224,false);r.render(scene,cam);
   cache.set(key,r.domElement.toDataURL());disposeScene(prop);
  }
  return '<img class="lootModel" alt="" src="'+cache.get(key)+'">';
 }
 return {renderItem,icon,sync,clear,thumbnail,get id(){return avatar?.id},get equipment(){return avatar?['helmetMount','vestMount','packMount'].map(k=>avatar.char[k]?.children[0]?.userData.equipmentLevel||0):[]},get rotation(){return orbit}};
})();
function nearbyInventoryItems(p){
 if(!p.alive||p.phase!=='playing'||BattleVehicles.current(p))return [];
 return game.pickups.filter(pk=>Math.abs(pk.baseY-p.pos.y)<=2.2&&Math.hypot(pk.x-p.pos.x,pk.z-p.pos.z)<3).sort((a,b)=>Math.hypot(a.x-p.pos.x,a.z-p.pos.z)-Math.hypot(b.x-p.pos.x,b.z-p.pos.z));
}
function collectNearbyInventory(p,x,z,y,name,to=null){
 if(![x,z,y].every(Number.isFinite)||typeof name!=='string')return false;
 const pk=nearbyInventoryItems(p).find(k=>k.x===x&&k.z===z&&k.baseY===y&&k.item.name===name);
 if(!pk||p.pickupItem(pk.item,to)===false)return false;
 p.pickupT=.52;
 pk.remove(game.scene);game.pickups.splice(game.pickups.indexOf(pk),1);AudioSys.play('pickup');return true;
}
let nearbyDrag=null,nearbySignature='',attachmentDrag=null;
// An accessory dragged to the floor or Proximidades is detached directly to loot.
document.addEventListener('dragover',e=>{if(invOpen&&attachmentDrag)e.preventDefault();});
document.addEventListener('drop',e=>{if(!invOpen||!attachmentDrag)return;const d=attachmentDrag;attachmentDrag=null;if(game?.player===d.p&&d.p.slots[d.from]===d.it&&(outsideInventory(e)||proximityDrop(e))){e.preventDefault();applyInventoryAction({kind:'detach',from:d.from,id:d.id,ground:true});}});
function nearbyInventorySignature(p){return JSON.stringify(nearbyInventoryItems(p).map(k=>[k.x,k.z,k.baseY,k.item.name]));}
function requestNearbyPickup(p,key,to=null){
 if(!invOpen||game.player!==p)return;
 if(friendBattle?.role==='guest'){friendBattle.sendInventory({kind:'nearbyPickup',key,to});return;}
 if(collectNearbyInventory(p,...key,to))renderInventory();else itemNotice('Não foi possível coletar. Confira o espaço e a compatibilidade.');
}
function renderNearbyInventory(p){
 const list=document.getElementById('invNearby');if(!list)return;
 list.replaceChildren();
 const items=nearbyInventoryItems(p);nearbySignature=nearbyInventorySignature(p);
 if(!items.length){list.textContent='Nenhum item próximo';return;}
 for(const pk of items){
  const button=document.createElement('button');button.type='button';button.className='nearbyItem';
  const icon=document.createElement('span');icon.className='invIcon';icon.innerHTML=itemArt(pk.item);
  const label=document.createElement('b');label.textContent=pk.item.name||'Item';
  const distance=document.createElement('small');distance.textContent=Math.hypot(pk.x-p.pos.x,pk.z-p.pos.z).toFixed(1)+' m';
  const details=document.createElement('span');details.className='nearbyDetails';const rarity=document.createElement('small');rarity.textContent=pk.item.rarity?.name||'';rarity.style.color=pk.item.color||'#a9c6d2';details.append(label,rarity,distance);button.append(icon,details);button.title=pk.item.name;
  const key=[pk.x,pk.z,pk.baseY,pk.item.name];
  button.onclick=()=>requestNearbyPickup(p,key);
  button.draggable=true;button.ondragstart=e=>{nearbyDrag={p,key};e.dataTransfer?.setData('text/plain','nearby');};button.ondragend=()=>{nearbyDrag=null;};
  describeItem(button,pk.item,true);
  button.oncontextmenu=e=>{
   e.preventDefault();
   if(pk.item.kind==='attachment'){
    const reason=partProblem(p,pk.item,p.activeSlot);if(reason)return itemNotice(reason);
    return requestNearbyPickup(p,key,p.activeSlot);
   }
   requestNearbyPickup(p,key,pk.item.kind==='weapon'&&p.weapon&&p.activeSlot<2?p.activeSlot:null);
  };
  list.append(button);
 }
}
const orderItems=document.getElementById('orderItems');
orderItems.onclick=()=>{orderItems.textContent=orderItems.textContent==='TIPO'?'ORDEM':'TIPO';renderInventory();};
document.getElementById('showModel').onchange=e=>el.inventory.classList.toggle('showBody',e.target.checked);
function renderInventory(){
 hideTip();
 const p=game.player;renderNearbyInventory(p);_invSignature=inventorySignature(p);el.invSlots.replaceChildren();const quick=document.getElementById('invEquipped');quick.replaceChildren();const kit=p.quickKit();
 const count=p.slots.slice(2).filter(Boolean).length,bag=document.getElementById('bagInfo');
 bag.querySelector('strong').textContent=p.backpackLevel?'Mochila '+p.backpackLevel:'Sem mochila';
 bag.querySelector('small').textContent=count+' / '+(p.slots.length-2)+' · '+(p.slots.length-2-count)+' livres';bag.querySelector('span')?.remove();
 const meter=bag.querySelector('progress');meter.max=p.slots.length-2;meter.value=count;meter.style.setProperty('--meter-color',storageColor(count,meter.max));meter.setAttribute('aria-label',count+' usados, '+(meter.max-count)+' livres');equipmentInventoryControls(bag,p,'backpack');if(invOpen)BattleInventoryArt.icon(bag,'backpack',p.backpackLevel,p.cosmetics);
 for(let i=0;i<p.slots.length;i++){
  const it=p.slots[i],cell=document.createElement('div');
  const n=kit.indexOf(i),ready=n>=0;
  cell.dataset.key=n+1;
  if(ready)cell.style.order=n;
  else if(orderItems.textContent==='TIPO')cell.style.order=it?['heal','ammo','attachment','weapon','helmet','vest','backpack'].indexOf(it.kind):99;
  cell.className='invCell'+(i===p.activeSlot?' active':'');cell.dataset.idx=i;cell.dataset.quick=String(ready);cell.draggable=!!it;
  const category=['helmet','vest','backpack'].includes(it?.kind)?'equipment':it?.kind;
  cell.hidden=!ready&&!!bagFilter.value&&category!==bagFilter.value;
  const tag=document.createElement('span');tag.textContent=ready?String(n+1):'Mochila '+(i-1);cell.append(tag);
  const icon=document.createElement('span');icon.className='invIcon';icon.innerHTML=itemArt(it);cell.append(icon);
  const label=document.createElement('b');label.textContent=it?.name||'Vazio';cell.append(label);
  if(it?.kind==='heal'&&it.usesLeft>1)label.textContent+=' ×'+it.usesLeft;
  if(it){cell.style.borderColor=it.color;cell.title=it.name+(it.kind==='heal'?' ×'+it.usesLeft:'');if(it.kind==='weapon'&&it.attachments){const a=document.createElement('small');a.textContent=partIDs.filter(i=>it.attachments&attachmentBit(i)).map(i=>ARMORY_PARTS[i]).join(' · ');cell.append(a);}}
  if(ready&&it?.kind==='weapon'){
    cell.classList.add('invWeaponCard');
    const identity=document.createElement('div');identity.className='invWeaponIdentity';
    while(cell.firstChild)identity.append(cell.firstChild);
    const rarity=document.createElement('small');rarity.className='invWeaponRarity';rarity.textContent=it.rarity.name;rarity.style.color=it.color;identity.append(rarity);
    const ammo=createWeaponAmmo();syncWeaponAmmo(ammo,it);cell.append(identity,ammo);
    const sockets=document.createElement('div');sockets.className='invAttachmentSlots';
    const sight=opticID(it.attachments)||'optic';
    for(const id of [sight,'magazine','grip','suppressor','stock']){
      const bit=attachmentBit(id),name=ARMORY_PARTS[id];
      if(!(it.attachments&bit)&&!validParts(it,(it.attachments||0)|bit)&&!(id===sight&&validParts(it,(it.attachments||0)|32)))continue;
      if(bit>4)sockets.style.flexWrap='wrap';
      const socket=document.createElement('span');socket.className='invAttachmentSlot';socket.dataset.filled=String(!!(it.attachments&bit));socket.title=name+(it.attachments&bit?' · instalado':' · vazio');socket.innerHTML=it.attachments&bit?itemArt(makeAttachment(id)):'';socket.setAttribute('aria-label',socket.title);
      if(it.attachments&bit){
        socket.draggable=true;socket.tabIndex=0;socket.setAttribute('role','button');
        const remove=document.createElement('button');remove.type='button';remove.className='attachmentRemove';remove.textContent='Remover';remove.draggable=false;
        const detach=e=>{e.stopPropagation();if(p.slots[i]!==it)return;applyInventoryAction({kind:'detach',from:i,id});};
        remove.onclick=detach;socket.append(remove);socket.oncontextmenu=e=>{e.preventDefault();detach(e);};socket.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();detach(e);}};socket.ondblclick=e=>e.stopPropagation();
        socket.ondragstart=e=>{e.stopPropagation();attachmentDrag={from:i,id,p,it};e.dataTransfer?.setData('text/plain','attachment');};
        socket.ondragend=e=>{e.stopPropagation();attachmentDrag=null;};
      }
      sockets.append(socket);
    }cell.append(sockets);
  }
  cell.addEventListener('dragstart',e=>{if(!it||!invOpen){e.preventDefault();return;} _dragFrom=i;_dragItem=it;_dragPlayer=p;el.inventory.classList.add('dragging-item');document.getElementById('invItemMenu').hidden=true;if(e.dataTransfer){e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';}});
  cell.addEventListener('dragend',clearInventoryDrag);
  cell.addEventListener('dragover',e=>e.preventDefault());
  cell.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();const from=_dragFrom,valid=from>=0&&from!==i&&game?.player===_dragPlayer&&p.slots[from]===_dragItem;clearInventoryDrag();if(valid)applyInventoryAction({kind:p.slots[from]?.kind==='attachment'&&ready?'attach':'swap',from,to:i});});
  if(it)describeItem(cell,it);
  cell.addEventListener('contextmenu',e=>{e.preventDefault();if(it)showItemMenu(e,i,it);});
  cell.addEventListener('dblclick',()=>{if(!it)return;if(['helmet','vest'].includes(it.kind))applyInventoryAction({kind:'equipArmor',from:i});else if(it.kind==='heal')applyInventoryAction({kind:'useHeal',from:i});else if(it.kind==='attachment')applyInventoryAction({kind:'attach',from:i,to:p.activeSlot});else if(i>=2){const empty=p.slots.slice(0,2).findIndex(s=>!s);applyInventoryAction({kind:'swap',from:i,to:empty>=0?empty:Math.max(0,p.activeSlot)});}});
  (ready?quick:el.invSlots).appendChild(cell);
 }
 for(const n of [2,3,4]){
  if(n<4&&kit[n]>=0)continue;
  const row=document.createElement('div');row.className='invCell reserve';row.style.order=n;row.dataset.key=n+1;
  const id=p.events?.grenade??0,qty=p.events?.counts?.[id]||0;
  row.textContent=['3   Pistola','4   Corpo a corpo',keyName(binds.grenade)+'   Arremesso'][n-2];
  if(n===4&&qty){const grenade=makeGrenade(id);row.textContent=keyName(binds.grenade)+'   '+grenade.name+' ×'+qty;row.insertAdjacentHTML('beforeend',itemArt(grenade));}
  quick.append(row);
 }
 for(const kind of ['helmet','vest']){
 const target=document.getElementById('inv-'+kind),a=p.armor[kind]?.durability>0?p.armor[kind]:null;target.innerHTML='<div><b>'+(kind==='helmet'?'Capacete':'Colete')+(a?' '+a.level:' · vazio')+'</b><small>Durabilidade '+Math.ceil(a?.durability||0)+'%</small><progress max="100" value="'+(a?.durability||0)+'"></progress></div>';
 target.querySelector('progress').style.setProperty('--meter-color',durabilityColor(a?.durability||0));equipmentInventoryControls(target,p,kind);if(invOpen)BattleInventoryArt.icon(target,kind,a?.level||0,p.cosmetics);
 target.ondragover=e=>e.preventDefault();target.ondrop=e=>{e.preventDefault();e.stopPropagation();const from=_dragFrom,valid=from>=0&&game?.player===_dragPlayer&&p.slots[from]===_dragItem&&_dragItem?.kind===kind;clearInventoryDrag();if(valid)applyInventoryAction({kind:'equipArmor',from});};
 }
 document.getElementById('invCharacter').dataset.helmet=p.armor.helmet?.durability>0?p.armor.helmet.level:0;
 document.getElementById('invCharacter').dataset.vest=p.armor.vest?.durability>0?p.armor.vest.level:0;
 BattleInventoryArt.sync(p);
}
for(const target of [el.invSlots,document.getElementById('invEquipped')]){
 target.addEventListener('dragover',e=>{if(nearbyDrag||attachmentDrag)e.preventDefault();},true);
 target.addEventListener('drop',e=>{if(attachmentDrag){e.preventDefault();e.stopPropagation();const d=attachmentDrag;attachmentDrag=null;if(target===el.invSlots&&game.player===d.p&&d.p.slots[d.from]===d.it){const cell=e.target.closest('[data-idx]');applyInventoryAction({kind:'detach',from:d.from,id:d.id,...(cell?{to:Number(cell.dataset.idx)}:{})});}return;}if(!nearbyDrag)return;e.preventDefault();e.stopPropagation();const {p,key}=nearbyDrag;nearbyDrag=null;const cell=e.target.closest('[data-idx]');requestNearbyPickup(p,key,target===el.invSlots?'bag':cell?Number(cell.dataset.idx):null);},true);
}
document.getElementById('invClose').addEventListener('click',()=>{if(invOpen)toggleInventory();});

// ---------- câmera em 3ª pessoa ----------
// Cosmetic viewmodel motion only: does not change hit detection, inventory or network rules.
function battleViewPose(state,opt={}){
 const dt=Math.max(0,Math.min(.1,opt.dt??.016)),smooth=(v,target,speed)=>v+(target-v)*(1-Math.exp(-dt*speed));
 state.ads=smooth(state.ads??0,opt.aim?1:0,22);state.raise=smooth(state.raise??1,0,13);state.step=opt.stridePhase??(state.step??0)+dt*(opt.running?12:7);state.move=smooth(state.move??0,opt.moving?1:0,9);
 const progress=opt.reload>0?clamp(1-opt.reload/1.3,0,1):0;
 const turn=THREE.MathUtils.smoothstep(progress,0,.2)*(1-THREE.MathUtils.smoothstep(progress,.82,1));
 const move=state.move*(1-state.ads*.92),bob=Math.sin(state.step)*move;
 const lift=Math.cos(state.step*2)*move*.006-.105*state.raise;
 return {ads:state.ads,bob:bob*.009,lift,tilt:bob*.014,turn};
}
// Express the lens change in the camera frame, not in any bone or gameplay
// transform. The camera's current FOV includes the animated ADS transition.
function applyViewFrame(group,hands,pose,o,cam,it){
 const fov=THREE.MathUtils.clamp(Number(o.fov)||75,55,105);
 const wide=THREE.MathUtils.smoothstep(fov,75,105);
 const narrow=THREE.MathUtils.smoothstep(75-fov,0,20);
 const ads=pose.ads*(it?.kind==='weapon'?1:0);
 const turn=pose.turn;
 hands.animate({...o,pose});
 const base=.51-.155*ads*(1-turn);
 // Frame both wrists at the reference lens. Centre aim remains fixed. The
 // cuff lies behind the wrist along the forearm, with a finite outer radius.
 let limit=base;
 for(const {wrist,axis} of [hands.contacts.L,hands.contacts.R]){
  const depth=-wrist.z+hands.cuff*axis.z;
  if(depth>.05)limit=Math.min(limit,(-wrist.y+hands.cuff*axis.y-.032)/depth);
 }
 const tangent=(Math.max(base*.75,limit)+.178*wide)*(1-.15*narrow);
 const zoom=Math.tan(THREE.MathUtils.degToRad(cam.fov)*.5)/tangent;
 group.scale.set(zoom,zoom,1);
}
function updateFirstPersonView(dt=.016){
 const p=game.player,swimming=game.mapId==='costa'&&p.pos.y<-.87,visible=p.alive&&p.phase==='playing'&&(p.firstPerson||(standardAiming()&&!p.shoulderView))&&!sniperAiming()&&!BattleVehicles.current(p);
 if(!visible){if(game.fpView)game.fpView.group.visible=false;return;}
 const climbing=p.char.kiq&&(p.traversal||p.remoteLedge);
 const it=swimming||climbing?null:p.visualItem(),key=it?it.kind+':'+(it.typeId??it.id??it.name)+':'+(it.attachments||0)+':'+(it.rarity?.idx??'')+':'+((p.cosmetics?.weaponSkin||'original')+(p.cosmetics?.weaponPaint||'')):'unarmed';
 const appearance=JSON.stringify([p.characterId,p.cosmetics?.clothesMask,p.cosmetics?.shirtSkin,p.cosmetics?.glovesSkin,p.cosmetics?.appearance]);
 const viewKey=key+appearance;
 if(!game.fpView||game.fpView.key!==viewKey){
  if(game.fpView){game.scene.remove(game.fpView.group);disposeScene(game.fpView.group);}
  const group=new THREE.Group(),held=it?(it.kind==='weapon'?buildGunMesh(it,p.cosmetics?.weaponSkin,true,p.cosmetics?.weaponPaint):it.kind==='heal'?buildHealMesh(it,true):buildItemMesh(it)):new THREE.Group();
  group.add(held);
  // Anatomical finger and forearm surfaces are positioned at the held visual model.
  // Own the viewmodel materials; imported weapon templates also serve world pickups.
  held.traverse(o=>{if(!o.isMesh)return;const shared=o.userData.sharedBattleMaterial;
   if(shared){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.userData.sharedBattleMaterial=false;}
   o.renderOrder=1000;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){m.depthTest=true;m.depthWrite=true;}
  });
  const hands=FortzoneModels.viewHands(group,held,it,battleCosmetics(p.cosmetics),p.characterId);
  game.scene.add(group);const muzzle=held.getObjectByName('FZ_muzzle');
  let flash;
  if(muzzle&&it?.typeId!=='besta'){
   flash=new THREE.Mesh(_projGeo,new THREE.MeshBasicMaterial({color:0xffb953,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
   flash.userData.sharedBattleGeometry=true;flash.renderOrder=1010;flash.visible=false;muzzle.add(flash);
  }
  game.fpView={group,hands,flash,key:viewKey,motion:{ads:standardAiming()?1:0,raise:1}};
 }
 const {group,hands,motion}=game.fpView;
 group.visible=true;group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);
 const opt={dt,swimming,cast:visibleCast(p),prone:p.prone,crouch:p.crouching,air:!p.onGround,vy:p.vy,ledge:p.ledge||p.remoteLedge,kiq:p.char?.kiq,stridePhase:p.char?.stridePhase,pickup:p.onGround&&!p.prone?Math.sin(Math.PI*(p.pickupT||0)/.52):0,aim:standardAiming(),moving:p.walking,running:p.running,guard:p.fistGuard&&p.canGuard(),
  swing:p.swingT,punch:p.punchT,punchSide:p.punchSide,weapon:it?.kind==='weapon',reload:it?.kind==='weapon'?it.reload:0,fov:FortzoneSettings.get('fpp')};
 const kick=it?.kind==='weapon'&&it.typeId!=='besta'?Math.max(0,1-(performance.now()-(p.shotAt??-1e6))/135):0;
 const pose=battleViewPose(motion,opt);
 pose.lift+=kick*.012;pose.tilt+=kick*.016;
 applyViewFrame(group,hands,pose,opt,camera,it);
 const flash=game.fpView.flash;
 if(flash){
  const power=it.attachments&8||it.typeId==='vss'?.16:.72;
  flash.visible=kick>.62;flash.material.opacity=kick*.89;
  flash.scale.set(power*kick,power*kick,power*kick*2.2);
 }
}
// Orbit the aircraft independently of flight and parachute controls.
function flightCameraOffset(heading,view){
  const azimuth=heading+Math.atan2(16,-23)+view.yaw;
  const elevation=clamp(Math.atan2(10,Math.hypot(23,16))+view.pitch,-.75,1.35);
  const radius=Math.hypot(23,16,10),horizontal=radius*Math.cos(elevation);
  return new THREE.Vector3(Math.sin(azimuth)*horizontal,radius*Math.sin(elevation),Math.cos(azimuth)*horizontal);
}
function updateCamera(dt=0) {
  if(BattleEvents.spectatorCamera())return;
  const p = game.player;
  const vehicle=BattleVehicles.current(p),localView=!p.friendRemote;
  if(localView&&p.fppOnly){p.firstPerson=true;p.vehicleFirstPerson=false;}
  const foot=p.phase==='playing'&&!vehicle,swimming=foot&&p.char?.kiq&&game.mapId==='costa'&&p.pos.y<-.87;
  const camH=swimming?1.22:foot?(p.eyeHeight??1.55):1.55;
  const target = vehicle?vehicle.group.position.clone().add(new THREE.Vector3(0,vehicle.height+.3,0)):new THREE.Vector3(p.pos.x, p.pos.y + camH, p.pos.z);
  const orbit=!vehicle&&p.phase!=='bus';
  const f=forwardVec(game.camYaw+(orbit?p.lookYaw||0:0),clamp(game.camPitch+(orbit?p.lookPitch||0:0),-1.22,1.35));
  const right=new THREE.Vector3().crossVectors(f,UP).normalize();
  p.eyeShift=0;
  if(foot&&p.lean){
   const shift=p.lean*(p.char?.kiq?(p.prone?.13:.23):(p.prone?.16:.34)),check=target.clone();
   for(let n=1;n<=5;n++){
    check.set(p.pos.x+Math.cos(game.camYaw)*shift*n/5,target.y,p.pos.z-Math.sin(game.camYaw)*shift*n/5);
    if(BattleAssets.solidAt(check.x,check.z,check.y,.11)||nearbyColliders(game.worldColliders,check.x,check.z,.11).some(a=>!a.removed&&!a.supportOnly&&check.y<coastContact(a,check.x,check.z,.11)&&check.y>=(a.bottom??-Infinity)&&circleRectOverlapXZ(check.x,check.z,.11,a)))break;
    target.copy(check);p.eyeShift=shift*n/5;
   }
  }
  if(p.phase==='bus'){
    const heading=game.bus.group.rotation.y,center=game.bus.group.position;
    camera.position.copy(center).add(flightCameraOffset(heading,game.flightView));
    camera.lookAt(center);p.mesh.visible=false;return;
  }
  const adsNow=standardAiming();
  const eligible=localView&&foot&&p.char?.kiq&&!p.firstPerson&&!swimming&&p.alive&&!sniperAiming();
  p.shoulderBlend=eligible?clamp((p.shoulderBlend||0)+(adsNow?1:-1)*Math.min(.06,dt)/.19,0,1):0;
  const shoulder=THREE.MathUtils.smoothstep(p.shoulderBlend,0,1);
  p.shoulderView=eligible&&(adsNow||shoulder>0)&&shoulder<1;
  if(sniperAiming()||(adsNow&&(!eligible||shoulder>=1))){if(localView)p.mesh.visible=false;camera.position.copy(target);camera.lookAt(target.clone().addScaledVector(f,10));if(foot)camera.rotateZ((p.lean||0)*(p.char?.kiq?(p.prone?.09:.12):.235));return;}
  if((p.fppOnly&&!vehicle&&['glider','freefall'].includes(p.phase))||(p.phase==='playing'&&(vehicle?p.vehicleFirstPerson:p.firstPerson))){
    if(localView)p.mesh.visible=false;
    if(vehicle?.layout)target.copy(vehicle.model.localToWorld(new THREE.Vector3(...vehicle.layout[p.vehicleSeat]).add(new THREE.Vector3(0,.684,.11))));
    else if(vehicle)target.copy(vehicle.group.localToWorld(new THREE.Vector3(0,vehicle.height*.88,vehicle.length*.54)));
    camera.position.copy(target);camera.lookAt(target.clone().addScaledVector(f,10));if(foot)camera.rotateZ((p.lean||0)*(p.char?.kiq?(p.prone?.09:.12):.235));return;
  }
  p.mesh.visible=p.alive;

  const close=foot&&p.pos.y>-.87;
  const low=clamp((1.15-camH)/.63,0,1);
  const dist = vehicle?Math.max(6,vehicle.length*1.65):close?1.39+.78*low+(p.char?.kiq?.26:0):p.phase==='playing'?3:8;
  const camPos = target
    .clone()
    .addScaledVector(f, -dist)
    .addScaledVector(right, close?.56+.1*low:.9)
    .add(new THREE.Vector3(0,close?.32+.22*low:.35,0));

  // Keep the camera on the player's side of solid surfaces, not above every roof.
  const cameraGround=(x,z)=>activeMapId==='serra'?arenaGroundBase(x,z):terrainHeight(x,z);
  const obstruction=(v)=>{
    if(v.y<cameraGround(v.x,v.z)+.18||BattleAssets.solidAt(v.x,v.z,v.y,.18))return true;
    for(const a of nearbyColliders(game.worldColliders,v.x,v.z,.18))if(a.vehicleId!==p.vehicleId&&v.y<=coastContact(a,v.x,v.z,.18)+.14&&(!Number.isFinite(a.bottom)||v.y>=a.bottom-.14)&&circleRectOverlapXZ(v.x,v.z,.18,a))return true;
    return false;
  };
  if(shoulder>0&&!adsNow)camPos.lerp(target,.64*shoulder);
  if(shoulder>0&&adsNow){
    // Approach along the right shoulder before moving to eye level.
    camPos.addScaledVector(f,dist*shoulder)
          .addScaledVector(right,-(.56+.1*low)*shoulder*shoulder);
    camPos.y-=(.32+.22*low)*shoulder;
  }
  const delta=camPos.clone().sub(target),length=delta.length(),steps=Math.max(1,Math.ceil(length/.16));
  const probe=target.clone();
  for(let i=1;i<=steps;i++){
    probe.copy(target).addScaledVector(delta,i/steps);
    if(obstruction(probe)){camPos.copy(target).addScaledVector(delta,Math.max(0,(i-2)/steps));break;}
  }
  const minY=cameraGround(camPos.x,camPos.z)+.18;
  if(camPos.y<minY)camPos.y=minY;
  // Keep the over-water camera above the waves; during a dive follow below
  // the surface while maintaining terrain clearance.
  if(swimming){
    if(p.pos.y>=-1.50)camPos.y=Math.max(.40,camPos.y);
    else if(minY<-.20)camPos.y=Math.max(minY,Math.min(camPos.y,-.20));
  }

  // Shorten the third-person camera near obstacles without changing its mode.
  if(!shoulder&&p.phase==='playing'&&camPos.distanceTo(target)<(close?.86:1.35)){
    const candidates=[];
    for(const [depth,side,up] of [[.88,-.31,.26],[.72,.16,.51],[.65,-.44,.52],[.48,.64,.55],[.48,-.64,.55],[.26,0,1],[0,.74,.41],[0,-.74,.41],[0,0,.78]]){
      candidates.push(target.clone().addScaledVector(f,-depth).addScaledVector(right,side).add(new THREE.Vector3(0,up,0)));
    }
    for(const candidate of candidates){
      const ray=candidate.clone().sub(target),count=Math.ceil(ray.length()/.16);
      let clear=true;for(let i=1;i<=count;i++){if(obstruction(target.clone().addScaledVector(ray,i/count))){clear=false;break;}}
      if(clear){camPos.copy(candidate);break;}
    }
  }
  // Only explicit FPP/ADS paths hide the player.
  p.mesh.visible=p.alive;
  if(adsNow&&shoulder&&camPos.distanceTo(target)<.39){
    p.mesh.visible=false;p.shoulderView=false;
    camera.position.copy(target);camera.lookAt(target.clone().addScaledVector(f,10));return;
  }
  camera.position.copy(camPos);
  if(shoulder){camera.lookAt(target.clone().addScaledVector(f,10));return;}
  camera.lookAt(target.clone().addScaledVector(f,close&&camPos.distanceTo(target)<.87?1.4:10));
}

// The match ending is shared; the win is strictly personal.
function resolveRivalWinner(){
  if(!friendBattle||friendBattle.role!=='host'||game.training||game.matchEnded)return;
  const survivors=livingEntities();
  if(survivors.length>1)return;
  const winner=survivors.length===1&&friendBattle.humans.includes(survivors[0])?survivors[0]:null;
  game.matchEnded=true;
  if(winner?.matchStats)winner.matchStats.placement=1;
  game.victory=winner===friendBattle.humans[0];
  if(game.victory){game.playerPlacement=1;AudioSys.play('win');}
}

let positionalStepAt=0;
function positionalAmbience(p){
 const own=BattleVehicles.current(p);let motorPan=0,audible=own?.driver?own:null,vehicle=audible?own.speed:null,vehicleGain=own?1:0;
 if(!own)for(const v of game.vehicles||[]){if(v.destroyed||Math.abs(v.speed)<.2)continue;const a=AudioSys.spatial('vehicle',v.group.position);if(a&&a.gain>vehicleGain){audible=v;vehicle=v.speed;vehicleGain=a.gain;motorPan=a.pan;}}
 const now=performance.now();if(now-positionalStepAt>350){
  positionalStepAt=now;
  if(!own&&p.alive&&p.phase==='playing'&&p.walking&&p.onGround&&game.world?.stepSound){
   AudioSys.play(p.char?.kiq&&game.mapId==='costa'&&p.pos.y<-.87?(p.pos.y<-1.5?'stepDive':'stepSwim'):game.world.stepSound(p.pos),p.pos);
   if(p.char?.kiq&&game.mapId==='costa'&&p.pos.y<-.87&&p.pos.y>-1.50)spawnParticles(p.pos.x,.04,p.pos.z,0xd2eff7,3,1.5);
  }
  for(const other of [...game.bots,...(friendBattle?.humans||[])])if(other!==p&&other.alive&&other.phase==='playing'&&other.walking&&other.pos.distanceToSquared(p.pos)<1225)AudioSys.play(game.world?.stepSound?.(other.pos)||'steps',other.pos);}
 return {vehicle,motorPan,maxSpeed:audible?.max||(audible?.watercraft?24:32),continuous:!!(audible?.glider||audible?.watercraft||audible?.type==="scooter"),vehicleGain:vehicleGain*(own&&p.vehicleFirstPerson?.71:1),hz:audible?.hz,boost:audible?.boost};
}
// ---------- atualização ----------
function update(dt, t) {
  if(friendBattle?.role==='guest'){friendBattle.guestStep(dt,t);updateParticles(dt);BattleEvents.render(dt);BattleCoins.animate(dt);const p=game.player;AudioSys.setAmbience({wind:.1,storm:p.alive&&p.phase==='playing'&&!game.zone.contains(p.pos.x,p.pos.z),bus:p.phase==='bus'?1:BattleEvents.supplySound(),calm:p.phase==='playing',...positionalAmbience(p)});return;}
  game.frameColliders = frameCollisionList(game.worldColliders);

  if (!game.matchEnded && !game.victory) {
    for(const human of friendBattle?.humans||[game.player])BattleResults.track(human,dt);
    updateBus(dt);

    // a zona só começa a fechar depois que o jogador pousa
    if (!game.training&&game.customRules?.storm!==false&&(friendBattle?friendBattle.humans.some(p=>p.alive&&p.phase==='playing'):game.player.phase==='playing')) game.zone.update(dt);
    game.zone.updateMeshes();
    BattleEvents.advance(dt);

    game.player.update(dt);
    friendBattle?.hostStep(dt);
    for(const human of friendBattle?.humans||[game.player])BattleCoins.collect(human);
    BattleCoins.animate(dt);
    if(!game.training){
      for(const b of game.bots){
        if(!b.alive||b.phase==='bus')continue;
        const near=(friendBattle?.humans||[game.player]).some(p=>p.alive&&b.pos.distanceToSquared(p.pos)<120*120);
        b.aiElapsed=(b.aiElapsed||0)+dt;
        const interval=near||b.phase==='air'||b.target?.alive||b.threatTime>0?0:.10+(b.index%5)*.01;
        if(b.aiElapsed+1e-6<interval)continue;
        const step=b.aiElapsed;b.aiElapsed=0;
        b.update(step);
      }
    }
    updateProjectiles(dt);

    for (const e of livingEntities()) {
      if (e.phase !== 'playing') continue;
      if (!game.training&&game.customRules?.storm!==false&&!game.zone.contains(e.pos.x, e.pos.z)) damageEntity(e, game.zone.dps * dt, 'storm', false);
    }

    for (const c of game.chests) c.update(dt, t);
    updateInteraction();

    const botsAlive = game.bots.filter((b) => b.alive).length;
    if(friendBattle) resolveRivalWinner();
    else if (!game.training && game.player.alive && botsAlive === 0 && !game.victory) {
      game.victory = true;
      jarvisRecordBattle(true);
      AudioSys.play('win');
    }
  }

  updateParticles(dt);
  updateKillfeed(dt);
  updateCamera(dt);
  for (const pk of game.pickups) pk.update(dt, t);
  BattleEvents.render(dt);

  // ambiente sonoro conforme a situação
  const p = game.player;
  const inAir = p.phase === 'freefall' || p.phase === 'glider';
  AudioSys.setAmbience({
    wind: inAir ? 0.45 : 0.1,
    storm: p.alive && p.phase === 'playing' && game.customRules?.storm!==false && !game.zone.contains(p.pos.x, p.pos.z),
    bus: p.phase === 'bus'?1:BattleEvents.supplySound(),
    ...positionalAmbience(p),
    calm: p.phase === 'playing' && game.zone.contains(p.pos.x, p.pos.z),
  });
}

// ---------- HUD ----------
function setOverlay(title, sub, cls) {
  el.overlay.classList.remove('hidden');
  el.overlay.classList.toggle('win', cls === 'win');
  el.overlay.classList.toggle('lose', cls === 'lose');
  el.overlayTitle.textContent = title;
  el.overlaySub.textContent = sub;
}

document.getElementById('hudBag').onclick=()=>{if(game?.player?.alive&&!matchPreparing&&!bigMapOpen)toggleInventory();};

const combatDock=document.getElementById('combatDock');
function positionPickupPrompt(){const hud=document.getElementById('hud');const height=hud.getBoundingClientRect().bottom-combatDock.getBoundingClientRect().top;el.interactPrompt.style.bottom=Math.ceil(height+24)+'px';hud.style.setProperty('--throwable-tutorial-clearance',innerWidth<=1100?Math.ceil(height+12)+'px':'16px');}
new ResizeObserver(positionPickupPrompt).observe(combatDock);window.addEventListener('resize',positionPickupPrompt);
// Hold Z, point toward a sector and release. Keep the game's pointer lock.
const quickWheel=(()=>{
 const wheel=document.createElement('div');wheel.id='quickWheel';wheel.hidden=true;
 document.getElementById('hud').append(wheel);
 const label=document.createElement('strong');wheel.append(label);
 let owner=null,x=0,y=0,choice=-1,entries=[],key='KeyZ';
 const allowed=()=>game?.player?.alive&&game.player.phase==='playing'&&!invOpen&&!bigMapOpen&&!game.matchEnded&&!game.victory&&!matchPreparing;
 function close(commit=false){
  const entry=entries[choice]||(key==='KeyN'?{gesture:owner?.cosmetics?.emote||'dance'}:null),p=owner;
  owner=null;wheel.hidden=true;choice=-1;entries=[];
  if(!commit||!entry||!allowed()||game.player!==p)return;
  if(entry.gesture){
   if(p.playEmote(entry.gesture)&&friendBattle?.role==='guest')friendBattle.sendEmote();
  }
  else if(entry.slot!==undefined)input.slotQueued=entry.slot;
  else if(entry.stat)useQuickHeal(entry.stat);
  else if(entry.bag)toggleInventory();
  else applyInventoryAction({kind:"unarmed"});
 }
 function point(){
  choice=Math.hypot(x,y)<14?-1:(Math.round(Math.atan2(x,-y)*entries.length/(2*Math.PI))+entries.length)%entries.length;
  entries.forEach((e,i)=>e.node.classList.toggle('selected',i===choice));
  label.textContent=entries[choice]?.name||(key==='KeyN'?'Gesto favorito':'Cancelar');
 }
 window.addEventListener('keydown',e=>{
  if(owner&&e.code!==key)close();
  const gestures=e.code==='KeyN'&&game?.player?.char?.kiq&&game.player.onGround&&!BattleVehicles.current(game.player)&&document.getElementById('matchOptionsPanel').hidden;
  if((!gestures&&e.code!=='KeyZ')||e.repeat||window.captureBind||Object.values(binds).includes(e.code)||!allowed())return;
  key=e.code;if(gestures)e.stopImmediatePropagation();
  e.preventDefault();owner=game.player;x=y=0;input.mouseDown=false;releaseSniper();BattleEvents.aim(false);
  const count=stat=>owner.slots.reduce((n,w)=>n+(w?.kind==='heal'&&w.stat===stat?w.usesLeft:0),0);
  const names={dance:'Dança',wave:'Acenar',hands:'Vitória',signal:'Apontar',halt:'Alto',rally:'Venha',flex:'Punhos'};
  entries=gestures?Object.entries(names).map(([gesture,name])=>({gesture,name})):[{slot:0,name:owner.slots[0]?.name||'Arma 1'},{slot:1,name:owner.slots[1]?.name||'Arma 2'},{stat:'shield',name:'Escudo ×'+count('shield')},{bag:true,name:'Mochila'},{stat:'hp',name:'Cura ×'+count('hp')},{name:'Mãos livres'}];
  wheel.replaceChildren(label);entries.forEach((e,i)=>{const n=e.node=document.createElement('span');n.textContent=e.name;n.style.left=50+36*Math.sin(i*2*Math.PI/entries.length)+'%';n.style.top=50-36*Math.cos(i*2*Math.PI/entries.length)+'%';wheel.append(n);});
  wheel.hidden=false;point();
 },true);
 window.addEventListener('mousemove',e=>{if(!owner)return;e.stopImmediatePropagation();x+=e.movementX;y+=e.movementY;const k=Math.max(1,Math.hypot(x,y)/90);x/=k;y/=k;point();},true);
 window.addEventListener('mousedown',e=>{if(owner){e.stopImmediatePropagation();close();}},true);
 window.addEventListener('keyup',e=>{if(owner&&e.code===key)close(true);},true);
 window.addEventListener('blur',()=>close());
 return ()=>{if(owner&&(!allowed()||game.player!==owner))close();};
})();
const bagFilter=document.createElement('select');
bagFilter.id='bagFilter';bagFilter.setAttribute('aria-label','Categoria da mochila');
for(const [id,name] of [['','Tudo'],['weapon','Armas'],['heal','Consumíveis'],['equipment','Equipamento'],['attachment','Acessórios']])bagFilter.add(new Option(name,id));
el.invSlots.previousElementSibling.append(bagFilter);
bagFilter.onchange=()=>renderInventory();
const healIcon=document.getElementById('healIcon'),healName=document.getElementById('healName'),healTime=document.getElementById('healTime'),healStatus=document.getElementById('healStatus');
const shieldCastArt='<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M15 2L27 7V17Q26 25 15 32Q4 25 3 17V7Z" fill="#f4f5f5" stroke="#293b40"/><path d="M15 5L24 9V17Q23 24 15 28Q7 24 6 17V9Z" fill="#e83949"/><path d="M15 5V28" stroke="white" stroke-width="1.6"/></svg>';
function visibleCast(p){return p?.healing||(!p?.cancelCastPending&&p?.remoteCast)||null;}
function cancelConsumable(){
 const p=game?.player;if(!p?.alive||!visibleCast(p)||game.matchEnded||game.victory)return false;
 input.pickupQueued=false;input.mouseDown=false;
 if(friendBattle?.role==='guest'){p.cancelCastPending=true;friendBattle.sendInventory({kind:'cancelHeal'});}
 else p.inventoryAction({kind:'cancelHeal'});
 el.healBar.classList.add('hidden');return true;
}
function consumeCancelKey(e){
 if(!visibleCast(game?.player))return false;
 e.preventDefault();if(!e.repeat)cancelConsumable();return true;
}
document.getElementById('healCancel').onclick=()=>cancelConsumable();
let lastHealId='';
function combatDisplay(p,weapon){
 quickWheel();
 const spread=!weapon?1:standardAiming()||sniperAiming() ? .78:!p.onGround?1.65:p.running?1.55:p.walking?1.28:p.crouching ? .86:1;
 el.crosshair.style.scale=String(spread*FortzoneSettings.get('crossSize')/100);
 const h=visibleCast(p),show=!!(h&&p.alive&&!game.matchEnded&&!game.victory&&!invOpen&&!bigMapOpen);
 el.healBar.classList.toggle('hidden',!show);
 if(show){
  const shield=h.item.stat==='shield';el.healBar.classList.toggle('shieldCast',shield);
  if(lastHealId!==h.item.id){lastHealId=h.item.id;healIcon.innerHTML=shield?shieldCastArt:itemArt(h.item);healName.textContent=h.item.id==='mini'?'ESCUDO MÉDIO':h.item.name.toUpperCase();healStatus.textContent=shield?'Aplicando escudo…':'Recuperando vida…';}
  healTime.textContent=Math.max(0,h.left).toFixed(1)+'s';
  el.healArc.setAttribute('stroke-dashoffset',String(100*(1-clamp(h.left/h.total,0,1))));
 }
}

let _lastHotbarKey = '';
const storageColor=(used,total)=>used>=total?'#ff4040':used/total>=.75?'#ff9b32':'#49df72';
const durabilityColor=value=>value<=25?'#ff4040':value<=60?'#ff9b32':'#49df72';
function setHudText(node,value){if(node.textContent!==value)node.textContent=value;}
let driverMode='fixed';try{if(localStorage.getItem('br3d_driver_panel')==='follow')driverMode='follow';}catch{}
const driverProjection=new THREE.Vector3(),driverRight=new THREE.Vector3();
document.getElementById('expandGame').onclick=async()=>{
 try{
  const host=window.frameElement?.parentElement?.querySelector('header.n-playing-toolbar button[aria-label*="tela cheia" i]');
  if(host){host.click();return;}
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{addKillfeed('Tela cheia indisponível nesta janela');}
};
const driverPanelNode=document.getElementById('driverPanel');
function positionDriverPanel(){
 const panel=driverPanelNode;
 if(panel.hidden)return;
 const v=BattleVehicles.current(game.player),follow=driverMode==='follow'&&!!v;
 panel.classList.toggle('follow',follow);
 if(!follow)return;
 // Screen-right edge of the vehicle, independent of steering/camera direction.
 driverProjection.copy(v.group.position);driverProjection.y+=v.height*.6;
 driverRight.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(Math.max(v.width,v.length)*.48);
 driverProjection.add(driverRight).project(camera);
 const valid=Number.isFinite(driverProjection.x)&&Number.isFinite(driverProjection.y)&&driverProjection.z>=-1&&driverProjection.z<=1;
 const x=valid?(driverProjection.x+1)*innerWidth/2+10:12;
 const y=valid?(1-driverProjection.y)*innerHeight/2-20:innerHeight-120;
 panel.style.setProperty('--driver-x',Math.round(Math.max(8,Math.min(innerWidth-118,x)))+'px');
 panel.style.setProperty('--driver-y',Math.round(Math.max(8,Math.min(innerHeight-58,y)))+'px');
}
function updateWorldProximity(){
 const p=game.events?.spectator&&game.events.target?.alive?game.events.target:game.player;
 const pos=p?.pos;
 for(const label of game.locationLabels||[]){
  const limit=label.name==='battle-fuel-station'?60:100;
  label.visible=!!pos&&Math.hypot(label.position.x-pos.x,label.position.z-pos.z)<=limit;
 }
 game.zone.updateTargetRing(pos,!game.training&&game.customRules?.storm!==false);
}
function updateHUD() {
  syncGameMouse();
  const p = game.player;
  const oxygen=document.getElementById('swimOxygen');
  if(oxygen){oxygen.hidden=!(p.alive&&p.char?.kiq&&p.phase==='playing'&&game.mapId==='costa'&&p.pos.y<-1.50);oxygen.textContent='Oxigênio '+Math.ceil(p.oxygen??100)+'%';}
  BattleVehicles.updatePaint(friendBattle?.humans||[p]);
  BattleResults.updateNotice(p);BattleResults.renderFeedback(p);BattleEvents.hud();if(friendBattle&&(game.victory||!p.alive)){game.playerPlacement=p.matchStats?.placement||game.playerPlacement||1;jarvisRecordBattle(game.victory&&p.alive);}
  if(bigMapOpen&&(game.victory||!p.alive)){bigMapOpen=false;el.bigMap.classList.add('hidden');}
  if(invOpen&&_dragFrom<0&&!_dragEquipment&&!attachmentDrag&&_invSignature!==inventorySignature(p))renderInventory();
  if(invOpen&&!nearbyDrag&&_dragFrom<0&&!_dragEquipment&&!attachmentDrag&&nearbySignature!==nearbyInventorySignature(p))renderNearbyInventory(p);
  if(invOpen)syncInventoryHover();

  const frac = clamp(p.hp / p.maxHp, 0, 1);
  el.healthFill.style.width = `${frac * 100}%`;
  el.healthFill.className = frac > 0.5 ? '' : frac > 0.25 ? 'mid' : 'low';
  el.healthText.textContent = Math.ceil(Math.max(0, p.hp));

  const bagHud=document.getElementById('hudBag');
  const used=p.slots.slice(2).filter(Boolean).length,total=p.slots.length-2;
  setHudText(bagHud.querySelector('[data-bag-label]'),p.backpackLevel?'Mochila '+p.backpackLevel:'Sem mochila');
  setHudText(bagHud.querySelector('[data-bag-count]'),used+' / '+total);
  setHudText(bagHud.querySelector('[data-bag-free]'),(total-used)+' livres');
  const bagMeter=bagHud.querySelector('progress');if(bagMeter.max!==total)bagMeter.max=total;if(bagMeter.value!==used)bagMeter.value=used;
  bagHud.style.setProperty('--bag-color',storageColor(used,total));bagHud.dataset.level=String(p.backpackLevel);
  BattleInventoryArt.icon(bagHud,'backpack',p.backpackLevel,p.cosmetics);
  // Same transparent equipment treatment as the weapon cards.
  for(const kind of ['helmet','vest']){
    const node=document.getElementById('hudArmor-'+kind),level=p.equipmentLevel(kind),value=level?Math.max(0,Math.min(100,Math.ceil(p.armor[kind].durability))):0;
    node.dataset.empty=String(!level);node.style.setProperty('--dur-color',level?durabilityColor(value):'#a1aab0');
    setHudText(node.querySelector('b'),level?level+' · '+value+'%':'Vazio');node.querySelector('em').style.width=value+'%';
    BattleInventoryArt.icon(node,kind,level,p.cosmetics);
    node.title=(kind==='helmet'?'Capacete':'Colete')+(level?' '+level+' · '+value+'%':' vazio');
  }
  el.shieldFill.style.width = `${clamp(p.shield / p.maxShield, 0, 1) * 100}%`;
  el.shieldText.textContent = Math.round(Math.max(0, p.shield));

  el.playersCount.textContent = livingEntities().length;
  document.getElementById('killsCount').textContent=p.matchStats?.kills||0;

  el.zoneStatus.textContent =
    game.training?'Campo de treinamento':game.customRules?.storm===false?'Partida personalizada · sem tempestade':p.phase === 'playing' || !p.alive ? game.zone.statusText() : '✈ A caminho da ilha...';
  el.zoneStatus.classList.toggle('warn', game.zone.state === 'shrinking');

  el.vignette.classList.toggle(
    'active',
    p.alive && p.phase === 'playing' && !game.zone.contains(p.pos.x, p.pos.z)
  );

  // mira: formato muda conforme o TIPO de arma; só um ponto com mãos livres/cura
  const wpn = p.phase === 'playing' && p.alive ? p.weapon : null;
  el.crosshair.className = wpn ? 'gun ch-'+weaponClass(wpn)+(standardAiming()&&wpn.attachments&96?' sight-'+opticID(wpn.attachments):'') : '';

  combatDisplay(p,wpn);
  // avisos das fases aéreas
  el.airPrompt.classList.toggle('deployPrompt',p.phase==='freefall'&&!p.gliderCut);
  const flight=document.getElementById('flightReadout');if(flight){flight.hidden=!['freefall','glider'].includes(p.phase);if(!flight.hidden){flight.querySelector('[data-alt]').textContent=Math.max(0,Math.round(p.pos.y-terrainHeight(p.pos.x,p.pos.z)))+' m';flight.querySelector('[data-speed]').textContent=Math.round(Math.hypot(p.airVX||0,p.airVZ||0,p.vy||0)*3.6)+' km/h';}}
  if (p.phase === 'bus') {
    el.airPrompt.classList.remove('hidden');
    el.airPrompt.textContent = `[${keyName(binds.jump)}] Pular do avião!`;
  } else if (p.phase === 'freefall') {
    el.airPrompt.classList.remove('hidden');
    el.airPrompt.textContent = p.gliderCut?'Paraquedas solto · Pousando…':'F  ABRIR PARAQUEDAS';
  } else if (p.phase === 'glider') {
    el.airPrompt.classList.remove('hidden');
    el.airPrompt.textContent = 'Paraquedas aberto · WASD para planar · [F] Soltar paraquedas';
  } else {
    el.airPrompt.classList.add('hidden');
  }

  // Two weapon cards: rebuild only on equipment/binding changes, not on shots.
  const key=JSON.stringify([binds,p.activeSlot,p.slots.map(w=>w?[w.kind,w.name,w.rarity?.idx,w.usesLeft,w.attachments]:null)]);
  if(key!==_lastHotbarKey){
    const bagButton=document.getElementById('hudBag'),bagKey=keyName(binds.inventory).toUpperCase();bagButton.querySelector('small').textContent=bagKey;bagButton.title='Abrir mochila ('+bagKey+')';
    _lastHotbarKey=key;
    const rail=document.getElementById('weaponRail');rail.replaceChildren();
    let extra=document.getElementById('extraAmmo');
    if(!extra){extra=createWeaponAmmo();extra.id='extraAmmo';document.getElementById('hotbar').append(extra);}
    extra.hidden=p.activeSlot<2||!p.weapon;
    p.quickKit().forEach((idx,n)=>{
      const w=p.slots[idx];if(w?.kind!=='weapon')return;
      const row=document.createElement('div');row.className=idx===p.activeSlot?'chosen':'';
      row.title=w.name;row.innerHTML=itemArt(w,true);const k=document.createElement('kbd');
      k.textContent=n<2?keyName(binds['slot'+(n+1)]):n+1;row.append(k);rail.append(row);
    });
    requestAnimationFrame(positionPickupPrompt);
    for(let i=0;i<2;i++){
      const w=p.slots[i],slot=el.slots[i],equipped=i===p.activeSlot;
      slot.classList.toggle('active',equipped);
      slot.classList.toggle('weaponCard',w?.kind==='weapon');
      slot.style.borderColor='';
      slot.replaceChildren();
      const identity=document.createElement('div');identity.className='slotIdentity';
      const number=document.createElement('span');number.className='slotNumber';number.textContent=keyName(binds[i===0?'slot1':'slot2']);
      const icon=document.createElement('span');icon.className='slotIcon';icon.innerHTML=w?itemArt(w):'—';
      const label=document.createElement('div');label.className='slotLabels';
      const name=document.createElement('span');name.className='slotName';name.textContent=w?.name||'Espaço vazio';
      const rarity=document.createElement('span');rarity.className='rar';rarity.textContent=w?.rarity?.name||'';if(w?.color){rarity.style.color=w.color;rarity.style.backgroundColor=w.color+'24';}
      label.append(name,rarity);identity.append(number,icon,label);slot.append(identity);
      if(w?.kind==='weapon'){
        slot.append(createWeaponAmmo());
      }
    }
  }
  for(let i=0;i<2;i++){
    const w=p.slots[i],slot=el.slots[i],ammo=slot.querySelector('.slotAmmo');if(w?.kind!=='weapon'||!ammo)continue;
    syncWeaponAmmo(ammo,w);
    if(invOpen){const invAmmo=document.querySelector('#invEquipped [data-idx="'+i+'"] .slotAmmo');if(invAmmo)syncWeaponAmmo(invAmmo,w);}

  }

  const rail=document.getElementById('weaponRail');
  rail.hidden=invOpen||bigMapOpen||!p.alive||p.phase!=='playing'||!!BattleVehicles.current(p);
  const activeExtra=p.activeSlot>=2?p.weapon:null;
  if(activeExtra)syncWeaponAmmo(document.getElementById('extraAmmo'),activeExtra);
  if(activeExtra&&invOpen){const ammo=document.querySelector('#invEquipped [data-idx="'+p.activeSlot+'"] .slotAmmo');if(ammo)syncWeaponAmmo(ammo,activeExtra);}
  const vehicle=p.phase==='playing'&&p.alive?BattleVehicles.current(p):null,driverPanel=document.getElementById('driverPanel');driverPanel.hidden=!vehicle||invOpen||bigMapOpen||game.matchEnded||game.victory;
  if(!driverPanel.hidden){const speed=Math.round(Math.abs(vehicle.speed)*3.6),fuel=Math.ceil(vehicle.fuel);const put=(id,value)=>{const node=document.getElementById(id);if(node.textContent!==String(value))node.textContent=value;};put('driverName',vehicle.name+' · '+(p.vehicleSeat===0?'Motorista':'Passageiro '+(p.vehicleSeat+1)));put('driverSpeed',speed);put('driverFuelText',fuel+'%');document.getElementById('driverFuelBar').value=fuel;driverPanel.style.setProperty('--speed-angle',Math.min(360,speed/(vehicle.heavy?76:115)*360)+'deg');const kind=/tractor/.test(vehicle.id)?'tractor':/ambulance/.test(vehicle.id)?'ambulance':/truck|delivery|van/.test(vehicle.id)?'truck':'car';driverPanel.dataset.vehicle=kind;driverPanel.querySelector('.topCar').style.width=clamp(vehicle.width/vehicle.length*61,21,39)+'px';put('driverStatus',vehicle.boost?'BOOST':vehicle.filling?'Abastecendo':vehicle.tyres?'Pneu furado':fuel===0?'Sem combustível':vehicle.occupants.filter(Boolean).length+'/'+vehicle.seats+' lugares');}
  document.getElementById('hudBag').style.visibility=vehicle?'hidden':'';
  const vehiclePrompt=p.phase==='playing'&&p.alive?BattleVehicles.prompt(p):null;
  el.interactPrompt.classList.toggle('fleetPrompt',!!vehiclePrompt&&!vehicle);
  if(visibleCast(p)){el.interactPrompt.classList.add('hidden');}
  else if(vehiclePrompt){el.interactPrompt.classList.remove('hidden');FleetControls.prompt(el.interactPrompt,vehiclePrompt,!!vehicle);}
  else if (game.interactTarget && p.phase === 'playing') {
    const t = game.interactTarget;
    el.interactPrompt.classList.remove('hidden');
    el.interactPrompt.textContent =
      t.kind==='door'?'['+keyName(binds.interact)+'] '+(t.obj.garage?(t.obj.open?'Fechar portão':'Abrir portão'):(t.obj.open?'Fechar porta':'Abrir porta')):
      t.kind === 'chest'
        ? `[${keyName(binds.interact)}] ${BattleEvents.label(t.obj,p)}`
        : `[${keyName(binds.pickup)}] Pegar ${t.obj.item.icon || ''} ${t.obj.item.name}${t.obj.item.rarity ? ' (' + t.obj.item.rarity.name + ')' : ''}`;
  } else {
    el.interactPrompt.classList.add('hidden');
  }

  if (game.victory) {
    setOverlay('VITÓRIA ROYALE!', 'Você é o último sobrevivente', 'win');BattleResults.show(game);
  } else if (!p.alive && !game.events?.spectator) {
    setOverlay('VOCÊ FOI ELIMINADO', 'Confira seu desempenho nesta partida', 'lose');BattleResults.show(game);
  } else {
    el.overlay.classList.add('hidden');
  }

  renderKillfeed();
  drawMinimap();
}

// desenha o mapa em qualquer canvas/tamanho (minimapa e mapa grande do M)
function drawMapOn(mm, S) {
  const k = S / 150; // fator de escala em relação ao minimapa
  const toMap = (v) => ((v + HALF_WORLD) / WORLD_SIZE) * S;

  mm.fillStyle = 'rgba(20, 45, 25, 0.88)';
  mm.fillRect(0, 0, S, S);
  if(game.mapCanvas)mm.drawImage(game.mapCanvas,0,0,S,S);

  mm.fillStyle = 'rgba(150, 150, 155, 0.5)';
  for (const c of CITIES) {
    mm.beginPath();
    mm.arc(toMap(c.x), toMap(c.z), (c.r / WORLD_SIZE) * S, 0, Math.PI * 2);
    mm.fill();
  }
  mm.fillStyle = 'rgba(90, 110, 90, 0.5)';
  for (const m of MOUNTAINS) {
    mm.beginPath();
    mm.arc(toMap(m.x), toMap(m.z), (m.r / WORLD_SIZE) * S * 0.6, 0, Math.PI * 2);
    mm.fill();
  }
  if(S>400){mm.fillStyle='#e3ece3';mm.font='11px sans-serif';mm.textAlign='center';for(const c of CITIES)if(c.name)mm.fillText(c.name,toMap(c.x),toMap(c.z)-8);}

  // safe atual (roxo) e próxima safe (branco tracejado)
  mm.beginPath();
  mm.arc(toMap(game.zone.x), toMap(game.zone.z), (game.zone.radius / WORLD_SIZE) * S, 0, Math.PI * 2);
  mm.strokeStyle = '#b05af0';
  mm.lineWidth = 1.5 * k;
  mm.stroke();
  if (game.zone.state !== 'done') {
    mm.beginPath();
    mm.setLineDash([4 * k, 3 * k]);
    mm.arc(toMap(game.zone.targetX), toMap(game.zone.targetZ), (game.zone.targetRadius / WORLD_SIZE) * S, 0, Math.PI * 2);
    mm.strokeStyle = 'rgba(255,255,255,0.85)';
    mm.lineWidth = 1 * k;
    mm.stroke();
    mm.setLineDash([]);
  }

  mm.fillStyle = '#ffd94a';
  for (const c of game.chests) {
    if (c.opened||!BattleEvents.visible(c)||c.eventKind) continue;
    mm.fillRect(toMap(c.x) - 1.5 * k, toMap(c.z) - 1.5 * k, 3 * k, 3 * k);
  }

  if (game.bus && !game.bus.done) {
    mm.fillStyle = '#8a4ddb';
    mm.fillRect(toMap(game.bus.group.position.x) - 2.5 * k, toMap(game.bus.group.position.z) - 2.5 * k, 5 * k, 5 * k);
  }

  for (const b of game.bots) {
    if (!b.alive || b.phase === 'bus') continue;
    mm.fillStyle = '#' + b.colorHex.toString(16).padStart(6, '0');
    mm.beginPath();
    mm.arc(toMap(b.pos.x), toMap(b.pos.z), 3 * k, 0, Math.PI * 2);
    mm.fill();
  }
  const player=game.player;
  const pos=player.phase==='bus'?game.bus.group.position:player.pos;
  const dest=BattleTacticalMap.waypoint;
  if(dest){mm.save();mm.strokeStyle='#ffe17a';mm.lineWidth=1.3*k;mm.setLineDash([3*k,3*k]);mm.beginPath();mm.moveTo(toMap(pos.x),toMap(pos.z));mm.lineTo(toMap(dest.x),toMap(dest.z));mm.stroke();mm.setLineDash([]);mm.fillStyle='#ffe17a';mm.beginPath();mm.arc(toMap(dest.x),toMap(dest.z),3*k,0,Math.PI*2);mm.fill();mm.restore();}
  if(player.alive){const x=toMap(pos.x),y=toMap(pos.z);const vehicle=game.vehicles?.[player.vehicleId];const yaw=player.phase==='bus'?game.bus.group.rotation.y:vehicle?vehicle.yaw:game.camYaw;
    mm.save();mm.translate(x,y);mm.rotate(Math.PI-yaw);mm.beginPath();mm.arc(0,0,8*k,0,Math.PI*2);mm.strokeStyle='#75f4ff';mm.lineWidth=1.2*k;mm.stroke();mm.beginPath();mm.moveTo(0,-7*k);mm.lineTo(5*k,5*k);mm.lineTo(0,2*k);mm.lineTo(-5*k,5*k);mm.closePath();mm.fillStyle='#ffffff';mm.fill();mm.strokeStyle='#092c38';mm.stroke();mm.restore();
  }
}

function drawMinimap() {
  BattleTacticalMap.local(minimapCtx);
  if (bigMapOpen) BattleTacticalMap.draw();
}

// nome amigável de uma tecla (usado também pelo menu)
function keyName(code) {
  const map = {
    Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift Dir.',
    ControlLeft: 'Ctrl', AltLeft: 'Alt', AltRight:'Alt Dir.', Tab: 'Tab',
    Mouse1: 'Clique da roda do mouse', Mouse2: 'Botão direito',
    Mouse3: 'Mouse 4 (lateral)', Mouse4: 'Mouse 5 (lateral)',
  };
  if (map[code]) return map[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}
window.keyName = keyName;

// ---------- loop principal ----------
let last = performance.now(),lastHud=0,lastGraphics=0,lastGraphicsScene=null;
function frame(now) {
  const elapsed=now-last,dt = Math.min(0.05, elapsed / 1000);
  last = now;
  if (game && !matchPreparing) {
    update(dt, now / 1000);
    if(now-lastHud>=50){updateHUD();updateWorldProximity();lastHud=now;}
    updateBattleLOD();
    if(lastGraphicsScene!==game.scene||now-lastGraphics>10000){lastGraphics=now;lastGraphicsScene=game.scene;FortzoneSettings.applyScene(game.scene);}
    const far=6500*FortzoneSettings.get('distance')/100;if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
    renderSniper(dt);updateFirstPersonView(dt);
    if(game.mapId==='costa'&&camera.position.y<-.16&&game.scene.fog){
      game.scene.fog.color.set(0x245762);game.scene.fog.near=1.2;game.scene.fog.far=27;renderer.setClearColor(0x245762);
    }
    camera.updateMatrixWorld();positionDriverPanel();renderer.render(game.scene, camera);
  }
  BattlePerformance.sample(now,elapsed,!!game&&!matchPreparing);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep a recognizably human silhouette even when the full skinned rig is culled.
function buildDistantOperatorGeometry(){
 const vertices=[],normals=[];
 const part=(g,x,y,z,rx=0,rz=0)=>{
  g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);
  const q=g.index?g.toNonIndexed():g;
  vertices.push(...q.attributes.position.array);normals.push(...q.attributes.normal.array);
  if(q!==g)q.dispose();g.dispose();
 };
 part(new THREE.SphereGeometry(.13,7,5),0,.70,0);
 part(new THREE.BoxGeometry(.40,.49,.23),0,.29,0);
 part(new THREE.BoxGeometry(.31,.22,.22),0,-.06,0);
 for(const k of [-1,1]){
  part(new THREE.CapsuleGeometry(.078,.39,2,5),k*.245,.20,0,0,k*.16);
  part(new THREE.CapsuleGeometry(.093,.61,2,5),k*.115,-.49,0,0,k*.035);
  part(new THREE.BoxGeometry(.17,.12,.28),k*.115,-.91,.055);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.computeBoundingSphere();return g;
}
const botLODMatrix=new THREE.Matrix4(),botLODPosition=new THREE.Vector3(),botLODScale=new THREE.Vector3(),botLODRotation=new THREE.Quaternion();
function updateBattleLOD(){
 if(!game?.botLOD)return;const matrix=botLODMatrix,p=game.events?.spectator&&game.events.target?.alive?game.events.target.pos:game.player.pos;
 const t=game.events?.time||0;
 game.world?.update?.(p,t,game.training,camera);
 BattleVehicles.animate(t,p);
 if(game.mapId==='costa'){
  for(const chest of game.chests)if(chest.coastal&&chest.eventKind!=='drop')chest.group.visible=(p.x-chest.x)**2+(p.z-chest.z)**2<130*130;
  const swell=game.training?0:BattleEvents.weatherAt(t).rain;
  for(const v of game.vehicles)if(!v.destroyed){
   v.group.visible=(p.x-v.group.position.x)**2+(p.z-v.group.position.z)**2<720*720;
   if(v.group.visible&&v.watercraft)BattleVehicles.animateBoat(v,t,swell);
  }
 }
 const rain=game.training?0:BattleEvents.weatherAt(t).rain;
 for(const a of friendBattle?.humans||[game.player])a.char?.setWeather?.(rain,a.running?1:0);
 game.fpView?.hands?.actor?.setWeather?.(rain,game.player.running?1:0);
 for(let i=0;i<game.bots.length;i++){const b=game.bots[i],distance=b.pos.distanceToSquared(p),far=b.alive&&b.phase!=='bus'&&distance>(b.detailedCharacter?165:145)**2;
  if(b.alive&&b.phase!=='bus'&&!far){b.ensureAppearance();b.char?.setWeather?.(rain,b.running?1:0);}b.mesh.visible=b.alive&&b.phase!=='bus'&&!far;b.shadow.visible=b.mesh.visible&&!(game.mapId==='costa'&&b.pos.y<-.87)&&b.phase==='playing'&&b.shadow.userData.contactVisible===true;b.tag.sprite.visible=distance<45*45;
  if(far){
   const prone=!!b.prone,crouch=!prone&&b.crouchTime>0?.67:1;
   botLODPosition.set(b.pos.x,b.pos.y+(prone?.24:.98*crouch),b.pos.z);
   botLODScale.set(1,crouch,1);botLODRotation.setFromEuler(new THREE.Euler(prone?Math.PI/2:0,b.mesh.rotation.y,0,'YXZ'));matrix.compose(botLODPosition,botLODRotation,botLODScale);
  }else matrix.makeScale(0,0,0);game.botLOD.setMatrixAt(i,matrix);
 }
 game.botLOD.instanceMatrix.needsUpdate=true;
 if(game.mapId==='serra')for(const object of game.scene.children)if(object.userData.sceneryCenter){const c=object.userData.sceneryCenter;object.visible=Math.hypot(c.x-p.x,c.z-p.z)<500;}
}



function closeMatchOptions(){const p=document.getElementById('matchOptionsPanel');if(p)p.hidden=true;window.restoreMatchSettings?.();}
(function bindMatchOptions(){
 const panel=document.getElementById('matchOptionsPanel'),btn=document.getElementById('matchOptionsBtn');
 const menu=panel.querySelector('[data-options-menu]'),settings=panel.querySelector('[data-options-settings]'),quit=panel.querySelector('[data-options-quit]');
 const keyPage=settings.querySelector('[data-settings-page="keys"]'),avPage=settings.querySelector('[data-settings-page="av"]'),bindPanel=document.getElementById('bindList').parentElement,bindHome=bindPanel.parentElement,bindNext=bindPanel.nextSibling;
 FortzoneSettings.initMatch(settings);
 function tab(name){window.captureBind=null;for(const pg of settings.querySelectorAll('[data-settings-page]'))pg.hidden=pg.dataset.settingsPage!==name;for(const b of settings.querySelectorAll('[data-settings-tab]'))b.setAttribute('aria-pressed',String(b.dataset.settingsTab===name));if(name==='keys'){if(bindPanel.parentElement!==keyPage){bindPanel.dataset.fzWasHidden=String(bindPanel.hidden);keyPage.appendChild(bindPanel);}bindPanel.hidden=false;}}
 function view(name){if(name!=='settings'){window.captureBind=null;if(bindPanel.parentElement===keyPage){bindPanel.hidden=bindPanel.dataset.fzWasHidden==='true';bindHome.insertBefore(bindPanel,bindNext?.parentElement===bindHome?bindNext:null);}}menu.hidden=name!=='menu';settings.hidden=name!=='settings';quit.hidden=name!=='quit';}
 window.restoreMatchSettings=()=>view('menu');
 for(const b of settings.querySelectorAll('[data-settings-tab]'))b.onclick=()=>tab(b.dataset.settingsTab);
 function driverChoice(){for(const b of settings.querySelectorAll('[data-driver-mode]'))b.setAttribute('aria-pressed',String(b.dataset.driverMode===driverMode));}
 for(const b of settings.querySelectorAll('[data-driver-mode]'))b.onclick=()=>{driverMode=b.dataset.driverMode;try{localStorage.setItem('br3d_driver_panel',driverMode);}catch{}driverChoice();};
 function quality(){const src=document.getElementById('battleResolution');for(const b of settings.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',String(b.dataset.quality===(src.value==='auto'?'1':src.value)));}
 for(const b of settings.querySelectorAll('[data-quality]'))b.onclick=()=>{const src=document.getElementById('battleResolution');src.value=b.dataset.quality==='1'?'auto':b.dataset.quality;src.dispatchEvent(new Event('change',{bubbles:true}));quality();};
 window.openMatchOptions=()=>{if(!game?.player?.alive||game.victory||matchPreparing)return;if(bigMapOpen)toggleBigMap();if(!invOpen)toggleInventory(false);panel.hidden=false;view('menu');panel.querySelector('[data-quit-label]').textContent=game.training?'SAIR DO TREINAMENTO':'SAIR DA PARTIDA';};
 btn.onclick=()=>{if(panel.hidden)window.openMatchOptions();else panel.querySelector('[data-resume]').click();};
 window.addEventListener('blur',()=>window.openMatchOptions());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)window.openMatchOptions();});
 panel.querySelector('[data-resume]').onclick=()=>{closeMatchOptions();if(invOpen)toggleInventory();};
 panel.querySelector('[data-settings]').onclick=()=>{view('settings');tab('av');quality();driverChoice();for(const c of panel.querySelectorAll('[data-setting]')){const src=document.getElementById(c.dataset.setting);c.value=src.value;if(c.type==='checkbox')c.checked=src.checked;}};
 for(const c of panel.querySelectorAll('[data-setting]'))c.oninput=()=>{const src=document.getElementById(c.dataset.setting);if(c.type==='checkbox')src.checked=c.checked;else src.value=c.value;src.dispatchEvent(new Event('input',{bubbles:true}));src.dispatchEvent(new Event('change',{bubbles:true}));};
 panel.querySelector('[data-quit]').onclick=()=>view('quit');for(const b of panel.querySelectorAll('[data-back]'))b.onclick=()=>view('menu');
 panel.querySelector('[data-confirm]').onclick=()=>{if(friendBattle){try{const back=window.parent.document.querySelector('button[aria-label="Voltar para JARVIS GAMES"]');if(back){back.click();return;}}catch{};panel.querySelector('[data-quit-status]').textContent='Use a central JARVIS Games para sair da sala online.';return;}window.quitToMenu();};
})();




