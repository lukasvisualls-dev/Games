// Ten 1-N coins per match. In a duo, only the host accepts pickups.
const BattleCoins=(()=>{
 const TOTAL=10;
 function surface(x,z){const b=activeMapId==='serra'?arenaGroundBase(x,z):terrainHeight(x,z);return groundAt(x,z,b+.6);}
 function safe(gameRef,x,z,sites){
  const y=surface(x,z);
  if(!Number.isFinite(y)||y<.45||Math.abs(x)>HALF_WORLD-8||Math.abs(z)>HALF_WORLD-8)return null;
  if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<HALF_WORLD*.10))return null;
  if(gameRef.worldColliders.some(a=>!a.supportOnly&&y<a.top-.1&&(!Number.isFinite(a.bottom)||y+2>=a.bottom)&&circleRectOverlapXZ(x,z,.8,a)))return null;
  if(BattleAssets.blockedAt(x,z,y,.8,2))return null;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>Math.abs(surface(x+dx,z+dz)-y)>.75))return null;
  return {x,z,y:y+.82};
 }
 function spawn(gameRef){
  const sites=[],rotation=Math.random()*Math.PI*2;
  for(let k=0;k<TOTAL;k++){
   for(let i=0;i<180;i++){
    const angle=rotation+k*Math.PI*2/TOTAL+(i%15-7)*.035,rad=HALF_WORLD*(.25+((k*19+i*11)%58)/100),site=safe(gameRef,Math.cos(angle)*rad,Math.sin(angle)*rad,sites);
    if(site){sites.push(site);break;}
   }
  }
  for(let ix=-18;ix<=18&&sites.length<TOTAL;ix++)for(let iz=-18;iz<=18&&sites.length<TOTAL;iz++){
   const site=safe(gameRef,ix*HALF_WORLD/20,iz*HALF_WORLD/20,sites);if(site)sites.push(site);
  }
  if(sites.length!==TOTAL)throw Error('Não foi possível distribuir as 10 moedas em áreas seguras.');
  const face=document.createElement('canvas');face.width=face.height=64;const c=face.getContext('2d');c.fillStyle='#ffd34e';c.beginPath();c.arc(32,32,30,0,Math.PI*2);c.fill();c.strokeStyle='#fff0a3';c.lineWidth=5;c.stroke();c.fillStyle='#725009';c.font='bold 40px sans-serif';c.textAlign='center';c.fillText('N',32,47);
  const material=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(face),transparent:true,side:THREE.DoubleSide}),geometry=new THREE.PlaneGeometry(.9,.9);
  return sites.map((s,id)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name='jarvis-n-coin-native';mesh.position.set(s.x,s.y,s.z);gameRef.scene.add(mesh);return {...s,id,taken:false,mesh};});
 }
 function collect(p){if(!p?.alive||p.phase!=='playing'||p.vehicleId>=0)return;for(const c of game.nCoins){if(!c.taken&&Math.hypot(c.x-p.pos.x,c.z-p.pos.z)<1.4&&Math.abs(c.y-p.pos.y)<2.2){c.taken=true;c.mesh.visible=false;p.nCoinCollected++;window.dispatchEvent(new Event('jarvis-battle-coins-change'));AudioSys.play('pickup');}}}
 function animate(dt){for(const c of game.nCoins||[])if(!c.taken)c.mesh.rotation.y+=dt*2.5;}
 function mask(){return (game.nCoins||[]).reduce((m,c)=>c.taken?m|(1<<c.id):m,0);}
 function applyMask(value){if(!Number.isInteger(value)||value<0||value>=1<<TOTAL)return false;for(const c of game.nCoins){c.taken=!!(value&(1<<c.id));c.mesh.visible=!c.taken;}return true;}
 return {TOTAL,spawn,collect,animate,mask,applyMask};
})();
window.JarvisBattleCoins={snapshot(){return typeof game!=='undefined'&&game?.player?{match:game,count:game.player.nCoinCollected||0}:null;}};
function battleBridgeCompatible(){return !document.querySelector('script[src="/games-n-bridge.js"][data-game="battle-royale"]')||window.JarvisNBridgeVersion>=276;}
