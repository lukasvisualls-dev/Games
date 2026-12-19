/* Server-backed pass. No local XP, fake rewards, or trust in P2P results. */
const FortzoneSeason=(()=>{
 const rootId='fortzoneSeasonPanel',endpoint='/api/games/fortzone-season',config=window.FortzoneSeasonConfig;
 let state=null,revision=0,flight=null,ui=null,ownership=new Set();
 const known=new Map(config.rewards.map(r=>[r.id,r]));
 function allowed(value,kind){return !known.has(value)||((!kind||known.get(value).kind===kind)&&ownership.has(value));}
 function sanitize(p){const out={...p};for(const kind of ['shirt','gloves','boots'])if(!allowed(out[kind+'Skin'],kind))out[kind+'Skin']='original';for(let i=1;i<=3;i++)if(!allowed(out['backpackSkin'+i],'backpack'))out['backpackSkin'+i]='original';if(!allowed(out.gliderSkin,'parachute'))out.gliderSkin='original';if(known.has(out.weaponSkin))out.weaponSkin='original';if(known.has(out.vehicleSkin))out.vehicleSkin='original';if(!known.has(out.passBadge)||!allowed(out.passBadge,'badge'))out.passBadge='';return out;}
 const make=(tag,label,cls)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;if(cls)n.className=cls;return n;};
 const button=(label,handler)=>{const b=make('button',label,'lobbySecondary');b.type='button';b.onclick=handler;return b;};
 function validate(s){
  return s?.season===config.id&&Number.isSafeInteger(s.startsAt)&&Number.isSafeInteger(s.endsAt)&&s.endsAt-s.startsAt===config.days*86400000&&Number.isSafeInteger(s.serverTime)&&Number.isInteger(s.xp)&&s.xp>=0&&s.xp<=config.levels*config.xpPerLevel&&s.level===Math.floor(s.xp/config.xpPerLevel)&&typeof s.active==='boolean'&&Array.isArray(s.owned)&&s.owned.every(id=>known.has(id))&&Array.isArray(s.claimed)&&s.claimed.every(n=>Number.isInteger(n)&&n>=1&&n<=config.levels&&s.owned.includes(config.rewards[n-1].id))&&Array.isArray(s.missions)&&s.missions.every(m=>config.missions.some(c=>c.id===m.id&&c.target===m.target&&c.xp===m.xp&&Number.isInteger(m.progress)&&m.progress>=0&&m.progress<=c.target));
 }
 async function request(suffix='',payload){
  const response=await fetch(endpoint+suffix,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(7000),...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
  if(!response.ok)throw Error(response.status===401?'Entre na conta JARVIS para usar o passe.':'Serviço do passe indisponível. Nenhum XP local será registrado.');
  const value=await response.json(),s=payload?value.state:value;if(!validate(s))throw Error('Resposta do serviço do passe inválida.');return s;
 }
 function adopt(s){state=s;ownership=new Set(s?.owned||[]);ui?.changed(s);}
 function clear(){adopt(null);}
 async function refresh(){
  if(!ui)return;const rev=++revision;ui.status.textContent='Consultando progresso na conta…';ui.grid.replaceChildren();ui.missions.replaceChildren();
  try{const s=await request();if(rev!==revision)return;adopt(s);ui.status.textContent='Progresso validado pelo servidor.';render();}
  catch(e){if(rev!==revision)return;clear();ui.status.textContent=e.message;ui.info.textContent='O passe exige conexão com a conta e um servidor de partidas autorizado.';ui.progress.value=0;}
 }
 async function claim(level){
  if(flight||!state||state.level<level||state.claimed.includes(level))return;
  const rev=++revision;flight=level;render();
  try{const s=await request('/claim',{level});if(rev!==revision)return;adopt(s);ui.status.textContent='Recompensa resgatada na conta.';}
  catch(e){if(rev!==revision)return;clear();ui.status.textContent=e.message;}
  finally{flight=null;if(rev===revision)render();}
 }
 function render(){
  if(!ui)return;ui.grid.replaceChildren();ui.missions.replaceChildren();
  if(!state){ui.info.textContent='Progresso indisponível';ui.progress.value=0;return;}
  const days=Math.max(0,Math.ceil((state.endsAt-state.serverTime)/86400000));
  ui.info.textContent=(state.active?'Nível '+state.level+' / 100 · '+days+' dias restantes':state.serverTime<state.startsAt?'Temporada ainda não iniciada':'Temporada encerrada')+' · '+state.xp+' XP de temporada';
  ui.progress.value=state.level===100?500:state.xp%500;
  for(const m of state.missions){const def=config.missions.find(x=>x.id===m.id);const card=make('article',undefined,'lobbyCard');card.append(make('small',def.period==='daily'?'DIÁRIA':'SEMANAL'),make('strong',def.label),make('span',m.completed?'Concluída · '+def.xp+' XP':m.progress+' / '+def.target+' · '+def.xp+' XP'));ui.missions.append(card);}
  for(const r of config.rewards){
   const owned=ownership.has(r.id),open=state.level>=r.level;
   const card=make('article',undefined,'lobbyCard fzPassReward');card.dataset.owned=String(owned);
   const swatch=make('div',undefined,'fzPassSwatch');swatch.style.background='linear-gradient(135deg,#'+r.colors[0].toString(16).padStart(6,'0')+' 60%,#'+r.colors[1].toString(16).padStart(6,'0')+' 60%)';
   const b=button(owned?'Equipar':open?'Resgatar':'Bloqueado',()=>owned?ui.equip(r):claim(r.level));b.disabled=!!flight||(!owned&&!open);
   card.append(make('small','NÍVEL '+r.level),swatch,make('strong',r.name),b);ui.grid.append(card);
  }
 }
 function mount(equip,changed){
  const panel=document.getElementById(rootId);if(!panel)return;
  const status=panel.querySelector('[role=status]'),info=panel.querySelector('[data-pass-info]'),progress=panel.querySelector('progress'),grid=panel.querySelector('[data-pass-rewards]'),missions=panel.querySelector('[data-pass-missions]');
  ui={status,info,progress,grid,missions,equip,changed};panel.querySelector('[data-pass-refresh]').onclick=refresh;
  // Actual ownership is never read from localStorage; only the authenticated API.
  refresh();
 }
 return {mount,refresh,allowed,sanitize};
})();
