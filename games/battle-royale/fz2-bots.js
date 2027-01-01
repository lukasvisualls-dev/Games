/* FORTZONE 2.0 · inteligência dos bots: perfis, dificuldade, trabalho em equipe,
 * reanimação, direção de veículos e recuperação de caminho. */
const FZ2Bots=(()=>{
 const PROFILES=[
  {name:'agressivo',label:'Agressivo',approach:16,cover:.35,walk:1.05,flank:.35,drive:.35},
  {name:'defensivo',label:'Defensivo',approach:34,cover:.9,walk:.75,flank:.05,drive:.25},
  {name:'equilibrado',label:'Tático',approach:26,cover:.72,walk:.9,flank:.5,drive:.4},
  {name:'atirador',label:'Atirador',approach:62,cover:.85,walk:.7,flank:0,drive:.25,scope:true},
  {name:'explorador',label:'Explorador',approach:36,cover:.7,walk:1.15,flank:.2,drive:.6},
  {name:'sobrevivente',label:'Sobrevivente',approach:46,cover:1,walk:.8,flank:0,drive:.5,shy:true},
  {name:'suporte',label:'Suporte',approach:28,cover:.75,walk:.95,flank:.1,drive:.3,medic:true},
  {name:'piloto',label:'Piloto',approach:30,cover:.6,walk:1,flank:.15,drive:1}];
 BOT_PERSONALITIES.splice(0,BOT_PERSONALITIES.length,...PROFILES);
 const LEVELS={facil:{label:'Fácil',skill:[0,.22],react:1.55},normal:{label:'Normal',skill:[.08,.5],react:1},dificil:{label:'Difícil',skill:[.38,.76],react:.78},especialista:{label:'Especialista',skill:[.66,.95],react:.6},adaptativo:{label:'Adaptativo',skill:[.1,.6],react:.95}};
 const level=()=>{const m=game?.fz2Mode?.difficulty;if(LEVELS[m])return m;try{const v=localStorage.getItem('fz2_dificuldade');return LEVELS[v]?v:'normal';}catch{return 'normal';}};
 // Adaptativo: usa as últimas partidas e o andamento da atual.
 function form(){let k=.35;try{const s=JSON.parse(localStorage.getItem('br3d_stats')||'{}'),h=(s.rankHistory||[]).slice(0,5);if(h.length)k=h.reduce((a,x)=>a+Math.min(1,(x.kills||0)/7)*.6+(x.placement===1?.4:x.placement<=10?.2:0),0)/h.length;}catch{}return clamp(k,0,1);}
 function skill(){const id=level(),[a,b]=LEVELS[id].skill,k=id==='adaptativo'?form()*.45:0;return clamp(a+k+Math.random()*(b-a),0,.96);}
 function tune(b){b.speed=5.0+b.skill*1.3;b.aimErr=Math.max(.009,.066-b.skill*.060);b.cdMult=Math.max(1.12,3.0-b.skill*1.95);b.detect=(b.personality.scope?92:58)+b.skill*46;b.react=LEVELS[level()].react;}
 const personality=i=>PROFILES[(i*5+3)%PROFILES.length];
 const playerCar=v=>v.occupants.includes(game.player);
 // Visão: noite, neblina, areia e agachamento reduzem o alcance.
 function sight(b){const w=game.fz2Weather||{},sky=FZ2Render.sky;let k=1-.45*(sky.night||0)-.55*(w.fog||0)-.2*(w.rain||0);if(game.fz2Mode?.night)k*=.8;return b.detect*Math.max(.24,k);}
 const hearing=(b,e)=>{const w=game.fz2Weather||{};return (e.muted?17:78)*(1-.35*(w.rain||0)-.3*(w.sand||0));};
 const same=(a,b)=>a&&b&&a!==b&&a.team!=null&&a.team===b.team;
 const V=(x,z)=>({x,z});
 // ---------- direção ----------
 function endRide(b){b.aiDrive=null;b.ride=null;if(BattleVehicles.current(b))BattleVehicles.leave(b,true);if(b.phase!=='air')b.phase='playing';b.mesh.rotation.x=0;b.rideWait=game.events.time+18+Math.random()*20;b.refreshHeld();}
 function driving(b,dt,v){
  const goal=b.ride?.goal||(b.ride={}).goal,arena=game.fz2Mode?.vehicles,war=game.fz2Mode?.territory;let g=goal;
  if(war){
   const q=FZ311War.bases[1-b.team];g=V(q.x,q.z);
   if(!v.jet&&!v.helicopter)g=FZ311War.rumo(game,b,1-b.team,true)||g;
   if(game.events.time>(b.warScan||0)){b.warScan=game.events.time+.6+Math.random()*.4;let best=130;b.target=null;for(const e of livingEntities()){if(e===b||!e.alive||same(b,e)||e.phase!=='playing')continue;const d=e.pos.distanceTo(b.pos);if(d<best&&botLineClear(b.pos,e.pos,v.index)){best=d;b.target=e;}}}
   // Aeronave mergulha no alvo; tanque segue a estrada e deixa a torre mirar.
   if((v.jet||v.helicopter)&&b.target?.alive&&botLineClear(b.pos,b.target.pos,v.index))g=V(b.target.pos.x,b.target.pos.z);
  }
  if(arena){const t=b.target?.alive?b.target:null;if(!t||game.events.time>(b.nextPrey||0)){b.nextPrey=game.events.time+3+Math.random()*3;let best=1e9;for(const e of livingEntities()){if(e===b||same(e,b)||e.phase!=='playing')continue;const d=e.pos.distanceTo(b.pos)*(.6+Math.random()*.8);if(d<best){best=d;b.target=e;}}}if(b.target)g=V(b.target.pos.x,b.target.pos.z);}
  if(!g){endRide(b);return;}
  const dx=g.x-b.pos.x,dz=g.z-b.pos.z,d=Math.hypot(dx,dz),want=Math.atan2(dx,dz);let diff=Math.atan2(Math.sin(want-v.yaw),Math.cos(want-v.yaw));
  const c=b.aiDrive={throttle:true,sensitivity:1};
  if(v.jet||v.helicopter){
   const altitude=v.group.position.y-terrainHeight(v.group.position.x,v.group.position.z),landing=!war&&d<45;
   c.left=diff>.10;c.right=diff<-.10;c.up=!landing&&altitude<(v.jet?58:34);c.down=landing||altitude>(v.jet?88:54);
   if(v.helicopter&&(d<18||landing)){c.throttle=false;if(landing&&altitude<.4&&Math.abs(v.speed)<2){endRide(b);return;}}
   if(v.jet&&landing){c.throttle=false;c.brake=true;if(!v.airborne&&Math.abs(v.speed)<2){endRide(b);return;}}
   if(v.jet&&!landing&&v.airborne&&Math.abs(diff)>1.1&&v.speed>28){c.throttle=false;c.brake=true;}
   BattleVehicles.drive(b,dt);b.yaw=v.yaw;b.walking=false;return;
  }
  // Sonda à frente: desvia de paredes, árvores e barrancos.
  const guia=war&&v.tank;if(guia)b.dodge=0;
  b.probeT=(b.probeT||0)-dt;if(!guia&&b.probeT<=0){b.probeT=.22;b.dodge=0;const look=Math.min(18,6+Math.abs(v.speed)*.8),clear=a=>{for(let s=3;s<look;s+=2.2){const x=v.group.position.x+Math.sin(v.yaw+a)*s,z=v.group.position.z+Math.cos(v.yaw+a)*s,y=v.group.position.y;if(arenaGroundBase(x,z)<-.2||nearbyColliders(game.frameColliders,x,z,1.1).some(k=>!k.removed&&!k.supportOnly&&k.vehicleId!==v.index&&k.top>y+.55&&(k.bottom??-1e9)<y+1.6))return s;}return look;};
   const f=clear(0);if(f<look){const l=clear(.5),r=clear(-.5);b.dodge=(l>=r?1:-1)*(1.2-f/look);if(f<5&&Math.abs(v.speed)<3)b.backT=1.1;}}
  const girou=Math.abs(v.yaw-(b.yawAntes??v.yaw))>.001;b.yawAntes=v.yaw;
  if(Math.abs(v.speed)<1.1&&!(guia&&girou))b.jam=(b.jam||0)+dt;else b.jam=Math.max(0,(b.jam||0)-dt*2);
  if(b.jam>1.6){b.jam=0;b.backT=1.3;b.jams=(b.jams||0)+1;if(guia&&b.jams>2&&FZ311War.destrava(game,v,b)){b.jams=0;b.backT=0;return;}if(b.jams>(war?14:4)&&!arena){endRide(b);b.jams=0;return;}}
  const turn=diff+(guia?0:b.dodge||0)*1.4;
  if(b.backT>0){b.backT-=dt;c.throttle=false;c.reverse=true;c.left=turn<0;c.right=turn>0;}
  else{c.left=turn>.07;c.right=turn<-.07;const cap=Math.abs(turn)>.7?8:Math.abs(turn)>.32?14:arena?30:21;if(v.speed>cap)c.throttle=false;if(v.speed>cap+5)c.brake=true;if(guia){if(Math.abs(diff)>.5){c.throttle=false;c.brake=v.speed>1.8;}else if(b.target?.alive&&v.speed>5)c.throttle=false;}if(arena&&d<30&&Math.abs(diff)<.2)c.boost=true;}
  if(!arena&&!war&&(d<26||v.fuel<2||v.harvest.hp<70)){c.throttle=false;c.brake=true;if(Math.abs(v.speed)<2.4){endRide(b);return;}}
  BattleVehicles.drive(b,dt);b.yaw=v.yaw;b.walking=false;
 }
 function seekCar(b,dt){
  if(b.downed||game.events.time<(b.rideWait||0)||game.training)return false;
  b.carScan=(b.carScan||Math.random()*2)-dt;if(b.carScan>0)return !!b.car;b.carScan=2.4+Math.random();
  const z=game.zone,d=Math.hypot(b.pos.x-z.targetX,b.pos.z-z.targetZ)-z.targetRadius,storm=game.customRules?.storm!==false;b.car=null;
  const war=game.fz2Mode?.territory;const pilot=b.personality.name==='piloto'||b.personality.drive>.55;
  if((!war&&!pilot&&(!storm||d<160))||Math.random()>(war?.6:b.personality.drive+.25)||b.target?.alive)return false;
  // As aeronaves do seu lado esperam um minuto por voce antes de um aliado levar.
  const reservado=v=>war&&(v.jet||v.helicopter)&&b.team===game.player.team&&game.player.alive&&!BattleVehicles.current(game.player)&&(game.war?.time||0)<60;
  let best=95;for(const v of game.vehicles){if(reservado(v)||v.destroyed||v.warTeam!=null&&v.warTeam!==b.team||v.watercraft||v.glider&&!war&&!pilot||v.fuel<12||v.harvest.hp<90||v.occupants.some(Boolean)||Math.abs(v.speed)>.5||v.aiClaim>game.events.time)continue;const q=v.group.position.distanceTo(b.pos);if(q<best){best=q;b.car=v;}}
  if(b.car)b.car.aiClaim=game.events.time+14;return !!b.car;
 }
 // ---------- equipe ----------
 function leader(b){if(b.team==null||!game.fz2Mode?.size)return null;if(b.team===game.player.team)return game.player.alive&&!game.player.downed?game.player:game.bots.find(o=>o!==b&&o.alive&&!o.downed&&o.team===b.team);return game.bots.find(o=>o.alive&&!o.downed&&o.team===b.team&&o!==b&&o.index<b.index);}
 function step(b,dt,yaw,speed){const x=b.pos.x,z=b.pos.z;resolveMovement3D(b,Math.sin(yaw)*speed*dt,Math.cos(yaw)*speed*dt,game.frameColliders);b.yaw=yaw;const g=groundAt(b.pos.x,b.pos.z,b.pos.y);b.pos.y+=(g-b.pos.y)*Math.min(1,dt*10);return Math.hypot(b.pos.x-x,b.pos.z-z)>speed*dt*.25;}
 function reviveMate(b,dt){
  if(b.team==null)return false;let m=null,best=60;for(const e of [game.player,...game.bots])if(e!==b&&e.alive&&e.downed&&e.team===b.team&&(!e.medic||e.medic===b||!e.medic.alive)){const d=e.pos.distanceTo(b.pos);if(d<best){best=d;m=e;}}
  if(!m||b.target?.alive&&best>7&&!b.personality.medic)return false;m.medic=b;
  if(best>1.7){const a=Math.atan2(m.pos.x-b.pos.x,m.pos.z-b.pos.z);b.crouchTime=0;const ok=step(b,dt,a+(b.sideT>0?1.1*(b.sideDir||1):0),b.speed*1.1);b.sideT=Math.max(0,(b.sideT||0)-dt);if(!ok&&!b.sideT){b.sideT=.8;b.sideDir=-(b.sideDir||1);}b.walking=true;b.syncMesh(true,dt);return true;}
  b.crouchTime=.3;b.height=1.45;b.yaw=Math.atan2(m.pos.x-b.pos.x,m.pos.z-b.pos.z);b.walking=false;FZ2Modes.revive(m,b,dt);b.syncMesh(false,dt);return true;
 }
 // Retorna true quando assume o controle completo do bot neste quadro.
 function before(b,dt){
  const v=BattleVehicles.current(b);if(v){driving(b,dt,v);return true;}
  if(b.downed){b.prone=true;b.height=.68;b.crouchTime=0;b.target=null;b.hp-=dt*1.25;const l=[game.player,...game.bots].filter(e=>e!==b&&e.alive&&!e.downed&&same(e,b)).sort((p,q)=>p.pos.distanceToSquared(b.pos)-q.pos.distanceToSquared(b.pos))[0];let mv=false;if(l&&!b.medicNear&&l.pos.distanceTo(b.pos)>2.4)mv=step(b,dt,Math.atan2(l.pos.x-b.pos.x,l.pos.z-b.pos.z),.75);b.walking=mv;b.syncMesh(mv,dt);if(b.hp<=0)FZ2Modes.finish(b);return true;}
  if(reviveMate(b,dt))return true;
  // Acompanha o líder sem ficar colado.
  const l=leader(b);b.hurry=false;if(l&&l.phase==='playing'){const d=l.pos.distanceTo(b.pos),calm=!b.target?.alive;if(calm&&d>(b.mate?13:34)){if(!b.lootTarget||d>38){b.lootTarget=null;b.wanderTarget={x:l.pos.x+Math.sin(b.index*2.4)*6,z:l.pos.z+Math.cos(b.index*2.4)*6};b.decisionTimer=1;b.hurry=d>19;}}else if(calm&&b.mate&&!b.lootTarget&&d<9&&!l.walking){b.wanderTarget={x:b.pos.x,z:b.pos.z};b.idleT=.3;}}
  if(seekCar(b,dt)&&b.car){const c=b.car,p=c.group.position,d=Math.hypot(p.x-b.pos.x,p.z-b.pos.z);if(c.destroyed||c.occupants.some(Boolean)||b.target?.alive||b.threatTime>0)b.car=null;
   else if(d<Math.max(c.length,c.width)*.5+1.6){b.car=null;b.ensureAppearance();if(BattleVehicles.enter(b,c,'driver')){b.ride={goal:V(game.zone.targetX+(Math.random()-.5)*game.zone.targetRadius*.9,game.zone.targetZ+(Math.random()-.5)*game.zone.targetRadius*.9)};b.lootTarget=null;b.jam=b.jams=0;}else b.rideWait=game.events.time+20;return true;}
   else{const a=Math.atan2(p.x-b.pos.x,p.z-b.pos.z);b.sideT=Math.max(0,(b.sideT||0)-dt);const ok=step(b,dt,a+(b.sideT>0?1.2*(b.sideDir||1):0),b.speed*1.15);if(!ok&&!b.sideT){b.sideT=.9;b.sideDir=-(b.sideDir||1);b.carFail=(b.carFail||0)+1;if(b.carFail>4){b.carFail=0;b.car=null;b.rideWait=game.events.time+25;}}b.walking=true;b.syncMesh(true,dt);return true;}}
  // Objetivo do modo (ondas, extração, arena).
  FZ2Modes.guide?.(b,dt);return false;
 }
 // Antecipa o alvo pelo tempo de voo do projétil.
 function lead(b,target,muzzle){const w=b.weapon,s=(w.speed||110)*FZ2Combat.VEL,d=target.pos.distanceTo(muzzle),t=d/s,k=.35+.65*b.skill;const lp=target.lastAim||target.pos,vx=(target.velX||0),vz=(target.velZ||0);const aim=target.pos.clone().add(new THREE.Vector3(vx*t*k,(target.prone?.35:target.crouching||target.crouchTime>0?.95:1.3)+.5*9.8*(w.fzDrop||1)*t*t*k,vz*t*k));return aim;}
 // Rajadas curtas de longe, contínuas de perto; semiautomáticas respeitam a cadência.
 function cadence(b,d){const w=b.weapon,auto=FZ2Combat.canAuto(w)&&w.fireRate<.25;if(!auto)return w.fireRate*(1.05+(1-b.skill)*1.1)+Math.random()*.35*(1.2-b.skill);b.burst=(b.burst||0)-1;if(b.burst>0)return w.fireRate*(1.02+(1-b.skill)*.35);b.burst=Math.round(clamp(3+b.skill*4+(26-d)*.18,2,11)+Math.random()*2);if(d>16&&b.skill>.45&&!b.prone&&Math.random()<.35)b.crouchTime=Math.max(b.crouchTime||0,1.1+Math.random()*.9);return .28+Math.random()*.55+(1-b.skill)*.7;}
 // Erro cresce com distância, movimento do alvo, rajada longa e fumaça.
 /* Spray: a cada tiro da rajada a arma sobe e abre; quem tem mais pontaria
  * segura o recuo. Parar de atirar por um instante devolve a precisao. */
 function esfria(b){const t=game.events?.time??0;b.calor=Math.max(0,(b.calor||0)-Math.max(0,t-(b.calorT??t))*4.2);b.calorT=t;return b.calor;}
 function spray(b,dir){const c=esfria(b),w=b.weapon,auto=FZ2Combat.canAuto(w)&&w.fireRate<.25,segura=1-b.skill*.72;
  if(auto){const n=Math.min(12,c);dir.y+=n*.0042*segura;const lado=Math.sin(c*.9+b.index)*n*.0024*segura,x=dir.x;dir.x+=dir.z*lado;dir.z-=x*lado;dir.normalize();}
  b.calor=c+1;return dir;}
 function error(b,t,d){const v=Math.hypot(t.velX||0,t.velZ||0),low=t.prone?1.5:t.crouching||t.crouchTime>0?1.2:1;return b.aimErr*(game.fz2Mode?.territory?(t===game.player?.88:.55):1)*(.55+Math.min(1,d/70)*.55)*(1+Math.min(.9,v*.075))*low*(b.crouchTime>0||b.prone?.75:1)*(b.walking?1.18:1)*(1+Math.min(12,b.calor||0)*.045*(1.15-b.skill));}
 function track(list,dt){for(const e of list){if(e.prevX!==undefined&&dt>0){const vx=(e.pos.x-e.prevX)/dt,vz=(e.pos.z-e.prevZ)/dt,k=Math.min(1,dt*8);if(Math.hypot(vx,vz)<45){e.velX=(e.velX||0)+(vx-(e.velX||0))*k;e.velZ=(e.velZ||0)+(vz-(e.velZ||0))*k;}}e.prevX=e.pos.x;e.prevZ=e.pos.z;}}
 // ---------- rotas por portas e escadas ----------
 let navWorld=null,navGrid=null;
 function houseAt(x,z){
  if(navWorld!==game.world){navWorld=game.world;navGrid=new Map();for(const h of game.world.urban?.buildings||[]){if(!h.width||h.kind==='domo'||h.kind==='palafita')continue;const w=h.width/2,d=h.depth/2;for(let i=Math.floor((h.x-w)/24);i<=Math.floor((h.x+w)/24);i++)for(let j=Math.floor((h.z-d)/24);j<=Math.floor((h.z+d)/24);j++){const k=i+2048*j;if(!navGrid.has(k))navGrid.set(k,[]);navGrid.get(k).push(h);}}}
  return navGrid.get(Math.floor(x/24)+2048*Math.floor(z/24))?.find(h=>Math.abs(x-h.x)<h.width/2-.05&&Math.abs(z-h.z)<h.depth/2-.05)||null;
 }
 // Próximo ponto do caminho: porta, pé ou topo da escada, ou o próprio destino.
 function waypoint(b,g){
  const p=b.pos,gy=g.baseY??g.y??p.y;
  if(g.guerra!=null){const t=game.events.time;if(b.rotaAlvo!==g.guerra||!(b.rotaT>t)){b.rotaAlvo=g.guerra;b.rotaT=t+.22;b.rota=FZ311War.rumo(game,b,g.guerra);}if(b.rota)return b.rota;}
  if(game.fz2Mode?.territory&&Math.abs(gy-p.y)<1.5&&botLineClear(p,{x:g.x,y:gy,z:g.z}))return g;
  const a=houseAt(p.x,p.z),h=houseAt(g.x,g.z),up=h=>h.storeys>1||h.roofAccess;
  const inside=q=>q&&p.y>q.y-1.2&&p.y<q.y+(q.storeys||1)*3.2+1.5;
  const stairs=(q,rise)=>{const f=q.f||1,sx=q.x+(q.classic?4.95:q.width/2-1.05),foot={x:sx,z:q.z+f*3.45},head={x:sx,z:q.z-f*3.3},k=(p.y-q.y)/3.2,frac=k-Math.floor(k),on=Math.abs(p.x-sx)<1.05&&Math.abs(p.z-q.z)<3.2&&frac>.05&&frac<.95;if(rise)return on||Math.hypot(p.x-foot.x,p.z-foot.z)<.75?head:foot;return on||Math.hypot(p.x-head.x,p.z-head.z)<.75?foot:head;};
  const level=q=>Math.round((p.y-q.y)/3.2);
  if(h&&h!==a&&(!a||!inside(a))){const f=h.f||1,dz=h.z+f*h.depth/2,front={x:h.x,z:dz+f*2},near=Math.abs(p.x-h.x)<.85&&(p.z-dz)*f<3.2&&(p.z-dz)*f>-.6;return near?{x:h.x,z:dz-f*1.7}:front;}
  if(a&&inside(a)){const goalLevel=h===a?Math.round((gy-a.y)/3.2):0,l=level(a);if(l!==goalLevel&&up(a))return stairs(a,goalLevel>l);if(h!==a){const f=a.f||1,dz=a.z+f*a.depth/2;return Math.abs(p.x-a.x)<.7||(p.z-dz)*f>-.4?{x:a.x,z:dz+f*2.4}:{x:a.x,z:dz-f*1.5};}}
  return g;
 }
 const heading=(b,g)=>{const w=waypoint(b,g);b.via=w!==g;return Math.atan2(w.x-b.pos.x,w.z-b.pos.z);};
 // Desiste de itens que não consegue alcançar.
 function audit(b,dt){const t=b.lootTarget;if(!t){b.auditFor=null;return;}const d=Math.hypot(t.x-b.pos.x,t.z-b.pos.z)+Math.abs(t.baseY-b.pos.y)*3;if(b.auditFor!==t){b.auditFor=t;b.auditBest=d;b.auditT=0;return;}if(d<b.auditBest-.8){b.auditBest=d;b.auditT=0;}else if((b.auditT+=dt)>(b.via?7:4.2)){(b.skip??=new Map()).set(t,game.events.time+70);b.lootTarget=null;b.lootTimer=1.5+Math.random()*2;b.auditFor=null;const a=Math.random()*6.283,r=22+Math.random()*30;b.wanderTarget={x:b.pos.x+Math.cos(a)*r,z:b.pos.z+Math.sin(a)*r};b.decisionTimer=3.5;b.hurry=true;}}
 const skipped=(b,k)=>{const u=b.skip?.get(k);if(!u)return false;if(u<game.events.time){b.skip.delete(k);return false;}return true;};
 // Salta muretas em vez de contornar; o restante do desvio já existe no núcleo.
 function hop(b,a){if(!b.onGround||b.jumpCd>0)return;const x=b.pos.x+Math.sin(a)*.8,z=b.pos.z+Math.cos(a)*.8;const w=nearbyColliders(game.frameColliders,x,z,.3).find(k=>!k.removed&&!k.supportOnly&&k.top>b.pos.y+.5&&k.top<b.pos.y+1.35&&circleRectOverlapXZ(x,z,.3,k));if(w){b.vy=7.4;b.onGround=false;b.jumpCd=1.4;}}
 Bot.prototype.visualItem=function(){return this.weapon;};
 return {heading,audit,skipped,houseAt,waypoint,cadence,error,spray,PROFILES,LEVELS,level,skill,tune,personality,before,sight,hearing,same,lead,track,hop,endRide,step};
})();

