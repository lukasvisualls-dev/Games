const fs=require('fs');
function edit(file,pairs){let s=fs.readFileSync(file,'utf8');for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error(file+' expected unique '+a.slice(0,90));s=s.replace(a,b);}fs.writeFileSync(file,s);}
edit('index.html',[["'costa-effects.js'","'costa-effects.js','costa-water-interaction.js'"]]);
let html=fs.readFileSync('index.html','utf8');if(!/class="lobbyVersion">FORTZONE [^<]+/.test(html))throw Error('Version label');html=html.replace(/class="lobbyVersion">FORTZONE [^<]+/,'class="lobbyVersion">FORTZONE 2.7.1');fs.writeFileSync('index.html',html);
edit('game.js',[
 ['function disposeBattleScene(g){','function disposeBattleScene(g){CostaWaterFX.dispose(g);'],
 ['BorealFX.tick(game,dt);updateCamera(dt);','BorealFX.tick(game,dt);updateCamera(dt);CostaWaterFX.tick(game,dt,t);'],
 ["  AudioSys.play(water?(actor.pos.y<-1.5?'stepDive':'stepSwim'):game.world?.stepSound?.(actor.pos)||'steps',actor===p?null:actor.pos);","  const sound=water?(actor.pos.y<-1.5?'stepDive':'stepSwim'):game.world?.stepSound?.(actor.pos)||'steps';if(!CostaWaterFX.readySplash()||!['stepWater','stepSwim'].includes(sound))AudioSys.play(sound,actor===p?null:actor.pos);"],
 ["  if(actor===p&&water&&p.pos.y>-1.50)spawnParticles(p.pos.x,.04,p.pos.z,0xd2eff7,3,1.5);",""]
]);
edit('audio.js',[
 ['    flags = f;','    flags = f;CostaWaterFX.audio(f);'],
 ["motorGain.gain.setTargetAtTime(moving?(.047+ratio*.054)*(f.vehicleGain??1)*channel('vehicles'):0,t,.12);","motorGain.gain.setTargetAtTime(moving?(.047+ratio*.054)*(f.vehicleGain??1)*channel('vehicles')*(CostaWaterFX.readyMotor()?.18:1):0,t,.12);"]
]);
edit('fz2-audio.js',[
 ['   const session=game;\n   const submerged','   if(CostaWaterFX.readyAmbient()){if(water)water.set({gain:0});return;}\n   const session=game;\n   const submerged'],
 ["if(bus===current&&current.volume!==ch('ambient'))current.setVolume(ch('ambient'));","const volume=ch('ambient')*(CostaWaterFX.readyAmbient()?.44:1);if(bus===current&&current.volume!==volume)current.setVolume(volume);"],
 [' function thunder(delay=1){',' function thunder(delay=1){if(CostaWaterFX.thunder(delay))return;'],
 ["if(!(w.rain>.35))extra(name,origin);","if(!(w.rain>.35)&&!CostaWaterFX.readyAmbient())extra(name,origin);"]
]);console.log('Integração 2.7.1 instalada');
