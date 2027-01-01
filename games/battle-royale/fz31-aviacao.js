/* FORTZONE 3.1 · voo, armas e motores dos veiculos militares.
 * O piloto aponta com o mouse e a aeronave segue; W acelera, S freia, A/D
 * viram, Espaco sobe na vertical e Ctrl/C desce. */
const FZ31Aviacao=(()=>{
 const V=THREE.Vector3,CIMA=new V(0,1,0),FRENTE=new V(0,0,1),gira=a=>Math.atan2(Math.sin(a),Math.cos(a)),lim=(v,a,b)=>Math.min(b,Math.max(a,v)),suave=(k,dt)=>1-Math.exp(-k*dt);
 const armado=v=>!!(v&&(v.tank||v.jet||v.helicopter));
 const eu=p=>typeof game!=='undefined'&&p===game.player&&!p.friendRemote;
 const livre=()=>!invOpen&&!bigMapOpen;
 const teclas=(p,c)=>{const mao=eu(p)&&livre();return {sobe:!!c.up||!!c.brake&&!p.aiDrive,desce:!!c.down||mao&&!!(input.keys.ControlLeft||input.keys.KeyC),freia:!!c.brake&&!!p.aiDrive,lado:livre()||!eu(p)?Number(!!c.left)-Number(!!c.right):0,gas:livre()||!eu(p)?Number(!!c.throttle)-Number(!!c.reverse):0,turbo:!!c.boost};};
 // ---------- voo ----------
 function jato(p,v,c,dt,A){
  const k=teclas(p,c),q=v.group.position,carga=!!v.airplane,max=carga?72:112,vira=carga?.72:1.35,temGas=v.fuel>0;
  let yaw=v.yaw,dy=0,fit,anda;
  v.nariz??=0;v.giro??=0;v.climb??=0;
  if(!v.airborne){
   const alvo=temGas?(k.gas>0?max*.62:k.gas<0?-5:0):0;
   v.speed+=lim(alvo-v.speed,-(k.gas<0||k.freia?24:7)*dt,(carga?13:19)*dt);if(!k.gas&&Math.abs(v.speed)<.1)v.speed=0;
   const giro=k.lado*Math.min(1,Math.abs(v.speed)/6)*.9*dt;yaw+=giro;if(eu(p))game.camYaw+=giro;
   if(temGas&&(k.sobe||v.speed>(carga?26:23))){v.airborne=true;v.decolou=2.6;v.climb=k.sobe?6:7;v.nariz=.06;v.giro=0;}
   v.bank=0;anda=v.speed*dt;
  }else{
   v.decolou=Math.max(0,(v.decolou||0)-dt);
   const alto=q.y-A.baseGround(q.x,q.z);let alvoYaw,alvoNariz;
   if(eu(p)){game.camYaw+=k.lado*dt*.85;alvoYaw=game.camYaw;alvoNariz=lim(game.camPitch+.1,-1.05,1.05);}
   else{alvoYaw=yaw+k.lado*.8;alvoNariz=c.up?.42:c.down?-.3:0;}
   if((v.decolou||alto<16)&&alvoNariz>-.3)alvoNariz=Math.max(alvoNariz,v.decolou?.2:.04);
   if(!temGas)alvoNariz=Math.min(alvoNariz,-.22);
   const dYaw=gira(alvoYaw-yaw);
   v.giro+=(lim(dYaw*2.4,-vira,vira)-v.giro)*suave(5,dt);yaw+=v.giro*dt;
   v.nariz+=lim((alvoNariz-v.nariz)*3,-1.25,1.25)*dt;
   const alvo=!temGas?22:k.gas>0?max*(k.turbo?1.3:1):k.gas<0||k.freia?(carga?18:14):max*.55;
   v.speed+=lim(alvo-v.speed,-26*dt,(carga?17:30)*dt);
   v.climb+=((k.sobe?15:k.desce?-12:0)-v.climb)*suave(3,dt);
   dy=Math.sin(v.nariz)*v.speed+v.climb;anda=Math.cos(v.nariz)*v.speed*dt;
   v.bank=(v.bank||0)+(lim(v.giro*(carga?.62:.85),-1.15,1.15)-(v.bank||0))*suave(4,dt);
  }
  const x=lim(q.x+Math.sin(yaw)*anda,-HALF_WORLD+14,HALF_WORLD-14),z=lim(q.z+Math.cos(yaw)*anda,-HALF_WORLD+14,HALF_WORLD-14),chao=A.baseGround(x,z),piso=Math.max(.06,chao+.08);
  if(v.airborne){
   let y=Math.min(460,q.y+dy*dt);
   if(chao<.35&&y<3){y=Math.max(y,2.2);v.nariz=Math.max(v.nariz,.05);v.climb=Math.max(0,v.climb);}
   else if(y<=piso+.06&&!v.decolou){
    if(dy<-17){A.damage(v,999);return true;}
    if(dy<-9)A.damage(v,(-dy-9)*16);
    if(v.destroyed)return true;
    y=piso;v.airborne=false;v.speed=Math.min(v.speed,v.speed>45?38:v.speed);v.climb=v.nariz=0;
   }else y=Math.max(y,piso+.06);
   fit={y,pitch:-v.nariz-(v.climb||0)*.012,roll:v.bank};
   if(!v.airborne)fit=A.groundFit(v,x,z,yaw,y)||{y:piso,pitch:0,roll:0};
  }else fit=A.groundFit(v,x,z,yaw,q.y)||{y:piso,pitch:0,roll:0};
  const casco=v.airborne?{...fit,pitch:lim(fit.pitch,-.5,.5)}:fit;
  if(A.footprint(v,x,z,yaw,fit.y,game.frameColliders,casco)){A.setPose(v,x,z,yaw,fit,anda,k.lado);v.fuel=A.fuelAfter(v.fuel,anda*.6,dt,false);}
  else bate(p,v,yaw,fit,A,v.airborne?150:40);
  return fim(p,v,A,dt);
 }
 // Encostou em arvore ou predio: perde vida, sobe um pouco e tenta livrar.
 function bate(p,v,yaw,fit,A,forca){
  const t=game.events?.time??0,q=v.group.position;
  if(v.speed>9&&t>(v.bateu||-9)){v.bateu=t+.45;A.damage(v,Math.min(forca,v.speed*2.4));A.signal(v,'crash');if(eu(p))FZ2Combat.shake?.(.7);}
  if(v.destroyed)return;
  if(v.airborne){v.speed=Math.min(v.speed,20);v.nariz=Math.max(v.nariz||0,.3);const y=q.y+.22;if(A.footprint(v,q.x,q.z,yaw,y,game.frameColliders,{pitch:0,roll:0})||A.footprint(v,q.x,q.z,v.yaw,y+3,game.frameColliders,{pitch:0,roll:0}))A.setPose(v,q.x,q.z,yaw,{y,pitch:fit.pitch,roll:fit.roll},0,0);}
  else v.speed=v.speed>9?-3:0;
 }
 function helice(p,v,c,dt,A){
  const k=teclas(p,c),q=v.group.position,mao=eu(p),temGas=v.fuel>0;let yaw=v.yaw,lado=0,giro;
  if(mao){giro=lim(gira(game.camYaw-yaw)*2.6,-1.5,1.5);if(!v.airborne)giro=0;lado=k.lado;}else giro=k.lado*1.4;
  v.giro=(v.giro||0)+(giro-(v.giro||0))*suave(6,dt);yaw+=v.giro*dt;
  v.speed+=((temGas&&v.airborne?k.gas*(k.turbo?46:36):0)-v.speed)*suave(1.5,dt);
  v.lateral=(v.lateral||0)+((v.airborne?lado*17:0)-(v.lateral||0))*suave(2,dt);
  // W no chao tambem tira o helicoptero do solo.
  const quer=!temGas?-8:k.sobe||!v.airborne&&k.gas>0?11:k.desce?-9:0;v.climb=(v.climb||0)+(quer-(v.climb||0))*suave(3,dt);
  const x=lim(q.x+(Math.sin(yaw)*v.speed+Math.cos(yaw)*v.lateral)*dt,-HALF_WORLD+15,HALF_WORLD-15),z=lim(q.z+(Math.cos(yaw)*v.speed-Math.sin(yaw)*v.lateral)*dt,-HALF_WORLD+15,HALF_WORLD-15);
  const piso=Math.max(.06,A.baseGround(x,z)+.08),y=Math.min(260,Math.max(piso,q.y+v.climb*dt)),fit={y,pitch:v.speed*.0085,roll:v.lateral*.016+v.giro*.12};
  v.airborne=y>piso+.22;if(!v.airborne)fit.pitch=fit.roll=0;
  if(A.footprint(v,x,z,yaw,y,game.frameColliders,{pitch:0,roll:0})){A.setPose(v,x,z,yaw,fit,v.speed*dt,k.lado);v.fuel=A.fuelAfter(v.fuel,(Math.abs(v.speed)+4)*dt*.6,dt,false);}
  else{const forca=Math.hypot(v.speed,v.lateral);v.nariz=0;bate(p,v,yaw,{pitch:0,roll:0},A,60);if(!v.destroyed){v.speed*=-.25;v.lateral*=-.3;}if(forca<9&&v.climb<0)v.climb=0;}
  return fim(p,v,A,dt);
 }
 function fim(p,v,A,dt){
  if(v.destroyed)return true;
  for(const o of v.occupants)if(o)A.sync(o,v);
  atira(p,v,A,dt);
  if(eu(p)){input.jumpQueued=false;input.slotQueued=-1;input.pickupQueued=input.pickupQueued&&false;}
  return true;
 }
 // ---------- mira e armas ----------
 const olhar=()=>forwardVec(game.camYaw,lim(game.camPitch,-1.22,1.35));
 const _p=new V();
 function pontoMirado(v,alcance=520){
  const o=camera.position,f=olhar();let ultimo=alcance;
  for(let d=v.length*1.6;d<alcance;d+=d<120?3:7){_p.copy(o).addScaledVector(f,d);
   if(_p.y<terrainHeight(_p.x,_p.z)||nearbyColliders(game.worldColliders,_p.x,_p.z,.4).some(a=>!a.removed&&a.vehicleId!==v.index&&_p.y<a.top&&_p.y>(a.bottom??-1e9)&&circleRectOverlapXZ(_p.x,_p.z,.4,a))){ultimo=d;break;}}
  return o.clone().addScaledVector(f,ultimo);
 }
 // Dentro de um cone de tiro em torno do nariz.
 function cone(dir,frente,max){const a=frente.angleTo(dir);return a<=max?dir:frente.clone().lerp(dir,max/a).normalize();}
 function inimigos(p){return livingEntities().filter(e=>e!==p&&e.alive&&e.phase==='playing'&&!FZ2Bots.same(p,e));}
 function trava(p,v,abre=.17,longe=520){
  const o=eu(p)?camera.position:v.group.position,f=eu(p)?olhar():forwardVec(v.yaw,v.nariz||0),d=new V();let melhor=null,nota=abre;
  const ve=(alvo,pos,bonus)=>{d.copy(pos).sub(o);const L=d.length();if(L<12||L>longe)return;const a=f.angleTo(d)*(bonus?.6:1);if(a<nota){nota=a;melhor=alvo;}};
  for(const u of game.vehicles)if(u!==v&&!u.destroyed&&u.driver&&!FZ2Bots.same(p,u.driver))ve({v:u,pos:u.group.position},u.group.position,true);
  for(const e of inimigos(p))if(!BattleVehicles.current(e))ve({e,pos:e.pos},e.pos,false);
  return melhor;
 }
 const forma=()=>projectileShape,brilho=new THREE.MeshBasicMaterial({color:0xffc766,fog:false}),corpo=new THREE.MeshStandardMaterial({color:0x5c625c,metalness:.35,roughness:.5});
 const misGeo=new THREE.CylinderGeometry(.09,.09,1.5,8).rotateX(Math.PI/2),pontaGeo=new THREE.ConeGeometry(.09,.32,8).rotateX(Math.PI/2).translate(0,0,.9);
 function bala(p,v,origem,dir,dano,vel=300){
  const mesh=new THREE.Mesh(forma(),brilho);mesh.position.copy(origem);mesh.quaternion.setFromUnitVectors(FRENTE,dir);mesh.scale.set(6.5,6.5,130);game.scene.add(mesh);
  game.projectiles.push({mesh,vel:dir.clone().multiplyScalar(vel),damage:dano,stats:null,owner:p,weaponId:'other',origin:origem.clone(),life:1.9,canhao:true});
 }
 function boca(v,lado=0,alto=.42){return v.group.localToWorld(new V(lado,v.height*alto,v.length*.5));}
 function espalha(dir,n){dir.x+=(Math.random()-.5)*n;dir.y+=(Math.random()-.5)*n;dir.z+=(Math.random()-.5)*n;return dir.normalize();}
 function rumo(p,v,origem,abre){
  const nariz=forwardVec(v.yaw,v.helicopter?0:v.nariz||0),alvo=eu(p)?pontoMirado(v):p.target?.alive?p.target.pos.clone().add(new V(0,1.1,0)):null;
  if(!alvo)return nariz;return cone(alvo.sub(origem).normalize(),nariz,abre);
 }
 function atira(p,v,A,dt){
  if(friendBattle||p.vehicleSeat!==0)return;const t=game.events?.time??performance.now()/1000,mao=eu(p),fogo=A.attackPressed(p,v);
  if(!v.airborne&&!v.tank)return;
  if(fogo&&t>=(v.proxBala||0)){
   v.proxBala=t+(v.tank?.1:v.airplane?.1:.075);v.cano=1-(v.cano||0);
   const o=v.tank?v.tip.getWorldPosition(new V()):boca(v,(v.cano?1:-1)*(v.airplane?1.1:.55),v.airplane?.3:.4),dir=espalha(rumo(p,v,o,v.helicopter?1.1:v.airplane?.8:.42),mao?.008:.045);
   bala(p,v,o,dir,mao?21:9);
   if(o.distanceToSquared(game.player.pos)<250000){FZ2FX.emit(FZ2FX.glow,o.x,o.y,o.z,dir.x*8,dir.y*8,dir.z*8,.06,[1,.78,.4],1,v.airplane?.8:.6,.1);AudioSys.play('canhao',o);}
   if(mao)FZ2Combat.shake?.(.07);
  }
  const segundo=mao?input.fogo2&&livre():fogo&&Math.random()<dt*.22;
  if(segundo&&t>=(v.proxMissil||0)){
   if(v.airplane){v.proxMissil=t+.9;solta(p,v);}
   else{v.proxMissil=t+(mao?1.6:6);v.asa=-(v.asa||1);missil(p,v,v.group.localToWorld(new V(v.asa*v.width*.3,v.height*.3,v.length*.15)),rumo(p,v,v.group.position,.6));}
  }
 }
 function missil(p,v,o,dir){
  const mesh=new THREE.Mesh(misGeo,corpo),ponta=new THREE.Mesh(pontaGeo,brilho);mesh.add(ponta);mesh.position.copy(o);mesh.quaternion.setFromUnitVectors(FRENTE,dir);game.scene.add(mesh);
  game.projectiles.push({mesh,vel:dir.multiplyScalar(Math.max(70,v.speed+45)),damage:170,stats:null,owner:p,weaponId:'other',origin:o.clone(),life:6,vehicleShot:true,rocket:true,guia:trava(p,v)});AudioSys.play('missil',o);
 }
 function solta(p,v){
  const o=v.group.localToWorld(new V(0,-.4,0)),mesh=new THREE.Mesh(misGeo,corpo);mesh.scale.setScalar(1.7);mesh.position.copy(o);mesh.rotation.y=v.yaw;game.scene.add(mesh);
  game.projectiles.push({mesh,vel:new V(Math.sin(v.yaw)*v.speed*.8,-6,Math.cos(v.yaw)*v.speed*.8),damage:170,stats:null,owner:p,weaponId:'other',origin:o.clone(),life:14,vehicleShot:true,rocket:true,bomb:true});AudioSys.play('missil',o);
 }
 const _d=new V();
 function guia(m,dt){
  const a=m.guia;if(a&&!(a.e?a.e.alive:!a.v.destroyed))m.guia=null;
  const vel=Math.min(150,m.vel.length()+60*dt);
  if(m.guia){_d.copy(a.pos).sub(m.mesh.position);_d.y+=a.v?1.4:1;const L=_d.length();_d.multiplyScalar(1/Math.max(.01,L));m.vel.normalize();const ang=m.vel.angleTo(_d);if(ang>1.5)m.guia=null;else if(ang>.001)m.vel.lerp(_d,Math.min(1,2.4*dt/ang)).normalize();m.vel.multiplyScalar(vel);}
  else if(!m.bomb)m.vel.setLength(vel);
  m.mesh.quaternion.setFromUnitVectors(FRENTE,_d.copy(m.vel).normalize());
 }
 // Metralhadora ao lado do canhao do tanque (botao direito).
 function coaxial(p,v){
  const t=game.events?.time??0;if(friendBattle||!eu(p)||!input.fogo2||!livre()||t<(v.proxCoax||0))return;v.proxCoax=t+.09;
  const o=v.tip.getWorldPosition(new V()),dir=forwardVec(v.yaw+v.turret.rotation.y,-v.gun.rotation.x);o.addScaledVector(dir,-1.2);o.y+=.18;bala(p,v,o,espalha(dir,.014),15,320);
  FZ2FX.emit(FZ2FX.glow,o.x,o.y,o.z,dir.x*8,dir.y*8,dir.z*8,.05,[1,.78,.4],1,.4,.08);AudioSys.play('canhao',o);
 }
 // ---------- camera ----------
 function camera31(v,alvo,f){
  const base=alvo.clone();base.y=v.group.position.y+v.height*(v.tank?1.25:.95)+(v.tank?.9:2.1);
  const L=v.length*(v.tank?1.25:v.helicopter?1.15:1.35)+(v.jet?Math.max(0,v.speed)*.035:0);
  camera.position.copy(base).addScaledVector(f,-L);camera.position.y=Math.max(camera.position.y,terrainHeight(camera.position.x,camera.position.z)+1.1);
  camera.lookAt(_p.copy(camera.position).addScaledVector(f,300));
 }
 // ---------- painel ----------
 let hud,marca,cano,linha,carga;
 function painel(){
  const p=game?.player,v=p?.alive&&p.phase==='playing'?BattleVehicles.current(p):null,on=armado(v)&&p.vehicleSeat===0&&!v.destroyed&&livre()&&!game.matchEnded;
  if(!hud){if(!on)return;hud=document.createElement('div');hud.id='fz31Mira';hud.innerHTML='<i class="m"></i><i class="c"></i><i class="t"></i><b></b><s><u></u></s>';document.body.append(hud);[marca,cano]=hud.querySelectorAll('.t,.c');marca=hud.querySelector('.t');cano=hud.querySelector('.c');linha=hud.querySelector('b');carga=hud.querySelector('u');}
  hud.hidden=!on;document.body.classList.toggle('fz31-blindado',!!on);if(!on)return;
  const t=game.events?.time??0,W=innerWidth,H=innerHeight,poe=(n,q)=>{const s=q.project(camera),ok=s.z<1&&Math.abs(s.x)<1&&Math.abs(s.y)<1;n.hidden=!ok;if(ok)n.style.transform='translate('+((s.x*.5+.5)*W).toFixed(1)+'px,'+((.5-s.y*.5)*H).toFixed(1)+'px)';};
  if(v.tank){const d=forwardVec(v.yaw+v.turret.rotation.y,-v.gun.rotation.x);poe(cano,v.tip.getWorldPosition(new V()).addScaledVector(d,140));marca.hidden=true;}
  else{poe(cano,v.group.localToWorld(new V(0,v.height*.45,220)));if(t>(v.proxTrava||0)){v.proxTrava=t+.12;v.alvo=v.airplane?null:trava(p,v);}if(v.alvo)poe(marca,v.alvo.pos.clone().add(new V(0,1.2,0)));else marca.hidden=true;}
  const alt=Math.max(0,Math.round(v.group.position.y-Math.max(0,terrainHeight(v.group.position.x,v.group.position.z)))),espera=v.tank?(v.nextCannon||0)-performance.now():((v.proxMissil||0)-t)*1000,total=v.tank?1350:v.airplane?900:1600;
  const txt=v.tank?Math.round(Math.abs(v.speed)*3.6)+' km/h':Math.round(Math.abs(v.speed)*3.6)+' km/h   ·   '+alt+' m';if(linha.textContent!==txt)linha.textContent=txt;
  carga.style.transform='scaleX('+lim(1-espera/total,0,1).toFixed(2)+')';
 }
 // ---------- motores: um som continuo por tipo ----------
 const vozes=new Map();let ruido=null;
 function voz(tipo){
  const ctx=AudioSys.ctx,saida=ctx.createGain(),pan=ctx.createStereoPanner?ctx.createStereoPanner():null,abafa=ctx.createBiquadFilter();
  saida.gain.value=0;abafa.type='lowpass';abafa.frequency.value=9000;saida.connect(abafa);if(pan)abafa.connect(pan).connect(AudioSys.master);else abafa.connect(AudioSys.master);
  if(!ruido){const n=ctx.sampleRate*3;ruido=ctx.createBuffer(1,n,ctx.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;for(let i=0;i<2000;i++)d[i]=d[i]*(i/2000)+d[n-2000+i]*(1-i/2000);}
  const partes=[],liga=(no,g,destino=saida)=>{const a=ctx.createGain();a.gain.value=g;no.connect(a).connect(destino);return a;};
  const chia=(tipoF,f,Q,g,destino)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter();s.buffer=ruido;s.loop=true;b.type=tipoF;b.frequency.value=f;b.Q.value=Q;s.connect(b);const a=liga(b,g,destino);s.start(0,Math.random()*2);partes.push(s);return {f:b.frequency,g:a.gain};};
  const tom=(onda,f,g,destino)=>{const o=ctx.createOscillator();o.type=onda;o.frequency.value=f;const a=liga(o,g,destino);o.start();partes.push(o);return {f:o.frequency,g:a.gain,o};};
  let muda;
  if(tipo==='jato'){const grave=chia('lowpass',230,.6,1.15),corpo=chia('bandpass',760,.55,.75),sopro=chia('bandpass',2300,.8,.2),fino=tom('sawtooth',1850,.012),fino2=tom('sine',2790,.02);muda=(r,t)=>{grave.f.setTargetAtTime(190+r*260,t,.15);grave.g.setTargetAtTime(.9+r*.9,t,.15);corpo.f.setTargetAtTime(560+r*900,t,.15);sopro.g.setTargetAtTime(.1+r*.34,t,.15);fino.f.setTargetAtTime(1500+r*1500,t,.25);fino2.f.setTargetAtTime(2300+r*2100,t,.25);};}
  else if(tipo==='aviao'){const grave=chia('lowpass',150,.7,1.5),corpo=chia('bandpass',420,.7,.62),z=tom('sawtooth',74,.09),z2=tom('sawtooth',76.2,.08),w=tom('triangle',610,.02);muda=(r,t)=>{grave.g.setTargetAtTime(1.1+r*.7,t,.2);corpo.f.setTargetAtTime(330+r*330,t,.2);z.f.setTargetAtTime(62+r*46,t,.25);z2.f.setTargetAtTime(64+r*47,t,.25);w.f.setTargetAtTime(480+r*520,t,.25);};}
  else if(tipo==='tanque'){
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=300;lp.Q.value=1.2;lp.connect(saida);
   const a=tom('sawtooth',34,.5,lp),b=tom('square',17,.3,lp),d=chia('lowpass',120,.8,.75);
   // Lagarta: estalo de metal no ritmo dos elos.
   const porta=ctx.createGain();porta.gain.value=0;porta.connect(saida);const ferro=chia('bandpass',1500,2.2,.8,porta),ferro2=chia('bandpass',430,1.6,1.1,porta),elo=tom('sawtooth',6,.5,porta.gain);
   muda=(r,t)=>{a.f.setTargetAtTime(30+r*36,t,.18);b.f.setTargetAtTime(15+r*18,t,.18);lp.frequency.setTargetAtTime(240+r*330,t,.2);d.g.setTargetAtTime(.6+r*.6,t,.2);elo.f.setTargetAtTime(1+r*15,t,.12);elo.g.setTargetAtTime(r>.02?.2+r*.35:0,t,.12);};}
  else{const porta=ctx.createGain();porta.gain.value=.55;porta.connect(saida);const vento=chia('lowpass',520,.7,1.2,porta),baixo=tom('sine',42,.5,porta),pa=tom('sawtooth',12.5,.5,porta.gain),turb=chia('bandpass',2600,3,.07);muda=(r,t)=>{pa.f.setTargetAtTime(11.5+r*3,t,.2);vento.f.setTargetAtTime(430+r*380,t,.2);baixo.f.setTargetAtTime(40+r*9,t,.2);};}
  return {saida,pan,abafa,muda,fecha(){saida.gain.setTargetAtTime(0,ctx.currentTime,.12);setTimeout(()=>{for(const s of partes)try{s.stop()}catch{}saida.disconnect();abafa.disconnect();pan?.disconnect();},700);}};
 }
 const tipoDe=v=>v.tank?'tanque':v.helicopter?'heli':v.airplane?'aviao':'jato',ALCANCE={tanque:230,heli:480,aviao:750,jato:800},FORCA={tanque:.3,heli:.3,aviao:.25,jato:.27};
 function motores(g,p){
  const ctx=AudioSys.ctx;if(!ctx||ctx.state!=='running'){return;}
  const t=ctx.currentTime,ativos=[];
  if(!document.hidden&&!g.matchEnded)for(const v of g.vehicles)if(armado(v)&&!v.destroyed&&(v.driver||v.airborne)){const d=v.group.position.distanceTo(p),r=ALCANCE[tipoDe(v)];if(d<r)ativos.push({v,d,g:(1-d/r)**2});}
  ativos.sort((a,b)=>b.g-a.g);ativos.length=Math.min(4,ativos.length);const vivos=new Set(ativos.map(a=>a.v));
  for(const [v,q] of vozes)if(!vivos.has(v)){q.fecha();vozes.delete(v);}
  const vol=FortzoneSettings.get('vehicle')??100,m=camera.matrixWorld.elements;
  for(const {v,d,g:ganho} of ativos){let q=vozes.get(v);const tipo=tipoDe(v);if(!q)vozes.set(v,q=voz(tipo));
   const topo=tipo==='tanque'?18:tipo==='heli'?36:tipo==='aviao'?72:112,r=lim(Math.abs(v.speed)/topo+(tipo==='tanque'&&Math.abs(v.speed)<2&&v.driver?0:0),0,1.3),dentro=v.occupants?.includes(game.player);
   q.muda(r,t);q.saida.gain.setTargetAtTime(FORCA[tipo]*ganho*(Number.isFinite(vol)?vol/100:1)*(dentro?.62:1),t,.09);q.abafa.frequency.setTargetAtTime(dentro?5200:Math.max(500,11000/(1+d*.02)),t,.1);
   if(q.pan){const dx=v.group.position.x-camera.position.x,dz=v.group.position.z-camera.position.z,h=Math.hypot(dx,dz);q.pan.pan.setTargetAtTime(dentro||h<4?0:lim((m[0]*dx+m[2]*dz)/h,-1,1)*.8,t,.08);}
  }
 }
 function silencio(){for(const q of vozes.values())q.fecha();vozes.clear();}
 // ---------- pintura militar do cargueiro ----------
 function pinta(raiz){
  const fica=/glass|blade|cockpit/i,trocas=new Map();
  raiz.traverse(o=>{if(!o.isMesh)return;const mil=m=>{if(fica.test(m.name))return m;let n=trocas.get(m);if(n)return n;
    const escuro=/^Engine|009|013|014$/.test(m.name);n=new THREE.MeshStandardMaterial({name:'militar-'+m.name,color:new THREE.Color(escuro?0x4b514b:0x6f776a).convertSRGBToLinear(),roughness:.78,metalness:.12,side:m.side});
    if(!escuro){n.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCamo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCamo=(modelMatrix*vec4(position,0.)).xyz;vCamo=vec3(length(modelMatrix[0].xyz))*position;');
     s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCamo;\nfloat cH(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}\nfloat cN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>','#include <color_fragment>\nfloat cc=cN(vCamo*.42)+.25*cN(vCamo*1.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.078,.058),smoothstep(.62,.66,cc));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.137,.098),smoothstep(.44,.40,cc));');};n.customProgramCacheKey=()=>'fz31camo';}
    trocas.set(m,n);return n;};
   o.material=Array.isArray(o.material)?o.material.map(mil):mil(o.material);});
 }
 return {jato,helice,coaxial,guia,camera31,painel,motores,silencio,pinta,armado,trava,vozes};
})();
