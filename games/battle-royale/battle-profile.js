// Local profile and progression. Uses the existing persisted br3d_stats record; no wallet or remote leaderboard mutation.
const BattleProfile=(()=>{
 const $=id=>document.getElementById(id),key='br3d_stats';
 const avatars=['◈','★','⚡','♜','✦','⬡'],backgrounds=['auto','classic','tropical','islands','serra'];
 const goals=[['first','Primeira batalha','Complete uma partida','Recruta',s=>s.matches>=1],['ten','Veterano','Complete 10 partidas','Veterano',s=>s.matches>=10],['win','Primeira vitória','Vença uma partida','Vencedor',s=>s.wins>=1],['five','Campeão','Vença 5 partidas','Campeão',s=>s.wins>=5],['kills','Especialista','Elimine 25 adversários','Especialista',s=>s.kills>=25],['survive','Sobrevivente','Sobreviva 30 minutos no total','Sobrevivente',s=>s.seconds>=1800],['rank','Elite','Conquiste 1500 RP','Elite',s=>s.rp>=1500],['damage','Precisão de combate','Cause 5000 de dano','Combatente',s=>s.damage>=5000]];
 const count=n=>Number.isFinite(Number(n))?Math.max(0,Math.min(1e9,Math.floor(Number(n)))):0;
 const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const load=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
 function normalize(s,d=new Date()){
  const x=s.profile&&typeof s.profile==='object'?s.profile:{},today=day(d),season=today.slice(0,7);
  const p={nick:typeof x.nick==='string'?x.nick.slice(0,24):'',avatar:avatars.includes(x.avatar)?x.avatar:avatars[0],title:typeof x.title==='string'?x.title:'',background:backgrounds.includes(x.background)?x.background:'auto',xp:x.xp===undefined?count(s.matches)*100+count(s.wins)*150:count(x.xp),kills:count(x.kills),seconds:count(x.seconds),damage:count(x.damage),daily:x.daily?.date===today?{date:today,matches:count(x.daily.matches),kills:count(x.daily.kills),claimed:Array.isArray(x.daily.claimed)?x.daily.claimed.filter(i=>i===0||i===1):[]}: {date:today,matches:0,kills:0,claimed:[]},season:x.season?.id===season?{id:season,rp:count(x.season.rp),wins:count(x.season.wins),matches:count(x.season.matches),claimed:x.season.claimed===true}:{id:season,rp:0,wins:0,matches:0,claimed:false}};
  return p;
 }
 const metrics=(s,p)=>({matches:count(s.matches),wins:count(s.wins),rp:count(s.rankPoints),kills:p.kills,seconds:p.seconds,damage:p.damage});
 const unlocked=(s,p)=>goals.filter(a=>a[4](metrics(s,p)));
 const level=p=>Math.floor(p.xp/500)+1;
 function record(s,won,match,placement,rpGain,d=new Date()){
  const p=normalize(s,d),kills=count(match?.kills),seconds=count(match?.seconds),damage=count(match?.damage);
  p.xp+=100+Math.min(75,kills)*25+(won?150:placement<=10?50:0);
  p.kills+=kills;p.seconds+=seconds;p.damage+=damage;p.daily.matches++;p.daily.kills+=kills;p.season.matches++;p.season.wins+=won?1:0;p.season.rp+=count(rpGain);s.profile=p;return p;
 }
 function save(s,p){s.profile=p;localStorage.setItem(key,JSON.stringify(s));refresh();}
 function claim(s,i,d=new Date()){const p=normalize(s,d);if(![0,1].includes(i)||p.daily.claimed.includes(i)||(i===0?p.daily.matches<2:p.daily.kills<5))return false;p.daily.claimed.push(i);p.xp+=i===0?150:250;s.profile=p;return true;}
 function claimSeason(s,d=new Date()){const p=normalize(s,d);if(p.season.claimed||p.season.rp<500)return false;p.season.claimed=true;p.xp+=500;s.profile=p;return true;}
 function applyBackground(){const p=normalize(load()),home=document.querySelector('[data-lobby-panel="home"]');if(home&&p.background!=='auto')home.style.setProperty('--lobby-scene','url("assets/map-previews/'+p.background+'.webp")');}
 const make=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 function refresh(){if(!$('profileNick'))return;const s=load(),p=normalize(s),done=unlocked(s,p),valid=done.some(a=>a[3]===p.title),title=valid?p.title:'Sem título';$('profileCardName').textContent=(p.nick?'@'+p.nick:'Jogador local')+' · '+title;$('profileCardAvatar').textContent=p.avatar;$('profileCardLevel').textContent='Nível '+level(p)+' · '+p.xp+' XP';$('profileNick').value=p.nick;$('profileAvatar').value=p.avatar;$('profileBackground').value=p.background;$('profileLevel').textContent='Nível '+level(p)+' · '+p.xp+' XP';$('profileXp').value=p.xp%500;$('profileRank').textContent=BattleEvents.rankName(count(s.rankPoints))+' · '+count(s.rankPoints)+' RP';$('profileTitles').replaceChildren(new Option('Sem título',''),...done.map(a=>new Option(a[3],a[3])));$('profileTitles').value=valid?p.title:'';const root=$('profileTrophies');root.replaceChildren();for(const a of goals){const yes=done.includes(a),el=make('article','','profileTrophy');el.dataset.unlocked=String(yes);el.append(make('strong',(yes?'🏆 ':'◇ ')+a[1]),make('small',a[2]),make('span',yes?'Conquistado':'Bloqueado'));root.append(el);}
  $('profileAchievementCount').textContent=done.length+'/'+goals.length+' conquistas';
  $('profileSeason').textContent=p.season.id+' · '+p.season.rp+' RP · '+p.season.wins+' vitórias · '+p.season.matches+' partidas';
  $('profileSeasonClaim').disabled=p.season.claimed||p.season.rp<500;$('profileSeasonClaim').textContent=p.season.claimed?'Recompensa recebida':'Resgatar 500 XP · 500 RP';
  const daily=$('profileDaily');daily.replaceChildren();for(const [i,name,value,max]of [[0,'Complete 2 partidas',p.daily.matches,2],[1,'Faça 5 eliminações',p.daily.kills,5]]){const row=make('div','','profileDailyRow'),label=make('span',name+' · '+Math.min(value,max)+'/'+max),b=make('button',p.daily.claimed.includes(i)?'Resgatado':'Resgatar '+(i===0?150:250)+' XP','lobbySecondary');b.type='button';b.disabled=value<max||p.daily.claimed.includes(i);b.onclick=()=>{const now=load();if(claim(now,i))save(now,now.profile);};row.append(label,b);daily.append(row);}
  let stats=$('profileCombatStats');
  if(!stats){stats=make('article','','lobbyCard');stats.id='profileCombatStats';document.querySelector('.profileGrid').append(stats);}
  const m=metrics(s,p),ratio=(n,d)=>d?(n/d).toFixed(2):'—';
  stats.replaceChildren(make('h3','ESTATÍSTICAS DE COMBATE'));
  for(const [label,value] of [['Partidas',m.matches],['Vitórias',m.wins],['Taxa de vitória',m.matches?(100*m.wins/m.matches).toFixed(1)+'%':'—'],['Eliminações',m.kills],['Eliminações por partida',ratio(m.kills,m.matches)],['Dano acumulado',m.damage],['Sobrevivência total',Math.floor(m.seconds/60)+' min']]){
   const row=make('div','','profileDailyRow');row.append(make('small',label),make('strong',String(value)));stats.append(row);
  }
  const history=Array.isArray(s.rankHistory)?s.rankHistory.filter(Boolean).slice(0,10):[];
  const chart=make('div','','fzChart');
  stats.append(make('h3','ELIMINAÇÕES POR PARTIDA'));
  if(!history.length)stats.append(make('p','O gráfico aparece após sua primeira partida.'));
  else{
   const high=Math.max(1,...history.map(h=>count(h.kills)));
   for(const h of [...history].reverse()){
    const bar=make('span',String(count(h.kills)));bar.style.height=12+70*count(h.kills)/high+'%';bar.title='#'+count(h.placement)+' · '+h.mode;chart.append(bar);
   }
   stats.append(chart,make('small','Da mais antiga à mais recente'));
   const list=make('details','');list.append(make('summary','Histórico de partidas'));
   for(const h of history){const row=make('div','','profileDailyRow');row.append(make('strong','#'+count(h.placement)+' · '+h.mode),make('span',count(h.kills)+' elim. · '+count(h.rp)+' RP'));list.append(row);}
   stats.append(list);
  }
  applyBackground();
 }
 function init(){const sel=$('profileAvatar');for(const a of avatars)sel.add(new Option(a,a));const bg=$('profileBackground');for(const [id,label]of [['auto','Mapa selecionado'],['classic','Clássico'],['tropical','Tropical'],['islands','Ilhas'],['serra','Vale dos cenários']])bg.add(new Option(label,id));$('profileSave').addEventListener('click',()=>{const s=load(),p=normalize(s);p.nick=$('profileNick').value.trim().replace(/^@+/,'').slice(0,24);p.avatar=avatars.includes(sel.value)?sel.value:p.avatar;p.title=unlocked(s,p).some(a=>a[3]===$('profileTitles').value)?$('profileTitles').value:'';p.background=backgrounds.includes(bg.value)?bg.value:'auto';save(s,p);if(p.background==='auto'){const map=battlePreferences().mapId;document.querySelector('[data-lobby-panel="home"]').style.setProperty('--lobby-scene','url("assets/map-previews/'+map+'.webp")');}});$('profileSeasonClaim').onclick=()=>{const s=load();if(claimSeason(s))save(s,s.profile);};refresh();}
 return {init,refresh,record,normalize,unlocked,claim,claimSeason,level,applyBackground};
})();

