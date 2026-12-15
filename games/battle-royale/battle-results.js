// Match-only telemetry. Never modifies wallet, persistent wins or game damage.
const BattleResults=(()=>{
 const fresh=()=>({kills:0,damage:0,received:0,shots:0,hits:0,heads:0,heals:0,seconds:0,distance:0,placement:0,byWeapon:{}});
 const stats=p=>p?.matchStats;
 const weaponName=id=>id==='pickaxe'?'Picareta':WEAPON_TYPES.find(w=>w.id===id)?.name||'Outros';
 const row=(s,id)=>s.byWeapon[id]??=( {damage:0,kills:0} );
 function shot(p,n){const s=stats(p);if(s)s.shots+=n;}
 function impact(target,source,amount,id,head,dead){
  const r=stats(target),s=stats(source);if(r)r.received+=amount;
  if(!s||source===target||amount<=0)return;
  s.damage+=amount;if(dead)s.kills++;
  if(id&&id!=='pickaxe'){s.hits++;if(head)s.heads++;}
  const w=row(s,id||'pickaxe');w.damage+=amount;if(dead)w.kills++;
 }
 function track(p,dt){const s=stats(p);if(!s||!p.alive)return; s.seconds+=dt;
  if(p.phase==='playing'&&p.lastStatsPos){const d=Math.hypot(p.pos.x-p.lastStatsPos.x,p.pos.z-p.lastStatsPos.z);if(d<=Math.max(2,dt*50))s.distance+=d;}
  p.lastStatsPos=p.phase==='playing'?{x:p.pos.x,z:p.pos.z}:null;
 }
 function wire(p){return stats(p);}
 function receive(p,s){
  if(!s||typeof s!=='object'||!s.byWeapon||typeof s.byWeapon!=='object')return false;
  const out=fresh();for(const k of Object.keys(out).filter(k=>k!=='byWeapon')){if(!Number.isFinite(s[k])||s[k]<0||s[k]>1e8)return false;out[k]=s[k];}
  if(out.hits>out.shots||out.heads>out.hits||out.placement>77)return false;
  for(const id of ['pickaxe',...WEAPON_TYPES.map(w=>w.id)]){const w=s.byWeapon[id];if(!w)continue;if(!Number.isFinite(w.damage)||!Number.isFinite(w.kills)||w.damage<0||w.kills<0||w.damage>1e8||w.kills>77)return false;out.byWeapon[id]={damage:w.damage,kills:w.kills};}
  p.matchStats=out;return true;
 }
 const fmt=n=>Math.round(n).toLocaleString('pt-BR'),time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
 let shownGame=null,shownWon=null,tab='summary';
 const get=id=>document.getElementById(id);
 function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
 function metric(label,value,icon){const e=node('div','resultMetric');e.append(node('span','resultIcon',icon),node('strong','',value),node('small','',label));return e;}
 function line(label,value){const e=node('div','resultLine');e.append(node('span','',label),node('strong','',value));return e;}
 function render(g){
  const p=g.player,s=p.matchStats||fresh(),won=g.victory,root=get('resultContent');root.replaceChildren();
  for(const b of document.querySelectorAll('[data-result-tab]'))b.setAttribute('aria-pressed',String(b.dataset.resultTab===tab));
  if(tab==='summary'){
   const grid=node('div','resultGrid');grid.append(metric('Eliminações',fmt(s.kills),'✦'),metric('Dano causado',fmt(s.damage),'⚡'),metric('Sobrevivência',time(s.seconds),'◷'),metric('Precisão',s.shots?fmt(s.hits/s.shots*100)+'%':'—','◎'),metric('Acertos na cabeça',fmt(s.heads),'⊕'),metric('Moedas N',(p.nCoinCollected||0)+'/10','N'));root.append(grid);
  }else if(tab==='combat'){
   const panel=node('div','resultPanel');panel.append(node('h3','','DESEMPENHO DE COMBATE'));
   const entries=Object.entries(s.byWeapon).filter(([,v])=>v.damage||v.kills).sort((a,b)=>b[1].damage-a[1].damage);
   if(!entries.length)panel.append(node('p','resultMuted','Nenhum dano registrado contra adversários.'));
   for(const [id,v]of entries){panel.append(line(weaponName(id),fmt(v.damage)+' de dano · '+fmt(v.kills)+' eliminações'));const bar=node('div','resultBar'),fill=node('div');fill.style.width=(s.damage?Math.min(100,v.damage/s.damage*100):0)+'%';bar.append(fill);panel.append(bar);}
   panel.append(line('Projéteis disparados',fmt(s.shots)),line('Projéteis acertados',fmt(s.hits)),line('Dano recebido',fmt(s.received)),line('Distância percorrida',(s.distance/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' km'),line('Itens de cura usados',fmt(s.heals)),node('small','resultMuted','Precisão por projétil; escopetas disparam múltiplos balins.'));
   root.append(panel);
  }else{
   const panel=node('div','resultPanel resultReward');panel.append(node('div','resultCoin','N'),node('strong','resultAmount','+'+(p.nCoinCollected||0)+' N'),node('p','','Moedas coletadas nesta partida (já contabilizadas pelo jogo)'));
   const bar=node('div','resultBar'),fill=node('div');fill.style.width=(p.nCoinCollected||0)*10+'%';bar.append(fill);panel.append(bar,line('Moedas encontradas',(p.nCoinCollected||0)+'/10'),line('Resultado',won?'Vitória':'Eliminação'));root.append(panel);
  }
 }
 function show(g){
  if(shownGame===g&&shownWon===g.victory)return;
  shownGame=g;shownWon=g.victory;tab='summary';
  const p=g.player,won=g.victory,s=p.matchStats||fresh();
  get('resultMedal').textContent=won?'🏆':'◆';get('resultRank').textContent='#'+(won?1:s.placement||g.playerPlacement||'—')+' / '+(g.bots.length+(friendBattle?2:1));
  get('resultContext').textContent=(BATTLE_MAPS[g.mapId]?.name||'Battle Royale')+' · '+(friendBattle?'Dupla':'Solo');
  get('resultDetails').hidden=false;get('resultReplay').hidden=!!friendBattle;
  get('resultDuoHint').hidden=!friendBattle;
  if(invOpen)toggleInventory(false);if(bigMapOpen)toggleBigMap(false);document.exitPointerLock?.();input.keys={};input.mouseDown=false;
  get('lockHint').classList.add('hidden');render(g);
 }
 function reset(){shownGame=null;shownWon=null;get('resultDetails').hidden=true;get('menuBtn').hidden=false;}
 document.getElementById('resultTabs').addEventListener('click',e=>{const b=e.target.closest('[data-result-tab]');if(b&&shownGame){tab=b.dataset.resultTab;render(shownGame);}});
 document.getElementById('resultReplay').addEventListener('click',()=>{if(game&&!friendBattle&&(game.victory||!game.player.alive))startMatch();});
 return {fresh,shot,impact,track,wire,receive,show,reset};
})();
