/* FORTZONE 2.0 · HUD de partida, marcadores, placar, seleção de modos e toque. */
const FZ2HUD=(()=>{
 const $=(t,id,html='')=>{const e=document.createElement(t);if(id)e.id=id;e.innerHTML=html;return e;},hud=document.getElementById('hud');
 const top=$('div','fzTop','<div id="fzZone"><span>Zona</span><b></b></div><div id="fzAlive"><span>Vivos</span><b></b></div><div id="fzKills"><span>Eliminações</span><b>0</b></div>');
 const goal=$('div','fzGoal'),team=$('div','fzTeam'),marks=$('div','fzMarks'),toastBox=$('div','fzToast'),bannerBox=$('div','fzBanner','<b></b><span></span>'),act=$('div','fzAct','<span></span><div><i></i></div>'),breath=$('div','fzBreath','<i></i>');
 const vit=$('div','fzVitals','<div id="fzHp"><u></u><i></i><s></s><b></b></div><div id="fzSh"><i></i></div><div id="fzSt"><i></i></div><div id="fzGear"><div data-k="helmet"></div><div data-k="vest"></div><div data-k="backpack"></div></div><div id="fzStance"></div>');
 const guns=$('div','fzGuns'),items=$('div','fzItems'),hint=$('div','fzHint'),board=$('div','fzScore');board.hidden=true;
 hud.append(marks,top,goal,team,vit,guns,items,breath,act,toastBox,bannerBox,hint,board);
 const warPanel=$('section','fz311WarHud','<div class="l a"><b></b><span></span><u><i></i></u></div><div class="c"><b></b><span></span></div><div class="l b"><b></b><span></span><u><i></i></u></div><p></p>');warPanel.hidden=true;hud.append(warPanel);
 function warHUD(p,show){
  const w=game.war;warPanel.hidden=!w||!show;if(warPanel.hidden)return;
  const placar=game.fz2Mode.score,vivos=t=>[game.player,...game.bots].filter(e=>e.alive&&e.team===t).length;
  // Placar unico: eliminacoes, vivos e o posto de cada lado na mesma linha.
  for(const t of [0,1]){const o=w.objectives[t],d=q(warPanel,t?'.b':'.a'),n=Math.round(o.progress*100);txt(q(d,'b'),placar[t]);txt(q(d,'span'),(t?'B':'A')+' · '+vivos(t)+' vivos · posto '+(o.contested?'contestado':o.attackers?'sob ataque '+n+'%':n?n+'%':'seguro'));q(d,'i').style.transform='scaleX('+(1-o.progress).toFixed(3)+')';d.classList.toggle('meu',t===p.team);d.classList.toggle('alerta',!!o.attackers);}
  txt(q(warPanel,'.c b'),FZ2Modes.clock(w.time));txt(q(warPanel,'.c span'),'até '+(w.limite||'—'));
  // Frota resumida: quantos de cada tipo estao livres para voce entrar agora.
  const nome={tank:['tanque','tanques'],jet:['jato','jatos'],helicopter:['helicóptero','helicópteros']},frota={};
  if(!(p.vehicleId>=0))for(const s of w.slots)if(s.team===p.team){const f=frota[s.kind]??={n:0,volta:1e9},o=s.vehicle;if(s.state==='waiting'||o?.destroyed)f.volta=Math.min(f.volta,Math.max(0,s.due-w.time));else if(!o?.driver)f.n++;}
  const v=Object.entries(frota).map(([k,f])=>f.n?f.n+' '+nome[k][f.n>1?1:0]+(f.n>1?' livres':' livre'):nome[k][0]+(f.volta<1e9?' volta em '+Math.ceil(f.volta)+' s':' em uso')).join('   ·   ');
  txt(q(warPanel,'p'),v);
 }

 const q=(r,s)=>r.querySelector(s),set=(e,p,v)=>{if(e.style.getPropertyValue(p)!==v)e.style.setProperty(p,v);},txt=(e,v)=>{v=String(v);if(e.textContent!==v)e.textContent=v;};
 const cards=[0,1,2,3].map(i=>{const b=$('button','','<img alt=""><u></u><span></span><b></b><small></small><div class="rl"></div>');b.type='button';b.className='fzGun';b.onclick=()=>{input.slotQueued=i;};guns.append(b);return b;});
 const STANCE={stand:'<path d="M14 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM9 10h10l2 11h-3l-1-6-.5 7 1.5 18h-4l-1-15-1 15H8l1.500-18L9 15l-1 6H5z"/>',crouch:'<path d="M12 12a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM8 20h8l4 6h4v3h-6l-3-3-1 4 6 3-1 8h-3l.500-6-7-2-3 8H3l4-11z"/>',prone:'<path d="M25 27a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 35l12-5 7 .500 2 4-7 1.500L2 39z"/>',car:'<path d="M3 26l2-7h18l2 7v9h-4v-3H7v3H3zM7 21l-1 4h16l-1-4z"/>'};
 let thumbs=new Map();
 function thumb(it){const k=JSON.stringify([it.kind,it.typeId,it.id,it.attachments,it.level]);let u=thumbs.get(k);if(u===undefined){try{u=(BattleInventoryArt.renderItem(it).match(/src="([^"]+)"/)||[])[1]||'';}catch{u='';}thumbs.set(k,u);}return u;}
 let toastT=0,bannerT=0,ghost=100,lastHp=100,lastTeam='',lastItems='',lastGear='',lastHint='';
 function toast(t){txt(toastBox,t);toastBox.classList.add('on');toastT=performance.now()+2300;}
 function banner(a,b=''){txt(q(bannerBox,'b'),a);txt(q(bannerBox,'span'),b);bannerBox.classList.add('on');bannerT=performance.now()+3400;}
 const TEAM=['#ffd300','#4fb4ff','#58d97c','#ff9340'];
 function vitals(p){
  const hp=Math.max(0,p.hp),down=p.downed,box=q(vit,'#fzHp');if(hp<lastHp)ghost=Math.max(ghost,lastHp);lastHp=hp;ghost=Math.max(hp,ghost-.9);
  set(box,'--v',hp+'%');set(box,'--g',ghost+'%');set(box,'--k',down?'#ff4b3c':hp<25?'#e5402f':hp<50?'#ffb13b':'#f4f4ef');box.classList.toggle('low',hp<16);txt(q(box,'b'),Math.ceil(hp));
  const sh=q(vit,'#fzSh');sh.classList.toggle('zero',p.shield<=0);set(sh,'--v',p.shield+'%');const st=q(vit,'#fzSt'),s=friendBattle?100:p.stamina??100;st.style.visibility=s>=99.5?'hidden':'';set(st,'--v',s+'%');st.classList.toggle('low',!!p.winded);
  const v=BattleVehicles.current(p),pose=v?'car':p.prone?'prone':p.crouching?'crouch':'stand',box2=q(vit,'#fzStance');if(box2.dataset.p!==pose){box2.dataset.p=pose;box2.innerHTML='<svg viewBox="0 0 28 42">'+STANCE[pose]+'</svg>';}
  const g=['helmet','vest','backpack'].map(k=>[p.equipmentLevel(k),k==='backpack'?p.slots.slice(2).filter(Boolean).length/(p.slots.length-2)*100:armorPercent(p.armor[k])]),key=g.map(a=>a[0]).join()+JSON.stringify(p.cosmetics?.weaponSkin);
  if(key!==lastGear){lastGear=key;for(const [i,k] of ['helmet','vest','backpack'].entries()){const e=vit.querySelector('[data-k='+k+']');e.dataset.l=g[i][0];e.innerHTML='<img alt="" src="'+BattleInventoryArt.thumbnail(k,g[i][0]||1,fortzoneGearSkin(p.cosmetics||{},k,g[i][0]))+'"><b>'+(g[i][0]||'')+'</b><em></em>';}}
  for(const [i,k] of ['helmet','vest','backpack'].entries()){const e=vit.querySelector('[data-k='+k+'] em');if(e){set(e,'--v',(g[i][0]?g[i][1]:0)+'%');set(e,'--k',k==='backpack'?'#ffd300':g[i][1]<30?'#ff5a44':'#fff');}}
 }
 function weapons(p){
  const kit=p.quickKit();for(let i=0;i<4;i++){const w=p.slots[kit[i]],c=cards[i];const empty=w?.kind!=='weapon';c.style.display=empty?'none':'';if(empty)continue;c.classList.toggle('on',kit[i]===p.activeSlot);const u=thumb(w),im=q(c,'img');if(im.getAttribute('src')!==u)im.src=u;set(c,'--r',w.color);
   const melee=weaponClass(w)==='melee';txt(q(c,'b'),melee?'':w.ammo);q(c,'b').classList.toggle('dry',!melee&&w.ammo<=Math.ceil(magazineSize(w)*.2));txt(q(c,'small'),melee?'':reserveAmmo(p,w));txt(q(c,'span'),(i+1)+' · '+w.name);txt(q(c,'u'),melee||kit[i]!==p.activeSlot?'':FZ2Combat.mode(w));set(q(c,'.rl'),'--v',w.reload>0?(1-w.reload/1.3)*100+'%':'0%');}
  const e=p.events||{},list=[],heal=s=>p.slots.filter(x=>x?.kind==='heal'&&x.stat===s).reduce((n,x)=>n+x.usesLeft,0),hp=heal('hp'),sh=heal('shield');
  if(hp)list.push(['hp',p.slots.find(x=>x?.kind==='heal'&&x.stat==='hp'),hp,keyName(binds.heal)]);if(sh)list.push(['sh',p.slots.find(x=>x?.kind==='heal'&&x.stat==='shield'),sh,keyName(binds.shield)]);
  (e.counts||[]).forEach((n,k)=>{if(n)list.push(['g'+k,makeGrenade(k),n,k===e.grenade?keyName(binds.grenade):'',e.equipped&&k===e.grenade]);});
  const key=list.map(l=>[l[0],l[2],l[3],l[4]].join(':')).join();if(key!==lastItems){lastItems=key;items.replaceChildren(...list.map(([id,it,n,k,on])=>{const b=$('button','','<img alt="'+it.name+'" src="'+thumb(it)+'"><kbd>'+k+'</kbd><b>'+n+'</b>');b.type='button';b.className=on?'on':'';b.onclick=()=>use(id);return b;}));}
 }
 function use(id){if(id==='hp')useQuickHeal('hp');else if(id==='sh')useQuickHeal('shield');else{const s=game.player.events;if(s){s.grenade=Number(id[1])||0;s.equipped=true;game.player.refreshHeld();}}}
 const V=new THREE.Vector3();
 function markers(p){
  const list=[...FZ2Modes.markers(),...BattleEvents.markers().map(m=>({x:m.x,y:(m.y??groundAt(m.x,m.z,p.pos.y+30))+1.6,z:m.z,kind:'ping',text:m.label.charAt(0)+m.label.slice(1).toLowerCase(),color:m.color}))];
  const occupied=[];while(marks.children.length<list.length)marks.append($('div'));const W=innerWidth,H=innerHeight;
  [...marks.children].forEach((e,i)=>{const m=list[i];if(!m||bigMapOpen||invOpen){e.style.display='none';return;}V.set(m.x,m.y,m.z).project(camera);const back=V.z>1;let x=(V.x*.5+.5)*W,y=(-V.y*.5+.5)*H;const longe=Math.hypot(m.x-p.pos.x,m.z-p.pos.z);if((m.kind==='drop'||m.kind==='mate'&&game.war)&&(back||x<0||x>W||y<0||m.kind==='mate'&&longe>(game.bots.length>45?38:60))){e.style.display='none';return;}if(back){x=W-x;y=H*.8;}x=clamp(x,72,W-72);y=clamp(y,80,H-150);
   const desired=y;let placed=false;
   for(let k=0;k<1+2*Math.ceil(H/54);k++){
    y=desired+(k%2?1:-1)*Math.ceil(k/2)*54;
    if(y<80||y>H-150||occupied.some(a=>Math.abs(a.x-x)<144&&Math.abs(a.y-y)<53))continue;
    occupied.push({x,y});placed=true;break;
   }
   if(!placed){e.style.display='none';return;}
   const c={mate:'#58d97c',down:'#ff4b3c',case:'#ffb52e',exit:'#3dff8a'}[m.kind]||m.color||'#fff',d=Math.round(Math.hypot(m.x-p.pos.x,m.z-p.pos.z));
   const shape=m.kind==='mate'?'<path d="M2 3h12L8 12z" fill="'+c+'"/>':m.kind==='down'?'<path d="M6 1h4v5h5v4h-5v5H6v-5H1V6h5z" fill="'+c+'"/>':'<path d="M8 1l7 7-7 7-7-7z" fill="'+c+'"/>',k=m.kind+c+m.text;if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML='<svg viewBox="0 0 16 16">'+shape+'</svg><span></span><small></small>';txt(q(e,'span'),m.text||'');}e.classList.toggle('so',m.kind==='mate'&&!!game.war&&longe>16);
   txt(q(e,'small'),d+' m');e.style.display='';e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';e.style.opacity=m.kind==='mate'&&d<8?0:1;});
 }
 function teamPanel(p){
  const m=game.fz2Mode,list=m?.size?[p,...FZ2Modes.mates()]:[];team.style.display=list.length?'':'none';const key=list.map(e=>e.name).join();if(key!==lastTeam){lastTeam=key;team.replaceChildren(...list.map((e,i)=>{const d=$('div','','<i>'+(i+1)+'</i><span></span><em></em>');set(d,'--c',TEAM[i]);txt(q(d,'span'),e.name.replace(/ \d+$/,''));return d;}));}
  list.forEach((e,i)=>{const d=team.children[i];set(d,'--h',Math.max(0,e.alive?e.hp:0)+'%');d.className=!e.alive?'dead':e.downed?'down':'';});
 }
 function score(toggle){
  if(toggle===true)board.hidden=!board.hidden;if(toggle===false)board.hidden=true;if(board.hidden||!game?.fz2Mode)return;const m=game.fz2Mode,all=[game.player,...game.bots].filter(e=>!m.size||e.team===0),val=e=>m.gun?(e.gun||0)+1:m.size?e.matchStats?.kills||0:e.score||0;all.sort((a,b)=>val(b)-val(a));
  board.innerHTML='<header></header>'+all.slice(0,m.territory?30:14).map((e,i)=>'<div class="'+(e===game.player?'me ':'')+(m.teams?'t'+e.team:'')+'"><span>'+(i+1)+'</span><span class="n"></span><b>'+val(e)+'</b><span>'+(e.deaths||0)+'</span></div>').join('');q(board,'header').textContent=m.name;board.querySelectorAll('.n').forEach((n,i)=>n.textContent=all[i].name.replace(/ \d+$/,''));
 }
 let light=null,lightScene=null;
 // 2.5: a lanterna ja nasce em cena, apagada: criar a luz ao apertar L
 // recompilava todos os shaders e travava o jogo.
 function lanterna(){if(lightScene!==game.scene){lightScene=game.scene;light=new THREE.SpotLight(0xfff3da,0,58,.42,.55,1.1);light.name='lanterna';game.scene.add(light,light.target);}}
 function flashlight(){lanterna();light.intensity=light.intensity?0:5.5;AudioSys.play('empty');toast(light.intensity?'Lanterna ligada':'Lanterna desligada');}
 function keys(e){
  const p=game?.player;if(!p?.alive||p.phase!=='playing'||e.repeat||e.ctrlKey)return false;const taken=Object.values(binds).includes(e.code);if(taken)return false;
  if(e.code==='KeyH'){FZ2Combat.toggleMode();return true;}if(e.code==='KeyL'&&!BattleVehicles.current(p)){flashlight();return true;}
  if(e.code==='KeyK'){if(!game.fz2Mode?.night&&FZ2Render.sky.night<.4){toast('Visão noturna disponível à noite');return true;}game.fz2Nvg=!game.fz2Nvg;AudioSys.play('pickup');return true;}return false;
 }
 function update(){
  const p=game?.player;if(!p)return;const now=performance.now(),m=game.fz2Mode;document.body.classList.add('fz-play');hud.classList.toggle('fzHard',!!m?.hardcore);
  if(now>toastT)toastBox.classList.remove('on');if(now>bannerT)bannerBox.classList.remove('on');
  const ground=p.phase==='playing',over=game.victory||game.matchEnded||(!p.alive&&!game.fz2Respawn),show=!over&&!invOpen&&!bigMapOpen;for(const e of [vit,guns,items])e.style.display=show&&ground&&p.alive?'':'none';top.style.display=over?'none':'';hint.style.display=show&&ground&&p.alive&&!BattleVehicles.current(p)&&game.events.time<95?'':'none';
  if(show&&p.alive&&ground){vitals(p);weapons(p);}markers(p);teamPanel(p);warHUD(p,show);
  const z=game.zone,storm=!game.training&&game.customRules?.storm!==false,zb=q(top,'#fzZone'),out=storm&&ground&&!z.contains(p.pos.x,p.pos.z);zb.style.display=storm?'':'none';if(storm){txt(q(zb,'span'),out?'FORA DA ZONA':z.state==='waiting'?'Fecha em':z.state==='shrinking'?'Fechando':'Zona final');txt(q(zb,'b'),z.state==='done'?'—':FZ2Modes.clock(z.timer));zb.className=out?'out':z.state==='shrinking'?'hot':'';}
  const alive=livingEntities().length;txt(q(top,'#fzAlive span'),m?.size?'Vivos · equipes':'Vivos');txt(q(top,'#fzAlive b'),m?.size&&m.teamsAlive?alive+' · '+m.teamsAlive:alive);q(top,'#fzAlive').style.display=m?.arena&&!m.waves||game.training?'none':'';txt(q(top,'#fzKills b'),m?.arena?p.score||0:p.matchStats?.kills||0);
  const s=over?null:FZ2Modes.status(),h=!s?'':s.a!==undefined?'<span class="a">'+s.a+'</span><span>'+s.left+'</span><span class="b">'+s.b+'</span>':'<span>'+s.text+'</span>'+(s.left?'<span>'+s.left+'</span>':'');if(goal.dataset.h!==h){goal.dataset.h=h;goal.innerHTML=h;}
  let a=m?.action;if(!a&&m?.near&&!over)a={text:'['+keyName('KeyF')+'] Reanimar '+m.near.name.replace(/ \d+$/,''),k:0};if(!a&&p.downed)a={text:'Você está caído',k:p.hp/100};if(!a&&game.fz2Respawn)a={text:'Voltando em '+Math.max(0,p.respawnAt-game.events.time).toFixed(1)+' s'+(m?.killer?' · '+m.killer.replace(/ \d+$/,'')+' eliminou você':''),k:1-(p.respawnAt-game.events.time)/3.2};act.style.display=a&&!over?'':'none';if(a){txt(q(act,'span'),a.text);set(q(act,'i'),'--v',clamp(a.k,0,1)*100+'%');q(act,'div').style.display=a.k>0?'':'none';}
  const sn=sniperAiming();breath.style.display=sn?'block':'none';if(sn)set(q(breath,'i'),'--v',FZ2Combat.breath+'%');
  // Mira abre com movimento, salto e disparo contínuo.
  document.getElementById('reticle23').hidden=!p.alive||p.phase!=='playing'||!!BattleVehicles.current(p)||invOpen||bigMapOpen||sniperAiming()||!!game.victory||!document.getElementById('matchOptionsPanel').hidden;const c=el.crosshair;c.classList.add('fzSpread');set(c,'--s',Math.min(26,FZ2Combat.spread(p)*9+FZ2Combat.kick.shake*14).toFixed(1)+'px');c.style.opacity=p.running||BattleVehicles.current(p)||standardAiming()&&!c.classList.contains('sight-dot')&&!c.classList.contains('sight-holo')?0:'';
  const k=[binds.reload,binds.inventory,binds.crouch,binds.prone].join();if(k!==lastHint){lastHint=k;hint.innerHTML=[[binds.reload,'recarregar'],['KeyH','modo de tiro'],[binds.inventory,'mochila'],[binds.crouch,'agachar · duplo toque fixa'],[binds.prone,'deitar / levantar'],['KeyL','lanterna'],['KeyT','placar']].map(([c,t])=>t+' <kbd>'+keyName(c)+'</kbd>').join('<br>');}
  if(!board.hidden)score();
  if(light&&lightScene===game.scene&&light.intensity){const y=game.camYaw,f=forwardVec(y,game.camPitch);light.position.set(p.pos.x+Math.cos(y)*-.2,p.pos.y+(p.eyeHeight??1.5)-.1,p.pos.z+Math.sin(y)*.2);light.target.position.copy(light.position).addScaledVector(f,12);light.visible=p.alive;}
  FZ2Touch.update();
 }
 return {lanterna,update,toast,banner,keys,score,use,flashlight,thumb};
})();
/* ---------- controles de toque ---------- */
const FZ2Touch=(()=>{
 const wants=(()=>{try{const v=localStorage.getItem('fz2_toque');return v==='1';}catch{}return false;})();
 const turn=document.createElement('div');turn.id='fzTurn';turn.textContent='Gire o aparelho para jogar na horizontal';if(wants)document.body.append(turn);
 const root=document.createElement('div');root.id='fzTouch';root.hidden=true;document.getElementById('hud').append(root);if(wants)document.body.classList.add('fz-touch');
 const I={bullet:'<svg viewBox="0 0 24 24"><path d="M9 21V9q0-6 3-7 3 1 3 7v12z"/></svg>',aim:'<svg viewBox="0 0 24 24"><path d="M11 1h2v5h-2zm0 17h2v5h-2zM1 11h5v2H1zm17 0h5v2h-5zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>'};
 const tap=c=>{input.keys[c]=true;setTimeout(()=>input.keys[c]=false,90);window.dispatchEvent(new KeyboardEvent('keydown',{code:c}));setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c})),90);};
 const B=[['fire',I.bullet,'Atirar',0,0],['fire2',I.bullet,'Atirar',0,0],['ads',I.aim,'Mirar',184,112],['jump','<svg viewBox="0 0 24 24"><path d="M12 2 5 10h4v5h6v-5h4zM6 19h12v2.5H6z"/></svg>','Pular',22,142],['crouch','<svg viewBox="0 0 24 24"><path d="M10 2.5a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.200zM7 9h5l3 4h4v2.500h-5.300L12 13.300V16h5v5.500h-2.500V18.500H9.500L6 21.500l-1.700-1.900L7 17z"/></svg>','Agachar',22,80],['prone','<svg viewBox="0 0 24 24"><path d="M4.500 11a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600zM8 12.500h6l8 2V17H8zM2 19h20v1.800H2z"/></svg>','Deitar',22,16],['reload','<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 7.400 5H22l-4 5-4-5h2.600A5.400 5.400 0 1 0 17 14.600l2.200 1.300A8 8 0 1 1 12 4z"/></svg>','Recarregar',86,12],['use','<svg viewBox="0 0 24 24"><path d="M9 3h2v8h1V2h2v9h1V4h2v9l2-2 1.500 1.300L16 20l-1 2H9l-4-7V8h2v3h1V3z"/></svg>','Interagir',262,132],['take','<svg viewBox="0 0 24 24"><path d="M9 3h2v8h1V2h2v9h1V4h2v9l2-2 1.500 1.300L16 20l-1 2H9l-4-7V8h2v3h1V3z"/></svg>','Pegar',262,132],['nade','<svg viewBox="0 0 24 24"><path d="M10 3h4v2h3l2 4-1.500.8L16 7.500h-1.200A7 7 0 1 1 9.200 7.500H10z"/></svg>','Granada',150,12],['heal','<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>','Curar',214,12],['bag','<svg viewBox="0 0 24 24"><path d="M9 5V3.500h6V5a5 5 0 0 1 4 5v11H5V10a5 5 0 0 1 4-5zm-1 8v5h8v-5z"/></svg>','Mochila',-14,10],['cam','<svg viewBox="0 0 24 24"><path d="M12 5c5 0 8.500 4 10 7-1.500 3-5 7-10 7S3.500 15 2 12c1.500-3 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>','Trocar câmera',-72,10],['mapa','','Abrir mapa',0,0],['sair','<svg viewBox="0 0 24 24"><path d="M6 6h12l2.500 5v7H18v-2H6v2H3.500v-7zM7.200 8l-1.300 3h12.200l-1.300-3z"/></svg>','Veículo',262,192]];
 const btn={};
 function build(){
  root.innerHTML='<div class="pad"></div><div class="look"></div><div id="fzStick"><i></i></div>';const pad=root.children[0],look=root.children[1],knob=root.querySelector('#fzStick i');
  let sid=null,ox=0,oy=0;const release=()=>{sid=null;for(const k of ['moveForward','moveBack','moveLeft','moveRight','sprint'])input.keys[binds[k]]=false;for(const k of ['throttle','reverse','left','right'])input.keys[FleetControls.keys[k]]=false;knob.style.transform='';};
  pad.addEventListener('pointerdown',e=>{sid=e.pointerId;ox=e.clientX;oy=e.clientY;pad.setPointerCapture(sid);});
  pad.addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;const dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy),k=Math.min(1,46/(d||1));knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)';const on=d>12,x=dx/(d||1),y=dy/(d||1),K=input.keys;K[binds.moveForward]=on&&y<-.38;K[binds.moveBack]=on&&y>.38;K[binds.moveLeft]=on&&x<-.38;K[binds.moveRight]=on&&x>.38;K[binds.sprint]=on&&d>64&&y<-.5;const F=FleetControls.keys;if(BattleVehicles.current(game.player)){K[F.throttle]=on&&y<-.3;K[F.reverse]=on&&y>.3;K[F.left]=on&&x<-.3;K[F.right]=on&&x>.3;}});
  for(const n of ['pointerup','pointercancel'])pad.addEventListener(n,e=>{if(e.pointerId===sid)release();});
  const drag=(el)=>{let id=null,px=0,py=0;el.addEventListener('pointerdown',e=>{id=e.pointerId;px=e.clientX;py=e.clientY;el.setPointerCapture(id);});el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;turnView((e.clientX-px)*2.1,(e.clientY-py)*2.1);px=e.clientX;py=e.clientY;});for(const n of ['pointerup','pointercancel'])el.addEventListener(n,e=>{if(e.pointerId===id)id=null;});};
  drag(look);
  for(const [id,icon,label,r,b] of B){const e=document.createElement('button');e.type='button';e.innerHTML=icon;e.setAttribute('aria-label',label);e.className=id;if(r||b)e.style.cssText=r<0?'left:calc('+-r+'px + env(safe-area-inset-left));top:'+b+'px':'right:calc('+r+'px + env(safe-area-inset-right));bottom:'+b+'px';btn[id]=e;root.append(e);e.addEventListener('pointerdown',ev=>{ev.preventDefault();press(id,true);});for(const n of ['pointerup','pointercancel'])e.addEventListener(n,()=>press(id,false));if(id==='fire')drag(e);}
 }
 function turnView(dx,dy){if(!canCaptureGameMouse())return;const s=.0026*(Number(localStorage.getItem('br3d_sensitivity'))||100)/100*(sniperAiming()?.35:standardAiming()?.7:1);if(game.player.phase==='bus'){game.flightView.yaw-=dx*s;game.flightView.pitch=clamp(game.flightView.pitch-dy*s,-1,1);return;}game.camYaw-=dx*s;game.camPitch=clamp(game.camPitch-dy*s,-1.15,1.3);}
 function press(id,down){
  const p=game?.player;if(!p)return;btn[id]?.classList.toggle('hot',down);
  if(id==='fire'||id==='fire2'){if(down&&BattleEvents.equipped(p)){BattleEvents.request({kind:'grenade'});return;}input.mouseDown=down;return;}
  if(id==='crouch'){if(game.player.pos.y<-.87){input.keys[binds.crouch]=down;return;}if(down)pressStance(game.player,'crouch',performance.now(),true);btn.crouch.classList.toggle('hot',stanceIntent(game.player,'crouch'));btn.prone.classList.toggle('hot',stanceIntent(game.player,'prone'));return;}
  if(id==='prone'){if(down)pressStance(game.player,'prone');btn.prone.classList.toggle('hot',stanceIntent(game.player,'prone'));btn.crouch.classList.toggle('hot',stanceIntent(game.player,'crouch'));return;}
  if(id==='use'){input.keys['KeyF']=down;if(down)input.interactQueued=true;return;}
  if(!down)return;
  if(id==='ads'){if(scopeHeld)releaseSniper();else if(sniperEligible()||standardAimEligible()){scopeHeld=true;scopeItem=p.weapon;scopeZoom=sightPower(scopeItem)||1;}btn.ads.classList.toggle('hot',scopeHeld);return;}
  if(id==='jump'){if(p.phase==='glider')input.cutGliderQueued=true;else input.jumpQueued=true;}
  else if(id==='take')input.pickupQueued=true;else if(id==='reload')BattleEvents.request({kind:'reload'});else if(id==='nade'){if(BattleEvents.equipped(p))BattleEvents.request({kind:'cycle'});else BattleEvents.request({kind:'equip'});}
  else if(id==='heal')useQuickHeal(p.hp<75?'hp':'shield');else if(id==='bag')toggleInventory();else if(id==='cam')tap(binds.camera);else if(id==='mapa')toggleBigMap();else if(id==='sair')input.vehicleAction='drive';
 }
 function update(){
  if(!wants)return;if(!root.firstChild)build();const p=game.player,on=(p.alive||game.fz2Respawn)&&!invOpen&&!bigMapOpen&&!game.victory&&!game.matchEnded&&document.getElementById('matchOptionsPanel').hidden;root.hidden=!on;if(!on)return;
  const v=BattleVehicles.current(p),air=p.phase!=='playing';for(const k of ['ads','fire','fire2','crouch','prone','reload','nade','heal'])btn[k].style.display=v||air?'none':'';btn.sair.style.display=v||BattleVehicles.nearby(p,true)?'':'none';btn.take.style.display=game.interactTarget?.kind==='pickup'?'':'none';btn.use.style.display=game.interactTarget&&game.interactTarget.kind!=='pickup'||game.fz2Mode?.near?'':'none';btn.jump.textContent=p.phase==='bus'?'SALTAR':p.phase==='freefall'?'ABRIR':'PULAR';
 }
 return {get on(){return wants},update,press};
})();
/* ---------- seleção de modos e central do jogador ---------- */
(()=>{
 const menu=document.getElementById('menu'),card=document.createElement('button');card.type='button';card.id='modeCard';document.getElementById('arenaCard').after(card);
 const pop=document.createElement('section');pop.id='fzModes';pop.hidden=true;pop.setAttribute('aria-label','Modos de jogo');menu.append(pop);
 const tam=document.createElement('div');tam.id='abTamanho';tam.hidden=true;tam.setAttribute('role','group');tam.setAttribute('aria-label','Tamanho dos times');card.after(tam);
 for(const id of Object.keys(FZ311War.TAMANHOS)){const b=document.createElement('button');b.type='button';b.dataset.ab=id;b.textContent=id.replace('x','×');b.onclick=()=>{FZ311War.escolhe(id);paint();};tam.append(b);}
 const paint=()=>{const m=FZ2Modes.MODES[FZ2Modes.selected],ab=FZ2Modes.selected==='territorial';tam.hidden=!ab;menu.classList.toggle('modoAB',ab);for(const b of tam.children)b.setAttribute('aria-pressed',String(b.dataset.ab===FZ311War.escolhido));if(ab!==(paint.ab??false)){paint.ab=ab;window.FZLobbyMapa?.();}card.innerHTML='<span></span><i>❯</i><small></small>';card.querySelector('span').textContent=m.name;card.querySelector('small').textContent=m.text;};
 function open(){
  const groups=[...new Set(Object.values(FZ2Modes.MODES).map(m=>m.group))];pop.innerHTML='<header><h2>Modos de jogo</h2><button type="button" data-x>Fechar</button></header><div class="body"></div><footer><span>Dificuldade dos bots</span></footer>';const body=pop.querySelector('.body');
  for(const g of groups){const h=document.createElement('h3');h.textContent=g;const grid=document.createElement('div');grid.className='grid';for(const [id,m] of Object.entries(FZ2Modes.MODES))if(m.group===g){const b=document.createElement('button');b.type='button';b.dataset.mode2=id;b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=m.name.replace('Battle Royale · ','');b.querySelector('span').textContent=m.text;b.setAttribute('aria-pressed',String(id===FZ2Modes.selected));b.onclick=()=>{FZ2Modes.select(id);if(id==='territorial')document.querySelector('[data-lobby-mode=solo]')?.click();window.fzMatchMode='normal';document.querySelector('#gameModes [data-mode=normal]')?.click();paint();pop.hidden=true;};grid.append(b);}body.append(h,grid);}
  const f=pop.querySelector('footer');for(const [id,l] of Object.entries(FZ2Bots.LEVELS)){const b=document.createElement('button');b.type='button';b.textContent=l.label;b.setAttribute('aria-pressed',String(id===FZ2Bots.level()));b.onclick=()=>{try{localStorage.setItem('fz2_dificuldade',id);}catch{}for(const x of f.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));};f.append(b);}
  pop.querySelector('[data-x]').onclick=()=>pop.hidden=true;pop.hidden=false;
 }
 card.onclick=open;paint();window.FZ2ModePicker={open,paint};
 addEventListener('keydown',e=>{if(e.key==='Escape')pop.hidden=true;});
 const obs=new MutationObserver(()=>{if(!menu.classList.contains('hidden')){document.body.classList.remove('fz-play');FZ2HUD.score(false);}});obs.observe(menu,{attributes:true,attributeFilter:['class']});
})();
