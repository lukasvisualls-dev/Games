// menu.js — menu inicial: jogar, configurar teclas e volume (salvos no navegador)

(function () {
  const menuEl = document.getElementById('menu');
  const bindList = document.getElementById('bindList');
  const volMenu = document.getElementById('volMenu');
  const volInv = document.getElementById('volInv');
  const playBtn = document.getElementById('playBtn');
  const menuBtn = document.getElementById('menuBtn');

  const BIND_DEFS = [
    {act:'moveForward',label:'Mover para frente'},{act:'moveBack',label:'Mover para trás'},
    {act:'moveLeft',label:'Mover à esquerda'},{act:'moveRight',label:'Mover à direita'},
    { act: 'jump',    label: '🦘 Pular' },
    { act: 'crouch',  label: 'Agachar (segurar / duplo toque fixa)' },
    { act: 'prone', label: 'Deitar / levantar (alternar)' },
    { act: 'sprint', label:'🏃 Correr' },
    {act:'freeLook',label:'Visão livre (segurar)'},
    {act:'leanLeft',label:'Inclinar à esquerda'},
    { act: 'map',     label: '🗺️ Mapa' },
    {act:'pickup',label:'Coletar itens (F abre portas e contêineres)'}, {act:'interact',label:'Inclinar à direita'},
    {act:'inventory',label:'Abrir / fechar inventário'}, {act:'slot1',label:'Arma 1'}, {act:'slot2',label:'Arma 2'},
    {act:'heal',label:'Usar bandagem / kit médico'}, {act:'shield',label:'Usar escudo'}, {act:'contract',label:'Aceitar contrato'},{act:'ping',label:'Marcação tática'},{act:'grenadeCycle',label:'Alternar granada'},{act:'grenade',label:'Equipar granada'},{act:'reload',label:'Recarregar arma'},
  ];

  window.captureBind = null;

  // carrega configurações salvas
  try {
    const saved = JSON.parse(localStorage.getItem('br3d_binds') || 'null');
    if(saved&&typeof saved==='object'){
      const merged={...defaultBinds};
      const schema=localStorage.getItem('br3d_control_schema'),migrate=!['2','3','4'].includes(schema),grenadeMigration=!['3','4'].includes(schema);
      if(schema!=='4'){if(saved.crouch==='ControlLeft'&&!Object.values(saved).includes('KeyC'))saved.crouch='KeyC';if(saved.prone==='KeyX'&&!Object.values(saved).includes('KeyZ'))saved.prone='KeyZ';}
      const selected=new Map(),pending=[];
      // Reserve requested controls during one-time migration. Keep other valid
      // assignments; reassign only collisions, preferring their original defaults.
      const order=['freeLook','leanLeft','grenade','ping','reload',...BIND_DEFS.map(d=>d.act).filter(a=>!['freeLook','leanLeft','grenade','ping','reload'].includes(a))];
      for(const act of order){
        const code=(migrate&&['ping','reload'].includes(act)||grenadeMigration&&['grenade'].includes(act))?defaultBinds[act]:saved[act]||defaultBinds[act];
        if(typeof code==='string'&&validBinding(act,code)&&!selected.has(canonicalBind(code))){merged[act]=code;selected.set(canonicalBind(code),act);}else pending.push(act);
      }
      for(const act of pending){
        const code=[defaultBinds[act],...Object.values(defaultBinds),...Array.from('BHIKLNOXYZ',k=>'Key'+k)].find(c=>validBinding(act,c)&&!selected.has(canonicalBind(c)));
        if(!code)throw Error('Sem tecla disponível');
        merged[act]=code;selected.set(canonicalBind(code),act);
      }
      Object.assign(binds,merged);
    }
  } catch (e) { /* ignora config corrompida */ }
  FleetControls.reconcile();
  try{saveBinds();localStorage.setItem('br3d_control_schema','4');}catch{}
  let vol = parseFloat(localStorage.getItem('br3d_vol'));
  if (isNaN(vol)) vol = 0.7;
  volMenu.value = Math.round(vol * 100);
  if (volInv) volInv.value = Math.round(vol * 100);
  AudioSys.setVolume(vol);

  function canonicalBind(code){return code.replace(/^Numpad([09])$/,'Digit$1').replace(/^ShiftRight$/,'ShiftLeft').replace(/^ControlRight$/,'ControlLeft');}
  function validBinding(act,code){
    if(['Escape','KeyP','Mouse0','Mouse2','MetaLeft','MetaRight','F5','F11','F12'].includes(code))return false;
    if(code==='KeyR'&&act!=='reload')return false;
    if(code==='Mouse1'&&act!=='ping')return false;
    if(!/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Space|Tab|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Arrow(Up|Down|Left|Right)|Mouse[134]|F[1-4]|F[6-9]|F10)$/.test(code))return false;
    if(/^Mouse/.test(code)&&!['jump','leanLeft','freeLook','map','crouch','sprint','ping'].includes(act))return false;
    return true;
  }
  function setBinding(act,code){
    const status=document.getElementById('bindStatus');
    if(['map','camera','inventory','heal','shield','interact'].includes(act)&&Object.values(FleetControls.keys).includes(code)){if(status)status.textContent='Tecla reservada nos veículos.';return;}
    if(!validBinding(act,code)){if(status)status.textContent='Tecla reservada ou incompatível. Escolha outra.';return;}
    const other=BIND_DEFS.find(d=>d.act!==act&&canonicalBind(binds[d.act])===canonicalBind(code));
    if(other){if(status)status.textContent='Tecla já usada em '+other.label+'. Escolha outra.';return;}
    binds[act]=code;saveBinds();if(status)status.textContent='Controle atualizado e salvo neste dispositivo.';
  }
  function saveBinds() {
    localStorage.setItem('br3d_binds', JSON.stringify(binds));
  }

  function renderBinds() {
    bindList.innerHTML = '';
    for (const def of BIND_DEFS) {
      const row = document.createElement('div');
      row.className = 'bindRow';
      const label = document.createElement('span');
      label.textContent = def.label;
      const btn = document.createElement('button');
      btn.className = 'bindBtn';btn.type='button';btn.dataset.bind=def.act;
      btn.textContent = window.captureBind === def.act ? 'pressione...' : keyName(binds[def.act]);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.captureBind = def.act;const status=document.getElementById('bindStatus');if(status)status.textContent='Pressione a nova tecla ou Esc para cancelar.';
        renderBinds();
      });
      row.appendChild(label);
      row.appendChild(btn);
      bindList.appendChild(row);
    }
    FleetControls.render(bindList,renderBinds);
  }
  renderBinds();
  document.querySelector('[data-lobby-panel="settings"] .lobbyConfirm')?.addEventListener('click',()=>{window.captureBind=null;saveBinds();renderBinds();});
  document.getElementById('resetBinds')?.addEventListener('click',()=>{window.captureBind=null;FleetControls.reset();Object.assign(binds,defaultBinds);saveBinds();renderBinds();const status=document.getElementById('bindStatus');if(status)status.textContent='Controles padrão restaurados.';});

  // captura da próxima tecla / botão do mouse
  window.addEventListener('keydown', (e) => {
    if (!window.captureBind) return;
    e.preventDefault();
    e.stopPropagation();
    if(window.captureBind.startsWith('fleet:')&&e.code!=='Escape'){
      if(e.code.startsWith('Control')&&window.captureBind.startsWith('fleet:seat'))return;
      const status=FleetControls.capture(window.captureBind.slice(6),e);
      document.getElementById('bindStatus').textContent=status;
    }else if(e.code!=='Escape')setBinding(window.captureBind,e.code);else{const status=document.getElementById('bindStatus');if(status)status.textContent='Alteração cancelada.';}
    window.captureBind = null;
    renderBinds();
  }, true);

  window.addEventListener('mousedown', (e) => {
    if (!window.captureBind) return;
    if(window.captureBind.startsWith('fleet:'))return;
    if (e.target.classList && e.target.classList.contains('bindBtn')) return;
    if (e.button === 0) return; // clique esquerdo é fixo (atirar)
    e.preventDefault();
    e.stopPropagation();
    setBinding(window.captureBind,'Mouse'+e.button);
    window.captureBind = null;
    renderBinds();
  }, true);

  // volume (menu e inventário sincronizados)
  function onVol(v) {
    const f = v / 100;
    AudioSys.setVolume(f);
    localStorage.setItem('br3d_vol', String(f));
    volMenu.value = v;
    if (volInv) volInv.value = v;
  }
  volMenu.addEventListener('input', () => onVol(+volMenu.value));
  if (volInv) volInv.addEventListener('input', () => onVol(+volInv.value));

  // música de lobby: navegador só permite áudio depois de uma interação,
  // então ela começa no primeiro clique/tecla dentro do menu
  function ensureLobbyMusic() {
    if (menuEl.classList.contains('hidden')) return;
    void AudioSys.unlock();
    const saved=localStorage.getItem('br3d_vol');
    AudioSys.setVolume(saved===null||!Number.isFinite(Number(saved))?.7:Math.max(0,Math.min(1,Number(saved))));
    AudioSys.startLobbyMusic();
  }
  menuEl.addEventListener('pointerdown', ensureLobbyMusic);
  window.addEventListener('keydown', ensureLobbyMusic, { once: false });

  // Both the primary button and the timer operate on a single job.
  const meter=document.getElementById('loadingMatch'),message=meter.querySelector('span'),time=meter.querySelector('time');
  const original=playBtn.innerHTML,links=document.getElementById('rivalLink');
  let current=null,localRoom=null;
  function begin(label,stop){
    const job=current={at:performance.now(),stop};
    document.getElementById('lobbyStatusSlot').classList.remove('error');
    playBtn.disabled=true;playBtn.setAttribute('aria-busy','true');
    meter.hidden=false;message.textContent=label;menuEl.classList.add('preparing');
    for(const el of menuEl.querySelectorAll('.lobbyHeader,#gameModes,#arenaCard,#perspectives,.lobbyModes,.lobbyCharacter'))el.inert=true;
    const update=()=>{
      const secs=Math.floor((performance.now()-job.at)/1000);
      const value=[Math.floor(secs/60),secs%60].map(n=>String(n).padStart(2,'0')).join(':');
      if(time.textContent!==value)time.textContent=value;
    };
    update();job.interval=setInterval(update,250);return job;
  }
  function end(job){
    if(!job||job!==current)return;
    current=null;clearInterval(job.interval);meter.hidden=links.hidden=true;links.replaceChildren();
    menuEl.classList.remove('preparing');
    for(const el of menuEl.querySelectorAll('[inert]'))el.inert=false;
    playBtn.removeAttribute('aria-busy');playBtn.innerHTML=original;window.BattleMenu?.refreshPlay();
  }
  function cancel(){
    const job=current;if(!job)return;
    job.stop();end(job);
    if(matchPreparing)playBtn.disabled=true;
    AudioSys.startLobbyMusic();
  }
  document.getElementById('smallCancel').onclick=cancel;
  window.MatchLoad={
    get busy(){return !!current;},cancel,
    join(stop){
      if(current?.waiting){current.stop=stop;current.waiting=false;links.hidden=true;return current;}
      if(current)return null;
      window.BattleMenu.home();
      document.querySelector('[data-lobby-mode=duo]').click();
      return begin('Conectando ao rival…',stop);
    },
    status(job,label){if(current===job)message.textContent=label;},end
  };
  function localPair(room,role){
    const pipe=new BroadcastChannel('fortzone.local.'+room);
    let session,closed=false;
    const close=(notify=true)=>{
      if(closed)return;closed=true;
      if(notify)pipe.postMessage({close:true});
      pipe.close();session?.close();localRoom=null;window.leavePreviewRoom=null;
      closeMatchOptions();if(invOpen)toggleInventory(false);
      AudioSys.startLobbyMusic();
    };
    pipe.onmessage=({data})=>{if(data.close)close(false);else session?.receive(data);};
    localRoom={close};window.leavePreviewRoom=close;
    session=JarvisFriendMultiplayer.connect({role,room,name:role==='host'?'Anfitrião':'Convidado',remoteName:'Rival',
      send:async(kind,body)=>pipe.postMessage({room,kind,body}),onEnd:close});
    window.addEventListener('pagehide',()=>close(),{once:true});
  }
  function waitRival(){
    if(window.parent!==window){AudioSys.startLobbyMusic();BattleMenu.rivals();return;}
    const job=begin('Aguardando rival…',()=>localRoom?.close());
    job.waiting=true;links.hidden=false;
    {
      const room=crypto.randomUUID();
      const a=document.createElement('a');a.href='#rival='+room;a.target='_blank';a.rel='noopener';
      a.textContent='Abrir segunda janela para teste local';
      links.append(a);localPair(room,'host');links.hidden=false;
    }
  }
  window.joinLocalRival=()=>{
    const match=location.hash.match(/^#rival=([a-f0-9-]{36})$/);
    if(match&&window.top===window&&window.__jarvisGameReady&&!current){
      history.replaceState(null,'',location.pathname+location.search);localPair(match[1],'guest');
    }
  };
  window.fortzoneRules=function(mode=window.fzMatchMode){
    if(mode==='arcade')return {bots:75,storm:true,building:false};
    if(mode==='custom')return normalizeCustomRules({bots:Number(document.getElementById('customBots').value),
      storm:document.getElementById('customStorm').checked,building:false});
    return null;
  };
  Lab308.init(play);async function play(mode){
    if(current){cancel();return;}
    if(matchPreparing||friendBattle||!battleBridgeCompatible()||playBtn.disabled)return;
    void AudioSys.unlock();AudioSys.stopLobbyMusic();window.fzMatchMode=mode==='lab308'?'normal':mode;
    if(window.fzTeam==='duo'&&mode!=='training'&&mode!=='lab308'){waitRival();return;}
    const controller=new AbortController(),{signal}=controller;
    const job=begin('Preparando partida…',()=>controller.abort());
    const options={...battlePreferences(),ranked:mode==='ranked',customRules:fortzoneRules(mode),mode:mode==='normal'?FZ2Modes.selected:mode==='ranked'?'classico':undefined};
    if(mode==='lab308')Object.assign(options,{lab308:true,mapId:'costa',mode:'classico',ranked:false,customRules:{bots:75,storm:true,building:false}});if(mode==='training')Object.assign(options,{training:true,mapId:'costa'});
    try{
      await startMatchResponsive(options,label=>MatchLoad.status(job,label),signal);
      signal.throwIfAborted();
      if(!game?.player||game.mapId!==options.mapId||game.bots.length!==expectedBots(game.training,game.customRules))throw Error('Partida incompleta');
      menuEl.classList.add('hidden');end(job);if(game.lab){mouseCapturePreparing=false;Lab308.start(game);syncGameMouse()}else finishGameMouseCapture();
    }catch(error){
      if(game)window.quitToMenu();
      end(job);window.BattleMenu?.refreshPlay();AudioSys.startLobbyMusic();
      if(!signal.aborted){console.error(error);document.getElementById('lobbyStatusSlot').classList.add('error');document.getElementById('assetStatus').textContent='Falha ao iniciar partida. '+error.message;}
    }
  }
  playBtn.addEventListener('click',()=>play(window.fzMatchMode||'normal'));
  document.getElementById('customPlay').onclick=()=>{BattleMenu.home();play('custom');};
  // voltar ao menu (na tela de vitória/derrota)
  if (menuBtn) {
    menuBtn.addEventListener('click', () => window.quitToMenu());
  }
})();

