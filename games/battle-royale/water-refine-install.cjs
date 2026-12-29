const fs=require('fs');
function edit(file,pairs){let s=fs.readFileSync(file,'utf8');for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error(file+' expected unique '+a.slice(0,90));s=s.replace(a,b);}fs.writeFileSync(file,s);}
edit('index.html',[['class="lobbyVersion">FORTZONE 2.7.1','class="lobbyVersion">FORTZONE 2.7.2']]);
edit('battle-vehicles.js',[
 ['if(h.some(y=>!Number.isFinite(y)||y<.45))return null;','const wadingLimit=Math.min(1.05,Math.max(.62,(v.wheels?.[0]?.radius||.35)*2.28));if(h.some(y=>!Number.isFinite(y)||y<(spawn?.45:-wadingLimit)))return null;'],
 ['v.watercraft?-1.12:.45','v.watercraft?-1.12:-.85'],
 ['const max=(swim?7:v.max||(v.watercraft?24:v.heavy?21:32))*limp*(v.boost?1.22:1);','const wetDepth=v.watercraft||v.glider?0:Math.max(0,-Math.min(...samples(v,v.group.position.x,v.group.position.z,v.yaw).map(q=>baseGround(q.x,q.z))));const resistance=clamp(wetDepth/.68,0,1);const max=(swim?7:v.max||(v.watercraft?24:v.heavy?21:32))*limp*(v.boost?1.22:1)*(1-.73*resistance);'],
 ['*(v.boost?1.46:1)*limp;','*(v.boost?1.46:1)*limp*(1-.45*resistance);'],
 ['ice?.28:1.6));','ice?.28:1.6+resistance*2.1));'],
 ['if(v.speed>max)v.speed=Math.max(max,v.speed-dt*9);','if(v.speed>max)v.speed=Math.max(max,v.speed-dt*(9+12*resistance));'],
 ['float alpha=shade*.42+bubbles*.72;','float alpha=shade*.17+bubbles*.42;'],
 ['min(.86,alpha)','min(.48,alpha)']
]);
edit('fz2-terrain.js',[
 ['float swash=.32+.26*sin(clock*.72+w.x*.021+w.z*.017),foam=smoothstep(.95+swash,.0,d)*smoothstep(.30,.62,q.g*.6+q2.r*.5)+smoothstep(.10,.0,d-.02)*.7;','float swash=.10+.09*sin(clock*.72+w.x*.021+w.z*.017),foam=(1.-smoothstep(.02,.45+swash,max(d,0.)))*smoothstep(.43,.82,q.g*.6+q2.r*.5)*.40;'],
 ['*storm*.55*(1.-far);','*storm*.26*(1.-far);'],
 ['foam=clamp(foam,0.,.94);','foam=clamp(foam,0.,.46);'],
 ['+foam,0.,.985);','+foam*.31,0.,.965);']
]);
edit('costa-effects.js',[
 ['float shore=(1.-smoothstep(.12,1.65,d))*(.4+.6*noise(wp.xz*.8+clock*.2));float foam=smoothstep(.38,.8,shore+ripple*.35);','float shore=(1.-smoothstep(.03,.55,d))*(.35+.65*noise(wp.xz*.8+clock*.2));float foam=smoothstep(.48,.92,shore+ripple*.10)*.39;'],
 ['light+ripple*.08','light+ripple*.025']
]);
edit('audio.js', [['(CostaWaterFX.readyMotor()?.18:1)','(CostaWaterFX.readyMotor()?.85:1)']]);
edit('fz2-audio.js', [["(CostaWaterFX.readyAmbient()?.44:1)","(CostaWaterFX.readyAmbient()?.15:1)"]]);
edit('game.js', [["if(!CostaWaterFX.readySplash()||!['stepWater','stepSwim'].includes(sound))AudioSys.play(sound,actor===p?null:actor.pos);","AudioSys.play(sound,actor===p?null:actor.pos);"]]);
edit('anime-pilot.js', [
 ['else if (air && !airborne) next = "Jump_Start";','else if (o.swimming) next = "Idle_Loop";\n          else if (air && !airborne) next = "Jump_Start";'],
 ['gunMount.visible = !!(raised || !seat && o.heldKind','gunMount.visible = !o.swimming && !!(raised || !seat && o.heldKind']
]);
edit('bots.js', [['if(swimming||this.boia)boiar(this,swimming,moving,dt);','if(!this.char.pilot&&(swimming||this.boia))boiar(this,swimming,moving,dt);']]);
edit('player.js', [['this.moveBlend)*(1-Math.exp(-dt*(hasMove?15:25)))','this.moveBlend)*(1-Math.exp(-dt*(afloat?4.8:hasMove?15:25)))']]);
console.log('2.7.2: shore, shallow driving, soft mixer and swim animation integrated');