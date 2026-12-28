/* FORTZONE 2.0 · balística, recuo, estamina, deslize, queda e respiração. */
const FZ2Combat=(()=>{
 // vertical, horizontal, recuperação, alcance efetivo (m), multiplicador na cabeça, queda, peso, tempo de mira
 const FAMILY={fuzil:[.0125,.0052,9,95,2.0,1,.94,.24],sniper:[.052,.010,5,260,2.5,.7,.90,.36],smg:[.0078,.0046,12,45,1.8,1.15,.98,.17],escopeta:[.046,.012,7,17,1.35,1.5,.94,.26],lmg:[.0135,.0085,7,110,1.9,1,.84,.42],pistola:[.016,.005,12,32,1.8,1.25,1,.14],revolver:[.034,.008,9,42,2.0,1.1,1,.17],bow:[.012,.002,8,70,2.4,1.9,.97,.30],melee:[0,0,10,2,1.4,0,1.02,.1]};
 const TUNE={akm:[1.26,1.15,.92],m762:[1.30,1.35,.92],ace:[1.16,1.05,.94],fuzil:[.92,.82,1],scar:[.86,.78,1],m16:[.95,.75,1.04],aug:[.84,.76,1.04],g36:[.90,.95,.98],famas:[.98,1.18,.98],vector:[.92,1.25,1],p90:[.72,.80,1.02],mp5:[.80,.72,1.02],bizon:[.78,.84,1],mini14:[.55,.6,1],sks:[.72,.8,.98],mk14:[.86,.9,.94],slr:[.92,.9,.94],qbu:[.62,.7,.98],vss:[.36,.5,1],mg3:[1.18,1.35,.94],dp28:[.82,.7,.94],deagle:[1.9,1.4,.98],kar98:[.97,.84,.98],m24:[1.04,.78,.96],sniper:[1.23,1.12,.92],win94:[.83,.9,1],mosin:[1.02,1.05,.97],smg:[1.08,.88,1],s686:[1.24,1.12,.98],s1897:[1.09,.92,.98],escopeta:[.94,1.15,1],dbs:[.85,.89,1],lmg:[1.04,1.07,.95],pistola:[.88,.82,1],p1911:[1.19,.94,1],revolver:[1.14,.88,1],p18:[.76,1.16,1],r45:[1.03,1.14,1],sawed:[1.35,1.34,1],flare:[.48,.48,1]};
 const cache=new Map();
 function stats(w){
  const key=w.typeId+':'+w.attachments;let s=cache.get(key);if(s)return s;
  const f=FAMILY[weaponClass(w)]||FAMILY.fuzil,t=TUNE[w.typeId]||[1,1,1],b=w.attachments||0;
  const grip=b&4?.82:1,comp=b&16?.86:1,sup=b&8?.95:1;
  s={vertical:f[0]*t[0]*grip*sup,horizontal:f[1]*t[1]*grip*comp,recover:f[2]/Math.sqrt(Math.max(.5,t[0])),range:f[3]*(b&8?.95:1),head:f[4],drop:f[5],weight:f[6]*t[2],ads:f[7],velocity:Math.round((ARMORY.get(w.typeId)?.speed||0)*VEL)};
  cache.set(key,s);return s;
 }
 const VEL=2.7;
 const SEMI=new Set(['sniper','escopeta','pistola','revolver']),AUTO=new Set(['p18','vss']);
 const canAuto=w=>AUTO.has(w?.typeId)||!SEMI.has(weaponClass(w));
 const mode=w=>!canAuto(w)?'ÚNICO':w.fzSemi?'ÚNICO':'AUTO';
 function toggleMode(){const w=game?.player?.weapon;if(!w||!canAuto(w))return;w.fzSemi=!w.fzSemi;AudioSys.play('empty');FZ2HUD?.toast?.(w.fzSemi?'Tiro único':'Automático');}
 const kick={p:0,y:0,rp:0,ry:0,shots:0,last:0,shake:0,sway:0,breath:100,hold:false,bobX:0,bobY:0};
 let triggerHeld=false;
 // Chamada antes de atirar: armas semiautomáticas pedem um clique por disparo.
 function mayFire(p,w){if(p!==game.player)return true;if(mode(w)==='AUTO')return true;if(triggerHeld)return false;triggerHeld=true;return true;}
 function fired(p,w){
  if(p!==game.player)return;const s=stats(w),now=performance.now();if(now-kick.last>320)kick.shots=0;kick.last=now;const n=kick.shots++;
  const stance=p.prone?.55:p.crouching?.78:1,aim=standardAiming()||sniperAiming()?.86:1,move=p.walking?1.12:1,k=stance*aim*move;
  // Padrão repetível: sobe firme nos primeiros disparos e depois serpenteia.
  const climb=n===0?.76:n<4?.92:n<10?1.14:1.28,swing=Math.sin(n*.62+(ARMORY.get(w.typeId)?.voice||0)*1.7)*.8+(Math.random()-.5)*.7;
  kick.p+=s.vertical*climb*k;kick.y+=s.horizontal*swing*k*(n<2?.5:1);kick.shake=Math.min(1,kick.shake+(weaponClass(w)==='sniper'||weaponClass(w)==='escopeta'?.5:.14));
  FZ2FX.muzzle(p,w);
 }
 // Precisão do disparo: mira, postura e movimento contam.
 function spread(p){if(p!==game.player||friendBattle)return .35;const aim=standardAiming()||sniperAiming(),run=Math.hypot(p.velX||0,p.velZ||0);let k=aim?.075:.55;if(performance.now()-kick.last<260)k*=1+Math.min(1.1,kick.shots*.085);if(p.crouching)k*=.78;if(p.prone)k*=.6;if(run>1)k*=aim?1.5:1.35;if(!p.onGround)k*=2.6;return k;}
 function shake(a){kick.shake=Math.min(1.6,kick.shake+a);}
 function update(dt){
  const p=game?.player;if(!p)return;if(!input.mouseDown)triggerHeld=false;
  if(p.alive&&p.phase==='playing'){
   // Aplica o recuo gradualmente e devolve parte dele ao soltar o gatilho.
   const a=Math.min(1,dt*26),dp=kick.p*a,dy=kick.y*a;kick.p-=dp;kick.y-=dy;game.camPitch=clamp(game.camPitch+dp,-1.15,1.3);game.camYaw+=dy;kick.rp+=dp;kick.ry+=dy;
   if(performance.now()-kick.last>110){const r=Math.min(1,dt*(p.weapon?stats(p.weapon).recover:8)*.62),bp=kick.rp*r,by=kick.ry*r;kick.rp-=bp;kick.ry-=by;if(kick.rp>.0005)game.camPitch=clamp(game.camPitch-bp*.72,-1.15,1.3);game.camYaw-=by*.6;}
   // Oscilação da luneta e fôlego (Shift).
   if(sniperAiming()){
    const want=heldBind('sprint')&&kick.breath>0&&!kick.tired;kick.breath=clamp(kick.breath+dt*(want?-24:15),0,100);if(kick.breath<=0)kick.tired=true;if(kick.breath>35)kick.tired=false;kick.hold=want;
    kick.sway+=dt;const k=(want?.08:kick.tired?1.9:1)*(p.prone?.28:p.crouching?.6:1)*.00125/Math.sqrt(scopeZoom/3);game.camYaw+=Math.sin(kick.sway*1.13)*k*dt*60*.13;game.camPitch+=Math.cos(kick.sway*1.71)*k*dt*60*.10;
   }else{kick.breath=Math.min(100,kick.breath+dt*22);kick.hold=false;}
  }else{kick.p=kick.y=kick.rp=kick.ry=0;}
  kick.shake*=Math.exp(-dt*7.5);
 }
 // Tremor aplicado depois do cálculo da câmera, sem alterar a mira real.
 function camera2(cam,dt){const k=kick.shake*FortzoneSettings.get('shake')/100;if(k<.004)return;const t=performance.now()*.001;cam.rotateZ(Math.sin(t*41)*k*.012);cam.rotateX(Math.sin(t*53+1)*k*.010);cam.position.y+=Math.sin(t*61)*k*.022;}
 // ---------- estamina, deslize e queda ----------
 function stamina(p,dt,moving){
  p.stamina??=100;
  if(p.running&&moving){p.stamina=Math.max(0,p.stamina-dt*7.5);p.restT=.7;if(p.stamina<=0)p.winded=true;}
  else{p.restT=Math.max(0,(p.restT||0)-dt);if(!p.restT)p.stamina=Math.min(100,p.stamina+dt*(p.crouching||p.prone?21:15));}
  if(p.winded&&p.stamina>24)p.winded=false;return !p.winded;
 }
 function slide(p,dt,mx,mz){
  if(p.slideT>0){p.slideT-=dt;if(!p.onGround||p.slideT<=0)p.slideT=0;return p.slideT>0;}
  const pressed=heldBind('crouch');const edge=pressed&&!p.slideKey;p.slideKey=pressed;
  if(edge&&p.wasRunning>0&&p.onGround&&p.stamina>16&&(p.slideReady||0)<performance.now()){p.slideT=.72;p.slideX=mx;p.slideZ=mz;p.slideReady=performance.now()+1300;p.stamina-=13;AudioSys.play('slide',p.pos);if(p===game.player)shake(.12);return true;}
  p.wasRunning=p.running?.18:Math.max(0,(p.wasRunning||0)-dt);return false;
 }
 function landed(p,vy){const v=-vy;if(v>9&&p===game.player){shake(Math.min(.8,(v-7)*.05));AudioSys.play('land',p.pos);}if(v>15.5&&!game.training&&p.alive)damageEntity(p,(v-15.5)*(v-15.5)*.9+(v-15.5)*3,'fall',true,'fall');}
 function falloff(p,dist){const w=p.stats;if(!w)return 1;const d=dist-w.range;return d<=0?1:Math.max(.42,1-d/(w.range*2.4));}
 const headshot=(w,head,leg)=>head?(w?.head||1.6):leg?.82:1;
 return {spread,stats,mode,canAuto,toggleMode,mayFire,fired,shake,update,camera2,stamina,slide,landed,falloff,headshot,kick,VEL,get breath(){return kick.breath}};
})();
