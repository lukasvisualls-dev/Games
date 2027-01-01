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

const renderer = new THREE.WebGLRenderer({ canvas, antialias: FortzoneSettings.get('aa')==='on',powerPreference:'high-performance' });
// 2.5: com a checagem ligada, cada shader novo parava o quadro inteiro ate o
// driver terminar (getProgramInfoLog, 80 a 95% de cada engasgo medido).
renderer.debug.checkShaderErrors=false;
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
  const f=game.player.char.pilot?camera.getWorldDirection(new THREE.Vector3()):forwardVec(game.camYaw, game.camPitch);
  const p=game.player.char.pilot?camera.position.clone():(sniperAiming()||standardAiming()||game.player.eyeShift)?game.player.pos.clone().add(new THREE.Vector3(0,game.player.eyeHeight??1.55,0)):camera.position.clone();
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
  crouch: 'KeyC',prone:'KeyZ',
  sprint: 'ShiftLeft',
  freeLook:'AltLeft',leanLeft:'KeyQ',
  map: 'KeyM',      // abrir o mapa grande
  pickup:'KeyF',interact:'KeyE',inventory:'Tab',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',slot4:'Digit4',heal:'Digit0',shield:'Digit9',camera:'KeyV',contract:'KeyJ',ping:'Mouse1',grenadeCycle:'KeyU',grenade:'KeyG',reload:'KeyR',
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
  return !!((game?.player?.alive||game?.fz2Respawn)&&!game.victory&&!game.matchEnded&&!invOpen&&!bigMapOpen&&document.getElementById('menu').classList.contains('hidden'));
}
function syncGameMouse(){
  const active=canCaptureGameMouse(),locked=document.pointerLockElement===canvas;
  document.documentElement.classList.toggle('fortzone-mouse-locked',active&&locked);
  document.getElementById('lockHint').classList.toggle('hidden',!active||locked);
  if(locked&&!active&&!mouseCapturePreparing)document.exitPointerLock();
}
function captureGameMouse(){
  if(FZ2Touch.on){syncGameMouse();return;}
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
function sniperEligible(p=game?.player){return !!(p?.alive&&!(true&&p.pos.y<-.87)&&p.phase==='playing'&&sightPower(p.weapon)>1&&!game.victory&&!invOpen&&(p.friendRemote||!bigMapOpen)&&!BattleVehicles.current(p));}
function sniperAiming(){const p=game?.player;return sniperEligible(p)&&(p.friendRemote?!!input.remoteScope:scopeHeld&&p.weapon===scopeItem);}
function standardAimEligible(p=game?.player){return !!(p?.alive&&!(true&&p.pos.y<-.87)&&p.phase==='playing'&&p.weapon?.kind==='weapon'&&weaponClass(p.weapon)!=='melee'&&!sniperEligible(p)&&!game.victory&&!invOpen&&(p.friendRemote||!bigMapOpen)&&!BattleVehicles.current(p));}
function standardAiming(){const p=game?.player;return standardAimEligible(p)&&(p.friendRemote?!!input.remoteScope:scopeHeld&&p.weapon===scopeItem);}
function releaseSniper(){scopeHeld=false;scopeItem=null;scopeZoom=4;}
let lastScroll=-Infinity;
canvas.addEventListener('wheel',e=>{
 const p=game?.player;
 if(!p?.alive||!e.deltaY||e.ctrlKey||p.phase!=='playing'||p.downed||game.victory||game.matchEnded||matchPreparing||invOpen||bigMapOpen||BattleVehicles.current(p)||!document.getElementById('quickWheel')?.hidden)return;
 e.preventDefault();
 if(sniperAiming()){
  const values=opticSteps(p.weapon);
  if(values.length>1){scopeZoom=values[Math.max(0,Math.min(values.length-1,values.indexOf(scopeZoom)+(e.deltaY<0?1:-1)))];return;}
 }
 const now=performance.now(),i=Campo.nextWeapon(p,e.deltaY);
 if(i<0||input.slotQueued>=0||now-lastScroll<85)return;
 lastScroll=now;releaseSniper();input.slotQueued=i;
},{passive:false});
function scopeOpticalFov(){const base=FortzoneSettings.get(game?.player?.firstPerson?'fpp':'tpp');return sniperAiming()?THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(base)/2)/scopeZoom)):camera.fov;}
function renderSniper(dt){if((!sniperEligible()&&!standardAimEligible())||game.player.weapon!==scopeItem)releaseSniper();const active=sniperAiming();
 if(active&&!opticSteps(game.player.weapon).includes(scopeZoom))scopeZoom=sightPower(game.player.weapon);
 const base=FortzoneSettings.get(game.player.firstPerson?'fpp':'tpp'),fov=active?base:standardAiming()?base*(weaponClass(game.player.weapon)==='pistola'?60:49)/75:base;if(camera.fov!==fov){camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*22));if(Math.abs(fov-camera.fov)<.05)camera.fov=fov;camera.updateProjectionMatrix();}document.getElementById('sniperScope').classList.toggle('hidden',!active);if(active)document.querySelector('.sniperCaption').textContent='MIRA TELESCÓPICA · '+scopeZoom+'×'+(opticSteps(game.player.weapon).length>1?' · RODA DO MOUSE':'');document.getElementById('hud').classList.toggle('sniperAiming',active);}

function heldBind(action){const code=binds[action];return !!(input.keys[code]||(code==='ShiftLeft'&&input.keys.ShiftRight)||(code==='ControlLeft'&&input.keys.ControlRight));}
// Per-operator stance state. C is momentary; a double tap locks it. Z toggles prone.
const STANCE_DOUBLE_MS=320,STANCE_TAP_MS=260;
function resetStance(p){if(p)p.stanceControl=null;}
function stanceState(p){return p.stanceControl??={latched:false,prone:false,lastC:-Infinity,pulseUntil:0,ignoreC:false};}
function pressStance(p,action,now=performance.now(),touch=false){
 if(!p?.alive||p.phase!=='playing'||p.vehicleId>=0||p.pos.y<-.87||invOpen||bigMapOpen)return false;
 const s=stanceState(p);
 if(action==='prone'){s.prone=!s.prone;s.latched=false;s.lastC=-Infinity;s.pulseUntil=0;s.ignoreC=true;return true;}
 if(action!=='crouch')return false;
 s.prone=false;
 if(s.latched){s.latched=false;s.lastC=-Infinity;s.pulseUntil=0;s.ignoreC=true;return true;}
 if(touch||now-s.lastC<=STANCE_DOUBLE_MS){s.latched=true;s.lastC=-Infinity;s.pulseUntil=0;s.ignoreC=false;return true;}
 s.lastC=now;s.pulseUntil=now+STANCE_TAP_MS;s.ignoreC=false;return true;
}
function stanceIntent(p,action,now=performance.now()){
 if(p.friendRemote)return heldBind(action);
 const s=p.stanceControl;
 if(action==='prone')return !!s?.prone;
 if(!s)return heldBind('crouch');
 if(s.prone)return false;
 if(s.ignoreC&&!heldBind('crouch'))s.ignoreC=false;
 return s.latched||!s.ignoreC&&(heldBind('crouch')||now<s.pulseUntil);
}
function handleBindPress(code) {
  if(bindMatches('crouch',code))pressStance(game.player,'crouch');
  if(bindMatches('prone',code))pressStance(game.player,'prone');
  if(code===binds.camera && AnimePilot.preference()==='third' && game.player.phase==='playing' && !BattleVehicles.current(game.player)) game.pilotFirst=!game.pilotFirst;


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
  if(e.code==='KeyT'&&game.fz2Mode&&!e.repeat&&!game.victory&&!game.fz2Lost&&FZ2HUD.score)FZ2HUD.score(true);
  if(game.fz2Respawn)return;
  if(game.victory||game.fz2Lost||!game.player.alive){if(e.code==='KeyP'&&!e.repeat&&!friendBattle){e.preventDefault();startMatch(replayBattleOptions());}return;}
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
  if(bindMatches('inventory',e.code)){e.preventDefault();if(!e.repeat)toggleInventory();return;}
  if(invOpen)return;
  if(FZ2HUD.keys(e)){e.preventDefault();return;}
  if(BattleEvents.keys(e)){e.preventDefault();return;}
  if (!e.repeat) handleBindPress(e.code);
  if(!e.repeat&&e.code==='KeyF')input.interactQueued=true;
  if ((bindMatches('pickup',e.code)||e.code==='KeyF') && !e.repeat) input.pickupQueued = true;
  if (!e.repeat && bindMatches('slot1',e.code)) input.slotQueued = 0;
  if (!e.repeat && bindMatches('slot2',e.code)) input.slotQueued = 1;
  if (!e.repeat && bindMatches('slot3',e.code)) input.slotQueued = 2;
  if (!e.repeat && bindMatches('slot4',e.code)) input.slotQueued = 3;
  if (e.code === 'KeyP' && !e.repeat && !invOpen && !friendBattle){e.preventDefault();startMatch(replayBattleOptions());}
});
window.addEventListener('keyup', (e) => {
  if(game&&bindMatches('freeLook',e.code))e.preventDefault();
  input.keys[e.code] = false;
  if(game?.player?.stanceControl&&bindMatches('crouch',e.code))game.player.stanceControl.ignoreC=false;
});
window.addEventListener('blur', () => {
  input.fogo2=false;
  input.pickupQueued=input.interactQueued=input.cutGliderQueued=false;
  releaseSniper();input.keys={};input.kickQueued=false;input.punchQueued=false;
  input.mouseDown = false;
});

