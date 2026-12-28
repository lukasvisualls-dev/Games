/* FORTZONE 2.0 · áudio sintetizado em tempo real: disparos em camadas com
 * reverberação, ambiente por mapa e trilha original que reage à partida. */
const FZ2Audio=(()=>{
 let ctx=null,out,music,fxBus,wetOut,wetIn,amb={},noiseA,ready=false;const ch=k=>FortzoneSettings.get(k)/100;
 function setup(){
  if(ready||!AudioSys.ctx)return ready;ctx=AudioSys.ctx;out=ctx.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.attack.value=.003;out.release.value=.16;out.connect(AudioSys.master);
  fxBus=ctx.createGain();fxBus.connect(out);music=ctx.createGain();music.gain.value=0;music.connect(AudioSys.master);
  const n=ctx.sampleRate*2;noiseA=ctx.createBuffer(1,n,ctx.sampleRate);const d=noiseA.getChannelData(0);let p=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;p=.02*w+.98*p;d[i]=w*.75+p*3;}
  // Resposta ao impulso de campo aberto: poucas reflexões e cauda longa.
  const len=ctx.sampleRate*2.6,ir=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const b=ir.getChannelData(c);let l=0;for(let i=0;i<len;i++){const t=i/ctx.sampleRate,w=Math.random()*2-1,k=.12+.72*Math.min(1,t*1.4);l+=(w-l)*(1-k);b[i]=l*Math.exp(-t*2.6)*(t<.03?t/.03:1);}for(let q=0;q<7;q++){const i=Math.floor((.045+q*.071+Math.random()*.03)*ctx.sampleRate);for(let j=0;j<900;j++)b[i+j]+=(Math.random()*2-1)*.55*Math.exp(-j/210)/(1+q*.5);}}
  const conv=ctx.createConvolver();conv.buffer=ir;wetIn=ctx.createGain();wetOut=ctx.createGain();wetOut.gain.value=.55;wetIn.connect(conv).connect(wetOut).connect(out);
  const loop=(f,type,q)=>{const s=ctx.createBufferSource();s.buffer=noiseA;s.loop=true;s.playbackRate.value=.6+Math.random()*.5;const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q||.7;const g=ctx.createGain();g.gain.value=0;s.connect(b).connect(g).connect(fxBus);s.start();return {g,b};};
  amb={fall:loop(900,'lowpass'),city:loop(140,'lowpass')};return ready=true;
 }
 const now=()=>ctx.currentTime;
 function noise(t,dur,type,f0,f1,peak,dest,q=.8,rate=1){const s=ctx.createBufferSource();s.buffer=noiseA;s.playbackRate.value=rate;const b=ctx.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.0018);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b).connect(g).connect(dest);s.start(t,Math.random()*1.2);s.stop(t+dur+.03);}
 function osc(t,dur,type,f0,f1,peak,dest,att=.002){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest);o.start(t);o.stop(t+dur+.03);}
 // Destino com distância, direção, oclusão e envio de eco.
 function place(origin,type,gain,wet=.3){
  const sp=AudioSys.spatial(type,origin);if(!sp)return null;const g=ctx.createGain();g.gain.value=gain*sp.gain;const d=sp.distance||0;
  const w=game?.fz2Weather||{},f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=origin?Math.min(sp.lowpass,15000/(1+d*.021))*(1-.35*(w.fog||0)):19000;const p=ctx.createStereoPanner?ctx.createStereoPanner():null;g.connect(f);
  const direct=origin&&AudioSys.directional(f,fxBus,sp,type==='steps',type==='steps'?.85:Math.min(1.6,d/343)+(type==='grenadeBlast'?1.95:1.15));
  if(direct)wet*=type==='steps'?.20:.28;
  else if(p){p.pan.value=sp.pan*.85;f.connect(p).connect(fxBus);}else f.connect(fxBus);
  const s=ctx.createGain();s.gain.value=wet*(indoor?.35:1)*(1+Math.min(2.2,d/90));g.connect(s).connect(wetIn);setTimeout(()=>{g.disconnect();s.disconnect();},3600);return {in:g,delay:Math.min(1.6,d/343),d};
 }
 let indoor=false,indoorAt=0;
 function roofed(){const t=performance.now();if(t-indoorAt<400)return;indoorAt=t;const p=game?.player?.pos;if(!p)return;indoor=nearbyColliders(game.worldColliders,p.x,p.z,.1).some(c=>!c.tree&&Number.isFinite(c.bottom)&&c.bottom>p.y+1.6&&c.bottom<p.y+7&&circleRectOverlapXZ(p.x,p.z,.1,c));}
 // corpo Hz, brilho, duração, grave, força
 const TONE={fuzil:[920,1,.15,118,1],sniper:[620,1.1,.34,84,1.5],smg:[1350,.85,.095,158,.72],escopeta:[430,.95,.30,72,1.45],lmg:[760,1.05,.17,104,1.12],pistola:[1500,.8,.105,176,.70],revolver:[900,1,.20,116,1.1]};
 function shot(id,origin=null,muted=false){
  const def=ARMORY.get(id),base=def?.baseId||id;if(!setup())return;if(base==='melee'||id==='flare')return old.shot(id,origin,muted);
  const [body,air,dur,sub,power]=TONE[base]||TONE.fuzil,v=def?.voice||0,k=.84+((v*37)%61)*.0055,len=dur*(.88+((v*13)%17)*.018);const vol=ch('shots')*(muted?.26:.62)*power,P=place(origin,base,vol,muted?.10:.42);if(!P)return;const t=now()+P.delay;
  const sound=muted?'muted':TONE[base]?base:'fuzil';
  sample(sound,P.in,t,.93+k*.07,.72);if(!muted)sample("shot24",P.in,t,k*(base==="sniper"?.79:base==="smg"?1.16:1),.83);
  if(!origin){
   if(def?.profile==='bolt'||def?.profile==='pump')sample('latch',P.in,t+.39,.91,.26);
   else if(!['drum','pair','short','wood','lever'].includes(def?.profile))sample('case',P.in,t+.30+Math.random()*.1,1,.066);
  }
 }
 // Fetch once, decode in the game's own context. Never replay a late sound.
 const bank=new Map(),decoded=new Map();
 const floors=['Grass','Brush','Dirt','Road','Steel','Wood','Mine','Snow','Sand'];
 for(const id of [...Object.keys(TONE),'shot24','blast24','muted','gear','case','latch','impact',...floors.flatMap(f=>[0,1,2].map(i=>f+i))]){
  bank.set(id,fetch('assets/foley/'+id+'.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
 }
 function prime(){
  if(!AudioSys.ctx)return;
  for(const [id,raw] of bank)raw.then(data=>data&&AudioSys.ctx.decodeAudioData(data)).then(buf=>{if(buf)decoded.set(id,buf)}).catch(()=>{});
  bank.clear();
 }
 function sample(id,dest,t,rate,gain){
  prime();const buf=decoded.get(id);
  if(!buf){noise(t,.105,'bandpass',870,230,gain*.55,dest);return;}
  const src=ctx.createBufferSource(),amp=ctx.createGain();
  src.buffer=buf;src.playbackRate.value=rate*(.965+Math.random()*.07);
  amp.gain.value=gain;src.connect(amp).connect(dest);src.start(t);
 }
 let foot=0,pe=0;
 function extra(name,o=null){
  if(!setup())return false;const T=(type,g,w)=>place(o,type,g,w),t=now();let P;
  if(name==='surf'){shore={...o,t:now(),scene:game.scene};return !waterFailed}
  const surface=name.startsWith('step')?name.slice(4):'';
  if(name==='steps'||floors.includes(surface)){
   P=T('steps',(o?.41:.23)*ch('steps'),.085);
   // 2.4.5: havia tres amostras por piso, mas todas tocavam na mesma altura e
   // no mesmo volume. Agora os pes alternam e cada pisada muda de tom e de
   // forca, que e o que tira o tique-tique de andar.
   if(P){foot=(foot+1+Math.floor(Math.random()*2))%3;pe=1-pe;
    sample((surface==='s'?'Dirt':surface)+foot,P.in,t,(pe?1.06:.945)*(.97+Math.random()*.06),.6+Math.random()*.32);}
   return true;
  }
  if(['pickup','heal','chest','empty','gear','latch','hurt','down','wave'].includes(name)||name.startsWith('hit')){
   const impact=name.startsWith('hit')||name==='hurt',mech=name==='latch'||name==='empty'||name==='gear';
   P=T(impact?'hit':mech?'steps':'pickup',.23*ch(impact?'impacts':mech?'shots':'ui'),.08);
   if(P)sample(impact?'impact':name==='latch'||name==='chest'||name.startsWith('door')?'latch':'gear',P.in,t,impact?.81:1,1);
   return true;
  }
  switch(name){
   // 2.4.5: abrir e fechar porta tocavam a MESMA amostra de trinco, sem corpo
   // nenhum -- e entrar em casa e dos sons que mais se repetem aqui. Agora sao
   // tres partes distintas: trinco, dobradica e a folha de madeira, com a
   // reverberacao do comodo.
   case 'doorOpen':{
    P=T('pickup',.3*ch('ui'),.34);if(!P)return true;
    sample('latch',P.in,t,1.2,.46);
    noise(t+.03,.44,'bandpass',255,530,.20,P.in,5.5);
    osc(t+.04,.36,'sawtooth',168+Math.random()*30,402,.048,P.in,.02);
    noise(t+.11,.30,'lowpass',560,300,.22,P.in,.8);
    return true;
   }
   case 'doorShut':{
    P=T('pickup',.34*ch('ui'),.3);if(!P)return true;
    noise(t,.17,'lowpass',440,145,.95,P.in,.9);
    osc(t,.15,'sine',134,56,.68,P.in);
    sample('latch',P.in,t+.055,.86,.7);
    noise(t+.065,.1,'bandpass',2320,1600,.19,P.in,6);
    return true;
   }
   case 'natureBird':{
    P=T('ambientNature',.20*ch('ambient'),.08);if(P)for(let i=0;i<3;i++)osc(t+i*.16,.09,'sine',1900+i*210,3300-i*260,.28,P.in,.012);return true;
   }
   case 'natureInsect':{
    P=T('ambientNature',.15*ch('ambient'),.04);if(P)for(let i=0;i<5;i++)noise(t+i*.16,.045,'bandpass',5100,4500,.30,P.in,12);return true;
   }
   case 'glass':P=T('break',.5*ch('impacts'),.25);if(P){noise(t,.28,'highpass',5200,2800,.9,P.in);for(let i=0;i<9;i++)osc(t+.02+Math.random()*.34,.09+Math.random()*.12,'sine',2600+Math.random()*4200,2300,.13,P.in);}return true;
   case 'blast':P=T('grenadeBlast',1.25*ch('impacts'),.7);if(P){const q=t+P.delay;sample("blast24",P.in,q,1,.88);noise(q,.05,'highpass',2600,900,1,P.in);noise(q,.95,'lowpass',2400,70,2.1,P.in,.4);osc(q,.8,'sine',96,24,1.9,P.in);noise(q+.12,1.7,'lowpass',620,90,.65,P.in);for(let i=0;i<8;i++)noise(q+.4+Math.random()*1.1,.06,'bandpass',700+Math.random()*1600,500,.12,P.in,2);}return true;
   case 'blastFar':P=T('grenadeBlast',1.1*ch('impacts'),1);if(P){const q=t+P.delay;noise(q,1.6,'lowpass',420,50,1.7,P.in,.3);osc(q,1.1,'sine',62,24,1.2,P.in);}return true;
   case 'splash':P=T('steps',.55*ch('impacts'),.1);if(P){noise(t,.26,'bandpass',1500,500,.8,P.in);noise(t+.05,.3,'highpass',3200,2400,.3,P.in);}return true;
   case 'slide':P=T('steps',.55*ch('steps'),.1);if(P)noise(t,.52,'bandpass',1250,420,.9,P.in,.6);return true;
   case 'land':P=T('steps',.75*ch('steps'),.1);if(P){noise(t,.13,'lowpass',620,120,1.2,P.in);osc(t,.12,'sine',120,46,.9,P.in);}return true;
   case 'thump':P=T('vehicle',.9*ch('impacts'),.15);if(P){noise(t,.16,'lowpass',520,90,1.4,P.in);osc(t,.17,'sine',130,40,1.2,P.in);}return true;
   case 'win':stinger(true);return true;case 'lose':stinger(false);return true;
  }return false;
 }
 let water=null,loadingWater=false,shore=null,waterFailed=false;
 const waterModule=import('./water/sound.js').catch(e=>{console.warn('WateryJS',e);return null});
 async function coast(w,p){
   const session=game;
   const submerged=camera.position.y<-.87;
   const near=shore&&shore.scene===session.scene&&now()-shore.t<1.65;
   if(!near&&!submerged){if(water)water.set({gain:0});return}
   if(loadingWater||waterFailed)return;
   if(!water){
     loadingWater=true;
     try{
       const lib=await waterModule;
       const instance=await lib.createWaterSound(ctx,{gain:0,destination:out});
       if(session!==game||session!==owner){instance.dispose();return}
       water=instance;
     }catch(e){waterFailed=true;console.warn('WateryJS',e);return}
     finally{loadingWater=false}
   }
   const sp=near?AudioSys.spatial('surf',shore):null;
   water.set({wind:.2+.6*BorealFX.gust.value,current:.25,rain:0,
     submerged:+submerged,pan:submerged?0:sp?.pan||0,
     gain:ch('ambient')*(submerged?.73:.65*(sp?.gain||0)*(indoor?.3:1))});
 }
 let bus=null,owner=null,failed=false;
 const weatherModule=import('./weather/sound.js').catch(e=>{console.warn('AllWeatherJS',e);return null});
 function resetClimate(){water?.dispose();water=null;shore=null;waterFailed=false;bus?.dispose();bus=null;owner=null;failed=false;indoorAt=-Infinity}
 async function climate(w,p){
   if(owner!==game){resetClimate();owner=game}
   const session=owner;
   if(failed)return;
   if(!bus){
     const lib=await weatherModule;
     if(!session||session!==game||owner!==session||ctx.state!=='running')return;
     if(!lib){failed=true;return}
     bus??=lib.createWeatherSound(ctx,{destination:out,volume:0});
   }
   const air=p.phase==='freefall'||p.phase==='glider',dir=FZ2Render.windDir.value,m=camera.matrixWorld.elements;
   const rain=w.rain||0,snow=w.snow||0,storm=Math.max(rain**2,w.sand||0,snow*.65),gust=BorealFX.gust.value;
   const settings={rain,snow,storm,gust,shelter:indoor?1:0,season:snow>0?'winter':'summer',
    wind:air?.92:.17+.25*gust+.37*storm+.12*clamp(p.pos.y/180,0,1),
    windPan:dir.x*m[0]+dir.y*m[2],drips:null,gutter:null};
   const current=bus;
   try{
    if(!current.playing)await current.play(settings);else current.update(settings);
    if(bus===current&&current.volume!==ch('ambient'))current.setVolume(ch('ambient'));
   }catch(e){if(current===bus){failed=true;current.dispose();bus=null;console.warn('AllWeatherJS',e)}}
 }
 function thunder(delay=1){
   if(owner!==game||!bus?.playing)return;
   const m=camera.matrixWorld.elements,angle=game.events.time*.47;
   return bus.thunder({distance:343*delay,pan:m[0]*Math.cos(angle)+m[2]*Math.sin(angle),strength:indoor?.48:.88});
 }
 // ---------- trilha original ----------
 // Ré menor: motivo de quatro notas comum a todas as cenas.
 const N=m=>440*Math.pow(2,(m-69)/12),CH=[[50,57,62,65],[46,53,58,65],[53,60,65,69],[48,55,60,64]],LEAD=[74,77,76,72,74,69,72,70];
 let timer=null,step=0,nextT=0,scene='',heat=0,want=0,mood='menu';
 function pad(t,notes,dur,peak,cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut*.6,t);f.frequency.linearRampToValueAtTime(cut,t+dur*.5);f.frequency.linearRampToValueAtTime(cut*.6,t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+dur*.3);g.gain.setValueAtTime(peak,t+dur*.72);g.gain.linearRampToValueAtTime(0,t+dur*1.12);f.connect(g);g.connect(music);const s=ctx.createGain();s.gain.value=.6;g.connect(s).connect(wetIn2());for(const m of notes)for(const d of [-.06,.06]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=N(m)*(1+d*.045);o.connect(f);o.start(t);o.stop(t+dur*1.15);}}
 let mw=null;function wetIn2(){if(mw)return mw;mw=ctx.createGain();const c=ctx.createConvolver(),len=ctx.sampleRate*3,b=ctx.createBuffer(2,len,ctx.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let l=0;for(let i=0;i<len;i++){const t=i/ctx.sampleRate;l+=((Math.random()*2-1)-l)*.32;d[i]=l*Math.exp(-t*1.9);}}c.buffer=b;mw.connect(c).connect(music);return mw;}
 const kick=(t,p)=>{osc(t,.26,'sine',128,38,p,music);noise(t,.02,'highpass',2200,1500,p*.18,music);},tom=(t,f,p)=>{osc(t,.34,'sine',f,f*.52,p,music);noise(t,.06,'lowpass',900,300,p*.3,music);},hat=(t,p)=>noise(t,.035,'highpass',7600,6800,p,music,.7),snare=(t,p)=>{noise(t,.15,'bandpass',1900,900,p,music,.6);osc(t,.08,'triangle',220,130,p*.5,music);};
 function pluck(t,m,p){osc(t,.55,'triangle',N(m),N(m)*.998,p,music,.004);const g=ctx.createGain();g.gain.value=.5;g.connect(wetIn2());osc(t,.6,'sine',N(m)*2,N(m)*2,p*.4,g,.004);}
 function tick(){
  if(!ctx)return;const station=mood==='jogo'&&game?.player&&BattleVehicles.current(game.player)?game.radio||0:0,bpm=station===1?84:station===2?118:mood==='menu'?84:92+heat*26,s16=60/bpm/4;if(nextT<now())nextT=now()+.05;
  while(nextT<now()+.22){const i=step%16,bar=Math.floor(step/16),c=CH[bar%4],t=nextT,h=station===2?.95:station===1?.05:heat;
   if(i===0)pad(t,mood==='menu'?c:h>.62?[c[0],c[1],c[2]]:c.slice(0,3),s16*16,mood==='menu'?.032:.020+.010*h,mood==='menu'?1100:520+h*900);
   if(station===1||mood==='menu'){if(bar%8>=2){if(i===0||i===10)kick(t,.34);if(i===8)tom(t,92,.20);if(i%2===1)hat(t,.012);}if(i%8===0)osc(t,.9,'sine',N(c[0]-12),N(c[0]-12),.16,music,.02);}
   else{
    if(i%8===0)osc(t,.7,'sine',N(c[0]-12),N(c[0]-12),.10+.08*h,music,.02);
    if(h>.36){if(i===0||h>.6&&i===6||h>.75&&i===10)kick(t,.26+.16*h);if(i%2===0&&h>.5)hat(t,.014*h);if(i===12&&bar%2)tom(t,110,.17*h);}
   }
   nextT+=s16;step++;}
 }
 function start(m){if(!setup())return;prime();mood=m;if(!timer){step=0;nextT=now()+.1;timer=setInterval(tick,60);}music.gain.setTargetAtTime(m==='menu'?ch('music')*.95:0,now(),.8);}
 function stop(){if(!ctx||!music)return;music.gain.setTargetAtTime(0,now(),.35);}
 function stinger(win){if(!setup())return;const t=now()+.05,g=ctx.createGain();g.gain.value=Math.max(.35,ch('music'))*.9;g.connect(out);g.connect(wetIn);const seq=win?[[0,62],[.18,65],[.36,69],[.62,74],[.62,69],[.62,65]]:[[0,62],[.3,60],[.62,57],[1.0,50]];for(const [d,m] of seq){osc(t+d,win?1.5:1.3,'sawtooth',N(m),N(m),.045,g,.02);osc(t+d,win?1.7:1.5,'triangle',N(m),N(m),.10,g,.02);}if(win){for(const d of [0,.18,.36,.62])osc(t+d,.3,'sine',120,40,.4,g);noise(t+.62,1.6,'highpass',5200,3000,.06,g);}}
 function ambience(){
  if(!game||!setup())return;roofed();const T=now(),w=game.fz2Weather||{},a=ch('ambient'),p=game.player,r=(w.rain||0)*a,ind=indoor?.4:1;
  const put=(k,v,f)=>{amb[k].g.gain.setTargetAtTime(v,T,.5);if(f)amb[k].b.frequency.setTargetAtTime(f,T,.6);};
  climate(w,p);coast(w,p);
  const f=ACTIVE_MAP.world&&activeMapId==='ilhas'?Math.hypot(p.pos.x-58,p.pos.z+16):1e9;put('fall',f<130?.22*a*(1-f/130)**2:0);put('city',['cidade','industrial'].includes(activeMapId)?.05*a:0);
  const e=game.events;
  if(e&&p.alive&&p.phase==='playing'&&!indoor&&T>(e.natureAt||0)){
   e.natureAt=T+3.5+Math.random()*5;
   const angle=Math.random()*Math.PI*2,d=9+Math.random()*18;
   const origin={x:p.pos.x+Math.cos(angle)*d,y:p.pos.y+2.4,z:p.pos.z+Math.sin(angle)*d};
   const name=Math.random()<.55?'natureBird':'natureInsect';
   if(!(w.rain>.35))extra(name,origin);
  }
  // Intensidade: combate próximo, dano, zona final e número de vivos.
  const shots=(game.audioShots||[]).filter(s=>game.events.time-s.time<4&&(s.x-p.pos.x)**2+(s.z-p.pos.z)**2<130*130).length,z=game.zone,storm2=game.customRules?.storm!==false,left=livingEntities().length;
  want=clamp(.10+Math.min(.62,shots*.075)+(p.hp<45?.14:0)+(storm2&&z.phaseIndex>=3?.24:0)+(storm2&&left<=10?.16:0)+(game.fz2Mode?.arena?.18:0),0,1);if(game.fz2Mode?.waves&&!game.fz2Mode.active)want*=.5;heat+=(want-heat)*(want>heat?.10:.018);
  if(!timer)start('jogo');mood='jogo';const live=p.phase!=='bus'&&!game.victory&&!game.matchEnded;music.gain.setTargetAtTime(live?ch('music')*(.32+.62*heat):p.phase==='bus'?ch('music')*.6:0,T,.8);
 }
 const old={shot:AudioSys.shot,start:AudioSys.startLobbyMusic,stop:AudioSys.stopLobbyMusic};
 AudioSys.shot=shot;AudioSys.startLobbyMusic=()=>{if(AudioSys.ctx)start('menu');};AudioSys.stopLobbyMusic=stop;
 setInterval(()=>{if(!game||game.matchEnded||matchPreparing){if(owner)resetClimate()}else if(AudioSys.ctx?.state==='running')ambience();},200);
 return {get waterActive(){return !!water},get weatherActive(){return !!bus?.playing},extra,thunder,shot,start,stop,get heat(){return heat},setHeat:v=>heat=v};
})();