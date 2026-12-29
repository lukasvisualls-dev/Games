const fs=require('fs');
function edit(file,pairs){let s=fs.readFileSync(file,'utf8');for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error(file+' expected unique '+a.slice(0,90));s=s.replace(a,b);}fs.writeFileSync(file,s);}
edit('index.html',[['class="lobbyVersion">FORTZONE 2.7.2','class="lobbyVersion">FORTZONE 2.7.3']]);
edit('arena-content.js',[
 ['if(!shoulder)return y;','if(!shoulder||(y<1.4&&d>5.05))return y;'],
 ['function arenaHeight(x,z){return arenaGroundBase(x,z);}','function arenaHeight(x,z){return arenaGroundBase(x,z);}\n// Bridge decks and seabed are distinct surfaces; below-deck actors cannot climb the virtual road shoulder.\nfunction arenaActorGround(x,z,prior){const raw=arenaMeshHeight(x,z);if(raw<1.4&&arenaRoadDistance(x,z)<=5.05&&prior<.89)return raw;return arenaGroundBase(x,z);}']
]);
edit('build.js',[
 ['let g = activeMapId===\'serra\'?BattleAssets.groundAt(x,z,curY):terrainHeight(x, z);','let g = activeMapId===\'serra\'?BattleAssets.groundAt(x,z,curY):activeMapId===\'classic\'?terrainHeight(x,z):arenaActorGround(x,z,curY);'],
 ['if (!a.removed && x >= a.minX','if (!a.removed && !a.bridgeDeck && x >= a.minX'],
 ['const nx = Math.max(aabb.minX, Math.min(x, aabb.maxX));','if(aabb.bridgeBox){const b=aabb.bridgeBox,dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.l))<r;}\n  const nx = Math.max(aabb.minX, Math.min(x, aabb.maxX));'],
 ['Math.min(-1.12,terrainHeight(x,z)+.38)','Math.min(-1.12,arenaMeshHeight(x,z)+.38)'],
 ['const ex=Math.max(a.minX-px,0,px-a.maxX),ez=Math.max(a.minZ-pz,0,pz-a.maxZ);','if(a.bridgeBox){const b=a.bridgeBox,dx=px-b.x,dz=pz-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.l;return u>0||v>0?Math.max(0,ent.radius-Math.hypot(Math.max(0,u),Math.max(0,v))):ent.radius+Math.min(-u,-v);}\n      const ex=Math.max(a.minX-px,0,px-a.maxX),ez=Math.max(a.minZ-pz,0,pz-a.maxZ);']
]);
edit('fortzone-coast.js',[
 ['piece(0x5b6160,x,1.16,z,10,.50,len/n+.05,0,yaw);','piece(0x5b6160,x,1.16,z,10,.50,len/n+.05,0,yaw);\n     const c=Math.cos(yaw),s=Math.sin(yaw),l=(len/n+.05)/2;solid(x,.91,z,2*(Math.abs(c)*5+Math.abs(s)*l),.50,2*(Math.abs(s)*5+Math.abs(c)*l),{bridgeDeck:true,supportOnly:true,bridgeBox:{x,z,c,s,w:5,l}});'],
 ['if(i%5===0)piece(0x66685e,x,-3,z,7.8,8.6,1.6,0,yaw);','if(i%5===0){piece(0x66685e,x,-3,z,7.8,8.6,1.6,0,yaw);solid(x,-7.3,z,2*(Math.abs(c)*3.9+Math.abs(s)*.8),8.6,2*(Math.abs(s)*3.9+Math.abs(c)*.8),{bridgePier:true,bridgeBox:{x,z,c,s,w:3.9,l:.8}});}']
]);
edit('battle-vehicles.js',[
 ['const wadingLimit=Math.min(1.05,Math.max(.62,(v.wheels?.[0]?.radius||.35)*2.28));if(h.some(y=>!Number.isFinite(y)||y<(spawn?.45:-wadingLimit)))return null;','if(h.some(y=>!Number.isFinite(y)||(spawn&&y<.45)))return null;\n  const wet=!spawn&&Math.min(...h)<.06&&Math.max(...h)<1.45;\n  // A flooded land car uses a slow recovery mode instead of a hard depth wall.\n  if(wet)h=h.map(y=>Math.max(-.82,y));'],
 ['const pitch=-Math.atan(longitudinal),roll=Math.atan(lateral);','const pitch=clamp(-Math.atan(longitudinal),wet?-.72:-1.57,wet?.72:1.57),roll=clamp(Math.atan(lateral),wet?-.64:-1.57,wet?.64:1.57);'],
 ['if(Math.abs((front+back)/2-center)>tolerance||Math.abs((right+left)/2-center)>tolerance)return null;','if(!wet&&(Math.abs((front+back)/2-center)>tolerance||Math.abs((right+left)/2-center)>tolerance))return null;'],
 ['if(!spawn&&(center>prior+.65||center<prior-1.1))return null;','if(!spawn&&!wet&&(center>prior+.65||center<prior-1.1))return null;'],
 ['return {y,pitch,roll,deflection};','return {y,pitch,roll,deflection,wet};'],
 ['let y=baseGround(p.x,p.z);','let y=!spawn&&activeMapId!==\'classic\'?arenaActorGround(p.x,p.z,prior):baseGround(p.x,p.z);'],
 ['if(a.coastRock&&top-y>tyreStep(v))continue;','if(a.bridgeDeck)continue;if(a.coastRock&&top-y>tyreStep(v))continue;'],
 ['v.watercraft?-1.12:-.85','v.watercraft?-1.12:-1.12'],
 ['map(q=>baseGround(q.x,q.z))','map(q=>activeMapId===\'classic\'?baseGround(q.x,q.z):arenaActorGround(q.x,q.z,v.group.position.y))'],
 ['const resistance=clamp(wetDepth/.68,0,1);const max=(swim?7:v.max||(v.watercraft?24:v.heavy?21:32))*limp*(v.boost?1.22:1)*(1-.73*resistance);','const resistance=clamp(wetDepth/.90,0,1);const landMax=(swim?7:v.max||(v.watercraft?24:v.heavy?21:32))*limp*(v.boost?1.22:1);const max=landMax*(1-resistance)+Math.min(2.5,landMax)*resistance;'],
 ['Math.max(-max*.34,Math.min(max,v.speed+(throttle*accel+(v.contact?.deflection?Math.sin(v.contact.pitch)*7:0))*dt))','Math.max(-Math.max(max*.34,resistance*1.35),Math.min(max,v.speed+(throttle*accel+(v.contact?.deflection?Math.sin(v.contact.pitch)*7*(1-resistance):0))*dt))']
]);
edit('game.js',[
 ['swimming=foot&&p.char?.kiq&&true&&p.pos.y<-.87','swimming=foot&&p.pos.y<-.87'],
 ['p.char.pilot?(p.prone?.39:p.crouching?.86:1.42)','p.char.pilot?(swimming?1.22:p.prone?.39:p.crouching?.86:1.42)'],
 ['if(probe.y<terrainHeight(probe.x,probe.z)+.18','if(probe.y<(swimming?arenaActorGround(probe.x,probe.z,p.pos.y):terrainHeight(probe.x,probe.z))+.18'],
 ['some(a=>!a.removed&&!a.supportOnly&&probe.y<coastContact','some(a=>!a.removed&&(!a.supportOnly||a.bridgeDeck)&&probe.y<coastContact']
]);
edit('player.js', [['const floor=terrainHeight(this.pos.x,this.pos.z);','const floor=arenaMeshHeight(this.pos.x,this.pos.z);']]);
edit('fz2-terrain.js',[
 ['float swell=dot(w.xz,vec2(.157,.113))-clock*1.46;','float swell=dot(w.xz,vec2(.157,.113))-clock*1.46+.68*sin(dot(w.xz,vec2(.024,-.033))+clock*.19);'],
 ['sin(.11*w.x+clock)+sin(.079*w.z-clock*.83)','sin(.11*w.x+clock+.65*sin(w.z*.042-clock*.31))+sin(.079*w.z-clock*.83+.55*sin(w.x*.037+clock*.23))'],
 ['cos(dot(w.xz,vec2(.157,.113))-clock*1.46)','cos(dot(w.xz,vec2(.157,.113))-clock*1.46+.68*sin(dot(w.xz,vec2(.024,-.033))+clock*.19))'],
 ['vec2 s=slope(w.xz)*(1.+storm*.9)*mix(1.,.34,far);','vec2 s=slope(w.xz)*(1.+storm*.9)*mix(1.,.42,far);s+=.018*vec2(sin(dot(w.xz,vec2(.091,.133))-clock*.71),cos(dot(w.xz,vec2(.071,-.104))-clock*.51));']
]);
edit('game.js',[["const water=actor.pos.y<-.87;\n  const sound=water?(actor.pos.y<-1.5?'stepDive':'stepSwim'):game.world?.stepSound?.(actor.pos)||'steps';AudioSys.play(sound,actor===p?null:actor.pos);","const water=actor.pos.y<-.87||(actor.pos.y<.30&&arenaMeshHeight(actor.pos.x,actor.pos.z)<0);\n  const sound=water?'stepSwim':game.world?.stepSound?.(actor.pos)||'steps';\n  if(water||sound==='stepWater'){if(!CostaWaterFX.readySplash())AudioSys.play('stepSwim',actor===p?null:actor.pos);}else AudioSys.play(sound,actor===p?null:actor.pos);"]]);
edit('audio.js',[["case 'stepSwim': b(.32,'bandpass',870,.075,.29);b(.22,'highpass',2300,.035,.16);break;","case 'stepSwim': b(.25,'bandpass',1250,.025,.16);break;"],["case 'stepDive': b(.24,'lowpass',390,.045,.21);t('sine',220,110,.12,.045);break;","case 'stepDive': b(.25,'bandpass',980,.018,.17);break;"]]);
console.log('2.7.3: recovery drive, bridge collision, camera and water wave refinements applied');