canvas.addEventListener('mousedown', (e) => {
  canvas.tabIndex = 0;
  canvas.focus();
  if (!game || invOpen || bigMapOpen || game.victory || !game.player.alive) return;
  if (document.pointerLockElement !== canvas) captureGameMouse();
  if(FZ31Aviacao.armado(BattleVehicles.current(game.player))&&(e.button===0||e.button===2)){e.preventDefault();if(e.button)input.fogo2=true;else input.mouseDown=true;return;}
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
  if(e.button===2)input.fogo2=false;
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

function disposeBattleScene(g){CostaWaterFX.dispose(g);g.world?.dispose?.();for(const pk of g.pickups||[])pk.remove(g.scene);disposeScene(g.scene);}

// ---------- ônibus de batalha ----------
function makeBus(scene,modelOnly=false) {
  const group=FleetArt.plane(!modelOnly);
  scene.add(group);

  if(modelOnly)return group;
  // rota: atravessa o mapa em linha reta numa direção aleatória
  const ang = Math.random() * Math.PI * 2;
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
  const offset = (Math.random() - 0.5) * 160;
  const altitude=ACTIVE_MAP.altitude??300;
  const G=FZ31Regiao,meia=G.atual?G.atual.r+250:HALF_WORLD+50,len=meia*2;
  const start = new THREE.Vector3(G.x - dir.x * meia - dir.z * offset, altitude, G.z - dir.z * meia + dir.x * offset);
  group.position.copy(start);
  group.rotation.y = Math.atan2(dir.x, dir.z);

  return { group, start, dir, speed: Math.min(185, Math.max(70, len/32)), t: 0, len, done: false };
}

function updateBus(dt) {
  const bus = game.bus;
  if (bus.done) return;
  bus.t += dt;
  const dist = bus.speed * bus.t;
  bus.group.position.copy(bus.start).addScaledVector(bus.dir, dist);

  focusLandingBots(game);
  // bots pulam nos seus momentos
  for (const b of game.bots) {
    if (b.phase === 'bus' && (b.mate?game.player.phase!=='bus':dist >= b.dropT * bus.len)) b.startAir(bus.group.position);
  }
  // fim da rota: quem não pulou é obrigado a pular
  if (dist >= bus.len) {
    if (game.player.phase === 'bus') game.player.startFreefall();
    focusLandingBots(game);
    for (const b of game.bots) if (b.phase === 'bus') b.startAir(bus.group.position);
    bus.done = true;
    game.scene.remove(bus.group);
  }
}

// ---------- início de partida ----------
let matchPreparing=false;
function expectedBots(training,rules){return friendBattle?(training?8:rules?.bots??ACTIVE_MAP.bots??BATTLE_BOTS):FZ311.botCount(ACTIVE_MAP.bots??BATTLE_BOTS,rules,training);}
function normalizeCustomRules(value){if(!value||typeof value!=='object')return null;return {bots:[10,25,50,75,100,110].includes(Number(value.bots))?Number(value.bots):75,storm:value.storm!==false,building:value.building!==false};}
function replayBattleOptions(){if(game?.fz2Mode)return {mapId:game.mapId,characterId:game.player.characterId,mode:game.fz2Mode.id,ranked:!!game.ranked};return game?.customRules?{mapId:game.mapId,characterId:game.player.characterId,customRules:{...game.customRules}}:game?.training?{mapId:'costa',training:true}:{mapId:game?.mapId,characterId:game?.player?.characterId,ranked:!!game?.ranked};}
function* buildMatchSteps(options={}) {
  if(friendBattle||!battleBridgeCompatible())return;
  releaseSniper();camera.fov=75;camera.updateProjectionMatrix();
  if (game){window.dispatchEvent(new Event('jarvis-battle-coins-change'));disposeBattleScene(game);}
  const preferences=battlePreferences();if(options.mode==='territorial')FZ311War.prepara();selectBattleMap(options.mode==='territorial'?'territorial':options.mapId==='territorial'?'industrial':options.mapId||preferences.mapId);
  el.overlay.classList.add('hidden');BattleResults.reset();

  const scene = new THREE.Scene();
  // The identity root must not force matrix updates on every sleeping subtree.
  scene.matrixAutoUpdate=false;
  scene.fog = new THREE.Fog(0x9fd6f2, activeMapId==='classic'?260:900, activeMapId==='classic'?780:4600);
  renderer.setClearColor(0x9fd6f2);

  scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x4a7d3a, activeMapId==='classic'?.85:.65));
  const sun = new THREE.DirectionalLight(0xffffff, activeMapId==='classic'?.9:.65);
  sun.position.set(100, 180, 80);
  scene.add(sun);

  game = {
    scene,ranked:options.ranked===true,training:options.training===true,customRules:options.training?null:FZ2Modes.rules(options)||normalizeCustomRules(options.customRules),fz2Mode:FZ2Modes.begin(options),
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
  FZ31Regiao.escolhe(activeMapId,game.fz2Mode,options);
  const world = buildWorld(scene);
  yield 'Preparando veículos e recursos';
  game.mapId=activeMapId;game.world=world;FZ253.setup(game);
  
  game.worldColliders = world.colliders;
  game.harvestables = world.harvestables;
  options.rivalStage?.(2);
  game.zone = new Zone(scene);
  options.rivalStage?.(3);
  if(true)prepareWorldCollisionIndex(game.worldColliders);
  FieldKit.expand(game,world);game.vehicles=BattleVehicles.spawnAll(game);game.locationLabels=scene.children.filter(o=>o.userData.ownedLocationTexture);prepareWorldCollisionIndex(game.worldColliders);
  options.rivalStage?.(4);
  game.nCoins=game.training||game.customRules?[]:BattleCoins.spawn(game);

  options.rivalStage?.(5);
  game.bus = makeBus(scene);
  game.player = new Player(scene, game.bus.group.position.x, game.bus.group.position.y - 3.2, game.bus.group.position.z,options.characterId||preferences.characterId);
  game.camYaw = game.bus.group.rotation.y + Math.PI; // orientação inicial do salto, independente da câmera do avião

  yield 'Preparando adversários';
  const botCount=expectedBots(game.training,game.customRules);
  const landingSites=botLandingSites(world,botCount),outfitSeed=Math.floor(Math.random()*1200);
  for (let i = 0; i < botCount; i++) {
    if(i>0&&i%8===0)yield `Preparando adversários ${i}/${botCount}`;
    game.bots.push(new Bot(scene, i, 0.10 + i/botCount*.78 + Math.random()*.01,landingSites[i],outfitSeed));
  }
  game.botLOD=new THREE.InstancedMesh(buildDistantOperatorGeometry(),new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x121212,emissiveIntensity:.38}),Math.max(1,botCount));game.botLOD.frustumCulled=false;
  for(const b of game.bots)b.lodTint=new THREE.Color(b.colorHex).lerp(new THREE.Color(0xb0aaa0),.16);
  game.botLOD.count=0;scene.add(game.botLOD);

  yield 'Distribuindo itens';
  let count=0;
  for (const s of world.chestSpots){game.chests.push(new Chest(scene,s.x,s.z,s.y));if(++count%24===0)yield 'Distribuindo baús';}
  for (const s of world.lootSpots){spawnLoot(game,s.x,s.z,randomLootItem(0),s.y);if(++count%(true?110:24)===0)yield 'Distribuindo itens';}

  if(true){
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
  if(!game.training){let grenadeIndex=0;for(let i=0;i<world.lootSpots.length;i+=true?9:3){const s=world.lootSpots[i],base=Number.isFinite(s.y)?s.y:terrainHeight(s.x,s.z);let x=s.x,z=s.z,y=base;
    for(let k=0;k<8;k++){const a=(i+k)*Math.PI/4,xx=s.x+Math.cos(a)*1.8,zz=s.z+Math.sin(a)*1.8;if(Math.abs(xx)>=HALF_WORLD-1||Math.abs(zz)>=HALF_WORLD-1)continue;const yy=groundAt(xx,zz,base+.35);if(Math.abs(yy-base)>.45||BattleAssets.solidAt(xx,zz,yy+.7,.2)||nearbyColliders(game.worldColliders,xx,zz,.2).some(c=>!c.supportOnly&&xx>=c.minX-.2&&xx<=c.maxX+.2&&zz>=c.minZ-.2&&zz<=c.maxZ+.2&&yy+.7<c.top&&yy+.7>=(c.bottom??-Infinity)))continue;x=xx;z=zz;y=yy;break;}
    spawnPickup(game,x,z,makeGrenade(grenadeIndex++%4),y);if(++count%24===0)yield 'Distribuindo granadas';
  }}
  // Distribuir o catálogo inteiro, mesmo em mapas menores.
  // 2.4.8: a conferencia era contra um 44 escrito a mao. Quando o catalogo
  // cresceu com as armas brancas do pacote, a partida parou de abrir com
  // "Arsenal incompleto" -- e o arsenal estava inteiro. O que importa e que
  // toda arma do catalogo tenha modelo, seja qual for o tamanho dele.
  const imported=WEAPON_TYPES.filter(w=>w.assetId);
  if(imported.length!==WEAPON_TYPES.length)
   throw Error('Arsenal incompleto: '+(WEAPON_TYPES.length-imported.length)+' arma(s) sem modelo');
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
  FieldKit.seedEquipment(game);Expedition.setup(game);game.locationLabels=scene.children.filter(o=>o.userData.ownedLocationTexture);
  options.rivalStage?.(6);
  BattleEvents.init(game);FZ2Modes.setup(game);if(game.training)BattleEvents.training(game);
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
  const id=options?.mode==='territorial'?'territorial':options?.training?'costa':Object.hasOwn(BATTLE_MAPS,options?.mapId)?options.mapId:battlePreferences().mapId;
  await step('Preparando '+BATTLE_MAPS[id].name);
  await FortzoneCoast.load();

  signal?.throwIfAborted();
  for(const stage of buildMatchSteps(options))await step(stage);
  // 2.5: a linha que havia aqui dependia de renderer.compileAsync, que esta
  // versao do three nao tem -- nunca rodou, e todo shader era montado em jogo.
  if(game)await FZ2Aquece.rodar(onStage,signal);
  signal?.throwIfAborted();
 }catch(e){
  if(game&&!friendBattle){disposeBattleScene(game);game=null;}
  throw e;
 }finally{matchPreparing=false;}
};
window.quitToMenu = function () {
  if(game?.survival)FZ22Survival.save(game);FZ22Survival.hide();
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
  h.destroyed=true;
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
 if(['ground','cloth','shield'].includes(kind))FZ2FX.impact(kind,x,y,z);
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
 if(!game?.player||!dir||game.particles.length>490)return;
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
  tracer(mesh,dir,weapon.speed);mesh.scale.setScalar(weapon.typeId==='rpg'?4:1);
  game.scene.add(mesh);
  game.projectiles.push({
    mesh,
    vel: dir.clone().multiplyScalar(weapon.speed*(friendBattle?1:FZ2Combat.VEL)),
    damage: weapon.damage,stats:friendBattle?null:FZ2Combat.stats(weapon),
    owner,weaponId:weapon.typeId,origin:muzzle.clone(),rocket:weapon.typeId==='rpg',
    life: weapon.life || 2,
  });
}

