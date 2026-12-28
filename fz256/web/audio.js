// audio.js — sons gerados proceduralmente com WebAudio (sem arquivos externos):
// ambiente (vento/pássaros), tiros, picareta, construção, baú, cura, tempestade, ônibus

const AudioSys = (() => {
  const channel=k=>typeof FortzoneSettings==='undefined'?1:FortzoneSettings.get(k)/100;
  let ctx = null;
  let master, busGain, motorGain, motorOsc, exhaust, engineMix, engineTone, motorPan;

  let volume = 0.7;
  let flags = { wind: 0.1, storm: false, bus: false, calm: false };

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function unlock() {
    try {
      init();
      if(ctx && ctx.state !== "running" && ctx.state !== "closed") return ctx.resume().catch(()=>{});
    } catch (e) { console.warn("FORTZONE audio:", e.message); }
    return Promise.resolve();
  }

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    // ônibus: motor (serra grave)
    const bus = ctx.createOscillator();
    bus.type = 'sawtooth';
    bus.frequency.value = 55;
    const busLp = ctx.createBiquadFilter();
    busLp.type = 'lowpass';
    busLp.frequency.value = 200;
    busGain = ctx.createGain();
    busGain.gain.value = 0;
    bus.connect(busLp).connect(busGain).connect(master);
    bus.start();
    for(const hz of [51.4,53.2,55.2,57.5]){
      const prop=ctx.createOscillator(),mix=ctx.createGain();prop.type='triangle';prop.frequency.value=hz;mix.gain.value=.32;prop.connect(mix).connect(busGain);prop.start();
    }
    motorOsc=ctx.createOscillator();motorOsc.type='triangle';motorOsc.frequency.value=42;
    const motorFilter=ctx.createBiquadFilter();motorFilter.type='lowpass';motorFilter.frequency.value=280;
    motorGain=ctx.createGain();motorGain.gain.value=0;motorOsc.connect(motorFilter).connect(motorGain);motorOsc.start();
    motorPan=ctx.createStereoPanner?ctx.createStereoPanner():null;
    if(motorPan)motorGain.connect(motorPan).connect(master);else motorGain.connect(master);
    engineTone=motorFilter;
    engineMix=ctx.createGain();engineMix.gain.value=.23;
    exhaust=ctx.createOscillator();exhaust.type='sawtooth';
    exhaust.connect(engineMix).connect(motorFilter);exhaust.start();



  }

  function env(gainNode, peak, attack, decay) {
    const t = ctx.currentTime;
    gainNode.gain.cancelScheduledValues(t);
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.linearRampToValueAtTime(peak, t + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // 2.4.5: ate aqui todo som era um ruido seco, sem nenhuma cauda. Um tiro ao
  // ar livre tem o estouro e depois o retorno do terreno; sem isso ele soa
  // como um clique. Uma convolucao curta, gerada uma unica vez, da esse
  // retorno a tiros, explosoes, portas e rosnados.
  let ecoBus=null;
  function eco(){
   if(ecoBus||!ctx)return ecoBus;
   const n=Math.floor(ctx.sampleRate*1.05),ir=ctx.createBuffer(2,n,ctx.sampleRate);
   for(let c=0;c<2;c++){
    const d=ir.getChannelData(c);
    for(let i=0;i<n;i++){
     const t=i/n;
     // reflexoes esparsas nos primeiros 120 ms, cauda difusa depois
     const difusa=(Math.random()*2-1)*Math.pow(1-t,3.2);
     const cedo=t<.12&&Math.random()<.006?(Math.random()*2-1)*.85:0;
     d[i]=difusa*.48+cedo;
    }
   }
   const conv=ctx.createConvolver();conv.buffer=ir;
   const corte=ctx.createBiquadFilter();corte.type='lowpass';corte.frequency.value=2500;
   ecoBus=ctx.createGain();ecoBus.gain.value=1;
   ecoBus.connect(conv).connect(corte).connect(master);
   return ecoBus;
  }
  function comEco(node,quanto,space=null){
   const bus=eco();if(!bus||!node)return node;
   const g=ctx.createGain();g.gain.value=quanto*(space?.gain??1);
   node.connect(g);g.connect(bus);return node;
  }
  // Ruido com ressonancia. Um passa-banda com Q alto soa como material --
  // madeira, chapa, cascalho -- enquanto o filtro sem Q soa como chiado.
  function ressoa(dur,freq,peak,decay,q,space=null){
   const src=ctx.createBufferSource();src.buffer=noiseBuffer(dur);
   const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
   const g=ctx.createGain();src.connect(f).connect(g);route(g,space);
   env(g,Math.max(.0001,peak*(space?.gain??1)),.004,decay);
   src.start();src.stop(ctx.currentTime+dur+.05);return g;
  }
  // Estouro de 6 ms com ataque instantaneo. E o que faz um tiro soar perto,
  // em vez de abafado: o envelope comum leva 5 ms so para subir.
  function estalo(peak,space=null){
   const n=Math.max(8,Math.floor(ctx.sampleRate*.006)),buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);
   for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.3);
   const src=ctx.createBufferSource();src.buffer=buf;
   const g=ctx.createGain();src.connect(g);route(g,space);
   g.gain.value=Math.max(.0001,peak*(space?.gain??1));
   src.start();src.stop(ctx.currentTime+.05);return g;
  }
  let pisada=0;

  const ranges={pistola:350,revolver:350,smg:450,fuzil:700,lmg:700,escopeta:450,sniper:1000,grenadeBlast:1200,grenadeBang:350,grenadeSmoke:100,vehicle:180,ambientNature:70,steps:35,jump:35,glider:60,airplane:1500,build:60,break:80,chest:35};
  function spatial(type,origin,listener=null,right=null){
   if(!origin)return {gain:1,pan:0,lowpass:18000};
   const p=listener||(typeof game!=='undefined'?(game?.events?.spectator&&game.events.target?.alive?game.events.target.pos:(typeof friendBattle!=='undefined'&&friendBattle?.role==='host'?friendBattle.humans[0].pos:game?.player?.pos)):null);
   if(!p)return null;
   const dx=origin.x-p.x,dy=(origin.y??p.y)-p.y,dz=origin.z-p.z,d=Math.hypot(dx,dy,dz),range=ranges[type]||60;
   if(!Number.isFinite(d)||d>=range)return null;
   const m=right||(typeof friendBattle!=='undefined'&&friendBattle?.role==='host'&&game.player!==friendBattle.humans[0]?friendBattle.localAudioRight:null)||(typeof camera!=='undefined'?camera.matrixWorld.elements:null),h=Math.hypot(dx,dz);
   const pan=h>.01&&m?Math.max(-1,Math.min(1,(m[0]*dx+m[2]*dz)/h)):0;
   let gain=(1-d/range)**2,lowpass=600+10000*(1-d/range);
   if(!listener&&d>2&&d<80&&typeof botLineClear==='function'&&!botLineClear(p,{x:origin.x,y:origin.y??p.y,z:origin.z})){gain*=.5;lowpass=Math.min(lowpass,1400);}
   return {gain,pan,lowpass,distance:d,point:{x:origin.x,y:origin.y??p.y,z:origin.z}};
  }
  // World coordinates are frozen at emission. Rotation follows the listener during playback.
  const voices=new Set();
  function orient(v,initial=false){
    const player=game?.events?.spectator&&game.events.target?.alive?game.events.target:
      friendBattle?.role==='host'?friendBattle.humans[0]:game?.player;
    if(!player)return;
    const m=camera.matrixWorld.elements,dx=v.point.x-player.pos.x,dz=v.point.z-player.pos.z;
    const dy=v.point.y-player.pos.y-v.height;
    const len=Math.max(.01,Math.hypot(dx,dy,dz));
    const x=(dx*m[0]+dz*m[2])/len,z=(dz*m[0]-dx*m[2])/len;
    const set=(a,n)=>initial?a.value=n:a.setTargetAtTime(n,ctx.currentTime,.018);
    set(v.pan.positionX,x);set(v.pan.positionY,dy/len);set(v.pan.positionZ,z);
    set(v.rear.frequency,Math.min(v.limit,18000-13500*Math.max(0,z)));
  }
  function directional(source,destination,space,step=false,duration=1){
    if(!space.point||!ctx.createPanner||voices.size>=42)return false;
    const pan=ctx.createPanner();if(!pan.positionX)return false;
    pan.panningModel='HRTF';pan.rolloffFactor=0;
    const rear=ctx.createBiquadFilter();rear.type='lowpass';rear.Q.value=-3;
    const v={pan,rear,point:space.point,limit:space.lowpass,height:step?1.55:1.35,until:ctx.currentTime+duration,scene:game.scene};
    orient(v,true);source.connect(rear).connect(pan).connect(destination);voices.add(v);return true;
  }
  setInterval(()=>{
    for(const v of voices){
      if(ctx.currentTime>=v.until||game?.scene!==v.scene){v.pan.disconnect();v.rear.disconnect();voices.delete(v)}
      else orient(v);
    }
  },40);

  function route(node,space){
   if(!space){node.connect(master);return;}
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=space.lowpass;
   node.connect(filter);
   if(space.point&&directional(filter,master,space,space.step,1.8))return;
   if(ctx.createStereoPanner){const pan=ctx.createStereoPanner();pan.pan.value=space.pan;filter.connect(pan).connect(master);}else filter.connect(master);
  }

  function burst(dur, filterType, freq, peak, decay, space=null) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    const g = ctx.createGain();
    src.connect(f).connect(g);route(g,space);
    env(g, Math.max(.0001,peak*(space?.gain??1)), 0.005, decay);
    src.start();
    src.stop(ctx.currentTime + dur + 0.05);
    return g;
  }

  function tone(type, f0, f1, dur, peak, space=null) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), ctx.currentTime + dur);
    const g = ctx.createGain();
    o.connect(g);route(g,space);
    env(g, Math.max(.0001,peak*(space?.gain??1)), 0.008, dur);
    o.start();
    o.stop(ctx.currentTime + dur + 0.1);
    return g;
  }

  function fleet(event,position,hz=48){
    if(!ctx)return;
    const space=spatial('vehicle',position);if(!space)return;
    const gain=channel(event==='horn'?'horn':['tyre','glass','metal','crash'].includes(event)?'impacts':'vehicles');
    if(!gain)return;
    const note=(a,b,t,g,type='triangle')=>tone(type,a,b,t,g*gain,space);
    const hit=(f,t,g)=>burst(t,'bandpass',f,g*gain,t,space);
    switch(event){
     case 'start':hit(370,.31,.26);note(hz*.54,hz*2.24,.48,.14,'sawtooth');break;
     case 'stop':note(hz*1.6,24,.41,.17);hit(171,.28,.13);break;
     case 'horn':note(266+hz,266+hz,.39,.12,'square');note(343+hz,343+hz,.43,.117,'sawtooth');break;
     case 'metal':case 'crash':hit(1186,.165,.55);note(819,785,.23,.128);note(364,218,.31,.123);if(event==='crash')hit(148,.52,.69);break;
     case 'tyre':hit(170,.16,.73);hit(2500,1.14,.25);break;
     case 'glass':hit(5300,.43,.6);for(const f of [2105,2974,3260,4709])note(f,f*.89,.31,.061);break;
     case 'pump':hit(908,.14,.37);note(78,169,.4,.083);break;
     case 'flow':hit(517,.44,.31);note(104,107,.36,.046);break;
     case 'full':hit(1581,.13,.36);note(915,915,.36,.15,'sine');note(1372,1372,.54,.09,'sine');break;
     case 'door':hit(162,.14,.68);note(253,112,.162,.15);break;
     case 'skid':hit(1432,.22,.28);note(922,750,.21,.04);break;
    }
  }
  // tiro com "personalidade" por tipo de arma
  function reloadSound(id,beat){
    if(!ctx)return;
    const t=ARMORY.get(id);if(!t||!t.cap)return;
    if(typeof FZ2Audio!=='undefined'&&FZ2Audio.extra(beat===1.3?'gear':'latch'))return;
    const space={gain:channel('shots'),pan:0,lowpass:16000},k=1+(t.voice%11)*.041;
    const f=beat===1.3?670:beat===.96?410:beat===.38?915:1350;
    burst(.092,'bandpass',f*k,.145,.07,space);
    tone('triangle',f*k,f*.37,.087,.069,space);
  }
  function shot(id,origin=null,muted=false) {
    const tDef=typeof ARMORY==='undefined'?null:ARMORY.get(id),typeId=tDef?.baseId||id;
    if (!ctx) return;const space=spatial(typeId,origin);if(space)space.gain*=channel('shots')*(muted?.36:1);if(!space||space.gain<.0005)return;const b=(...args)=>burst(...args,space),t=(...args)=>tone(...args,space);
    const r=(...args)=>ressoa(...args,space),click=pk=>estalo(pk,space),E=(node,q)=>comEco(node,q,space);
    const v=tDef?.voice||0,k=.85+((v*19)%43)*.008;
    if(typeId==='melee'){b(.16,'highpass',880*k,.13,.13);t('sine',360*k,75,.11,.05);return;}
    if(id==='flare'){b(.29,'lowpass',680,.23,.2);t('sine',420,1070,.54,.12);return;}
    if(origin===null&&!['drum','pair','short','wood','lever'].includes(tDef?.profile))
      setTimeout(()=>{t('triangle',3200*k,1930*k,.12,.037);b(.049,'highpass',3090,.048,.04);},330+v*5);
    // 2.4.5: o tiro comecava com um envelope de 5 ms de subida, e por isso
    // soava abafado mesmo de perto. Agora abre com um estouro instantaneo.
    click(muted?.11:.3);
    b(.043,'highpass',3400*k,.13,.035);
    if(muted){b(.11,'lowpass',437*k,.35,.09);t('triangle',395*k,85,.127,.26);r(.07,1150*k,.08,.06,6);return;}
    E(t('triangle',360*k,59*k,.11+(v%5)*.016,.11),.3);
    b(.083,'bandpass',1970*k,.124,.067);
    // Corpo, graves, quanto volta do terreno e o ferro da arma trabalhando.
    // Cada classe tem seu peso; antes todas terminavam no mesmo chiado.
    const CLASSES={
     sniper:   {d:.35,f:900, pk:.5, dec:.3, g:110,g1:40,gd:.25,gp:.25, cauda:.95, ferro:[.1, 3050,.085,.09,9]},
     escopeta: {d:.30,f:600, pk:.5, dec:.25,g:90, g1:45,gd:.2, gp:.22, cauda:.78, ferro:[.17,1180,.12, .15,4]},
     revolver: {d:.18,f:1000,pk:.38,dec:.14,g:130,g1:55,gd:.12,gp:.18, cauda:.6,  ferro:[.08,2460,.07, .07,7]},
     lmg:      {d:.09,f:1300,pk:.26,dec:.08,g:160,g1:75,gd:.07,gp:.13, cauda:.5,  ferro:[.07,1620,.075,.06,5]},
     smg:      {d:.08,f:1800,pk:.22,dec:.07,g:200,g1:90,gd:.06,gp:.1,  cauda:.34, ferro:[.06,2280,.07, .05,6]},
     pistola:  {d:.12,f:1400,pk:.28,dec:.1, g:170,g1:70,gd:.08,gp:.12, cauda:.46, ferro:[.07,2740,.08, .06,8]}
    };
    const C=CLASSES[typeId]||{d:.15,f:1100,pk:.32,dec:.12,g:150,g1:60,gd:.1,gp:.15,cauda:.58,ferro:[.08,2050,.075,.07,6]};
    E(b(C.d,typeId==='sniper'||typeId==='escopeta'?'lowpass':'bandpass',C.f,C.pk,C.dec),C.cauda);
    E(t('square',C.g,C.g1,C.gd,C.gp),C.cauda*.8);
    // Ferrolho, culatra ou tambor: o mecanismo logo depois do estouro.
    setTimeout(()=>{if(ctx)ressoa(C.ferro[0],C.ferro[1]*k,C.ferro[2],C.ferro[3],C.ferro[4],space);},typeId==='escopeta'?118:34);
  }

  function play(name,origin=null) {
    if(ctx&&typeof FZ2Audio!=='undefined'&&FZ2Audio.extra(name,origin))return;
    if (!ctx) return;const space=spatial(name.startsWith("step")?"steps":name,origin);if(space)space.step=name.startsWith("step");if(space)space.gain*=channel(name==='surf'?'ambient':name.startsWith('step')||name==='jump'?'steps':name.startsWith('grenade')||name.startsWith('hit')||name.startsWith('zumbi')?'shots':name==='glider'?'ambient':'ui');if(!space||space.gain<.0005)return;let b=(...args)=>burst(...args,space),t=(...args)=>tone(...args,space);
    const r=(...args)=>ressoa(...args,space),click=pk=>estalo(pk,space),E=(node,q)=>comEco(node,q,space);
    if(name.startsWith('step')){
     // 2.4.5: todo passo soava exatamente igual, e e o som que mais se repete
     // numa partida. Agora os pes alternam e cada pisada muda de altura e de
     // corpo, entao andar deixa de ser um tique-tique mecanico.
     pisada=(pisada+1)%2;
     const altura=(pisada?1.075:.928)*(.94+Math.random()*.12),corpo=.8+Math.random()*.4;
     b=(dur,tipo,f,pk,dec)=>burst(dur*corpo,tipo,f*altura,pk*corpo,dec*corpo,space);
     t=(tipo,f0,f1,dur,pk)=>tone(tipo,f0*altura,f1*altura,dur*corpo,pk*corpo,space);
    }
    switch (name) {
      case 'grenadeBlast': click(.4);E(b(.55,'lowpass',400,.45,.35),.9);E(t('sine',90,35,.45,.25),.7);break;
      case 'grenadeBang': b(.16,'highpass',1800,.22,.12);break;
      case 'grenadeSmoke': b(.25,'highpass',700,.07,.2);break;
      // 2.4: o infectado atacava em silencio absoluto.
      case 'zumbiAtaque': E(b(.24,'bandpass',330,.52,.19),.35);E(t('sawtooth',158,58,.33,.23),.3);r(.1,1430,.1,.09,4);break;
      case 'zumbiRosnado': E(b(.30,'lowpass',250,.20,.30),.5);E(t('sawtooth',96,68,.15,.34),.45);break;
      case 'swing':    b(0.12, 'highpass', 1200, 0.06, 0.1); break;
      case 'hit':      b(0.08, 'lowpass', 700, 0.25, 0.08); t('sine', 150, 90, 0.08, 0.15); break;
      case 'empty': t('triangle',710,330,.052,.06);b(.036,'highpass',2170,.07,.024);break;
      case 'hit-ground': b(.19,'lowpass',380,.23,.14);break;
      case 'hit-stone': b(.16,'bandpass',1740,.24,.1);t('sine',1650,690,.08,.069);break;
      case 'hit-wood': b(.15,'bandpass',640,.29,.12);t('triangle',240,78,.089,.13);break;
      case 'hit-metal': t('triangle',2410,1280,.19,.1);b(.093,'highpass',2900,.13,.08);break;
      case 'hit-shield': t('sine',1020,274,.18,.12);break;
      case 'hit-cloth': b(.086,'lowpass',521,.2,.067);break;
      case 'hitHead': t('triangle',1270,630,.13,.19);b(.1,'bandpass',1150,.25,.08);break;
      case 'hitFlesh': t('sine', 300, 150, 0.08, 0.15); break;
      case 'build':    t('triangle', 220, 160, 0.09, 0.2); b(0.06, 'lowpass', 900, 0.12, 0.06); break;
      case 'break':    b(0.35, 'lowpass', 500, 0.35, 0.3); break;
      case 'chest':    t('sine', 520, 520, 0.12, 0.12); setTimeout(() => t('sine', 660, 660, 0.12, 0.12), 120); setTimeout(() => t('sine', 880, 880, 0.18, 0.12), 240); break;
      case 'pickup':   t('sine', 600, 950, 0.1, 0.12); break;
      case 'heal':     t('sine', 700, 700, 0.15, 0.1); setTimeout(() => t('sine', 1000, 1000, 0.2, 0.1), 150); break;
      case 'hurt':     t('sine', 200, 90, 0.12, 0.2); break;
      // 2.4.5: abrir uma casa era um baque unico. Agora sao tres camadas --
      // o trinco solta, a dobradica range e a folha de madeira abre -- e a
      // porta ganha a cauda do comodo.
      case 'doorOpen': {
       click(.1);
       r(.055,2380,.14,.05,7);
       const range=tone('sawtooth',168+Math.random()*34,382,.42,.028,space);
       E(range,.5);
       E(r(.3,430,.1,.27,2.4),.42);
       b(.1,'lowpass',620,.07,.09);
       break;
      }
      case 'doorShut': {
       const bater=r(.14,228,.3,.13,1.5);E(bater,.6);
       b(.05,'lowpass',340,.26,.045);
       setTimeout(()=>{if(ctx){click(.08);ressoa(.05,2650,.1,.045,8,space);}},58);
       t('sine',104,52,.14,.075);
       break;
      }
      case 'surf': b(1.6,'lowpass',530,.1,1.46);b(.86,'bandpass',2600,.023,.81);break;
      case 'stepSwim': b(.32,'bandpass',870,.075,.29);b(.22,'highpass',2300,.035,.16);break;
      case 'stepDive': b(.24,'lowpass',390,.045,.21);t('sine',220,110,.12,.045);break;
      case 'stepWater': b(.24,'bandpass',1150,.09,.2);b(.13,'highpass',3100,.02,.12);break;
      // 2.4.5: cada piso ganha o corpo do material, nao so um chiado filtrado.
      case 'stepWood': t('sine',195,110,.105,.036);b(.1,'bandpass',820,.053,.075);r(.09,430,.05,.08,5.5);break;
      case 'stepSteel': b(.057,'highpass',2740,.028,.045);t('sine',364,153,.246,.039);break;
      case 'stepMine': b(.14,'bandpass',923,.049,.12);t('triangle',144,65,.24,.036);b(.35,'bandpass',745,.011,.32);break;
      case 'stepRoad': b(.065,'highpass',1480,.026,.055);t('triangle',120,67,.07,.033);r(.045,1950,.03,.04,3.2);break;
      case 'stepBrush': b(.32,'highpass',2300,.037,.29);b(.18,'bandpass',1100,.041,.15);b(.09,'lowpass',540,.045,.09);r(.14,760,.028,.12,2.1);break;
      case 'stepGrass': b(.16,'highpass',3100,.017,.14);b(.09,'lowpass',500,.042,.08);r(.1,1320,.019,.09,2.6);break;
      case 'steps': b(.055,'lowpass',500,.045,.045);r(.05,880,.022,.045,3);break;
      case 'jump':     b(0.08, 'highpass', 900, 0.04, 0.06); break;
      case 'glider':   b(0.5, 'highpass', 600, 0.15, 0.4); break;
      case 'win':      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => t('sine', f, f, 0.3, 0.15), i * 160)); break;
      case 'lose':     t('sawtooth', 220, 80, 0.7, 0.15); break;
    }
  }

  const songs=['PUBG — Main Theme','My Heart Full of Flames'];
  const player=new Audio();
  player.id='fzLobbyAudio';
  player.hidden=true;
  document.body.append(player);
  let mode=localStorage.getItem('fz.lobbyMusic')||'auto';
  if(!['auto','0','1'].includes(mode))mode='auto';
  let current=mode==='1'?1:0, active=false, watcher;
  function paintMusic(){
    const label=document.getElementById('fzTrack');
    if(label)label.textContent=(player.error?'Erro ao carregar':player.paused?'Selecionada':'Tocando')+' • '+songs[current];
  }
  function updateMusic(){
    player.volume=Math.min(1,volume*channel('music')*.85);
    const menu=document.getElementById('menu');
    if(menu?.classList.contains('hidden')||menu?.classList.contains('preparing'))stopLobbyMusic();
  }
  function startLobbyMusic(){
    if(!active){
      active=true;
      if(typeof FZ2Audio!=='undefined')FZ2Audio.stop();
      watcher=setInterval(updateMusic,200);
    }
    updateMusic();
    if(!active)return;
    const path='assets/music/'+(current+1)+'.mp3';
    if(player.getAttribute('src')!==path)player.src=path;
    if(player.paused)player.play().catch(paintMusic);
    paintMusic();
  }
  function stopLobbyMusic(){
    active=false;clearInterval(watcher);player.pause();
  }
  player.onplaying=player.onerror=paintMusic;
  player.onended=()=>{
    if(!active)return;
    if(mode==='auto')current=1-current;
    player.currentTime=0;
    startLobbyMusic();
  };
  function musicPanel(root){
    const box=document.createElement('div');
    box.style.cssText='grid-column:1/-1;display:flex;flex-direction:column;gap:10px;padding:12px;color:white;width:100%;box-sizing:border-box';
    box.innerHTML='<strong id="fzTrack" aria-live="polite"></strong>';
    const choices=[['auto','Em sequência • 1 → 2 → 1'],['0','1 • '+songs[0]],['1','2 • '+songs[1]]];
    for(const [id,name] of choices){
      const b=document.createElement('button');
      b.type='button';b.textContent=name;
      b.style.cssText='width:100%;height:auto;min-height:46px;padding:12px;white-space:normal;font-size:15px;display:block';
      b.setAttribute('aria-pressed',String(mode===id));
      b.onclick=()=>{
        mode=id;localStorage.setItem('fz.lobbyMusic',id);
        current=id==='1'?1:0;
        player.currentTime=0;
        startLobbyMusic();
        for(const other of box.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===b));
      };
      box.append(b);
    }
    box.insertAdjacentHTML('beforeend','<small>Escolha uma faixa para repetir ou ouça as duas em sequência.</small>');
    root.append(box);paintMusic();
  }
  // chamado a cada frame pelo jogo
  function setAmbience(f) {
    flags = f;
    if (!ctx) return;
    const t = ctx.currentTime;
    busGain.gain.setTargetAtTime(.12*Math.max(0,Math.min(1,Number(f.bus)||0))*channel('vehicles'), t, 0.4);
    const moving=Number.isFinite(f.vehicle),speed=moving?Math.abs(f.vehicle):0;
    const hz=f.hz||42,ratio=Math.min(1.24,speed/(f.maxSpeed||32));
    const gear=Math.min(4,Math.floor(ratio*4.63));
    const rpm=f.continuous?ratio*1.74:ratio*2.9/(1+gear*.265);
    const pitch=hz*(1+rpm+(f.boost?.46:0));
    motorGain.gain.setTargetAtTime(moving?(.047+ratio*.054)*(f.vehicleGain??1)*channel('vehicles'):0,t,.12);
    motorOsc.frequency.setTargetAtTime(pitch,t,.082);
    exhaust.frequency.setTargetAtTime(pitch*(hz>64?1.99:hz<40?.504:1.506),t,.083);
    engineMix.gain.setTargetAtTime(.15+hz*.002+ratio*.16,t,.09);
    engineTone.frequency.setTargetAtTime(144+hz*2.83+ratio*326+(f.boost?236:0),t,.1);
    if(motorPan)motorPan.pan.setTargetAtTime(f.motorPan||0,t,.083);
  }

  function setVolume(v) {
    volume = v;
    if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  }

  // Browser autoplay may suspend audio when joining via an asynchronous invite.
  // Retry on real input for both lobby and in-match, on host and guest.
  for(const event of ["pointerdown","keydown","touchend"]) window.addEventListener(event,e=>{if(e.isTrusted && (!ctx || ctx.state!=="running"))void unlock();},{capture:true,passive:true});
  return {
    get ctx(){return ctx}, get master(){return master}, init, unlock, get state(){return ctx?.state || "uninitialized";}, play, reloadSound, shot, spatial, directional, fleet, setAmbience, setVolume,
    startLobbyMusic, stopLobbyMusic, musicPanel,
    get volume() { return volume; },
  };
})();
