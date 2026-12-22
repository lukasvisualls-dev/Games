// audio.js — sons gerados proceduralmente com WebAudio (sem arquivos externos):
// ambiente (vento/pássaros), tiros, picareta, construção, baú, cura, tempestade, ônibus

const AudioSys = (() => {
  const channel=k=>typeof FortzoneSettings==='undefined'?1:FortzoneSettings.get(k)/100;
  let ctx = null;
  let master, windGain, stormGain, busGain, musicGain, motorGain, motorOsc, exhaust, engineMix, engineTone, motorPan;
  let musicTimer = null;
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

    // vento: ruído em loop com filtro grave + oscilação lenta
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer(3);
    wind.loop = true;
    const windLp = ctx.createBiquadFilter();
    windLp.type = 'lowpass';
    windLp.frequency.value = 380;
    windGain = ctx.createGain();
    windGain.gain.value = 0.1;
    wind.connect(windLp).connect(windGain).connect(master);
    wind.start();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.04;
    lfo.connect(lfoG).connect(windGain.gain);
    lfo.start();

    // tempestade: rumble grave (mudo até precisar)
    const storm = ctx.createBufferSource();
    storm.buffer = noiseBuffer(3);
    storm.loop = true;
    const stormLp = ctx.createBiquadFilter();
    stormLp.type = 'lowpass';
    stormLp.frequency.value = 120;
    stormGain = ctx.createGain();
    stormGain.gain.value = 0;
    storm.connect(stormLp).connect(stormGain).connect(master);
    storm.start();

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

    // canal da música de lobby (passa pelo volume geral)
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.9;
    musicGain.connect(master);

    // pássaros de vez em quando (só em terra e fora da tempestade)
    setInterval(() => {
      if (flags.calm && Math.random() < 0.6) chirp();
    }, 3800);
  }

  function env(gainNode, peak, attack, decay) {
    const t = ctx.currentTime;
    gainNode.gain.cancelScheduledValues(t);
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.linearRampToValueAtTime(peak, t + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  const ranges={pistola:350,revolver:350,smg:450,fuzil:700,lmg:700,escopeta:450,sniper:1000,grenadeBlast:1200,grenadeBang:350,grenadeSmoke:100,vehicle:180,steps:35,jump:35,glider:60,airplane:1500,build:60,break:80,chest:35};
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
   return {gain,pan,lowpass};
  }
  function route(node,space){
   if(!space){node.connect(master);return;}
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=space.lowpass;
   node.connect(filter);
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
  function chirp() {
    const base = 1800 + Math.random() * 900;
    tone('sine', base, base * 1.4, 0.12, 0.05*channel('ambient'));
    setTimeout(() => tone('sine', base * 1.2, base * 0.9, 0.1, 0.04*channel('ambient')), 160);
  }

  // tiro com "personalidade" por tipo de arma
  function reloadSound(id,beat){
    if(!ctx)return;
    const t=ARMORY.get(id);if(!t||!t.cap)return;
    const space={gain:channel('shots'),pan:0,lowpass:16000},k=1+(t.voice%11)*.041;
    const f=beat===1.3?670:beat===.96?410:beat===.38?915:1350;
    burst(.092,'bandpass',f*k,.145,.07,space);
    tone(t.baseId==='bow'?'sine':'triangle',f*k,f*.37,.087,.069,space);
  }
  function shot(id,origin=null,muted=false) {
    const tDef=typeof ARMORY==='undefined'?null:ARMORY.get(id),typeId=tDef?.baseId||id;
    if (!ctx) return;const space=spatial(typeId,origin);if(space)space.gain*=channel('shots')*(muted?.36:1);if(!space||space.gain<.0005)return;const b=(...args)=>burst(...args,space),t=(...args)=>tone(...args,space);
    const v=tDef?.voice||0,k=.85+((v*19)%43)*.008;
    if(typeId==='melee'){b(.16,'highpass',880*k,.13,.13);t('sine',360*k,75,.11,.05);return;}
    if(typeId==='bow'){b(.13,'bandpass',810,.15,.12);t('triangle',560,80,.25,.12);return;}
    if(id==='flare'){b(.29,'lowpass',680,.23,.2);t('sine',420,1070,.54,.12);return;}
    if(origin===null&&!['drum','pair','short','wood','lever'].includes(tDef?.profile))
      setTimeout(()=>{t('triangle',3200*k,1930*k,.12,.037);b(.049,'highpass',3090,.048,.04);},330+v*5);
    b(.043,'highpass',3400*k,.13,.035);
    if(muted){b(.11,'lowpass',437*k,.35,.09);t('triangle',395*k,85,.127,.26);return;}
    t('triangle',360*k,59*k,.11+(v%5)*.016,.11);
    b(.083,'bandpass',1970*k,.124,.067);
    if (typeId === 'sniper') {
      b(0.35, 'lowpass', 900, 0.5, 0.3);
      t('square', 110, 40, 0.25, 0.25);
    } else if (typeId === 'escopeta') {
      b(0.3, 'lowpass', 600, 0.5, 0.25);
      t('square', 90, 45, 0.2, 0.22);
    } else if (typeId === 'revolver') {
      b(0.18, 'bandpass', 1000, 0.38, 0.14);
      t('square', 130, 55, 0.12, 0.18);
    } else if (typeId === 'lmg') {
      b(0.09, 'bandpass', 1300, 0.26, 0.08);
      t('square', 160, 75, 0.07, 0.13);
    } else if (typeId === 'smg') {
      b(0.08, 'bandpass', 1800, 0.22, 0.07);
      t('square', 200, 90, 0.06, 0.1);
    } else if (typeId === 'pistola') {
      b(0.12, 'bandpass', 1400, 0.28, 0.1);
      t('square', 170, 70, 0.08, 0.12);
    } else {
      b(0.15, 'bandpass', 1100, 0.32, 0.12);
      t('square', 150, 60, 0.1, 0.15);
    }
  }

  function play(name,origin=null) {
    if (!ctx) return;const space=spatial(name,origin);if(space)space.gain*=channel(name==='surf'?'ambient':name.startsWith('step')||name==='jump'?'steps':name.startsWith('grenade')||name.startsWith('hit')?'shots':name==='glider'?'ambient':'ui');if(!space||space.gain<.0005)return;const b=(...args)=>burst(...args,space),t=(...args)=>tone(...args,space);
    switch (name) {
      case 'grenadeBlast': b(.55,'lowpass',400,.45,.35);t('sine',90,35,.45,.25);break;
      case 'grenadeBang': b(.16,'highpass',1800,.22,.12);break;
      case 'grenadeSmoke': b(.25,'highpass',700,.07,.2);break;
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
      case 'doorOpen': t('triangle',173,265,.27,.045);b(.093,'bandpass',1250,.09,.085);break;
      case 'doorShut': b(.18,'lowpass',510,.17,.16);t('sine',116,59,.13,.08);break;
      case 'surf': b(1.6,'lowpass',530,.1,1.46);b(.86,'bandpass',2600,.023,.81);break;
      case 'stepSwim': b(.32,'bandpass',870,.075,.29);b(.22,'highpass',2300,.035,.16);break;
      case 'stepDive': b(.24,'lowpass',390,.045,.21);t('sine',220,110,.12,.045);break;
      case 'stepWater': b(.24,'bandpass',1150,.09,.2);b(.13,'highpass',3100,.02,.12);break;
      case 'stepWood': t('sine',195,110,.105,.036);b(.1,'bandpass',820,.053,.075);break;
      case 'stepSteel': b(.057,'highpass',2740,.028,.045);t('sine',364,153,.246,.039);break;
      case 'stepMine': b(.14,'bandpass',923,.049,.12);t('triangle',144,65,.24,.036);b(.35,'bandpass',745,.011,.32);break;
      case 'stepRoad': b(.065,'highpass',1480,.026,.055);t('triangle',120,67,.07,.033);break;
      case 'stepBrush': b(.32,'highpass',2300,.037,.29);b(.18,'bandpass',1100,.041,.15);b(.09,'lowpass',540,.045,.09);break;
      case 'stepGrass': b(.16,'highpass',3100,.017,.14);b(.09,'lowpass',500,.042,.08);break;
      case 'steps': b(.055,'lowpass',500,.045,.045);break;
      case 'jump':     b(0.08, 'highpass', 900, 0.04, 0.06); break;
      case 'glider':   b(0.5, 'highpass', 600, 0.15, 0.4); break;
      case 'win':      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => t('sine', f, f, 0.3, 0.15), i * 160)); break;
      case 'lose':     t('sawtooth', 220, 80, 0.7, 0.15); break;
    }
  }

  // ---------- música de lobby (estilo chill, gerada em tempo real) ----------
  function padNote(freq, dur, type = 'sawtooth', peak = 0.028) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const o2 = ctx.createOscillator(); // levemente desafinado = som "largo"
    o2.type = type;
    o2.frequency.value = freq * 1.006;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.4);
    g.gain.setValueAtTime(peak, t + dur - 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(lp);
    o2.connect(lp);
    lp.connect(g).connect(musicGain);
    o.start();
    o2.start();
    o.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  }

  function pluck(freq) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = ctx.createGain();
    o.connect(g).connect(musicGain);
    env(g, 0.05, 0.005, 0.35);
    o.start();
    o.stop(ctx.currentTime + 0.5);
  }

  function startLobbyMusic() {
    if (!ctx || musicTimer) return;
    // progressão Am → F → C/G → G
    const chords = [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
    ];
    let bar = 0;
    const playBar = () => {
      const chord = chords[bar % chords.length];
      for (const f of chord) padNote(f, 2.3);
      padNote(chord[0] / 2, 2.3, 'triangle', 0.05); // baixo
      const pattern = [0, 1, 2, 1];
      pattern.forEach((n, i) => {
        setTimeout(() => { if (musicTimer) pluck(chord[n] * 2); }, i * 560 + 90);
      });
      bar++;
    };
    playBar();
    musicTimer = setInterval(playBar, 2400);
  }

  function stopLobbyMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  // chamado a cada frame pelo jogo
  function setAmbience(f) {
    flags = f;
    if (!ctx) return;
    const t = ctx.currentTime;
    windGain.gain.setTargetAtTime(f.wind*channel('ambient'), t, 0.4);
    stormGain.gain.setTargetAtTime(f.storm ? 0.3*channel('ambient') : 0, t, 0.5);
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
    init, unlock, get state(){return ctx?.state || "uninitialized";}, play, reloadSound, shot, spatial, fleet, setAmbience, setVolume,
    startLobbyMusic, stopLobbyMusic,
    get volume() { return volume; },
  };
})();

