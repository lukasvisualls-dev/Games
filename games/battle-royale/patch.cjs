const fs=require('fs');
function patch(file,list){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
 for(const [a,b] of list){if(!s.includes(a))throw Error(file+' missing '+a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('index.html',[['FORTZONE 2.11.3','FORTZONE 3.0.0'],['<script src="friend-multiplayer.js">','<script src="net300.js"></script><script src="fx300.js"></script><script src="friend-multiplayer.js">'],['window.joinLocalRival?.();','installQueue();installFX300();window.joinLocalRival?.();']])
patch('multiplayer.json',[['2.11.3','3.0.0'],['"content":36','"content":37']])
patch('friend-multiplayer.js',[
 ['const content=36','const content=37'],['friendBattle=net;','friendBattle=net;net.clock=rivalTiming(net);'],
 ['net.hostStep=dt=>{','net.hostStep=dt=>{net.clock.tick();'],
 ['net.guestStep=(dt,t)=>{','net.guestStep=(dt,t)=>{net.clock.tick();'],
 ['const now=performance.now();\n   // A live','Object.assign(body,friendBattle.clock.frame());const now=performance.now();\n   // A live'],
 ['incoming=b.serial;','friendBattle.clock.receive(b);incoming=b.serial;'],
 ['await FortzoneCoast.load();','await FortzoneCoast.load();await FieldKit.preload();'],
 ['game.zone.updateMeshes();updateParticles(dt);updateCamera();','game.zone.updateMeshes();updateParticles(dt);updateCamera(dt);FX300(game,dt,t);']
])
patch('game.js',[
 ["if(friendBattle){try{const back","if(friendBattle&&window.endRivals300?.()){closeMatchOptions();return}if(friendBattle){try{const back"],
 ['owner,weaponId:weapon.typeId,origin:muzzle.clone(),','owner,catchup:owner?.friendRemote&&friendBattle?.role==="host"?(friendBattle.delay||0)/1000:0,weaponId:weapon.typeId,origin:muzzle.clone(),'],
 ['const p = game.projectiles[i];\n    p.life -= dt;', 'const p = game.projectiles[i];\n    const extra=p.catchup||0,travel=dt+extra;p.catchup=0;p.life-=travel;'],
 ['p.vel.length() * dt','p.vel.length() * travel'],['p.vel.clone().multiplyScalar(dt / steps)','p.vel.clone().multiplyScalar(travel / steps)'],
 ['const dh = Math.hypot(e.pos.x - px, e.pos.z - pz);\n        if (dh < e.radius + 0.25 && py >= e.pos.y && py <= e.pos.y + e.height)', 'const hitPos=extra?friendBattle.clock.target(e,Math.max(0,extra-travel*s/steps)*1000):e.pos;const dh=Math.hypot(hitPos.x-px,hitPos.z-pz);\n        if(dh<e.radius+.25&&py>=hitPos.y&&py<=hitPos.y+e.height)'],
 ['const head=py>=e.pos.y+e.height*.82,leg=py<e.pos.y+e.height*.42','const head=py>=hitPos.y+e.height*.82,leg=py<hitPos.y+e.height*.42'],
 ['/75:base;if(camera.fov','/75:base+speedFov300(game.player);if(camera.fov'],
 ['Expedition.camera(game);CostaWaterFX.tick(game,dt,t);','Expedition.camera(game);CostaWaterFX.tick(game,dt,t);FX300(game,dt,t);']
])
patch('index.html',[['<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p><strong>3.0.0 · FLORESTAS E RIVAIS</strong> · Em Desempenho, escolha o nível de detalhes e ajuste o tremor e o campo de visão. Use Amigos para convidar um rival pelo JARVIS ou procure uma partida em um servidor WebSocket da sua rede.</p>']])
patch('game.js',[['p.vel.y-=9.8*p.stats.drop*dt','p.vel.y-=9.8*p.stats.drop*travel']])
patch('friend-multiplayer.js',[['Math.abs(n)<10000','Math.abs(n)<Math.max(10000,HALF_WORLD+100)']])
patch('friend-multiplayer.js',[['const large=host&&','const large=host&&!options.websocket&&']])
patch('battle-events.js',[['r.speed>300','r.speed>Math.max(300,WORLD_SIZE/800*25)']])
