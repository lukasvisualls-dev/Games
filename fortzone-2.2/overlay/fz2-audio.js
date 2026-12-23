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
  amb={rain:loop(5200,'highpass'),rainLow:loop(620,'lowpass'),gale:loop(430,'bandpass',.9),hiss:loop(2600,'bandpass',.6),fall:loop(900,'lowpass'),city:loop(140,'lowpass')};return ready=true;
 }
 const now=()=>ctx.currentTime;
 function noise(t,dur,type,f0,f1,peak,dest,q=.8,rate=1){const s=ctx.createBufferSource();s.buffer=noiseA;s.playbackRate.value=rate;const b=ctx.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.0018);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b).connect(g).connect(dest);s.start(t,Math.random()*1.2);s.stop(t+dur+.03);}
 function osc(t,dur,type,f0,f1,peak,dest,att=.002){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest);o.start(t);o.stop(t+dur+.03);}
 // Destino com distância, direção, oclusão e envio de eco.
 function place(origin,type,gain,wet=.3){
  const sp=AudioSys.spatial(type,origin);if(!sp)return null;const g=ctx.createGain();g.gain.value=gain*sp.gain;let d=0;if(origin&&game?.player)d=game.player.pos.distanceTo(new THREE.Vector3(origin.x,origin.y??0,origin.z));
  const w=game?.fz2Weather||{},f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=origin?Math.min(sp.lowpass,15000/(1+d*.021))*(1-.35*(w.fog||0)):19000;const p=ctx.createStereoPanner?ctx.createStereoPanner():null;g.connect(f);if(p){p.pan.value=sp.pan*.85;f.connect(p).connect(fxBus);}else f.connect(fxBus);
  const s=ctx.createGain();s.gain.value=wet*(indoor?.35:1)*(1+Math.min(2.2,d/90));g.connect(s).connect(wetIn);setTimeout(()=>{g.disconnect();s.disconnect();},3600);return {in:g,delay:Math.min(1.6,d/343),d};
 }
 let indoor=false,indoorAt=0;
 function roofed(){const t=performance.now();if(t-indoorAt<400)return;indoorAt=t;const p=game?.player?.pos;if(!p)return;indoor=nearbyColliders(game.worldColliders,p.x,p.z,.1).some(c=>!c.tree&&Number.isFinite(c.bottom)&&c.bottom>p.y+1.6&&c.bottom<p.y+7&&circleRectOverlapXZ(p.x,p.z,.1,c));}
 // corpo Hz, brilho, duração, grave, força
 const TONE={fuzil:[920,1,.15,118,1],sniper:[620,1.1,.34,84,1.5],smg:[1350,.85,.095,158,.72],escopeta:[430,.95,.30,72,1.45],lmg:[760,1.05,.17,104,1.12],pistola:[1500,.8,.105,176,.70],revolver:[900,1,.20,116,1.1]};
 function shot(id,origin=null,muted=false){
  const def=ARMORY.get(id),base=def?.baseId||id;if(!setup())return;if(['melee','bow'].includes(base)||id==='flare')return old.shot(id,origin,muted);
  const [body,air,dur,sub,power]=TONE[base]||TONE.fuzil,v=def?.voice||0,k=.84+((v*37)%61)*.0055,len=dur*(.88+((v*13)%17)*.018);const vol=ch('shots')*(muted?.26:.62)*power,P=place(origin,base,vol,muted?.10:.42);if(!P)return;const t=now()+P.delay;
  const sound=muted?'muted':TONE[base]?base:'fuzil';
  sample(sound,P.in,t,.93+k*.07,1.18);
  if(!origin){
   if(def?.profile==='bolt'||def?.profile==='pump')sample('latch',P.in,t+.39,.91,.26);
   else if(!['drum','pair','short','wood','lever'].includes(def?.profile))sample('case',P.in,t+.30+Math.random()*.1,1,.066);
  }
 }
 // Fetch once, decode in the game's own context. Never replay a late sound.
 const bank=new Map(),decoded=new Map();
 const floors=['Grass','Brush','Dirt','Road','Steel','Wood','Mine','Snow','Sand'];
 for(const id of [...Object.keys(TONE),'muted','gear','case','latch','impact',...floors.flatMap(f=>[0,1,2].map(i=>f+i))]){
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
 let foot=0;
 function extra(name,o=null){
  if(!setup())return false;const T=(type,g,w)=>place(o,type,g,w),t=now();let P;
  const surface=name.startsWith('step')?name.slice(4):'';
  if(name==='steps'||floors.includes(surface)){
   P=T('steps',.26*ch('steps'),.085);
   if(P)sample((surface==='s'?'Dirt':surface)+(foot=(foot+1+Math.floor(Math.random()*2))%3),P.in,t,1,.78);
   return true;
  }
  if(['pickup','heal','chest','empty','gear','latch','hurt','down','wave','doorOpen','doorShut'].includes(name)||name.startsWith('hit')){
   const impact=name.startsWith('hit')||name==='hurt',mech=name==='latch'||name==='empty'||name==='gear';
   P=T(impact?'hit':mech?'steps':'pickup',.23*ch(impact?'impacts':mech?'shots':'ui'),.08);
   if(P)sample(impact?'impact':name==='latch'||name==='chest'||name.startsWith('door')?'latch':'gear',P.in,t,impact?.81:1,1);
   return true;
  }
  switch(name){
   case 'glass':P=T('break',.5*ch('impacts'),.25);if(P){noise(t,.28,'highpass',5200,2800,.9,P.in);for(let i=0;i<9;i++)osc(t+.02+Math.random()*.34,.09+Math.random()*.12,'sine',2600+Math.random()*4200,2300,.13,P.in);}return true;
   case 'blast':P=T('grenadeBlast',1.25*ch('impacts'),.7);if(P){const q=t+P.delay;noise(q,.05,'highpass',2600,900,1,P.in);noise(q,.95,'lowpass',2400,70,2.1,P.in,.4);osc(q,.8,'sine',96,24,1.9,P.in);noise(q+.12,1.7,'lowpass',620,90,.65,P.in);for(let i=0;i<8;i++)noise(q+.4+Math.random()*1.1,.06,'bandpass',700+Math.random()*1600,500,.12,P.in,2);}return true;
   case 'blastFar':P=T('grenadeBlast',1.1*ch('impacts'),1);if(P){const q=t+P.delay;noise(q,1.6,'lowpass',420,50,1.7,P.in,.3);osc(q,1.1,'sine',62,24,1.2,P.in);}return true;
   case 'splash':P=T('steps',.55*ch('impacts'),.1);if(P){noise(t,.26,'bandpass',1500,500,.8,P.in);noise(t+.05,.3,'highpass',3200,2400,.3,P.in);}return true;
   case 'slide':P=T('steps',.55*ch('steps'),.1);if(P)noise(t,.52,'bandpass',1250,420,.9,P.in,.6);return true;
   case 'land':P=T('steps',.75*ch('steps'),.1);if(P){noise(t,.13,'lowpass',620,120,1.2,P.in);osc(t,.12,'sine',120,46,.9,P.in);}return true;
   case 'thump':P=T('vehicle',.9*ch('impacts'),.15);if(P){noise(t,.16,'lowpass',520,90,1.4,P.in);osc(t,.17,'sine',130,40,1.2,P.in);}return true;
   case 'win':stinger(true);return true;case 'lose':stinger(false);return true;
  }return false;
 }
 function thunder(delay=1){if(!setup())return;const t=now()+delay,g=ctx.createGain();g.gain.value=ch('ambient')*(indoor?.35:.8);g.connect(fxBus);g.connect(wetIn);noise(t,.09,'highpass',1800,700,.5,g);noise(t,3.4,'lowpass',520,45,1.5,g,.3,.7);for(let i=0;i<5;i++)noise(t+.3+i*.38+Math.random()*.2,1.1,'lowpass',240,50,.7*(1-i*.15),g,.3,.6);setTimeout(()=>g.disconnect(),9000);}
 // ---------- trilha original ----------
 // Ré menor: motivo de quatro notas comum a todas as cenas.
 const N=m=>440*Math.pow(2,(m-69)/12),CH=[[50,57,62,65],[46,53,58,65],[53,60,65,69],[48,55,60,64]],LEAD=[74,77,76,72,74,69,72,70];
 let timer=null,step=0,nextT=0,scene='',heat=0,want=0,mood='menu';
 function pad(t,notes,dur,peak,cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut*.6,t);f.frequency.linearRampToValueAtTime(cut,t+dur*.5);f.frequency.linearRampToValueAtTime(cut*.6,t+dur);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+dur*.3);g.gain.setValueAtTime(peak,t+dur*.72);g.gain.linearRampToValueAtTime(0,t+dur*1.12);f.connect(g);g.connect(music);const s=ctx.createGain();s.gain.value=.6;g.connect(s).connect(wetIn2());for(const m of notes)for(const d of [-.06,.06]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=N(m)*(1+d*.045);o.connect(f);o.start(t);o.stop(t+dur*1.15);}}
 let mw=null;function wetIn2(){if(mw)return mw;mw=ctx.createGain();const c=ctx.createConvolver(),len=ctx.sampleRate*3,b=ctx.createBuffer(2,len,ctx.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let l=0;for(let i=0;i<len;i++){const t=i/ctx.sampleRate;l+=((Math.random()*2-1)-l)*.32;d[i]=l*Math.exp(-t*1.9);}}c.buffer=b;mw.connect(c).connect(music);return mw;}
 const kick=(t,p)=>{osc(t,.26,'sine',128,38,p,music);noise(t,.02,'highpass',2200,1500,p*.18,music);},tom=(t,f,p)=>{osc(t,.34,'sine',f,f*.52,p,music);noise(t,.06,'lowpass',900,300,p*.3,music);},hat=(t,p)=>noise(t,.035,'highpass',7600,6800,p,music,.7),snare=(t,p)=>{noise(t,.15,'bandpass',1900,900,p,music,.6);osc(t,.08,'triangle',220,130,p*.5,music);};
 function pluck(t,m,p){osc(t,.55,'triangle',N(m),N(m)*.998,p,music,.004);const g=ctx.createGain();g.gain.value=.5;g.connect(wetIn2());osc(t,.6,'sine',N(m)*2,N(m)*2,p*.4,g,.004);}
 function tick(){
  if(!ctx)return;const bpm=mood==='menu'?84:92+heat*26,s16=60/bpm/4;if(nextT<now())nextT=now()+.05;
  while(nextT<now()+.22){const i=step%16,bar=Math.floor(step/16),c=CH[bar%4],t=nextT,h=heat;
   if(i===0)pad(t,mood==='menu'?c:h>.62?[c[0],c[1],c[2]]:c.slice(0,3),s16*16,mood==='menu'?.032:.020+.010*h,mood==='menu'?1100:520+h*900);
   if(mood==='menu'){if(bar%8>=2){if(i===0||i===10)kick(t,.34);if(i===8)tom(t,92,.20);if(i%2===1)hat(t,.012);}if(i%8===0)osc(t,.9,'sine',N(c[0]-12),N(c[0]-12),.16,music,.02);}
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
  put('rain',r*.055*(indoor?.22:1));put('rainLow',r*.10*(indoor?1.5:.8));const gust=.6+.4*Math.sin(T*.31)*Math.sin(T*.17),storm=Math.max(w.sand||0,w.snow*.8||0),alt=clamp((p.pos.y-60)/160,0,1);
  put('gale',(storm*.30+alt*.09+.012)*gust*a*ind,330+260*gust+storm*240);put('hiss',(w.sand||0)*.10*a*gust*ind);
  const f=ACTIVE_MAP.world&&activeMapId==='ilhas'?Math.hypot(p.pos.x-58,p.pos.z+16):1e9;put('fall',f<130?.22*a*(1-f/130)**2:0);put('city',['cidade','industrial'].includes(activeMapId)?.05*a:0);
  // Intensidade: combate próximo, dano, zona final e número de vivos.
  const shots=(game.audioShots||[]).filter(s=>game.events.time-s.time<4&&(s.x-p.pos.x)**2+(s.z-p.pos.z)**2<130*130).length,z=game.zone,storm2=game.customRules?.storm!==false,left=livingEntities().length;
  want=clamp(.10+Math.min(.62,shots*.075)+(p.hp<45?.14:0)+(storm2&&z.phaseIndex>=3?.24:0)+(storm2&&left<=10?.16:0)+(game.fz2Mode?.arena?.18:0),0,1);if(game.fz2Mode?.waves&&!game.fz2Mode.active)want*=.5;heat+=(want-heat)*(want>heat?.10:.018);
  if(!timer)start('jogo');mood='jogo';const live=p.phase!=='bus'&&!game.victory&&!game.matchEnded;music.gain.setTargetAtTime(live?ch('music')*(.32+.62*heat):p.phase==='bus'?ch('music')*.6:0,T,.8);
 }
 const old={shot:AudioSys.shot,start:AudioSys.startLobbyMusic,stop:AudioSys.stopLobbyMusic};
 AudioSys.shot=shot;AudioSys.startLobbyMusic=()=>{if(AudioSys.ctx)start('menu');};AudioSys.stopLobbyMusic=stop;
 setInterval(()=>{if(game&&!matchPreparing&&AudioSys.ctx?.state==='running')ambience();},200);
 return {extra,thunder,shot,start,stop,get heat(){return heat},setHeat:v=>heat=v};
})();