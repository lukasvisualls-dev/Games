// Match-only telemetry. Never modifies wallet, persistent wins or game damage.
const BattleResults=(()=>{
 const fresh=()=>({kills:0,assists:0,feedback:[],damage:0,received:0,shots:0,hits:0,heads:0,heals:0,seconds:0,distance:0,placement:0,byWeapon:{},lastKill:null,death:null});
 const stats=p=>p?.matchStats;
 const weaponName=id=>id==='frag'?'Granada explosiva':Object.hasOwn(BATTLE_MELEE,id)?BATTLE_MELEE[id].name:WEAPON_TYPES.find(w=>w.id===id)?.name||'Outros';
 const row=(s,id)=>s.byWeapon[id]??=( {damage:0,kills:0} );
 function shot(p,n){const s=stats(p);if(s)s.shots+=n;}
 const contributions=new WeakMap();let feedbackSequence=0;
 function pushFeedback(s,event){if(!s)return;s.feedback??=[];s.feedback.push({seq:++feedbackSequence,...event});if(s.feedback.length>12)s.feedback.shift();}
 function impact(target,source,amount,id,head,dead,origin=null){
  const r=stats(target),s=stats(source);if(r)r.received+=amount;
  if(!Number.isFinite(amount)||amount<=0||source===target)return;
  const from=origin||source?.pos;
  if(r&&source!=='storm'&&from&&Number.isFinite(from.x)&&Number.isFinite(from.z)){const dx=from.x-target.pos.x,dz=from.z-target.pos.z;if(Math.hypot(dx,dz)>.001)pushFeedback(r,{kind:'received',amount:Math.max(1,Math.round(amount)),yaw:Math.atan2(dx,dz)});}
  if(s){pushFeedback(s,{kind:'damage',amount:Math.max(1,Math.round(amount)),head:!!head,dead:!!dead});let hits=contributions.get(target);if(!hits)contributions.set(target,hits=new Map());const prev=hits.get(source),now=performance.now();hits.set(source,{amount:(prev&&now-prev.at<=20000?prev.amount:0)+amount,at:now});}
  if(!s||source===target||amount<=0)return;
  s.damage+=amount;if(dead)s.kills++;
  if(id&&!Object.hasOwn(BATTLE_MELEE,id)&&id!=='frag'){s.hits++;if(head)s.heads++;}
  const w=row(s,id||'pickaxe');w.damage+=amount;if(dead)w.kills++;
 }
 function track(p,dt){const s=stats(p);if(!s||!p.alive)return; s.seconds+=dt;
  if(p.phase==='playing'&&p.lastStatsPos){const d=Math.hypot(p.pos.x-p.lastStatsPos.x,p.pos.z-p.lastStatsPos.z);if(d<=Math.max(2,dt*50))s.distance+=d;}
  p.lastStatsPos=p.phase==='playing'?{x:p.pos.x,z:p.pos.z}:null;
 }
 function wire(p){return stats(p);}
 function receive(p,s){
  if(!s||typeof s!=='object'||!s.byWeapon||typeof s.byWeapon!=='object')return false;
  const out=fresh();for(const k of Object.keys(out).filter(k=>!['byWeapon','lastKill','death','feedback','assists'].includes(k))){if(!Number.isFinite(s[k])||s[k]<0||s[k]>1e8)return false;out[k]=s[k];}
  if(s.assists!==undefined){if(!Number.isInteger(s.assists)||s.assists<0||s.assists>77)return false;out.assists=s.assists;}
  if(s.feedback!==undefined){if(!Array.isArray(s.feedback)||s.feedback.length>12||!s.feedback.every((v,i)=>v&&Number.isSafeInteger(v.seq)&&v.seq>0&&(i===0||v.seq>s.feedback[i-1].seq)&&Number.isInteger(v.amount)&&v.amount>=1&&v.amount<=1e8&&(v.kind==='damage'&&typeof v.head==='boolean'&&typeof v.dead==='boolean'||v.kind==='received'&&Number.isFinite(v.yaw)&&Math.abs(v.yaw)<=Math.PI)))return false;out.feedback=s.feedback.map(v=>v.kind==='damage'?{seq:v.seq,kind:v.kind,amount:v.amount,head:v.head,dead:v.dead}:{seq:v.seq,kind:v.kind,amount:v.amount,yaw:v.yaw});}
  if(out.hits>out.shots||out.heads>out.hits||out.placement>77)return false;
  for(const id of [...Object.keys(BATTLE_MELEE),'frag',...WEAPON_TYPES.map(w=>w.id)]){const w=s.byWeapon[id];if(!w)continue;if(!Number.isFinite(w.damage)||!Number.isFinite(w.kills)||w.damage<0||w.kills<0||w.damage>1e8||w.kills>77)return false;out.byWeapon[id]={damage:w.damage,kills:w.kills};}
  for(const k of ['lastKill','death']){const v=s[k];if(v&&typeof v.name==='string'&&v.name.length<=100&&typeof v.weapon==='string'&&v.weapon.length<=40&&(v.distance===null||Number.isFinite(v.distance)&&v.distance>=0&&v.distance<=1e6))out[k]={name:v.name,weapon:v.weapon,distance:v.distance};}
  p.matchStats=out;return true;
 }
 const fmt=n=>Math.round(n).toLocaleString('pt-BR'),time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
 let shownGame=null,shownWon=null,tab='summary',noticePlayer=null,noticeKills=0,noticeUntil=0;
 function elimination(target,source,id,origin){
  const hits=contributions.get(target);if(hits){if(source!=='storm'&&source!==target)for(const [p,h] of hits){if(p!==source&&p!==target&&p.alive&&p.matchStats&&h.amount>=20&&performance.now()-h.at<=20000)p.matchStats.assists=(p.matchStats.assists||0)+1;}contributions.delete(target);}
  const distance=source==='storm'?null:Math.round(Math.hypot(target.pos.x-(origin||source.pos).x,target.pos.z-(origin||source.pos).z));
  if(target.matchStats)target.matchStats.death={name:source==='storm'?'Tempestade':String(source.name),weapon:source==='storm'?'storm':id,distance};
  if(source?.matchStats)source.matchStats.lastKill={name:String(target.name),weapon:id,distance};
 }
 let feedbackPlayer=null,feedbackSeen=0,activeFeedback=[];
 function resetFeedback(){feedbackPlayer=null;feedbackSeen=0;activeFeedback=[];for(const id of ['battleDamageNumbers','battleDamageDirection']){const el=get(id);el.hidden=true;el.replaceChildren(...(id==='battleDamageDirection'?[el.firstElementChild].filter(Boolean):[]));}}
 function updateFeedback(p){const now=performance.now(),numbers=get('battleDamageNumbers'),direction=get('battleDamageDirection');if(feedbackPlayer!==p){resetFeedback();feedbackPlayer=p;}
  const visible=p.alive&&p.phase==='playing'&&!game.victory&&!game.matchEnded&&!invOpen&&!bigMapOpen;
  for(const e of p.matchStats?.feedback||[]){if(e.seq<=feedbackSeen)continue;feedbackSeen=e.seq;if(visible)activeFeedback.push({...e,until:now+(e.kind==='damage'?850:1200)});}
  activeFeedback=visible?activeFeedback.filter(e=>e.until>now).slice(-8):[];
  const damage=activeFeedback.filter(e=>e.kind==='damage');numbers.hidden=!damage.length;const key=damage.map(e=>e.seq).join(',');if(numbers.dataset.key!==key){numbers.dataset.key=key;numbers.replaceChildren(...damage.map(e=>{const n=node('span',e.head?'critical':'normal',String(e.amount));if(e.dead)n.classList.add('eliminated');return n;}));}
  const hits=activeFeedback.filter(e=>e.kind==='received');direction.hidden=!hits.length;const latest=hits.at(-1);if(latest)direction.style.transform='translate(-50%,-50%) rotate('+(game.camYaw-latest.yaw)+'rad)';
 }
 function updateNotice(p){
  const n=get('personalKillNotice'),s=p.matchStats;
  if(noticePlayer!==p){noticePlayer=p;noticeKills=0;noticeUntil=0;n.hidden=true;}
  if(s?.kills>noticeKills){noticeKills=s.kills;if(s.lastKill){get('personalKillName').textContent=s.lastKill.name;get('personalKillMeta').textContent=weaponName(s.lastKill.weapon)+' · '+(s.lastKill.distance===null?'—':s.lastKill.distance+' m');get('personalKillTotal').textContent=s.kills+' KILLS';noticeUntil=performance.now()+3000;}}
  n.hidden=!p.alive||game.victory||performance.now()>=noticeUntil;
 }
 function deathPanel(g){const d=g.player.matchStats?.death;if(g.victory||!d)return null;const panel=node('div','resultDeath');panel.append(node('h3','','DETALHES DA ELIMINAÇÃO'),line('Eliminado por',d.name),line('Arma / causa',d.weapon==='storm'?'Tempestade':weaponName(d.weapon)),line('Distância',d.distance===null?'Não se aplica':d.distance+' m'));return panel;}

 const get=id=>document.getElementById(id);
 function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
 function metric(label,value,icon){const e=node('div','resultMetric');e.append(node('span','resultIcon',icon),node('strong','',value),node('small','',label));return e;}
 function line(label,value){const e=node('div','resultLine');e.append(node('span','',label),node('strong','',value));return e;}
 function render(g){
  const p=g.player,s=p.matchStats||fresh(),won=g.victory,root=get('resultContent');root.replaceChildren();
  for(const b of document.querySelectorAll('[data-result-tab]'))b.setAttribute('aria-pressed',String(b.dataset.resultTab===tab));
  if(tab==='summary'){
   const grid=node('div','resultGrid');grid.append(metric('Eliminações',fmt(s.kills),'✦'),metric('Assistências',fmt(s.assists||0),'＋'),metric('Dano causado',fmt(s.damage),'⚡'),metric('Sobrevivência',time(s.seconds),'◷'),metric('Precisão',s.shots?fmt(s.hits/s.shots*100)+'%':'—','◎'),metric('Acertos na cabeça',fmt(s.heads),'⊕'),metric('Moedas N',(p.nCoinCollected||0)+'/10','N'));root.append(grid);const death=deathPanel(g);if(death)root.append(death);
  }else if(tab==='combat'){
   const panel=node('div','resultPanel');panel.append(node('h3','','DESEMPENHO DE COMBATE'));
   const entries=Object.entries(s.byWeapon).filter(([,v])=>v.damage||v.kills).sort((a,b)=>b[1].damage-a[1].damage);
   if(!entries.length)panel.append(node('p','resultMuted','Nenhum dano registrado contra adversários.'));
   for(const [id,v]of entries){panel.append(line(weaponName(id),fmt(v.damage)+' de dano · '+fmt(v.kills)+' eliminações'));const bar=node('div','resultBar'),fill=node('div');fill.style.width=(s.damage?Math.min(100,v.damage/s.damage*100):0)+'%';bar.append(fill);panel.append(bar);}
   panel.append(line('Assistências',fmt(s.assists||0)),line('Projéteis disparados',fmt(s.shots)),line('Projéteis acertados',fmt(s.hits)),line('Dano recebido',fmt(s.received)),line('Distância percorrida',(s.distance/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' km'),line('Itens de cura usados',fmt(s.heals)),node('small','resultMuted','Precisão por projétil; escopetas disparam múltiplos balins.'));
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
  get('resultContext').textContent=(BATTLE_MAPS[g.mapId]?.name||'Battle Royale')+' · '+(friendBattle?'Rivais':'Solo');
  get('resultDetails').hidden=false;get('resultReplay').hidden=!!friendBattle;
  get('resultDuoHint').hidden=!friendBattle;
  if(invOpen)toggleInventory(false);if(bigMapOpen)toggleBigMap(false);document.exitPointerLock?.();input.keys={};input.mouseDown=false;
  get('lockHint').classList.add('hidden');render(g);
 }
 function reset(){resetFeedback();shownGame=null;shownWon=null;get('resultDetails').hidden=true;get('menuBtn').hidden=false;}
 document.getElementById('resultTabs').addEventListener('click',e=>{const b=e.target.closest('[data-result-tab]');if(b&&shownGame){tab=b.dataset.resultTab;render(shownGame);}});
 document.getElementById('resultReplay').addEventListener('click',()=>{if(game&&!friendBattle&&(game.victory||!game.player.alive))startMatch(repeatBattleOptions(game));});
 return {fresh,shot,impact,track,wire,receive,show,reset,elimination,updateNotice,updateFeedback,resetFeedback};
})();
