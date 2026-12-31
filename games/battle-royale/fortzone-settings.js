/* User-local graphics, audio and input preferences. Never sent as gameplay state. */
const FortzoneSettings=(()=>{
 const schema={
  textures:['Qualidade das texturas','video','normal',['low','normal','high'],['Baixa','Normal','Alta']],
  shadows:['Sombras','video','normal',['off','low','normal','ultra'],['Desligadas','Suaves','Detalhadas','Ultra']],
  preset:['Predefinição gráfica','video','alto',['muitobaixo','baixo','medio','alto','ultra','personalizado'],['Muito baixo','Baixo','Médio','Alto','Ultra','Personalizado']],
  distance:['Distância de visão','video',100,60,100,5,'%'],
  msaa:['Antisserrilhamento','video','4',['off','2','4'],['Desligado','MSAA 2×','MSAA 4×']],
  ao:['Oclusão de ambiente','video','on',['off','on'],['Desligada','Ligada']],
  bloom:['Brilho de luzes (bloom)','video','on',['off','on'],['Desligado','Ligado']],
  rays:['Raios de sol','video','on',['off','on'],['Desligados','Ligados']],
  envmap:['Iluminação pelo céu','video','on',['off','on'],['Desligada','Ligada']],
  water:['Qualidade da água','video','high',['low','high'],['Simples','Reflexos do céu']],
  sharp:['Nitidez','video','on',['off','on'],['Desligada','Ligada']],
  motionblur:['Desfoque de movimento','video','off',['off','on'],['Desligado','Ligado']],
  post:['Pós-processamento','video','on',['off','on'],['Desligado','Ligado']],
  aa:['Suavização da tela (reiniciar)','video','off',['off','on'],['Desligada','Ligada']],
  ambientLight:['Iluminação ambiente','video',100,50,150,5,'%'],
  reflections:['Intensidade dos reflexos','video','high',['off','low','high'],['Mínima','Suave','Completa']],
  vegetation:['Detalhe da vegetação (próxima partida)','video','normal',['low','normal','high'],['Baixo','Normal','Alto']],
  brightness:['Brilho','video',100,70,140,5,'%'],
  saturation:['Saturação','video',100,0,150,5,'%'],
  fpp:['Campo de visão FPP','camera',75,55,105,1,'°'],
  tpp:['Campo de visão TPP','camera',75,55,105,1,'°'],
  horizontal:['Sensibilidade horizontal','sensitivity',100,25,200,5,'%'],
  vertical:['Sensibilidade vertical','sensitivity',100,25,200,5,'%'],
  hip:['Sensibilidade sem mira','sensitivity',100,25,200,5,'%'],
  redDot:['Sensibilidade mira simples','sensitivity',100,25,200,5,'%'],
  zoom2:['Sensibilidade 2x','sensitivity',75,25,200,5,'%'],
  zoom4:['Sensibilidade 4x','sensitivity',55,25,200,5,'%'],
  zoom8:['Sensibilidade 8x','sensitivity',42,25,200,5,'%'],
  crossSize:['Tamanho da mira','crosshair',100,50,175,5,'%'],
  crossColor:['Cor da mira','crosshair','original',['original','#ffffff','#54e7ff','#86ff88','#ff6767','#ffdc77'],['Original','Branca','Ciano','Verde','Vermelha','Amarela']],
  crossOpacity:['Opacidade da mira','crosshair',100,20,100,5,'%'],
  musicTrack:['Música (lobby e partida)','audio','auto',['auto','0','1'],['Em sequência','1 · PUBG — Main Theme','2 · My Heart Full of Flames']],
  music:['Volume da música no lobby','audio',55,0,100,1,'%'],
  matchMusic:['Volume da música na partida','audio',8,0,100,1,'%'],
  shots:['Volume dos disparos','audio',100,0,100,1,'%'],
  steps:['Volume dos passos','audio',100,0,100,1,'%'],
  steering:['Sensibilidade da direção','sensitivity',100,50,150,5,'%'],
  boostMode:['Potência extra','sensitivity','hold',['hold','toggle'],['Segurar','Alternar']],
  impacts:['Impactos e colisões','audio',100,0,100,1,'%'],
  horn:['Volume da buzina','audio',100,0,100,1,'%'],
  vehicles:['Volume dos veículos','audio',100,0,100,1,'%'],
  ambient:['Volume ambiente','audio',100,0,100,1,'%'],
  ui:['Volume da interface','audio',100,0,100,1,'%'],
  dynres:['Resolução dinâmica','performance','on',['off','on'],['Desligada','Ligada (mira 50 FPS ou mais)']],
  fpslimit:['Limite de FPS','performance','0',['0','30','60','120'],['Sem limite','30','60','120']],
  shake:['Tremor da câmera','camera',100,0,100,10,'%'],
  particles:['Otimização de partículas','performance','normal',['low','normal','high'],['Desempenho','Equilibrada','Qualidade']]
 };
 const categories=[['av','VÍDEO'],['camera','CÂMERA'],['sensitivity','SENSIBILIDADE'],['crosshair','MIRA'],['audio','ÁUDIO'],['performance','DESEMPENHO'],['keys','TECLAS']];
 const categoryKey=k=>k==='av'?'video':k;
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const key='fz-settings-200',legacy='fz-settings-154';let stored={};try{stored=JSON.parse(read(key)||'null');if(!stored){stored=JSON.parse(read(legacy)||'{}')||{};delete stored.reflections;delete stored.aa;delete stored.shadows;}}catch{stored={}}
 const normalize=(k,v)=>{const s=schema[k];if(!s)return undefined;if(Array.isArray(s[3]))return s[3].includes(v)?v:s[2];const n=Number(v);return v!=null&&Number.isFinite(n)?Math.min(s[4],Math.max(s[3],Math.round(n/s[5])*s[5])):s[2]};
 if(!stored.musicTrack){const legacyTrack=read('fz.lobbyMusic');if(legacyTrack)stored.musicTrack=legacyTrack;}
 const state=Object.fromEntries(Object.keys(schema).map(k=>[k,normalize(k,stored[k])]));
 function get(k){return state[k]}
 function set(k,v){if(!schema[k])return;state[k]=normalize(k,v);
  const presets=typeof FZ2Render!=='undefined'?FZ2Render.PRESETS:null;
  if(k==='preset'&&presets?.[v])for(const [n,x] of Object.entries(presets[v]))state[n]=normalize(n,x);
  else if(presets&&k!=='preset'&&Object.values(presets)[0][k]!==undefined)state.preset='personalizado';
  write(key,JSON.stringify(state));sync();apply();}
 function reset(cat){for(const [k,s] of Object.entries(schema))if(k!=='tpp'&&s[1]===categoryKey(cat))state[k]=s[2];write(key,JSON.stringify(state));sync();apply();}
 function sync(){if(typeof document==='undefined')return;for(const e of document.querySelectorAll('[data-fz-setting]')){const k=e.dataset.fzSetting;e.value=state[k];const out=e.parentElement.querySelector('output');if(out)out.textContent=state[k]+(schema[k][6]||'');}}
 function apply(){if(typeof document==='undefined')return;if(typeof FZ2Render!=='undefined')FZ2Render.sync();const c=document.getElementById('game'),h=document.getElementById('crosshair');if(c)c.style.filter=state.brightness===100&&state.saturation===100?'none':'brightness('+state.brightness+'%) saturate('+state.saturation+'%)';if(h){h.style.opacity=state.crossOpacity/100;h.style.setProperty('--fz-cross-color',state.crossColor==='original'?'':state.crossColor);}if(typeof game!=='undefined'&&game?.scene)applyScene(game.scene);}
 let environment=null,textureCache=new WeakMap();
 function applyScene(scene,onlyVisible=false){
  if(typeof renderer==='undefined')return;
  const max=renderer.capabilities.getMaxAnisotropy(),anis=state.textures==='low'?1:state.textures==='high'?max:Math.min(max,8);
  const visited=new Set();
  scene[onlyVisible?'traverseVisible':'traverse'](o=>{if(o.userData.fzContactShadow)o.material.opacity=state.shadows==='off'?0:state.shadows==='low'?.18:.3;
   for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!visited.has(m)){visited.add(m);for(const prop of ['map','normalMap','bumpMap','roughnessMap','metalnessMap']){const t=m[prop];if(t&&textureCache.get(t)!==anis){const nova=!textureCache.has(t);textureCache.set(t,anis);/* 2.5: textura que ja subiu nao sobe de novo so pela nitidez */if(nova&&renderer.properties.get(t).__webglInit)continue;t.anisotropy=anis;t.needsUpdate=true;}}if(m.isMeshStandardMaterial){if(m.userData.fzEnvIntensity==null)m.userData.fzEnvIntensity=m.envMapIntensity;m.envMapIntensity=m.userData.fzEnvIntensity*(state.reflections==='high'?1:state.reflections==='low'?.5:.12);}}});
  // O ambiente refletido vem do céu da partida (fz2-render.js).
 }
 function row(k){const s=schema[k],label=document.createElement('label'),span=document.createElement('span');span.textContent=s[0];label.className='fzSettingRow';label.append(span);let c;
  if(Array.isArray(s[3])){c=document.createElement('select');s[3].forEach((v,i)=>c.append(new Option(s[4][i],v)));}
  else {c=document.createElement('input');c.type='range';c.min=s[3];c.max=s[4];c.step=s[5];}
  c.dataset.fzSetting=k;c.setAttribute('aria-label',s[0]);c.value=state[k];c.oninput=()=>set(k,c.value);label.append(c);
  if(c.type==='range'){const out=document.createElement('output');out.textContent=state[k]+s[6];label.append(out);}return label;
 }
 function addRows(root,cat){for(const [k,s] of Object.entries(schema))if(s[1]===categoryKey(cat))root.append(row(k));const b=document.createElement('button');b.type='button';b.className='fzResetCategory';b.textContent='Restaurar padrão desta categoria';b.onclick=()=>{reset(cat);const ids={av:['battleResolution'],audio:['volMenu'],sensitivity:['lobbySensitivity'],performance:['battlePerformanceToggle']}[cat]||[];for(const id of ids){const e=document.getElementById(id);if(!e)continue;if(e.type==='checkbox')e.checked=true;else e.value={battleResolution:'auto',volMenu:'70',lobbyCamera:'third',lobbySensitivity:'100'}[id];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}if(cat==='av')for(const b of document.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',String(b.dataset.quality==='1'));for(const e of document.querySelectorAll('[data-setting]')){const src=document.getElementById(e.dataset.setting);if(e.type==='checkbox')e.checked=src.checked;else e.value=src.value;}};root.append(b);}
 function initMatch(settings){
  const nav=settings.querySelector('.matchSettingsTabs'),av=settings.querySelector('[data-settings-page="av"]'),keys=settings.querySelector('[data-settings-page="keys"]');
  for(const [cat,label] of categories){let b=nav.querySelector('[data-settings-tab="'+cat+'"]');if(!b){b=document.createElement('button');b.type='button';b.dataset.settingsTab=cat;}b.textContent=label;nav.append(b);let pg=settings.querySelector('[data-settings-page="'+cat+'"]');if(!pg){pg=document.createElement('div');pg.dataset.settingsPage=cat;pg.hidden=true;keys.before(pg);}if(cat!=='keys')addRows(pg,cat);}
  const audio=settings.querySelector('[data-settings-page="audio"]'),sens=settings.querySelector('[data-settings-page="sensitivity"]'),perf=settings.querySelector('[data-settings-page="performance"]');
  audio.prepend(av.querySelector('[data-setting="volMenu"]').parentElement);sens.prepend(av.querySelector('[data-setting="lobbySensitivity"]').parentElement);perf.prepend(av.querySelector('.matchDriverMode').previousElementSibling,av.querySelector('.matchDriverMode'),av.querySelector('[data-setting="battlePerformanceToggle"]').parentElement);
 }
 function initLobby(){
  const root=document.getElementById('menuPanels'),keyPanel=document.getElementById('bindList').parentElement,old=root.children[1],nav=document.createElement('div');nav.className='matchSettingsTabs fzLobbyTabs';root.before(nav);
  const audio=document.getElementById('volMenu').parentElement,sens=document.getElementById('lobbySensitivity').parentElement,video=document.getElementById('battleResolution').parentElement,perf=document.getElementById('battlePerformanceToggle').parentElement;
  const help=document.createElement('div');help.className='fzHelp';for(const e of Array.from(old.children).slice(Array.from(old.children).findIndex(e=>e.tagName==='H3'&&e.textContent.includes('Como jogar'))))help.append(e);keyPanel.append(help);old.remove(); // original controls are re-homed below
  const pages={keys:keyPanel};
  for(const [cat,label] of categories){if(cat!=='keys'){const pg=document.createElement('div');pg.className='panel';root.append(pg);pages[cat]=pg;addRows(pg,cat);}const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.fzLobbyTab=cat;nav.append(b);}
  pages.av.prepend(video);pages.audio.prepend(audio);pages.sensitivity.prepend(sens);pages.performance.prepend(perf);
  function choose(cat){for(const [name,pg] of Object.entries(pages))pg.hidden=name!==cat;for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.fzLobbyTab===cat));}
  for(const b of nav.children)b.onclick=()=>choose(b.dataset.fzLobbyTab);
  choose('keys');apply();
 }
 return {schema,categories,get,set,reset,sync,apply,applyScene,initMatch,initLobby};
})();
