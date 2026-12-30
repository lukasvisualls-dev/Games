// Match-only telemetry. Never modifies wallet, persistent wins or game damage.
const BattleResults=(()=>{
 const fresh=()=>({kills:0,assists:0,damage:0,received:0,shots:0,hits:0,heads:0,heals:0,seconds:0,distance:0,placement:0,byWeapon:{},lastKill:null,death:null});
 const stats=p=>p?.matchStats;
 const weaponName=id=>id==='fist'?'Mãos livres':id==='frag'?'Explosão':id==='veiculo'?'Atropelamento':id==='fall'?'Queda':WEAPON_TYPES.find(w=>w.id===id)?.name||'Outros';
 const row=(s,id)=>s.byWeapon[id]??=( {damage:0,kills:0} );
 function shot(p,n){const s=stats(p);if(s)s.shots+=n;}
 const contributors=new WeakMap(),feedback=new WeakMap();
 const feedbackState=p=>{let s=feedback.get(p);if(!s){s={seq:0,seen:0,events:[],visible:[]};feedback.set(p,s);}return s;};
 function addFeedback(p,kind,amount,position,head=false){
  if(!p?.matchStats||!position||![position.x,position.y,position.z].every(Number.isFinite))return;
  const s=feedbackState(p),event={seq:++s.seq,kind,amount:Math.round(amount),point:[position.x,position.y,position.z],head:!!head};
  if(event.amount<=0)return;s.events.push(event);s.events=s.events.slice(-24);s.visible.push({...event,at:performance.now()});s.visible=s.visible.slice(-24);
 }
 function feedbackWire(p){return feedbackState(p).events;}
 function feedbackReceive(p,events){if(!Array.isArray(events)||events.length>24||!events.every(e=>e&&Number.isSafeInteger(e.seq)&&e.seq>0&&['hit','incoming'].includes(e.kind)&&Number.isInteger(e.amount)&&e.amount>0&&e.amount<=1e6&&Array.isArray(e.point)&&e.point.length===3&&e.point.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5)&&typeof e.head==='boolean')||events.some((e,i)=>i>0&&events[i-1].seq>=e.seq))return false;
  const s=feedbackState(p);for(const e of events)if(e.seq>s.seen){s.visible.push({...e,at:performance.now()});s.seen=e.seq;}s.visible=s.visible.slice(-24);return true;
 }
 function impact(target,source,amount,id,head,dead,origin=null){
  const r=stats(target),s=stats(source);if(r)r.received+=amount;
  if(source===target||amount<=0)return;
  if(source&&source!=='storm'&&source.pos){addFeedback(target,'incoming',amount,origin||source.pos);addFeedback(source,'hit',amount,{x:target.pos.x,y:target.pos.y+target.height+.45,z:target.pos.z},head);}
  if(source?.pos){let c=contributors.get(target);if(!c){c=new Map();contributors.set(target,c);}const now=performance.now();for(const [p,v] of c)if(now-v.at>20000)c.delete(p);if(s)c.set(source,{at:now,damage:(c.get(source)?.damage||0)+amount});if(dead){for(const [p,v] of c)if(p!==source&&p.matchStats&&v.damage>=10)p.matchStats.assists++;contributors.delete(target);}}else if(dead)contributors.delete(target);
  if(!s)return;
  s.damage+=amount;if(dead)s.kills++;
  if(id&&id!=='other'&&id!=='frag'){s.hits++;if(head)s.heads++;}
  const w=row(s,id||'other');w.damage+=amount;if(dead)w.kills++;
 }
 function track(p,dt){const s=stats(p);if(!s||!p.alive)return; s.seconds+=dt;
  if(p.phase==='playing'&&p.lastStatsPos){const d=Math.hypot(p.pos.x-p.lastStatsPos.x,p.pos.z-p.lastStatsPos.z);if(d<=Math.max(2,dt*50))s.distance+=d;}
  p.lastStatsPos=p.phase==='playing'?{x:p.pos.x,z:p.pos.z}:null;
 }
 function wire(p){return stats(p);}
 function receive(p,s){
  if(!s||typeof s!=='object'||!s.byWeapon||typeof s.byWeapon!=='object')return false;
  const out=fresh();for(const k of Object.keys(out).filter(k=>!['byWeapon','lastKill','death'].includes(k))){const value=k==='assists'?(s[k]??0):s[k];if(!Number.isFinite(value)||value<0||value>1e8)return false;out[k]=value;}
  if(out.hits>out.shots||out.heads>out.hits||out.placement>77)return false;
  for(const id of ['other','frag',...WEAPON_TYPES.map(w=>w.id)]){const w=s.byWeapon[id];if(!w)continue;if(!Number.isFinite(w.damage)||!Number.isFinite(w.kills)||w.damage<0||w.kills<0||w.damage>1e8||w.kills>77)return false;out.byWeapon[id]={damage:w.damage,kills:w.kills};}
  for(const k of ['lastKill','death']){const v=s[k];if(v&&typeof v.name==='string'&&v.name.length<=100&&typeof v.weapon==='string'&&v.weapon.length<=40&&(v.distance===null||Number.isFinite(v.distance)&&v.distance>=0&&v.distance<=1e6))out[k]={name:v.name,weapon:v.weapon,distance:v.distance};}
  p.matchStats=out;return true;
 }
 const fmt=n=>Math.round(n).toLocaleString('pt-BR'),time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
 let shownGame=null,shownWon=null,tab='summary',noticePlayer=null,noticeKills=0,noticeUntil=0;
 function elimination(target,source,id,origin){
  const distance=typeof source==='string'?null:Math.round(Math.hypot(target.pos.x-(origin||source.pos).x,target.pos.z-(origin||source.pos).z));
  if(target.matchStats)target.matchStats.death={name:source==='storm'?'Fora da zona':source==='fall'?'Queda':source==='drowning'?'Afogamento':source==='explosao'?'Explosão':String(source.name),weapon:typeof source==='string'?'storm':id,distance};
  if(source?.matchStats)source.matchStats.lastKill={name:String(target.name),weapon:id,distance};
 }
 function updateNotice(p){
  const n=get('personalKillNotice'),s=p.matchStats;
  if(noticePlayer!==p){noticePlayer=p;noticeKills=0;noticeUntil=0;n.hidden=true;}
  if(s?.kills>noticeKills){noticeKills=s.kills;if(s.lastKill){get('personalKillName').textContent=s.lastKill.name;get('personalKillMeta').textContent=weaponName(s.lastKill.weapon)+' · '+(s.lastKill.distance===null?'—':s.lastKill.distance+' m');get('personalKillTotal').textContent=s.kills+' KILLS';noticeUntil=performance.now()+3000;}}
  n.hidden=!p.alive||game.victory||performance.now()>=noticeUntil;
 }
 function deathPanel(g){const d=g.player.matchStats?.death;if(g.victory||!d)return null;const panel=node('div','resultDeath');panel.append(node('h3','','DETALHES DA ELIMINAÇÃO'),line('Eliminado por',d.name),line('Arma / causa',d.weapon==='storm'?'Ambiente':weaponName(d.weapon)),line('Distância',d.distance===null?'Não se aplica':d.distance+' m'));return panel;}

 const get=id=>document.getElementById(id);
 function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
 function metric(label,value,icon){const e=node('div','resultMetric'),art=node('span','resultIcon');const paths={'✦':'<path d="M5 13a7 7 0 1 1 14 0v3l-3 1v4H8v-4l-3-1z"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M10 21v-3m4 3v-3"/>','＋':'<path d="M2 8l4-4 4 2 3-2 9 6-3 6-2 1-2 3-3-2-2 1-6-6-2-5zm7-1 3 3-2 2 2 2 3-2 4 4m-7-2 4 4m-7-2 3 3"/>','⚡':'<path d="M13 2 3 14h8l-1 8 11-13h-9z"/>','◷':'<circle cx="12" cy="13" r="8"/><path d="M12 13V8m0-6v3M9 2h6"/>','◎':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>','⊕':'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>','N':'<circle cx="12" cy="12" r="10" fill="#b38b37" stroke="#ffe09a"/><circle cx="12" cy="12" r="8" stroke="#f3ca65"/><path d="M8 17V7l8 10V7" stroke="#fff0b5" stroke-width="2.4"/>'};art.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[icon]+'</svg>';e.append(art,node('strong','',value),node('small','',label));return e;}
 function line(label,value){const e=node('div','resultLine');e.append(node('span','',label),node('strong','',value));return e;}
 function render(g){
  const p=g.player,s=p.matchStats||fresh(),won=g.victory,root=get('resultContent');root.replaceChildren();
  for(const b of document.querySelectorAll('[data-result-tab]'))b.setAttribute('aria-pressed',String(b.dataset.resultTab===tab));
  if(tab==='summary'){
   const grid=node('div','resultGrid');grid.append(metric('Eliminações',fmt(s.kills),'✦'),metric('Assistências',fmt(s.assists),'＋'),metric('Dano causado',fmt(s.damage),'⚡'),metric('Sobrevivência',time(s.seconds),'◷'),metric('Precisão',s.shots?fmt(s.hits/s.shots*100)+'%':'—','◎'),metric('Acertos na cabeça',fmt(s.heads),'⊕'),metric('Moedas N',(p.nCoinCollected||0)+'/10','N'));root.append(grid);const death=deathPanel(g);if(death)root.append(death);
  }else if(tab==='combat'){
   const panel=node('div','resultPanel');panel.append(node('h3','','DESEMPENHO DE COMBATE'));
   const entries=Object.entries(s.byWeapon).filter(([,v])=>v.damage||v.kills).sort((a,b)=>b[1].damage-a[1].damage);
   if(!entries.length)panel.append(node('p','resultMuted','Nenhum dano registrado contra adversários.'));
   for(const [id,v]of entries){panel.append(line(weaponName(id),fmt(v.damage)+' de dano · '+fmt(v.kills)+' eliminações'));const bar=node('div','resultBar'),fill=node('div');fill.style.width=(s.damage?Math.min(100,v.damage/s.damage*100):0)+'%';bar.append(fill);panel.append(bar);}
   panel.append(line('Projéteis disparados',fmt(s.shots)),line('Projéteis acertados',fmt(s.hits)),line('Dano recebido',fmt(s.received)),line('Distância percorrida',(s.distance/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' km'),line('Itens de cura usados',fmt(s.heals)),node('small','resultMuted','Precisão por projétil; escopetas disparam múltiplos balins.'));
   root.append(panel);
  }else{
   const panel=node('div','resultPanel resultReward');panel.append(node('div','resultCoin','N'),node('strong','resultAmount','+'+(p.nCoinCollected||0)+' N'),node('p','','Moedas coletadas nesta partida (já contabilizadas pelo jogo)'));
   const bar=node('div','resultBar'),fill=node('div');fill.style.width=(p.nCoinCollected||0)*10+'%';bar.append(fill);panel.append(bar,line('Moedas encontradas',(p.nCoinCollected||0)+'/10'),line('Resultado',won?'Vitória':'Eliminação'),line('Patente pessoal',BattleEvents.rankName(BattleEvents.rank())+' · '+BattleEvents.rank()+' RP'));root.append(panel);
  }
 }
 function show(g){
  if(shownGame===g&&shownWon===g.victory)return;
  shownGame=g;shownWon=g.victory;tab='summary';
  const p=g.player,won=g.victory,s=p.matchStats||fresh();
  get('resultMedal').textContent=won?'🏆':'◆';get('resultRank').textContent='#'+(won?1:s.placement||g.playerPlacement||'—')+' / '+(g.bots.length+(friendBattle?2:1));
  get('resultContext').textContent=(BATTLE_MAPS[g.mapId]?.name||'Battle Royale')+' · '+(friendBattle?'Rivais':g.fz2Mode?g.fz2Mode.name:g.customRules?'Personalizada · sem classificação':'Solo');
  get('resultDetails').hidden=false;get('resultReplay').hidden=!!friendBattle;
  get('resultDuoHint').hidden=!friendBattle;
  if(invOpen)toggleInventory(false);if(bigMapOpen)toggleBigMap(false);document.exitPointerLock?.();input.keys={};input.mouseDown=false;
  get('lockHint').classList.add('hidden');render(g);
 }
 function renderFeedback(p){const root=get('combatFeedback'),marker=get('hitConfirm');if(!root)return;const s=feedbackState(p),now=performance.now();s.visible=s.visible.filter(e=>now-e.at<1000);root.replaceChildren();if(marker)marker.hidden=true;if(!p.alive||p.phase!=='playing'||invOpen||bigMapOpen||game.victory||game.matchEnded)return;const recent=s.visible.find(e=>e.kind==='hit'&&now-e.at<180);if(marker&&recent){marker.hidden=false;marker.classList.toggle('critical',recent.head);}for(const e of s.visible){const age=(now-e.at)/1000,n=node('span',e.kind==='hit'?'damageFloat':'damageDirection');n.style.opacity=String(1-age);if(e.kind==='hit'){const point=new THREE.Vector3(...e.point).project(camera);if(point.z<=-1||point.z>=1||Math.abs(point.x)>1||Math.abs(point.y)>1)continue;n.textContent=String(e.amount);if(e.head)n.classList.add('critical');n.style.left=(point.x*.5+.5)*100+'%';n.style.top=(.5-point.y*.5)*100+'%';n.style.transform='translate(-50%,-'+(age*35)+'px)';}else{const yaw=Math.atan2(e.point[0]-p.pos.x,e.point[2]-p.pos.z),a=game.camYaw-yaw;n.style.left='calc(50% + '+Math.sin(a)*100+'px)';n.style.top='calc(50% - '+Math.cos(a)*100+'px)';n.style.transform='translate(-50%,-50%) rotate('+a+'rad)';n.textContent='▲';}root.append(n);}}
 function reset(){get('combatFeedback')?.replaceChildren();if(get('hitConfirm'))get('hitConfirm').hidden=true;shownGame=null;shownWon=null;get('resultDetails').hidden=true;get('menuBtn').hidden=false;}
 document.getElementById('resultTabs').addEventListener('click',e=>{const b=e.target.closest('[data-result-tab]');if(b&&shownGame){tab=b.dataset.resultTab;render(shownGame);}});
 document.getElementById('resultReplay').addEventListener('click',()=>{if(game&&!friendBattle&&(game.victory||game.fz2Lost||!game.player.alive))startMatch(replayBattleOptions());});
 return {fresh,shot,impact,track,wire,receive,show,reset,elimination,updateNotice,feedbackWire,feedbackReceive,renderFeedback};
})();