// dispara uma arma: escopeta solta vários balins, as outras 1 projétil.
// spreadMult < 1 deixa o tiro mais preciso (usado pelo jogador)
function fireWeapon(owner, muzzle, baseDir, weapon, spreadMult = 1) {
  if(weaponClass(weapon)==='melee')return;
  if(owner instanceof Bot)owner.shotAt=performance.now();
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

const FZ_FORWARD=new THREE.Vector3(0,0,1);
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
    if(p.rocket){p.smokeClock=(p.smokeClock||0)+dt;if(p.smokeClock>.05){p.smokeClock=0;const q=p.mesh.position;if(q.distanceToSquared(game.player.pos)<16000)FZ2FX.smoke(q.x,q.y,q.z,.35);}}
    if(p.bomb)p.vel.y-=9.8*dt;
    if(p.rocket&&p.vehicleShot)FZ31Aviacao.guia(p,dt);
    if(p.stats){p.vel.y-=9.8*p.stats.drop*dt;p.mesh.quaternion.setFromUnitVectors(FZ_FORWARD,p.vel.clone().normalize());}
    let dead = p.life <= 0;

    const steps = Math.max(1, Math.ceil((p.vel.length() * dt) / .25));
    const stepV = p.vel.clone().multiplyScalar(dt / steps);
    const bicho=p.damage>0&&typeof CostaNature!=='undefined'?CostaNature.mira(p.mesh.position,p.vel,dt):null;

    for (let s = 0; s < steps && !dead; s++) {
      p.mesh.position.add(stepV);
      const px = p.mesh.position.x;
      const py = p.mesh.position.y;
      const pz = p.mesh.position.z;

      if(Expedition.hit(game,p,px,py,pz)){dead=true;break;}
      if(bicho&&(s+1)/steps>=bicho.em){CostaNature.fere(bicho.alvo,p.damage);recordImpact('cloth',px,py,pz);dead=true;break;}
      if (Math.abs(px) > HALF_WORLD || Math.abs(pz) > HALF_WORLD || py <= (activeMapId==='serra'?arenaGroundBase(px,pz):terrainHeight(px, pz)) || BattleAssets.solidAt(px,pz,py)) {
        recordImpact('ground',px,py,pz);
        dead = true;
        break;
      }
      if(py<.02&&!p.wet&&terrainHeight(px,pz)<-.35){p.wet=true;FZ2FX.splash(px,pz);p.damage*=.45;p.vel.multiplyScalar(.45);}

      if(game.training&&p.owner===game.player&&stepV.x!==0){
        for(const t of game.rangeTargets||[]){
          const q=t.mesh.position,u=(px-q.x)/stepV.x;
          if(u<0||u>1)continue;
          const hit=rangeHit(py-stepV.y*u-q.y,pz-stepV.z*u-q.z,p.damage);
          if(!hit)continue;
          t.flash=game.rangeClock+.13;
          recordImpact('metal',q.x,py-stepV.y*u,pz-stepV.z*u);
          addKillfeed('Alvo · '+hit.name+' · '+hit.damage+' de dano');
          dead=true;break;
        }
        if(dead)break;
      }

      for (const a of nearbyColliders(game.worldColliders,px,pz,.15)) {
        if (py <= a.top && (!(a.coastRock||a.mineRoof)||py<=a.surfaceY(px,pz)) && (!Number.isFinite(a.bottom)||py>=a.bottom) && circleRectOverlapXZ(px, pz, 0.15, a)) {
          if(a.removed||(p.vehicleShot||p.canhao)&&a.vehicleId===p.owner.vehicleId)continue;
          if(a.warStructure&&(p.vehicleShot||p.rocket)){FZ311War.structureDamage(game,a,p.damage);dead=true;break;}
          if(p.arcadeSurfaces?.has(a))continue;
          if(a.door){
            const d=a.door,kind=d.material;
            d.damage(p.damage);FZ2FX.impact(kind,px,py,pz);recordImpact(kind,px,py,pz);
            if(arcadePenetrate(p,a,kind))continue;
            dead=true;break;
          }
          if(a.arcadeMaterial&&arcadePenetrate(p,a,a.arcadeMaterial)){FZ2FX.impact(a.arcadeMaterial,px,py,pz);recordImpact(a.arcadeMaterial,px,py,pz);continue;}
          if(Number.isInteger(a.vehicleId)){p.vehicleHit=a.vehicleId;BattleVehicles.hit(game.vehicles[a.vehicleId],p.damage,px,py,pz,p.owner);}
          else if(a.pump)AudioSys.fleet('metal',{x:px,y:py,z:pz});
          if(a.fragile){
           FZ2Destroy.damage(a,p.damage,p.owner);
           const kind=arcadeSurface(a);
           if(arcadePenetrate(p,a,kind)){recordImpact(kind,px,py,pz);continue;}
          }
          FZ2FX.hole(a,px,py,pz,Number.isInteger(a.vehicleId)||a.pump?'metal':a.tree||a.fragile?.kind==='caixa'?'wood':'stone');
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
          if(p.damage>0){p.directHit=e;const head=py>=e.pos.y+e.height*.82,leg=py<e.pos.y+e.height*.42;damageEntity(e,p.damage*(p.stats?FZ2Combat.headshot(p.stats,head,leg)*FZ2Combat.falloff(p,p.origin.distanceTo(p.mesh.position)):1),p.owner,true,p.weaponId,head,p.origin);}
          dead = true;
          break;
        }
      }
    }

    if (dead) {
      if((p.vehicleShot||p.rocket)&&p.life>0){const q=p.mesh.position;FZ2FX.explosion(q.x,q.y,q.z,p.rocket?5:3);AudioSys.play("grenadeBlast",q);FZ311War.blast(game,q,p.rocket?100:125,p.rocket?5:7);
       if(p.rocket||p.vehicleShot){for(const e of livingEntities()){const d=e.pos.distanceTo(q);if(d<5&&e!==p.directHit&&!FZ2Bots.same(p.owner,e))damageEntity(e,Math.max(0,60*(1-d/5)),p.owner,true,'rpg',false,q);}
        for(const v of game.vehicles){if(v.destroyed)continue;const d=v.group.position.distanceTo(q);if(d<7&&v.index!==p.vehicleHit){v.fzHit={by:p.owner,at:game.events.time};BattleVehicles.damage(v,Math.max(0,95*(1-d/7)));}}}
      }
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
  if(game?.survival){FZ22Survival.save(game);window.FZ2Progress?.finish(won,false);return;}
  window.FZ2Progress?.finish(won,true);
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
  if(FZ2Bots.same(source,ent)||source!=='storm'&&FZ2Modes.shield(ent))return;
  if(!(dmg<900))dmg=9999;else if(source!=='storm')dmg*=FZ2Modes.damage(source,ent);
  if(typeof source==='string'&&source!=='storm'&&source!=='drowning')origin??=ent.pos;
  const before=Math.max(0,ent.hp)+Math.max(0,ent.shield||0);
  if(source!=='storm'&&source!=='drowning'&&ent.armorDamage)dmg=ent.armorDamage(dmg,head);
  // escudo azul absorve o dano primeiro (a tempestade ignora escudo)
  if (source !== 'storm' && source !== 'drowning' && (ent.shield || 0) > 0) {
    const absorbed = Math.min(ent.shield, dmg);
    ent.shield -= absorbed;
    dmg -= absorbed;
  }
  ent.hp -= dmg;
  if(source!=='storm'&&source!=='drowning')ent.char?.motion?.impact(head,dmg);
  if(source&&source.pos&&ent instanceof Bot)ent.reactToHit(source);
  if(fx&&source===game.player)AudioSys.play(head?'hitHead':'hitFlesh');
  BattleResults.impact(ent,source,Math.max(0,before-Math.max(0,ent.hp)-Math.max(0,ent.shield||0)),weaponId,head,ent.hp<=0,origin);
  if (fx) {
    ent.flash = 0.05;
    if (ent === game.player) AudioSys.play('hurt');
  }
  if (ent.hp <= 0) {
    ent.hp = 0;
    if(FZ2Modes.intercept(ent,source,weaponId,origin))return;
    window.FZ2Progress?.kill(source,ent,weaponId,head);
    BattleResults.elimination(ent,source,weaponId,origin);if(source?.matchStats)BattleEvents.credit(source,'kill',1);
    for(let i=0;i<4;i++)FZ2FX.impact('cloth',ent.pos.x,ent.pos.y+.6+i*.3,ent.pos.z);
    ent.die();if(ent.matchStats)ent.matchStats.placement=1+livingEntities().length;
    addKillfeed(
      source === 'storm'
        ? `${ent.name} ficou fora da zona`
        : source==='drowning'?`${ent.name} se afogou`:source==='fall'?`${ent.name} caiu de grande altura`:typeof source==='string'?`${ent.name} morreu em uma explosão`: `${source.name} ⟶ ${ent.name}`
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
  if((!input.pickupQueued||input.interactQueued)&&game.world?.doors)for(const door of [...(game.world.urban?.doorsAt(p.pos.x,p.pos.z)||game.world.doors),...(game.extraDoors||[])]){
    if(door.destroyed)continue;
    const distance=Math.hypot(Math.max(0,Math.abs(door.x-p.pos.x)-(door.garage||0)),door.z-p.pos.z);
    if(distance<Math.min(2.3,bestD)&&Math.abs(p.pos.y-door.y)<1.7){bestD=distance;game.interactTarget={kind:'door',obj:door};}
  }
  for (const c of BattleEvents.interactionChests()) {
    if (c.opened || !BattleEvents.active(c) || (input.pickupQueued&&!input.interactQueued) || Math.abs(c.baseY-p.pos.y)>2.2) continue;
    const d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z);
    if (d < bestD) {
      bestD = d;
      game.interactTarget = { kind: 'chest', obj: c };
    }
  }
  for (const pk of PickupGrid.near(game,p.pos.x,p.pos.z,3)) {
    if(input.interactQueued&&!input.pickupQueued||Math.abs(pk.baseY-p.pos.y)>2.2)continue;
    let d = Math.hypot(pk.x - p.pos.x, pk.z - p.pos.z);
    // Mao vazia pega a arma antes da municao que caiu junto dela.
    if(d<3&&pk.item?.kind==='weapon'&&(!p.slots[0]||!p.slots[1])&&p.gearKey?.(pk.item)<0)d=Math.max(0,d-1.4);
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
      if(d.garage&&d.open&&game.vehicles.some(v=>{const a=v.collider;return !v.destroyed&&a.minX<=d.x+d.garage&&a.maxX>=d.x-d.garage&&a.minZ<d.z+.25&&a.maxZ>d.z-.25;})){input.pickupQueued=input.interactQueued=false;return;}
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
    }else if(!p.slots.slice(2).some(s=>!s)&&!['helmet','vest','backpack','grenade'].includes(t.obj.item?.kind)){
      let m=document.getElementById('bolsaCheia');if(!m){m=document.createElement('div');m.id='bolsaCheia';m.setAttribute('role','status');m.style.cssText='position:fixed;left:50%;top:62%;transform:translateX(-50%);padding:8px 16px;background:#000c;color:#fff;font:600 15px/1.2 inherit;border-radius:3px;pointer-events:none;z-index:40';document.body.append(m);}
      m.textContent='Mochila cheia: solte algo no Tab';m.hidden=false;clearTimeout(m.timer);m.timer=setTimeout(()=>m.hidden=true,1800);
    }
    game.interactTarget = null;
  }
  input.pickupQueued = input.interactQueued = false;
}

// ---------- inventário (TAB) ----------
function toggleInventory(recapture=true) {
 if(!invOpen)document.getElementById('campoFiltro').value='';
  if (!game) return;
  hideInventoryTip();invOpen = !invOpen;if(!invOpen)closeMatchOptions();if(invOpen)bagFilter.value='';invPointer=null;clearInventoryDrag();document.getElementById('invItemMenu').hidden=true;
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
function inventorySignature(p){return JSON.stringify([FZ253.key(p),p.backpackLevel,p.activeSlot,p.armor,p.events?.grenade,p.events?.counts,p.slots.map(i=>i?[i.kind,i.name,i.usesLeft,i.durability,i.attachments]:null)]);}
function applyInventoryAction(action){
 if(action.kind==='attach'){
  const p=game.player,w=p.slots[action.to],part=p.slots[action.from];
  if(part?.kind==='attachment'&&w?.kind==='weapon'&&!attachmentPlan(w,part.id)){
   const msg=document.getElementById('partNotice');
   msg.textContent=(w.attachments&attachmentBit(part.id))?'Acessório já instalado.':part.name+' incompatível com '+w.name+'.';
   msg.hidden=false;clearTimeout(msg.timer);msg.timer=setTimeout(()=>msg.hidden=true,2800);
   return;
  }
 }
 if(friendBattle?.role==='guest'){friendBattle.sendInventory(action);return;}
 if(game.player.inventoryAction(action))renderInventory();
}
function useQuickHeal(stat){const p=game?.player;if(!p?.alive||p.phase!=='playing')return;const i=p.slots.findIndex(w=>w?.kind==='heal'&&w.stat===stat&&w.usesLeft>0&&(stat==='hp'?p.hp:p.shield)<w.cap);if(i>=0)applyInventoryAction({kind:'useHeal',from:i});}
function attachmentArt(bit){
 if(bit>4){
  const label=({8:'SUP',16:'COR',32:'RD',64:'HOLO',128:'2×',256:'3×',512:'6×',1024:'8×',2048:'15×'})[bit]||'';
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="9" width="42" height="30" rx="6" fill="none" stroke="currentColor"/><text x="24" y="28" text-anchor="middle" font-size="13" font-weight="bold" fill="currentColor">'+label+'</text></svg>';
 }
 return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+({1:'<path d="M5 17h10l4 5h10l5-7h8v20h-8l-5-7H19l-4 5H5z"/><ellipse cx="6" cy="25" rx="3" ry="8"/><path d="M20 28v9h12v-9M19 17v-4h9v7"/>',2:'<path d="M13 6h20v6H13zM15 12h16c-2 13 1 21 9 28l-13 5C17 35 13 25 15 12z"/><path d="M20 14c-1 12 3 21 10 28M25 14c-1 11 3 19 10 26"/>',4:'<path d="M9 7h30v9H9zM17 16h14v24q0 5-7 5t-7-5z"/><path d="M18 22h12M18 28h12M18 34h12M18 40h12"/>'}[bit])+'</svg>';}
function itemArt(it){
 if(!it)return '—';if(it.kind==='resource')return '<span style="color:'+it.color+';font-size:25px">◆</span>';
 if(game&&(it.id==='medkit'||it.typeId==='rpg'||it.kind==='grenade'&&it.id===0))return BattleInventoryArt.renderItem(it);
 if(invOpen&&['attachment','weapon','ammo','grenade','heal','helmet','vest','backpack'].includes(it.kind))return BattleInventoryArt.renderItem(it);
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
const inventoryTip=document.createElement('aside');
inventoryTip.id='itemTip';inventoryTip.hidden=true;inventoryTip.setAttribute('role','tooltip');document.body.append(inventoryTip);
function hideInventoryTip(){inventoryTip.hidden=true;}
function describeInventoryItem(node,it,floor=false){
 function place(e){if(inventoryTip.hidden)return;const w=inventoryTip.offsetWidth,h=inventoryTip.offsetHeight;inventoryTip.style.left=Math.max(6,e.clientX+w+22>innerWidth?e.clientX-w-16:e.clientX+16)+'px';inventoryTip.style.top=Math.max(6,Math.min(innerHeight-h-8,e.clientY-32))+'px';}
 node.removeAttribute('title');
 node.addEventListener('pointerenter',e=>{
  if(!invOpen||!game?.player||!it)return;
  const p=game.player,lines=[];
  if(it.kind==='weapon'){
   lines.push('Raridade · '+(it.rarity?.name||'—'));
   if(it.ammo!=null)lines.push((supplyTypes.get(it.typeId)?.label||'Munição')+' · '+it.ammo+' / '+magazineSize(it));
  }else if(it.kind==='heal'){
   lines.push('Recupera até '+it.heal+' de '+(it.stat==='hp'?'vida':'escudo')+' · '+it.castTime+' s.',it.usesLeft+' uso(s) disponível(is).');
  }else {const description=lootInfo(p,it);if(description)lines.push(description);}
  if(floor)lines.push('Clique para coletar.');
  inventoryTip.replaceChildren();const title=document.createElement('strong');title.textContent=it.name;inventoryTip.append(title);
  inventoryTip.insertAdjacentHTML('beforeend',itemArt(it));
  for(const line of lines){const t=document.createElement('div');t.textContent=line;inventoryTip.append(t);}
  inventoryTip.hidden=false;place(e);
 });
 node.addEventListener('pointermove',place);
 for(const ev of ['pointerleave','pointerdown','dragstart','contextmenu'])node.addEventListener(ev,hideInventoryTip);
}
function inventoryRightClick(e,p,i,it){
 e.preventDefault();e.stopPropagation();
 if(!invOpen||!it||game.player!==p||p.slots[i]!==it)return;
 document.getElementById('invItemMenu').hidden=true;
 if(it.kind==='heal')return applyInventoryAction({kind:'useHeal',from:i});
 if(it.kind==='attachment'){
  const w=p.weapon;
  if(w&&p.slots[p.activeSlot]===w)return applyInventoryAction({kind:'attach',from:i,to:p.activeSlot});
  return;
 }
 if(it.kind==='weapon'){
  const kit=p.quickKit(),gear=p.gearKey(it);
  if(kit.includes(i)){input.slotQueued=kit.indexOf(i);return;}
  const to=gear>=0?kit[gear]:[0,1].includes(p.activeSlot)?p.activeSlot:p.slots.slice(0,2).findIndex(v=>!v);
  if(to>=0)applyInventoryAction({kind:'swap',from:i,to});
 }else if(['helmet','vest'].includes(it.kind))applyInventoryAction({kind:'equipArmor',from:i});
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
 // 2.5: a mochila tinha um segundo WebGLRenderer. Na primeira vez que se
 // apertava Tab ele montava todos os shaders e subia de novo todas as texturas
 // do boneco: 4,5 s com o jogo parado. Agora quem desenha e o renderizador da
 // partida, num alvo a parte, com o que ja esta na placa.
 function getRenderer(){
  if(renderer3d)return renderer3d;
  const tela=document.createElement('canvas'),ctx=tela.getContext('2d',{willReadFrequently:true}),cor=new THREE.Color();let W=1,H=1;
  // RGBA8 fixo: com o formato sRGB automatico a copia do antisserrilhado falha e a imagem sai vazia.
  const alvo=new THREE.WebGLRenderTarget(1,1,{encoding:THREE.sRGBEncoding,internalFormat:'RGBA8',samples:4});alvo.isXRRenderTarget=true;
  renderer3d={alvo,domElement:tela,setSize(w,h){W=w;H=h;},render(scene,cam){
   alvo.setSize(W,H);
   const antes=renderer.getRenderTarget(),tom=renderer.toneMapping,sombra=renderer.shadowMap.autoUpdate,alfa=renderer.getClearAlpha(),limpa=renderer.autoClear;renderer.getClearColor(cor);
   const buf=new Uint8Array(W*H*4);
   try{
    renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;renderer.setClearColor(0,0);
    renderer.setRenderTarget(alvo);renderer.clear();renderer.render(scene,cam);renderer.readRenderTargetPixels(alvo,0,0,W,H,buf);
   }finally{renderer.setRenderTarget(antes);renderer.toneMapping=tom;renderer.shadowMap.autoUpdate=sombra;renderer.autoClear=limpa;renderer.setClearColor(cor,alfa);}
   tela.width=W;tela.height=H;const img=ctx.createImageData(W,H),d=img.data;
   for(let y=0;y<H;y++){const de=(H-1-y)*W*4,pa=y*W*4;for(let i=0;i<W*4;i+=4){const a=buf[de+i+3];if(!a)continue;const k=a<255?255/a:1;d[pa+i]=buf[de+i]*k;d[pa+i+1]=buf[de+i+1]*k;d[pa+i+2]=buf[de+i+2]*k;d[pa+i+3]=a;}}
   ctx.putImageData(img,0,0);
  }};
  return renderer3d;
 }
 // Deixa boneco, armas e itens da mochila prontos com a tela de carregamento
 // aberta. Os exemplares ficam guardados: sem dono, o shader seria jogado fora.
 let estoque=null;
 function aquece(p){
  if(estoque)return;
  estoque=new THREE.Scene();lights(estoque);const r=getRenderer(),cam=new THREE.PerspectiveCamera(35,1,.1,30);cam.position.set(0,1.4,6);cam.lookAt(0,1,0);
  const poe=f=>{try{const o=f();if(o)estoque.add(o);}catch(e){console.warn('Mochila',e);}};
  poe(()=>buildGunMesh(makeWeapon('fuzil',RARITIES[0]),undefined,true));poe(()=>buildGunMesh(makeWeapon('fuzil',RARITIES[0]),'selva',true));
  for(const f of [()=>makeAmmo('fuzil',30),()=>makeHeal('medkit'),()=>makeHeal('escudo'),()=>makeGrenade(1)])poe(()=>buildItemMesh(f()));
  for(const k of ['helmet','vest'])poe(()=>buildArmorMesh(makeArmor(k,1),'original'));poe(()=>buildBackpackMesh(1,'original'));
  estoque.traverse(o=>{o.frustumCulled=false;});r.setSize(64,64,false);const cenas=[estoque];
  const c=buildImportedCharacter(p.characterId);if(c){c.setCosmetics?.(p.cosmetics);const s=new THREE.Scene();lights(s);s.add(c.group);c.animate({dt:0,weapon:false});c.group.traverse(o=>{o.frustumCulled=false;});cenas.push(s);estoque.userData.boneco=c;}
  return {alvo:r.alvo,cam,cenas,desenha(){for(const s of cenas)r.render(s,cam);}};
 }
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
  const r=getRenderer(),cam=new THREE.PerspectiveCamera(35,w/h,.1,30);cam.position.set(0,1.48,Math.max(3.79,1.48/(w/h)));cam.lookAt(0,1.08,0);
  avatar.group.rotation.y=orbit;avatar.group.updateMatrixWorld(true);r.setSize(w,h,false);r.render(avatar.scene,cam);cv.getContext('2d').drawImage(r.domElement,0,0);
 }
 function sync(p){
  if(!invOpen)return;
  const levels=['helmet','vest','backpack'].map(k=>p.equipmentLevel(k)),key=JSON.stringify([p.characterId,...levels,battleCosmetics(p.cosmetics)]);
  if(key===avatarKey)return;clear();
  const c=buildImportedCharacter(p.characterId);if(!c)return;c.setCosmetics?.(p.cosmetics);
  const scene=new THREE.Scene();lights(scene);scene.add(c.group);c.animate({dt:0,weapon:false});
  for(const [i,kind]of ['helmet','vest','backpack'].entries())attachCharacterEquipment(c,kind,levels[i],p.cosmetics);
  avatar={group:c.group,scene,id:p.characterId,char:c};avatarKey=key;cv.dataset.character=p.characterId;cv.dataset.bakedArmor=String(!!c.bakedArmor);draw();
 }
 cv.addEventListener('pointerdown',e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(drag!==null){orbit+=(e.clientX-drag)*.014;drag=e.clientX;draw();}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>drag=null);
 new ResizeObserver(()=>{if(invOpen)draw();}).observe(cv);
 function renderItem(it){
  const key=JSON.stringify([it.kind,it.typeId,it.id,it.attachments,it.level,it.rarity?.idx,game.player.cosmetics?.weaponSkin,game.player.cosmetics?.weaponPaint]);
  if(!cache.has(key)){
   const scene=new THREE.Scene();lights(scene);
   const prefs=game.player.cosmetics||{};
   const prop=it.kind==='weapon'?buildGunMesh(it,prefs.weaponSkin,true,prefs.weaponPaint):buildItemMesh(it);
   scene.add(prop);prop.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(prop),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const side=it.kind==='weapon'||it.kind==='attachment'&&size.z>size.x;
   const span=Math.max(.06,size.y*1.26,(side?size.z:size.x)*.58,(side?size.x:size.z)*.62);
   const cam=new THREE.OrthographicCamera(-span,span,span/2,-span/2,.001,30);
   cam.position.copy(center).add(side?new THREE.Vector3(3,.48,.37):new THREE.Vector3(.84,.94,3));cam.lookAt(center);
   const r=getRenderer();r.setSize(224,112,false);r.render(scene,cam);
   cache.set(key,r.domElement.toDataURL());disposeScene(prop);
  }
  return '<img class="lootModel" alt="" src="'+cache.get(key)+'">';
 }
 async function catalog24(id,skin){
  const key='cabinet:'+id+':'+skin;if(cache.has(key))return cache.get(key);
  const scene=new THREE.Scene();lights(scene);
  const gun=id.startsWith('preview:'),prop=gun?buildGunMesh(makeWeapon(id.slice(8),RARITIES[0]),skin,true):id==='glider'?makeGlider(0x3fa7ff,skin):await BattleVehicles.previewVehicle(id,skin);
  scene.add(prop);prop.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(prop),center=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
  const span=Math.max(.08,s.x,s.y*1.45,s.z)*.64;
  const cam=new THREE.OrthographicCamera(-span,span,span*.63,-span*.63,.001,100);
  cam.position.copy(center).add((gun?new THREE.Vector3(3,.42,.2):new THREE.Vector3(2.5,1.15,1.6)).multiplyScalar(Math.max(1,span)));cam.lookAt(center);if(gun)cam.rotateZ(-.28);
  const r=getRenderer();r.setSize(192,121,false);r.render(scene,cam);cache.set(key,r.domElement.toDataURL());if(gun||id==='glider')disposeScene(prop);return cache.get(key);
 }
 return {aquece,catalog24,renderItem,icon,sync,clear,thumbnail,get id(){return avatar?.id},get equipment(){return avatar?['helmetMount','vestMount','packMount'].map(k=>avatar.char[k]?.children[0]?.userData.equipmentLevel||0):[]},get rotation(){return orbit}};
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
 if(collectNearbyInventory(p,...key,to))renderInventory();
 else {const title=document.querySelector('#invNearPanel h3');title.textContent='Verifique o espaço ou o nível';clearTimeout(title.reset21);title.reset21=setTimeout(()=>title.textContent='Chão',1700);}
}
function lootInfo(p,it){
 const guns=p.slots.slice(0,2),kind=it.kind;
 if(kind==='ammo'){
  const names=guns.filter(w=>w&&compatibleAmmo(it.id,w.typeId)).map(w=>w.name);
  return names.length?'Serve em '+names.join(' / '):'Sem arma compatível';
 }
 if(kind==='helmet'||kind==='vest'||kind==='backpack'){
  const level=p.equipmentLevel(kind);
  return (it.level>level?'↑ Melhoria':it.level===level?'Mesmo nível':'↓ Inferior')+(kind==='backpack'?'':' · '+armorPercent(it)+'% intacto');
 }
 if(kind==='weapon'&&it.looseMag&&!(it.attachments&2))return 'Sem carregador · monte no TAB';
 if(kind==='weapon')return it.rarity?.name+' · '+it.ammo+'/'+magazineSize(it);
 if(kind==='heal')return it.usesLeft+' uso(s)';if(kind==='resource')return 'Recurso · '+it.qty+' un.';
 return it.rarity?.name||'';
}
function renderNearbyInventory(p){
 const list=document.getElementById('invNearby');if(!list)return;
 hideInventoryTip();list.replaceChildren();
 const filter=document.getElementById('campoFiltro');filter.onchange=()=>renderNearbyInventory(p);
 const items=nearbyInventoryItems(p).filter(pk=>{
  const i=pk.item;
  switch(filter.value){
   case 'bot':return pk.fromBot;
   case 'fit':return i.kind==='ammo'&&p.slots.slice(0,2).some(w=>w&&compatibleAmmo(i.id,w.typeId));
   case 'armor':return ['vest','helmet','backpack'].includes(i.kind);
   case 'weapon':return ['weapon','attachment'].includes(i.kind);
   case 'heal':return i.kind==='heal';
   default:return true;
  }
 });nearbySignature=nearbyInventorySignature(p);
 if(!items.length){list.textContent=filter.value?'Nenhum item nesta categoria':'Nenhum item próximo';return;}
 for(const pk of items){
  const button=document.createElement('button');button.type='button';button.className='nearbyItem';
  const icon=document.createElement('span');icon.className='invIcon';icon.innerHTML=itemArt(pk.item);
  const label=document.createElement('b');label.textContent=pk.item.name||'Item';
  const distance=document.createElement('small');distance.textContent=Math.hypot(pk.x-p.pos.x,pk.z-p.pos.z).toFixed(1)+' m';
  const details=document.createElement('span');details.className='nearbyDetails';const rarity=document.createElement('small');rarity.textContent=lootInfo(p,pk.item);if(pk.fromBot){button.classList.add('campoDrop');distance.textContent='Bot · '+distance.textContent;}rarity.style.color=pk.item.color||'#a9c6d2';details.append(label,rarity,distance);button.append(icon,details);button.title=pk.item.name;
  const key=[pk.x,pk.z,pk.baseY,pk.item.name];
  button.onclick=()=>requestNearbyPickup(p,key);button.oncontextmenu=e=>{e.preventDefault();requestNearbyPickup(p,key);};
  button.draggable=true;button.ondragstart=e=>{nearbyDrag={p,key};e.dataTransfer?.setData('text/plain','nearby');};button.ondragend=()=>{nearbyDrag=null;};
  describeInventoryItem(button,pk.item,true);list.append(button);
 }
}
const orderItems=document.getElementById('orderItems');
orderItems.onclick=()=>{orderItems.textContent=orderItems.textContent==='TIPO'?'ORDEM':'TIPO';if(invOpen)renderInventory();};
document.getElementById('showModel').onchange=e=>el.inventory.classList.toggle('showBody',e.target.checked);
function renderInventory(){
 hideInventoryTip();
 const p=game.player;renderNearbyInventory(p);FZ253.bag(p);_invSignature=inventorySignature(p);el.invSlots.replaceChildren();const quick=document.getElementById('invEquipped');quick.replaceChildren();
 const kit=p.quickKit();let freeSlotShown=false;
 const count=p.slots.slice(2).filter(Boolean).length,bag=document.getElementById('bagInfo');
 bag.querySelector('strong').textContent=p.backpackLevel?'Mochila '+p.backpackLevel:'Sem mochila';
 bag.querySelector('small').textContent=(count*10)+' / '+((p.slots.length-2)*10)+' un. · '+((p.slots.length-2-count)*10)+' livres';bag.querySelector('span')?.remove();
 const meter=bag.querySelector('progress');meter.max=p.slots.length-2;meter.value=count;meter.style.setProperty('--meter-color',storageColor(count,meter.max));meter.setAttribute('aria-label',count+' usados, '+(meter.max-count)+' livres');equipmentInventoryControls(bag,p,'backpack');if(invOpen)BattleInventoryArt.icon(bag,'backpack',p.backpackLevel,p.cosmetics);
 for(let i=0;i<p.slots.length;i++){
  const it=p.slots[i],cell=document.createElement('div');
  cell.className='invCell'+(i===p.activeSlot?' active':'');cell.dataset.idx=i;const n=kit.indexOf(i),ready=n>=0;cell.dataset.quick=String(ready);cell.draggable=!!it;
  if(ready){cell.dataset.key=String(n+1);cell.style.order=n;}else{
   if(orderItems.textContent==='TIPO'){const rank=['heal','ammo','attachment','weapon','helmet','vest','backpack','resource'].indexOf(it?.kind);cell.style.order=it?(rank<0?8:rank):99;}
   if(!it&&!freeSlotShown){cell.classList.add('invFreeSlot');freeSlotShown=true;}
  }
  const category=['helmet','vest','backpack'].includes(it?.kind)?'equipment':it?.kind;
  cell.hidden=!ready&&!!bagFilter.value&&category!==bagFilter.value;
  const tag=document.createElement('span');tag.textContent=ready?String(n+1):'Mochila '+(i-1);cell.append(tag);
  const icon=document.createElement('span');icon.className='invIcon';icon.innerHTML=itemArt(it);cell.append(icon);
  const label=document.createElement('b');label.textContent=it?.name||'Vazio';if(it?.kind==='heal'&&it.usesLeft>1)label.textContent+=' ×'+it.usesLeft;cell.append(label);
  if(it){cell.style.borderColor=it.color;cell.title=[it.name,lootInfo(p,it)].filter(Boolean).join(' · ');if(it.kind==='weapon'&&it.attachments){const a=document.createElement('small');a.textContent=partIDs.filter(i=>it.attachments&attachmentBit(i)).map(i=>ARMORY_PARTS[i]).join(' · ');cell.append(a);}}
  if(ready&&it?.kind==='weapon'){
    cell.classList.add('invWeaponCard');
    const identity=document.createElement('div');identity.className='invWeaponIdentity';
    while(cell.firstChild)identity.append(cell.firstChild);
    const rarity=document.createElement('small');rarity.className='invWeaponRarity';rarity.textContent=it.rarity.name;rarity.style.color=it.color;identity.append(rarity);
    const ammo=createWeaponAmmo();syncWeaponAmmo(ammo,it);cell.append(identity,ammo);
    const sockets=document.createElement('div');sockets.className='invAttachmentSlots';
    const sight=opticID(it.attachments)||'optic';
    for(const id of n===3?[]:n===2?[sight]:[sight,'magazine','grip','suppressor','stock']){
      const bit=attachmentBit(id),name=ARMORY_PARTS[id];
      if(id!==sight&&bit>4&&!(it.attachments&bit))continue;
      if(bit>4)sockets.style.flexWrap='wrap';
      const socket=document.createElement('span');socket.className='invAttachmentSlot';socket.dataset.filled=String(!!(it.attachments&bit));socket.title=name+(it.attachments&bit?' · instalado':' · vazio');socket.innerHTML=it.attachments&bit?itemArt(makeAttachment(id)):attachmentArt(bit);socket.setAttribute('aria-label',socket.title);
      if(it.attachments&bit){
        socket.draggable=true;socket.tabIndex=0;socket.setAttribute('role','button');
        const detach=e=>{
          e.preventDefault();e.stopPropagation();
          if(!invOpen||game.player!==p||p.slots[i]!==it||!(it.attachments&bit))return;
          applyInventoryAction({kind:'detach',from:i,id});
        };
        socket.onclick=detach;socket.oncontextmenu=detach;socket.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();detach(e);}};socket.ondblclick=e=>e.stopPropagation();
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
  if(it)describeInventoryItem(cell,it);
  cell.addEventListener('contextmenu',e=>inventoryRightClick(e,p,i,it));
  cell.addEventListener('dblclick',()=>{if(!it)return;if(['helmet','vest'].includes(it.kind))applyInventoryAction({kind:'equipArmor',from:i});else if(it.kind==='heal')applyInventoryAction({kind:'useHeal',from:i});else if(it.kind==='attachment'){if(p.weapon)applyInventoryAction({kind:'attach',from:i,to:p.activeSlot});}else if(ready){input.slotQueued=n;}else if(i>=2){const empty=p.slots.slice(0,2).findIndex(s=>!s);applyInventoryAction({kind:'swap',from:i,to:empty>=0?empty:Math.max(0,p.activeSlot)});}});
  (ready?quick:el.invSlots).appendChild(cell);
 }
 for(const [n,label] of [[3,'3   Pistola'],[4,'4   Corpo a corpo'],[5,keyName(binds.grenade)+'   Arremesso']]){
  if(n<5&&kit[n-1]>=0)continue;
  const row=document.createElement('div');row.className='invCell reserve';row.dataset.key=n;row.style.order=n-1;row.textContent=label;
  if(n===5){const id=p.events?.grenade??0,qty=p.events?.counts?.[id]||0;if(qty){const grenade=makeGrenade(id);row.textContent=keyName(binds.grenade)+'   '+grenade.name+' ×'+qty;const icon=document.createElement('span');icon.className='invIcon';icon.innerHTML=itemArt(grenade);row.append(icon);describeInventoryItem(row,grenade);}}
  quick.append(row);
 }
 for(const kind of ['helmet','vest']){
 const target=document.getElementById('inv-'+kind),a=p.armor[kind]?.durability>0?p.armor[kind]:null;target.innerHTML='<div><b>'+(kind==='helmet'?'Capacete':'Colete')+(a?' '+a.level:' · vazio')+'</b><small>Durabilidade '+(a?Math.ceil(a.durability)+'/'+armorMax(kind,a.level)+' · '+Math.round(100*ARMOR_REDUCTION[a.level])+'% proteção':'0')+'</small><progress max="100" value="'+armorPercent(a)+'"></progress></div>';
 target.querySelector('progress').style.setProperty('--meter-color',durabilityColor(armorPercent(a)));equipmentInventoryControls(target,p,kind);if(invOpen)BattleInventoryArt.icon(target,kind,a?.level||0,p.cosmetics);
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
 state.ads=smooth(state.ads??0,opt.aim?1:0,22);state.saca=Math.min(1,(state.saca??0)+dt/.62);state.step=opt.stridePhase??(state.step??0)+dt*(opt.running?12:7);state.move=smooth(state.move??0,opt.moving?1:0,9);
 const progress=opt.reload>0?clamp(1-opt.reload/1.3,0,1):0;
 const turn=THREE.MathUtils.smoothstep(progress,0,.2)*(1-THREE.MathUtils.smoothstep(progress,.82,1));
 const move=state.move*(1-state.ads*.92),bob=Math.sin(state.step)*move;
 const lift=Math.cos(state.step*2)*move*.006;
 return {ads:state.ads,bob:bob*.009,lift,tilt:bob*.014,turn,saca:state.saca};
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
  // Sacando ou recarregando as maos saem de quadro de proposito; a lente nao
  // pode correr atras delas.
  if(depth>.05&&!(pose.saca<1)&&!(o.reload>0))limit=Math.min(limit,(-wrist.y+hands.cuff*axis.y-.032)/depth);
 }
 const tangent=(Math.max(base*.75,limit)+.178*wide)*(1-.15*narrow);
 const zoom=Math.tan(THREE.MathUtils.degToRad(cam.fov)*.5)/tangent;
 group.scale.set(zoom,zoom,1);
}
/* 2.5: o clarao em primeira pessoa era uma esfera amarela lisa na ponta do
   cano. Agora sao tres laminas: uma estrela de frente e duas linguas de fogo
   cruzadas ao longo do cano, desenhadas uma vez so numa textura pequena. */
let _clarao=null;
function claraoDoCano(){
 if(_clarao)return _clarao;
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
 const brilho=(cx,cy,r,cores)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,r);cores.forEach(([p,k])=>g.addColorStop(p,k));x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);};
 x.globalCompositeOperation='lighter';
 brilho(64,64,46,[[0,'rgba(255,244,214,1)'],[.25,'rgba(255,196,96,.75)'],[.6,'rgba(255,120,30,.22)'],[1,'rgba(255,80,10,0)']]);
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7+.35*Math.sin(i*5.1),l=40+20*Math.abs(Math.sin(i*2.3)),w=5+3*Math.abs(Math.cos(i*3.7));
  x.save();x.translate(64,64);x.rotate(a);const g=x.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,232,180,.95)');g.addColorStop(.5,'rgba(255,160,60,.55)');g.addColorStop(1,'rgba(255,90,20,0)');
  x.fillStyle=g;x.beginPath();x.moveTo(0,-w);x.quadraticCurveTo(l*.5,-w*.5,l,0);x.quadraticCurveTo(l*.5,w*.5,0,w);x.fill();x.restore();
 }
 for(const [w,k0,k1] of [[30,'rgba(255,120,30,.55)','rgba(255,70,10,0)'],[19,'rgba(255,186,90,.8)','rgba(255,110,30,0)'],[9,'rgba(255,246,220,1)','rgba(255,190,90,0)']]){
  const g=x.createLinearGradient(130,0,130+90+w,0);g.addColorStop(0,k0);g.addColorStop(1,k1);x.fillStyle=g;
  x.beginPath();x.moveTo(130,64);x.bezierCurveTo(142,64-w,175,64-w*.9,222,64);x.bezierCurveTo(175,64+w*.9,142,64+w,130,64);x.fill();
 }
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
 const P=[],U=[],I=[];
 const lamina=(a,b,c2,d,u0,u1)=>{const n=P.length/3;P.push(...a,...b,...c2,...d);U.push(u0,0,u1,0,u1,1,u0,1);I.push(n,n+1,n+2,n,n+2,n+3);};
 lamina([-.5,-.5,.02],[.5,-.5,.02],[.5,.5,.02],[-.5,.5,.02],0,.5);
 lamina([0,-.36,0],[0,-.36,1],[0,.36,1],[0,.36,0],.5,1);lamina([-.36,0,0],[-.36,0,1],[.36,0,1],[.36,0,0],.5,1);
 // A lingua horizontal nasce no cano: u corre com z.
 for(const [k,u,v] of [[8,.5,0],[9,1,0],[10,1,1],[11,.5,1]]){U[2*k]=u;U[2*k+1]=v;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
 return _clarao={geometry:g,map:t};
}
// Use the same terrain and solid colliders as movement (not a screen-space guess).
function equipmentBlocked(q,baseY,r=.065){
 if(q.y-r<groundAt(q.x,q.z,baseY+.22))return true;
 return BattleAssets.solidAt(q.x,q.z,q.y,r)||nearbyColliders(game.worldColliders,q.x,q.z,r).some(a=>!a.removed&&!a.supportOnly&&q.y-r<coastContact(a,q.x,q.z,r)&&q.y+r>=(a.bottom??-Infinity)&&circleRectOverlapXZ(q.x,q.z,r,a));
}
function equipmentLineClear(a,b,baseY,r=.055){
 const q=new THREE.Vector3(),steps=Math.max(1,Math.ceil(a.distanceTo(b)/.105));
 for(let i=0;i<=steps;i++)if(equipmentBlocked(q.copy(a).lerp(b,i/steps),baseY,r))return false;
 return true;
}
// Fit the optical image to the real rear glass rather than a floating HUD circle.
function mountOpticalGlass(held,it){
 if(sightPower(it)<=1)return null;
 const glass=held.children.find(o=>o.name==='Vidro'&&o.userData.fzAcessorio);
 if(!glass?.geometry)return null;
 const pos=glass.geometry.attributes.position;glass.geometry.computeBoundingBox();
 const rear=glass.geometry.boundingBox.min.z,box=new THREE.Box3(),v=new THREE.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);if(v.z<=rear+.004)box.expandByPoint(v);}
 if(box.isEmpty())return null;
 const radius=Math.min(box.max.x-box.min.x,box.max.y-box.min.y)*.5;
 if(!(radius>.005))return null;
 const center=box.getCenter(v);center.z=rear-.0016;
 const lens=new THREE.Mesh(new THREE.CircleGeometry(radius*.99,64),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:true,depthWrite:true}));
 lens.name='FZ_opticalGlass';lens.position.copy(center);lens.rotation.y=Math.PI;lens.visible=false;glass.add(lens);
 const cv=document.createElement('canvas');cv.width=cv.height=512;const ctx=cv.getContext('2d');
 ctx.clearRect(0,0,512,512);ctx.strokeStyle='#10191d';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(14,256);ctx.lineTo(250,256);ctx.moveTo(262,256);ctx.lineTo(498,256);ctx.moveTo(256,14);ctx.lineTo(256,250);ctx.moveTo(256,262);ctx.lineTo(256,498);ctx.stroke();
 ctx.beginPath();for(let i=-4;i<=4;i++)if(i){const x=256+i*30;ctx.moveTo(x,250);ctx.lineTo(x,262);if(i>0){const y=256+i*30;ctx.moveTo(250,y);ctx.lineTo(262,y);}}ctx.stroke();
 ctx.fillStyle='#ec5656';ctx.beginPath();ctx.arc(256,256,2.8,0,Math.PI*2);ctx.fill();
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const reticle=new THREE.Mesh(new THREE.CircleGeometry(radius*.99,64),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
 reticle.name='FZ_opticalReticle';reticle.userData.ownedLocationTexture=true;reticle.position.z=.0005;lens.add(reticle);reticle.renderOrder=1020;lens.renderOrder=1015;
 return {lens,radius,glass,reticle};
}
function updateFirstPersonView(dt=.016){
 if(game.player.char.pilot&&game.player.visualItem()?.kind!=='weapon'){if(game.fpView)game.fpView.group.visible=false;return;}
 const p=game.player,swimming=true&&p.pos.y<-.87,visible=p.alive&&p.phase==='playing'&&(p.firstPerson||sniperAiming()||(standardAiming()&&!p.shoulderView))&&!BattleVehicles.current(p);
 if(!visible){if(game.fpView)game.fpView.group.visible=false;return;}
 const climbing=p.char.kiq&&(p.traversal||p.remoteLedge);
 const it=swimming||climbing?null:p.visualItem(),key=it?it.kind+':'+(it.typeId??it.id??it.name)+':'+(it.attachments||0)+':'+(it.rarity?.idx??'')+':'+((p.cosmetics?.weaponSkin||'original')+(p.cosmetics?.weaponPaint||'')):'unarmed';
 const appearance=JSON.stringify([p.characterId,PilotStyle.clean(p.cosmetics),p.cosmetics?.clothesMask,p.cosmetics?.shirtSkin,p.cosmetics?.glovesSkin,p.cosmetics?.appearance]);
 const viewKey=key+appearance;
 if(!game.fpView||game.fpView.key!==viewKey){
  if(game.fpView){game.scene.remove(game.fpView.group);disposeScene(game.fpView.group);}
  const group=new THREE.Group(),held=it?(it.kind==='weapon'?buildGunMesh(it,p.cosmetics?.weaponSkin,true,p.cosmetics?.weaponPaint):it.kind==='heal'?buildHealMesh(it,true):buildItemMesh(it)):new THREE.Group();
  group.add(held);
  // Anatomical finger and forearm surfaces are positioned at the held visual model.
  // Own the viewmodel materials; imported weapon templates also serve world pickups.
  held.traverse(o=>{if(!o.isMesh)return;const shared=o.userData.sharedBattleMaterial;
   if(shared){o.material=Array.isArray(o.material)?o.material.map(m=>FZ2Estampas.copia(m)):FZ2Estampas.copia(o.material);o.userData.sharedBattleMaterial=false;}
   o.renderOrder=1000;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){m.depthTest=true;m.depthWrite=true;}
  });
  const hands=FortzoneModels.viewHands(group,held,it,battleCosmetics(p.cosmetics),p.characterId);
  game.scene.add(group);const muzzle=held.getObjectByName('FZ_muzzle');
  let flash;
  if(muzzle){
   flash=new THREE.Mesh(claraoDoCano().geometry,new THREE.MeshBasicMaterial({map:claraoDoCano().map,transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
   flash.userData.sharedBattleGeometry=true;flash.renderOrder=1010;flash.visible=false;muzzle.add(flash);
  }
  game.fpView={group,held,hands,flash,optical:mountOpticalGlass(held,it),key:viewKey,motion:{ads:standardAiming()||sniperAiming()?1:0,saca:0}};
 }
 const {group,hands,motion,optical}=game.fpView;
 const scoped=sniperAiming()&&!!optical;
 if(optical)optical.lens.visible=scoped;
 group.visible=true;group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);
 const opt={dt,swimming,cast:visibleCast(p),prone:p.prone,crouch:p.crouching,air:!p.onGround,vy:p.vy,ledge:p.ledge||p.remoteLedge,kiq:p.char?.kiq,stridePhase:p.char?.stridePhase,pickup:p.onGround&&!p.prone?Math.sin(Math.PI*(p.pickupT||0)/.52):0,aim:standardAiming()||scoped,moving:p.walking,running:p.running,guard:p.fistGuard&&p.canGuard(),
  swing:p.swingT,punch:p.punchT,punchSide:p.punchSide,weapon:it?.kind==='weapon',reload:it?.kind==='weapon'?it.reload:0,fov:FortzoneSettings.get('fpp')};
 const kick=it?.kind==='weapon'?Math.max(0,1-(performance.now()-(p.shotAt??-1e6))/135):0;
 const pose=battleViewPose(motion,opt);
 if(it?.kind==='weapon'){
  // 2.5: coice, ferrolho e ferrolho manual contados a partir do tiro.
  const desde=(performance.now()-(p.shotAt??-1e6))/1000,classe=weaponClass(it);
  opt.secou=!!it.secou;opt.atirouAte=(p.shotAt??-1e6)+450;
  pose.tiro=desde/.42;pose.coice={sniper:2.1,escopeta:2,revolver:1.7,pistola:1.25,lmg:1.15,smg:.7}[classe]||1;
  pose.ferrolho=desde<.09?Math.sin(Math.PI*Math.min(1,desde/.09)):0;
  if(classe==='sniper'&&WEAPON_TYPES.find(t=>t.id===it.typeId)?.fireRate>1){
   const s=THREE.MathUtils.smoothstep;
   pose.puxa=s(desde,.22,.38)*(1-s(desde,.86,1.02));
   pose.ferrolho=s(desde,.40,.54)*(1-s(desde,.64,.80));
   pose.tilt-=.10*pose.puxa;
  }
 }
 applyViewFrame(group,hands,pose,opt,camera,it);
 if(p.char.pilot)group.rotateZ((p.lean||0)*.16);
 // A dedicated near-plane pass renders the weapon close to the eye without changing world depth precision.
 if(scoped){
  group.scale.set(1.32,1.32,1);group.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const point=optical.lens.getWorldPosition(new THREE.Vector3()),depth=optical.radius*game.fpView.held.scale.x*1.32/(Math.tan(camera.fov*Math.PI/360)*.53);
  const target=new THREE.Vector3(0,0,-Math.max(.024,depth)).applyMatrix4(camera.matrixWorld);
  group.position.add(target.sub(point));group.updateMatrixWorld(true);
 }
 if(opt.weapon){
  const held=game.fpView.held,g=held.getObjectByName('FZ_grip'),m=held.getObjectByName('FZ_muzzle'),s=held.getObjectByName('FZ_support');
  const original=group.position.clone(),size=group.scale.clone(),q=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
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
  // Contract the viewmodel along eye rays. A point and its projection keep
  // the same screen coordinates, including the glass, reticle and wrists.
  let fit=clear();
  if(!fit){
   const eye=camera.getWorldPosition(new THREE.Vector3());
   for(const ratio of [.90,.78,.65,.52,.40,.30,.22,.16]){
    group.position.copy(eye).lerp(original,ratio);
    group.scale.copy(size).multiplyScalar(ratio);
    if(clear()){fit=true;break;}
   }
  }
  group.visible=fit;
 }
 const flash=game.fpView.flash;
 if(flash){
  const power=(it.attachments&8||it.typeId==='vss'?.07:{sniper:.42,escopeta:.46,lmg:.36,pistola:.22,revolver:.32,smg:.24}[weaponClass(it)]||.31);
  const novo=motion.ultimoTiro!==p.shotAt;motion.ultimoTiro=p.shotAt;
  if(novo){motion.giro=Math.random()*6.28;motion.tam=.8+Math.random()*.45;}
  // Dois ou tres quadros: mais do que isso e o clarao vira lampada acesa.
  const t=(performance.now()-(p.shotAt??-1e6))/1000;
  flash.visible=t<.055;flash.material.opacity=1-t/.07;flash.rotation.z=motion.giro||0;
  const s=power*(motion.tam||1)*(1+t*6);flash.scale.set(s,s,s*1.5);
 }
}
// Orbit the aircraft independently of flight and parachute controls.

function flightCameraOffset(heading,view){
  const azimuth=heading+Math.atan2(16,-23)+view.yaw;
  const elevation=clamp(Math.atan2(10,Math.hypot(23,16))+view.pitch,-.75,1.35);
  const radius=1.45*Math.hypot(23,16,10),horizontal=radius*Math.cos(elevation);
  return new THREE.Vector3(Math.sin(azimuth)*horizontal,radius*Math.sin(elevation),Math.cos(azimuth)*horizontal);
}
function updateCamera(dt=0) {
  if(BattleEvents.spectatorCamera())return;
  const p = game.player;
  p.firstPerson=AnimePilot.preference()==='first'||!!game.pilotFirst;p.vehicleFirstPerson=false;
  const vehicle=BattleVehicles.current(p),localView=!p.friendRemote;
  const foot=p.phase==='playing'&&!vehicle,swimming=foot&&p.pos.y<-.87;
  const camH=swimming?1.22:foot?(p.eyeHeight??1.55):1.55;
  const target = vehicle?vehicle.group.position.clone().add(new THREE.Vector3(0,vehicle.height+.3,0)):new THREE.Vector3(p.pos.x, p.pos.y + camH, p.pos.z);
  // 2.5: escada sao 16 degraus de 20 cm e o corpo sobe cada um de uma vez.
  // Correndo, a camera saltava ate 30 vezes por segundo. O corpo continua
  // exato para a colisao; so o olho alcanca o degrau em uns 90 ms.
  const pisando=foot&&!swimming&&p.onGround&&!p.traversal;
  if(pisando&&p.pisouAntes){
   const salto=p.pos.y-p.olhoY;
   if(Math.abs(salto)>.035&&Math.abs(salto)<.8&&Math.abs(p.pos.y-terrainHeight(p.pos.x,p.pos.z))>.03)p.degrau=clamp((p.degrau||0)-salto,-.6,.6);
  }
  p.pisouAntes=pisando;p.olhoY=p.pos.y;
  p.degrau=pisando?(p.degrau||0)*Math.exp(-dt*11):0;
  if(!vehicle)target.y+=p.degrau;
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
    const center=game.bus.group.position;
    camera.position.copy(center).add(flightCameraOffset(game.bus.group.rotation.y,game.flightView));
    camera.lookAt(center);p.mesh.visible=false;return;
  }
  if(vehicle){
    if(AnimePilot.preference()==='first'&&!vehicle.jet&&!vehicle.tank&&!vehicle.helicopter){
      p.firstPerson=true;p.vehicleFirstPerson=true;p.char.firstPerson?.(true);p.mesh.visible=false;
      const eye=p.char.rig?.head?.getWorldPosition(new THREE.Vector3())||target.clone();
      eye.y+=.12;camera.position.copy(eye);camera.lookAt(eye.clone().addScaledVector(f,10));return;
    }
    p.char.firstPerson?.(false);p.mesh.visible=!(vehicle.tank||vehicle.jet||vehicle.helicopter);
    if(FZ31Aviacao.armado(vehicle)){FZ31Aviacao.camera31(vehicle,target,f);return;}
    const dist=Math.max(5,(vehicle.length||4)*1.6);
    camera.position.copy(target).addScaledVector(f,-dist);
    camera.position.y=Math.max(camera.position.y+2,terrainHeight(camera.position.x,camera.position.z)+1.2);
    camera.lookAt(target);return;
  }
  p.shoulderBlend=0;p.shoulderView=false;p.mesh.visible=false;
  if(p.char.pilot){
    p.mesh.visible=p.alive||!!p.corpo;p.char.firstPerson(p.alive&&p.firstPerson);
    if(p.firstPerson||sniperAiming()){
      p.mesh.updateMatrixWorld(true);const eye=p.char.rig.head.getWorldPosition(new THREE.Vector3());
      // Track head movement while the camera-space weapon keeps the stock behind the lens.
      eye.y+=.115;eye.addScaledVector(forwardVec(game.camYaw,0),.075);
      if(sniperAiming()||p.visualItem()?.kind==='weapon')p.mesh.visible=false;
      camera.position.copy(eye);camera.lookAt(eye.clone().addScaledVector(f,10));if(foot)camera.rotateZ((p.lean||0)*.095);return;
    }
  }
  if(!p.firstPerson&&!sniperAiming()&&(p.char.pilot||!standardAiming())){
    p.mesh.visible=p.alive||!!p.corpo;
    // Keep the shoulder camera inside the navigable space, shortening against walls.
    const anchor=new THREE.Vector3(p.pos.x,p.pos.y+(p.char.pilot?(swimming?1.22:p.prone?.39:p.crouching?.86:1.42):Math.max(.42,camH-.13)),p.pos.z);
    if(p.char.pilot&&foot)anchor.addScaledVector(right,-(p.lean||0)*(p.prone?.08:.2));
    const desired=anchor.clone().addScaledVector(f,p.crouching||p.prone?-2.35:-2.65).addScaledVector(right,.52);desired.y+=.36;
    const probe=anchor.clone();let best=anchor.clone();
    for(let i=1;i<=24;i++){
      probe.copy(anchor).lerp(desired,i/24);
      if(probe.y<(swimming?arenaActorGround(probe.x,probe.z,p.pos.y):terrainHeight(probe.x,probe.z))+.18||BattleAssets.solidAt(probe.x,probe.z,probe.y,.18)||nearbyColliders(game.worldColliders,probe.x,probe.z,.18).some(a=>!a.removed&&(!a.supportOnly||a.bridgeDeck)&&probe.y<coastContact(a,probe.x,probe.z,.18)+.18&&probe.y>=(a.bottom??-Infinity)-.18&&circleRectOverlapXZ(probe.x,probe.z,.18,a)))break;
      best.copy(probe);
    }
    p.shoulderView=true;camera.position.copy(best);camera.lookAt(anchor.clone().addScaledVector(f,16));return;
  }
  camera.position.copy(target);camera.lookAt(target.clone().addScaledVector(f,10));
  if(foot)camera.rotateZ((p.lean||0)*(p.char?.kiq?(p.prone?.09:.12):.235));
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
 const now=performance.now();
 for(const actor of [p,...game.bots,...(friendBattle?.humans||[]).filter(a=>a!==p)]){
  if(!actor.alive||actor.phase!=='playing'||actor.pos.distanceToSquared(p.pos)>1225||actor.vehicleId>=0||!Campo.stride(actor,now))continue;
  const water=actor.pos.y<-.87||(actor.pos.y<.30&&arenaMeshHeight(actor.pos.x,actor.pos.z)<0);
  const sound=water?'stepSwim':game.world?.stepSound?.(actor.pos)||'steps';
  if(water||sound==='stepWater'){if(!CostaWaterFX.readySplash())AudioSys.play('stepSwim',actor===p?null:actor.pos);}else AudioSys.play(sound,actor===p?null:actor.pos);

 }
 return {vehicle,motorPan,maxSpeed:audible?.max||(audible?.watercraft?24:32),continuous:!!(audible?.glider||audible?.watercraft||audible?.type==="scooter"),vehicleGain:vehicleGain*(own&&p.vehicleFirstPerson?.71:1),hz:audible?.hz,boost:audible?.boost};
}
// ---------- atualização ----------
function update(dt, t, safeDt=dt) {
  FZ253.tick(game);
  if(friendBattle?.role==='guest'){friendBattle.guestStep(dt,t);updateParticles(dt);BattleEvents.render(dt);BattleCoins.animate(dt);const p=game.player;AudioSys.setAmbience({wind:.1,storm:p.alive&&p.phase==='playing'&&!game.zone.contains(p.pos.x,p.pos.z),bus:p.phase==='bus'?1:BattleEvents.supplySound(),calm:p.phase==='playing',...positionalAmbience(p)});return;}
  game.frameColliders = frameCollisionList(game.worldColliders);
  orcamento.resta=1;  // bonecos detalhados por quadro; ver bots.js

  if (!game.matchEnded && !game.victory) {
    for(const human of friendBattle?.humans||[game.player])BattleResults.track(human,dt);
    updateBus(dt);

    // a zona só começa a fechar depois que o jogador pousa
    if (!game.training&&game.customRules?.storm!==false&&(friendBattle?friendBattle.humans.some(p=>p.alive&&p.phase==='playing'):game.player.phase==='playing')) game.zone.update(safeDt);
    game.zone.updateMeshes();
    BattleEvents.advance(dt);
    BattleVehicles.advance(dt);

    Expedition.step(game,dt);game.player.update(dt);
    // 2.4.8: o corpo do jogador tambem precisa do passo da queda.
    if(!game.player.alive)game.player.corpseStep?.(dt);
    friendBattle?.hostStep(dt);
    for(const human of friendBattle?.humans||[game.player])BattleCoins.collect(human);
    BattleCoins.animate(dt);
    if(!game.training){
      for(const b of game.bots){
        // 2.4.8: o bot morto nao recebia mais nada e por isso sumia na hora.
        // Agora o corpo ainda ganha o passo da animacao de queda.
        if(!b.alive){b.corpseStep?.(dt);continue;}
        if(b.phase==='bus')continue;
        let distance=Infinity;for(const p of friendBattle?.humans||[game.player])if(p.alive)distance=Math.min(distance,b.pos.distanceToSquared(p.pos));
        b.aiElapsed=(b.aiElapsed||0)+dt;
        const interval=FZ311.botInterval(Math.sqrt(distance),b.phase,!!(b.target?.alive||b.threatTime>0||b.vehicleId>=0),b.index);
        if(b.aiElapsed+1e-6<interval)continue;
        const step=Math.min(b.aiElapsed,.25);b.aiElapsed=0;
        // Airborne / combat actors receive the full frame rate; distant grounded
        // actors use a coarser, bounded physics step. Movement resolves collisions.
        b.update(step);
      }
    }
    updateProjectiles(dt);

    for (const e of livingEntities()) {
      if (e.phase !== 'playing') continue;
      if (!game.training&&game.customRules?.storm!==false&&!game.zone.contains(e.pos.x, e.pos.z)) damageEntity(e, game.zone.dps * safeDt, 'storm', false);
    }

    for (const c of game.chests) if(c.group.visible||c.opened)c.update(dt, t);
    updateInteraction();

    const botsAlive = game.bots.filter((b) => b.alive).length;
    if(friendBattle) resolveRivalWinner();
    else if (!FZ2Modes.owns&&!game.training && game.player.alive && botsAlive === 0 && !game.victory) {
      game.victory = true;
      jarvisRecordBattle(true);
      AudioSys.play('win');
    }
  }

  FZ2Modes.update(dt);FZ2Combat.update(dt);
  updateParticles(dt);
  updateKillfeed(dt);
  BorealFX.tick(game,dt);updateCamera(dt);CostaWaterFX.tick(game,dt,t);
  FZ2FX.update(dt);
  PickupGrid.update(game,dt,t);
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
 let owner=null,x=0,y=0,choice=-1,entries=[],key='KeyX';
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
  if((!gestures&&e.code!=='KeyX')||e.repeat||window.captureBind||Object.values(binds).includes(e.code)||!allowed())return;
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
for(const [id,name] of [['','Tudo'],['weapon','Armas'],['heal','Consumíveis'],['equipment','Equipamento'],['attachment','Acessórios'],['ammo','Munição'],['resource','Recursos']])bagFilter.add(new Option(name,id));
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
  if(oxygen){oxygen.hidden=!(p.alive&&p.char?.kiq&&p.phase==='playing'&&true&&p.pos.y<-1.50);oxygen.textContent='Oxigênio '+Math.ceil(p.oxygen??100)+'%';}
  BattleVehicles.updatePaint(friendBattle?.humans||[p]);
  BattleResults.updateNotice(p);BattleResults.renderFeedback(p);BattleEvents.hud();if(game.survival)FZ22Survival.render();if(friendBattle&&(game.victory||!p.alive)){game.playerPlacement=p.matchStats?.placement||game.playerPlacement||1;jarvisRecordBattle(game.victory&&p.alive);}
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
  setHudText(bagHud.querySelector('[data-bag-count]'),(used*10)+' / '+(total*10)+' un.');
  setHudText(bagHud.querySelector('[data-bag-free]'),((total-used)*10)+' livres');
  const bagMeter=bagHud.querySelector('progress');if(bagMeter.max!==total)bagMeter.max=total;if(bagMeter.value!==used)bagMeter.value=used;
  bagHud.style.setProperty('--bag-color',storageColor(used,total));bagHud.dataset.level=String(p.backpackLevel);
  BattleInventoryArt.icon(bagHud,'backpack',p.backpackLevel,p.cosmetics);
  // Same transparent equipment treatment as the weapon cards.
  for(const kind of ['helmet','vest']){
    const node=document.getElementById('hudArmor-'+kind),level=p.equipmentLevel(kind),value=level?armorPercent(p.armor[kind]):0;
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
  el.airPrompt.classList.toggle('jumpPrompt',p.phase==='bus');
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
  if(invOpen)for(const i of p.quickKit().slice(2)){
    if(i<2)continue;
    const a=document.querySelector('#invEquipped [data-idx="'+i+'"] .slotAmmo');
    if(a)syncWeaponAmmo(a,p.slots[i]);
  }
  for(let i=0;i<2;i++){
    const w=p.slots[i],slot=el.slots[i],ammo=slot.querySelector('.slotAmmo');if(w?.kind!=='weapon'||!ammo)continue;
    syncWeaponAmmo(ammo,w);
    if(invOpen){const invAmmo=document.querySelector('#invEquipped [data-idx="'+i+'"] .slotAmmo');if(invAmmo)syncWeaponAmmo(invAmmo,w);}

  }

  const vehicle=p.phase==='playing'&&p.alive?BattleVehicles.current(p):null,driverPanel=document.getElementById('driverPanel');driverPanel.hidden=!vehicle||invOpen||bigMapOpen||game.matchEnded||game.victory;
  if(!driverPanel.hidden){const speed=Math.round(Math.abs(vehicle.speed)*3.6),fuel=Math.ceil(vehicle.fuel);const put=(id,value)=>{const node=document.getElementById(id);if(node.textContent!==String(value))node.textContent=value;};put('driverName',vehicle.name+' · '+(p.vehicleSeat===0?'Motorista':'Passageiro '+(p.vehicleSeat+1)));put('driverSpeed',speed);
  const health=clamp(Math.ceil(vehicle.harvest.hp*100/(vehicle.maxHp||(vehicle.amphibious?650:250))),0,100);
  document.getElementById('carHp').value=health;
  put('carHpText',health+'%');
  put('driverFuelText',fuel+'%');document.getElementById('driverFuelBar').value=fuel;driverPanel.style.setProperty('--speed-angle',Math.min(360,speed/(vehicle.heavy?76:115)*360)+'deg');const kind=/tractor/.test(vehicle.id)?'tractor':/ambulance/.test(vehicle.id)?'ambulance':/truck|delivery|van/.test(vehicle.id)?'truck':'car';driverPanel.dataset.vehicle=kind;driverPanel.querySelector('.topCar').style.width=clamp(vehicle.width/vehicle.length*61,21,39)+'px';put('driverStatus',vehicle.jet?(vehicle.airborne?'Em voo · F ejeta':'W decola · Espaço sobe'):vehicle.tank?'Canhão · clique esquerdo':vehicle.boost?'BOOST':vehicle.filling?'Abastecendo':vehicle.tyres?'Pneu furado':fuel===0?'Sem combustível':vehicle.occupants.filter(Boolean).length+'/'+vehicle.seats+' lugares');}
  document.getElementById('hudBag').style.visibility=vehicle?'hidden':'';
  const vehiclePrompt=p.phase==='playing'&&p.alive?BattleVehicles.prompt(p):null;
  el.interactPrompt.classList.toggle('fleetPrompt',!!vehiclePrompt&&!vehicle);
  if(visibleCast(p)){el.interactPrompt.classList.add('hidden');}
  else if(vehiclePrompt){el.interactPrompt.classList.remove('hidden');FleetControls.prompt(el.interactPrompt,vehiclePrompt,!!vehicle);}
  else if (game.interactTarget && p.phase === 'playing') {
    const t = game.interactTarget;
    el.interactPrompt.classList.remove('hidden');
    el.interactPrompt.textContent =
      t.kind==='door'?'['+'F'+'] '+(t.obj.garage?(t.obj.open?'Fechar portão':'Abrir portão'):((t.obj.open?'Fechar ':'Abrir ')+(t.obj.cargo?'contêiner':'porta'))):
      t.kind === 'chest'
        ? `[${'F'}] ${BattleEvents.label(t.obj,p)}`
        : `[${keyName(binds.pickup)}] Pegar ${t.obj.item.icon || ''} ${t.obj.item.name}${t.obj.item.rarity ? ' (' + t.obj.item.rarity.name + ')' : ''}`;
  } else {
    el.interactPrompt.classList.add('hidden');
  }

  if (game.victory) {
    const r=FZ2Modes.result();setOverlay(...(r||['VITÓRIA!','Você é o último sobrevivente']), 'win');BattleResults.show(game);
  } else if (game.fz2Lost||!p.alive && !game.events?.spectator&&!game.fz2Respawn) {
    const r=FZ2Modes.result();setOverlay(...(r||['VOCÊ FOI ELIMINADO','Confira seu desempenho nesta partida']), 'lose');BattleResults.show(game);
  } else {
    el.overlay.classList.add('hidden');
  }

  renderKillfeed();
  drawMinimap();
  FZ2HUD.update();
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
  {const t=performance.now();if(t-painelT>48){painelT=t;BattleTacticalMap.local(minimapCtx);}}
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
  // Agenda antes de tudo: um erro isolado custa um quadro, nao a partida.
  requestAnimationFrame(frame);
  const cap=Number(FortzoneSettings.get('fpslimit'));if(cap&&now-last<1000/cap-1.5)return;
  const elapsed=now-last,dt = Math.max(0,Math.min(0.05, elapsed / 1000));
  last = now;
  if (game && !matchPreparing) {
    update(dt, now / 1000, document.hidden||elapsed>2000?dt:Math.max(0,elapsed/1000));
    if(now-lastHud>=50){updateHUD();updateWorldProximity();lastHud=now;}
    if(lastGraphicsScene!==game.scene){
     lastGraphics=now;lastGraphicsScene=game.scene;FortzoneSettings.applyScene(game.scene);
    }else if(now-lastGraphics>10000){
     lastGraphics=now;FortzoneSettings.applyScene(game.scene,true);
    }
    renderSniper(dt);FZ2Combat.camera2(camera,dt);updateFirstPersonView(dt);
    if(true&&camera.position.y<-.16&&game.scene.fog){
      game.scene.fog.color.setRGB(.022,.115,.14);game.scene.fog.near=.6;game.scene.fog.far=30;renderer.setClearColor(game.scene.fog.color);
    }
    updateBattleLOD();
    camera.updateMatrixWorld();positionDriverPanel();const draw308=()=>{if(sniperAiming()&&game.fpView?.group.visible&&game.fpView.optical?.lens.visible)FZ2Render.scopedFrame(game.scene,camera,elapsed,scopeZoom,game.fpView);else FZ2Render.render(game.scene,camera,elapsed);};const sh310=renderer.shadowMap.enabled,sol310=game.highShadow310&&game.events?.sun?.castShadow?game.events.sun:null,bias310=sol310?.shadow.bias;
    try{
     if(FortzoneSettings.get('shadows')==='off')renderer.shadowMap.enabled=false;
     // No alto a sombra some pelo bias: desligar o shadowMap trocava a chave de
     // todos os materiais e remontava uns 70 shaders no meio da partida.
     if(sol310)sol310.shadow.bias=2;
     draw308();
    }finally{renderer.shadowMap.enabled=sh310;if(sol310)sol310.shadow.bias=bias310;}
  }
  BattlePerformance.sample(now,elapsed,!!game&&!matchPreparing);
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
function characterRain(actor,rain){
 if(!rain||!actor?.pos)return 0;
 const now=performance.now();
 if(now>(actor.rainCheckAt||0)){
  actor.rainCheckAt=now+350;
  const p=actor.pos;
  actor.rainShelter=actor.vehicleId>=0&&!BattleVehicles.current(actor)?.open||nearbyColliders(game.worldColliders,p.x,p.z,.1).some(c=>!c.removed&&!c.tree&&Number.isFinite(c.bottom)&&c.bottom>p.y+1.6&&c.bottom<p.y+12&&circleRectOverlapXZ(p.x,p.z,.1,c));
 }
 return actor.rainShelter?0:rain;
}
function botDetailRange(b){
 const preset=FortzoneSettings.get('preset'),view=FortzoneSettings.get('distance')/100;
 const base=(preset==='muitobaixo'||preset==='baixo'?85:preset==='medio'?115:preset==='ultra'?190:155)*Math.max(.78,view);
 const zoom=sniperAiming()?Math.min(1.8,Math.max(1,75/Math.max(12,scopeOpticalFov()))):1;
 return zoom>1?Math.min(300,base*zoom):Math.min(100,base*.65);
}
// Only changes drawing. AI, ballistics, collision queries and the map keep the entire world.
function localView(p,scoped){
 const scale=FortzoneSettings.get('distance')/100;
 const height=Math.max(0,camera.position.y-arenaMeshHeight(p.x,p.z));
 const high=height>85;
 const range=scoped?720:high?680:Math.round(480*scale);
 const far=Math.ceil((high?Math.max(1120,height*1.7+450):scoped?960:range+175)/32)*32;
 const near=game.player.firstPerson?.10:.28;
 if(camera.far!==far||camera.near!==near){camera.far=far;camera.near=near;camera.updateProjectionMatrix();}
 return range;
}
let painelT=0;const botLODFrustum=new THREE.Frustum(),botLODSphere=new THREE.Sphere(new THREE.Vector3(),2.2),botLODProj=new THREE.Matrix4();
function updateBattleLOD(){
 if(!game?.botLOD)return;FZ31LOD.novoQuadro();camera.updateMatrixWorld();botLODFrustum.setFromProjectionMatrix(botLODProj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse.copy(camera.matrixWorld).invert()));const matrix=botLODMatrix,p=game.events?.spectator&&game.events.target?.alive?game.events.target.pos:game.player.pos;
 const t=game.events?.time||0;
 const scoped=sniperAiming(),range=localView(p,scoped);
 game.world?.update?.(p,t,game.training,camera,range,scoped);
 BattleVehicles.animate(t,p);
 const rain=game.training?0:BattleEvents.weatherAt(t).rain;
 {
  for(const chest of game.chests)if(chest.eventKind!=='drop')chest.group.visible=(p.x-chest.x)**2+(p.z-chest.z)**2<72*72,chest.group.matrixWorldAutoUpdate=chest.group.visible;
  const swell=rain,vehicleRenderRange=range;
  for(const v of game.vehicles)if(!v.destroyed){
   const distance=(p.x-v.group.position.x)**2+(p.z-v.group.position.z)**2;v.group.visible=distance<vehicleRenderRange**2;
   if(v.lodModel){const detail=distance<(scoped?230:92)**2||v.occupants.includes(game.player);v.model.visible=detail;v.lodModel.visible=!detail;v.model.matrixWorldAutoUpdate=detail;v.lodModel.matrixWorldAutoUpdate=!detail}
   // 2.5: carro escondido nao precisa recalcular as 17 pecas dele por quadro.
   v.group.matrixWorldAutoUpdate=v.group.visible;
   if(v.group.visible&&v.watercraft)BattleVehicles.animateBoat(v,t,swell);
  }
 }
 for(const a of friendBattle?.humans||[game.player])if(a.char?.pilot)FZ31LOD.nivel(a.char,0);
 for(const a of friendBattle?.humans||[game.player])a.char?.setWeather?.(characterRain(a,rain),a.running?1:0);
 game.fpView?.hands?.actor?.setWeather?.(characterRain(game.player,rain),game.player.running?1:0);
 let distant=0;
 const detail=botDetailRange(),limit2=(range-24)**2;
 for(let i=0;i<game.bots.length;i++){const b=game.bots[i],distance=b.pos.distanceToSquared(p),far=b.alive&&b.phase!=='bus'&&distance>detail**2;
  // 2.4.8: o corpo caido tambem e visivel, senao a animacao de morte roda
  // num boneco escondido e do lado de fora ele some igual a antes.
  const corpo=!b.alive&&!!b.corpo;
  if((b.alive||corpo)&&b.phase!=='bus'&&!far){b.ensureAppearance();b.char?.setWeather?.(characterRain(b,rain),b.running?1:0);}
  b.mesh.visible=(b.alive||corpo)&&b.phase!=='bus'&&!far;if(!b.mesh.visible)b.mesh.matrixWorldAutoUpdate=false;
  else if(b.char?.pilot){
   // Fora da visao (e longe o bastante para a sombra nao aparecer) nao desenha nem mexe os ossos.
   const D=Math.sqrt(distance)/(scoped?3.2:1);botLODSphere.center.set(b.mesh.position.x,b.pos.y+.9,b.mesh.position.z);
   b.foraDaVista=!botLODFrustum.intersectsSphere(botLODSphere);if(b.foraDaVista&&distance>22*22){b.mesh.visible=false;b.mesh.matrixWorldAutoUpdate=false;}
   else{FZ31LOD.nivel(b.char,b.alive?(D<9?0:D<27?1:2):1);FZ31LOD.contornos(b.char);
    if(!b.alive||b.vehicleId>=0||b.phase!=='playing'||b.wild)FZ31LOD.solta(b);else{FZ31LOD.congela(b,!!b.poseNova||!b.visto);b.poseNova=false;}}
   b.visto=b.mesh.visible;
  }else b.mesh.matrixWorldAutoUpdate=true;
  b.shadow.visible=b.mesh.visible&&!(true&&b.pos.y<-.87)&&b.phase==='playing'&&b.shadow.userData.contactVisible===true;b.tag.sprite.visible=game.training&&distance<45*45;
  if(far&&!b.wild&&distance<limit2){
   const prone=!!b.prone,crouch=!prone&&b.crouchTime>0?.67:1;
   botLODPosition.set(b.pos.x,b.pos.y+(prone?.24:.98*crouch),b.pos.z);
   botLODScale.set(1,crouch,1);botLODRotation.setFromEuler(new THREE.Euler(prone?Math.PI/2:0,b.mesh.rotation.y,0,'YXZ'));matrix.compose(botLODPosition,botLODRotation,botLODScale);
   game.botLOD.setMatrixAt(distant,matrix);game.botLOD.setColorAt(distant,b.lodTint??(b.lodTint=new THREE.Color(b.colorHex)));distant++;
  }
 }
 game.botLOD.visible=distant>0;game.botLOD.count=distant;
 if(distant){game.botLOD.instanceMatrix.needsUpdate=true;game.botLOD.instanceColor.needsUpdate=true;}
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





;(()=>{
 const gear=document.querySelector('.lobbySettingsGear');
 if(!gear)return;
 const bar=document.createElement('div');
 bar.id='fzWindowBar';
 gear.after(bar);
 for(const [symbol,title,action] of [['−','Minimizar JARVIS','min'],['□','Alternar tela cheia','full'],['×','Fechar FORTZONE','exit']]){
  const btn=document.createElement('button');
  btn.type='button';btn.title=title;btn.setAttribute('aria-label',title);btn.textContent=symbol;
  bar.append(btn);
  btn.onclick=async e=>{
   e.stopPropagation();
   try{
    if(action==='full'){document.getElementById('expandGame').click();return;}
    if(action==='exit'){
     const back=window.parent.document.querySelector('.n-playing-toolbar button[aria-label="Voltar para JARVIS GAMES"]');
     if(!back)throw Error();
     await window.JarvisGameProgress?.flush?.();back.click();return;
    }
    const r=await fetch('/api/window/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'minimize'})});
    if(!r.ok||!(await r.json()).ok)throw Error();
   }catch{window.alert(title+' indisponível nesta janela. Use os controles do JARVIS.');}
  };
 }
})();

const FZ253=(()=>{
 function vehicle(p){const v=BattleVehicles.current(p)||BattleVehicles.nearby(p);return v&&Math.abs(v.speed)<.5?v:null}
 function key(p){const v=vehicle(p);return v?[v.index,v.cargoRev||0]:null}
 function action(p,a){
  if(p.downed||p.healing||!p.alive||p.phase!=='playing')return false;
  if(a.kind==='lift253'){
   const l=game.lifts253[a.id];
   if(!l||!Number.isInteger(a.id)||!near(p,l)||Math.abs(l.y-l.goal)>.02)return false;
   const floor=Math.round((p.pos.y-l.base)/3.2);
   l.from=l.y;l.goal=l.base+3.2*(Math.abs(p.pos.y-l.y)<.45?(floor+(a.down?-1:1)+l.n)%l.n:Math.max(0,Math.min(l.n-1,floor)));
   l.start=game.events.time;return true;
  }
  const v=vehicle(p),i=a.from;
  if(!v||v.index!==a.id||!Number.isInteger(i)||a.rev!==(v.cargoRev||0))return false;
  const bag=p.slots,cargo=v.cargo253??=Array(8).fill(null);
  const src=a.take?cargo:bag,dst=a.take?bag:cargo;
  if(i<0||i>=src.length||!src[i]||!a.take&&(i<2||p.quickKit().includes(i))||src[i].reload>0)return false;
  const j=dst.findIndex((it,k)=>!it&&(!a.take||k>=2));if(j<0)return false;
  dst[j]=src[i];src[i]=null;v.cargoRev=a.rev+1;return true;
 }
 function bag(p){
  document.getElementById('trunk253')?.remove();
  const v=vehicle(p);if(!v)return;
  const panel=document.createElement('div');panel.id='trunk253';
  panel.style.cssText='position:absolute;left:2%;bottom:8%;width:16%;max-height:42%;overflow:auto;background:#101e2bee;color:white;padding:10px;z-index:40;pointer-events:auto';
  const items=v.cargo253||[],rev=v.cargoRev||0;
  panel.textContent='Porta-malas · '+items.filter(Boolean).length+'/8';
  for(const take of [true,false])(take?items:p.slots).forEach((it,i)=>{
   if(!it||!take&&(i<2||p.quickKit().includes(i)))return;
   const b=document.createElement('button');b.textContent=(take?'Retirar · ':'Guardar · ')+it.name;
   b.style.cssText='display:block;width:100%;padding:6px;text-align:left;color:white;background:#304354;border:1px solid #526475;margin-top:4px;cursor:pointer';
   b.onclick=()=>applyInventoryAction({kind:'cargo253',id:v.index,rev,from:i,take});panel.append(b);
  });
  el.inventory.append(panel);
 }
 function pack(g,out){return [g.vehicles.filter(v=>v.cargoRev&&!v.destroyed).map(v=>[v.index,v.cargoRev,v.cargo253.map(out)]),g.lifts253.map(l=>[l.from,l.goal,l.start])]}
 function unpack(g,data,decode){
  if(!Array.isArray(data)||!Array.isArray(data[0])||!Array.isArray(data[1])||data[1].length!==g.lifts253.length)return false;
  for(const row of data[0]){
   if(!Array.isArray(row))return false;
   const [i,r,items]=row,v=g.vehicles[i];
   if(!Number.isInteger(i)||!v||!Number.isSafeInteger(r)||!Array.isArray(items)||items.length!==8)return false;
   const cargo=items.map(decode);if(items.some((x,j)=>x&&!cargo[j]))return false;
   v.cargoRev=r;v.cargo253=cargo;
  }
  for(const [i,l] of g.lifts253.entries()){
   const a=data[1][i];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite)||a.slice(0,2).some(y=>y<l.base||y>l.base+3.2*(l.n-1)+.01))return false;
   [l.from,l.goal,l.start]=a;
  }return true;
 }
 function setup(g){
  g.lifts253=[];g.trains253=[];
  if(!g.world.urban)return;
  const geom=new THREE.BoxGeometry(),materials=new Map();
  function box(parent,x,y,z,w,h,d,col){
   if(!materials.has(col))materials.set(col,new THREE.MeshStandardMaterial({color:col,metalness:.55,roughness:.54}));
   const part=new THREE.Mesh(geom,materials.get(col));part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part);return part;
  }
  function platform(x,y,z,w,d){
   const mesh=new THREE.Group();g.scene.add(mesh);mesh.position.set(x,y,z);
   const bound={minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d,bottom:y-.14,top:y,supportOnly:true};
   g.world.colliders.push(bound);return {mesh,bound,x,y,z,w,d};
  }
  for(const b of g.world.urban.buildings.filter(b=>b.kind==='apartments')){
   const x=b.x-b.width/2-1.15,z=b.z+b.f*1.85,l=platform(x,b.y,z,1.1,.98);
   l.bound.coastStatic=true;
   Object.assign(l,{base:b.y,n:b.storeys,from:b.y,goal:b.y,start:0,id:g.lifts253.length});g.lifts253.push(l);
   box(l.mesh,0,-.08,0,2.2,.16,2,0x46515c);
   for(const s of [-1,1]){
    box(g.scene,x-1,b.y+b.storeys*1.6,z+s*.92,.12,b.storeys*3.2,.12,0x333e47);
    box(l.mesh,0,1,z*0+s*.93,2,.095,.08,0xefad28);
    for(const k of [-1,1])box(l.mesh,k*.88,.5,s*.93,.06,1,.06,0x46515c);
   }
  }
  for(const m of g.world.wild?.mines||[])if(m.kind==='mine'){
   const l=platform(m.x,arenaMeshHeight(m.x,m.z)+.48,m.z,.85,3.1);l.mid=m.z;l.range=m.half-8;g.trains253.push(l);
   for(const s of [-1,1]){
    const z=s*1.56;box(l.mesh,0,-.14,z,1.69,.27,2.95,0x454e53);
    for(const side of [-1,1]){
     box(l.mesh,side*.8,.15,z,.09,.3,2.89,0xb55e28);
     for(const k of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.13,14),materials.get(0x454e53));wheel.rotation.z=Math.PI/2;wheel.position.set(side*.62,-.22,z+k*.92);l.mesh.add(wheel);}
    }
   }
  }
 }
 function near(p,l){return Math.abs(p.pos.x-l.x)<1.66&&Math.abs(p.pos.z-l.z)<1.2&&p.pos.y>=l.base-.55&&p.pos.y<l.base+3.2*l.n}
 function move(g,l,y,z){
  for(const p of friendBattle?.humans||[g.player]){
   if(p.vehicleId>=0||!p.onGround||Math.abs(p.pos.y-l.y)>.18||Math.abs(p.pos.x-l.x)>l.w||Math.abs(p.pos.z-l.z)>l.d)continue;
   p.pos.z+=z-l.z;p.pos.y+=y-l.y;
  }
  l.y=y;l.z=z;l.mesh.position.set(l.x,y,z);Object.assign(l.bound,{minZ:z-l.d,maxZ:z+l.d,top:y,bottom:y-.15});
  const focus=g.events?.spectator&&g.events.target?.alive?g.events.target:g.player;
  l.mesh.matrixWorldAutoUpdate=l.mesh.visible=(l.x-focus.pos.x)**2+(z-focus.pos.z)**2<115**2;
 }
 function tick(g){
  const t=g.events.time;
  for(const l of g.lifts253)move(g,l,l.from+Math.sign(l.goal-l.from)*Math.min(Math.abs(l.goal-l.from),Math.max(0,t-l.start)*2),l.z);
  for(const l of g.trains253){const z=l.mid+l.range*Math.sin(t*.16);move(g,l,arenaMeshHeight(l.x,z)+.48,z)}
  const l=g.lifts253.find(l=>near(g.player,l));
  if(l&&t>(g.liftNotice||0)){g.liftNotice=t+3;FZ2HUD.toast?.('Elevador · ↑ subir / ↓ descer ou chamar')}
 }
 function body(v){
  const damage=1-v.harvest.hp/(v.maxHp||(v.amphibious?650:250)),stage=Math.floor(damage*5);
  if(stage<=0||stage===v.damage253||v.watercraft||v.glider)return;
  v.damage253=stage;
  v.model.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.position||/glass|wheel|tyre|tire|window/i.test(o.name+' '+o.material?.name))return;
   const pos=o.geometry.attributes.position;if(pos.count<120)return;
   if(!o.userData.dent253){o.geometry=o.geometry.clone();o.userData.sharedBattleGeometry=false;o.userData.dent253=o.geometry.attributes.position.clone();o.geometry.computeBoundingBox()}
   const src=o.userData.dent253,dst=o.geometry.attributes.position,bb=o.geometry.boundingBox,size=bb.getSize(new THREE.Vector3());
   if(size.x*size.y*size.z<.001)return;
   for(let i=0;i<src.count;i++){
    const x=src.getX(i),y=src.getY(i),z=src.getZ(i);
    const u=(x-bb.min.x)/size.x,h=(y-bb.min.y)/size.y,w=(z-bb.min.z)/size.z;
    const dent=Math.exp(-18*((w-.72)**2+(h-.46)**2))*Math.pow(u,3);
    dst.setX(i,x-size.x*stage*.022*dent);
   }
   dst.needsUpdate=true;o.geometry.computeVertexNormals();
   if(!o.userData.wear253){
    const marks=new THREE.BufferGeometry(),line=new THREE.LineSegments(marks,new THREE.LineBasicMaterial({color:0xb8b9b4}));
    o.add(line);o.userData.wear253=line;
   }
   const pts=[],normal=o.geometry.attributes.normal;
   for(let i=0;i<src.count&&pts.length<stage*12;i++){
    if(src.getX(i)-dst.getX(i)<size.x*.005)continue;
    const a=new THREE.Vector3().fromBufferAttribute(dst,i).addScaledVector(new THREE.Vector3().fromBufferAttribute(normal,i),.002);
    pts.push(a,a.clone().add(new THREE.Vector3(0,.008*size.y,.032*size.z)));
   }
   const wear=o.userData.wear253;wear.geometry.dispose();wear.geometry=new THREE.BufferGeometry().setFromPoints(pts);wear.visible=pts.length>0;
  });
 }
 window.addEventListener('keydown',e=>{
  if(e.repeat||!game?.player||invOpen||game.matchEnded||game.player.phase!=='playing'||!document.pointerLockElement)return;
  if(e.code==='KeyJ'&&BattleVehicles.current(game.player)){game.radio=((game.radio||0)+1)%3;FZ2HUD.toast?.(['Rádio desligado','Rádio · Horizonte','Rádio · Pulso'][game.radio]);}
  if(['ArrowUp','ArrowDown'].includes(e.code)){
   const l=game.lifts253.find(l=>near(game.player,l));if(l){e.preventDefault();e.stopImmediatePropagation();applyInventoryAction({kind:'lift253',id:l.id,down:e.code==='ArrowDown'});}
  }
 },true);
 return {setup,tick,action,key,bag,pack,unpack,body};
})();
