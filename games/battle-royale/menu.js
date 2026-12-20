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
    { act: 'crouch',  label: '🧎 Agachar' },
    { act: 'prone', label: 'Deitar / rastejar (segurar)' },
    { act: 'sprint', label:'🏃 Correr' },
    { act: 'wall',    label: '🧱 Parede' },
    { act: 'ramp',    label: '📐 Rampa' },
    { act: 'floor',   label: '⬜ Chão/Piso' },
    { act: 'pyramid', label: '🔺 Pirâmide' },
    { act: 'map',     label: '🗺️ Mapa' },
    {act:'pickup',label:'Coletar itens'}, {act:'interact',label:'Interagir / baús / veículos'},
    {act:'inventory',label:'Abrir / fechar inventário'}, {act:'slot1',label:'Arma 1'}, {act:'slot2',label:'Arma 2'},
    {act:'heal',label:'Usar bandagem / kit médico'}, {act:'shield',label:'Usar escudo'}, {act:'camera',label:'Alternar câmera'},{act:'contract',label:'Aceitar contrato'},{act:'ping',label:'Marcação tática'},{act:'grenadeCycle',label:'Alternar granada'},{act:'grenade',label:'Equipar granada'},{act:'reload',label:'Recarregar arma'},
  ];

  window.captureBind = null;

  // carrega configurações salvas
  try {
    const saved = JSON.parse(localStorage.getItem('br3d_binds') || 'null');
    if(saved&&typeof saved==='object'){
      const merged={...defaultBinds};
      const schema=localStorage.getItem('br3d_control_schema'),migrate=!['2','3'].includes(schema),grenadeMigration=schema!=='3';
      const selected=new Map(),pending=[];
      // Reserve requested controls during one-time migration. Keep other valid
      // assignments; reassign only collisions, preferring their original defaults.
      const order=['grenade','ping','reload',...BIND_DEFS.map(d=>d.act).filter(a=>!['grenade','ping','reload'].includes(a))];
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
  try{saveBinds();localStorage.setItem('br3d_control_schema','3');}catch{}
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
    if(/^Mouse/.test(code)&&!['jump','wall','ramp','floor','pyramid','map','crouch','sprint','ping'].includes(act))return false;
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
    AudioSys.init();
    AudioSys.setVolume(parseFloat(localStorage.getItem('br3d_vol')) || 0.7);
    AudioSys.startLobbyMusic();
  }
  menuEl.addEventListener('pointerdown', ensureLobbyMusic);
  window.addEventListener('keydown', ensureLobbyMusic, { once: false });

  // jogar
  playBtn.addEventListener('click', async () => {
    if(matchPreparing)return;
    if(!battleBridgeCompatible()){playBtn.disabled=true;playBtn.textContent='Atualize o JARVIS para 2.1.276';return;}
    AudioSys.init();
    AudioSys.setVolume(parseFloat(localStorage.getItem('br3d_vol')) || 0.7);
    AudioSys.stopLobbyMusic();
    try {
      playBtn.disabled=true;playBtn.textContent='PREPARANDO PARTIDA…';menuEl.classList.add('preparing');beginGameMouseCapture();
      const mode=window.fzMatchMode||'normal';await window.startMatchResponsive({...battlePreferences(),ranked:mode==='ranked',...(mode==='arcade'?{customRules:{bots:75,storm:true,building:false}}:{})},stage=>document.getElementById('assetStatus').textContent=stage);
      if(!game?.player||game.bots.length!==BATTLE_BOTS)throw Error('Partida não inicializada por completo');
      menuEl.classList.add('hidden');
    }catch(error){
      console.error('[Battle] Falha ao iniciar partida:',error);
      if(game){disposeScene(game.scene);game=null;}
      menuEl.classList.remove('hidden');
      document.getElementById('assetStatus').textContent='Falha ao iniciar: '+error.message;
      AudioSys.startLobbyMusic();return;
    }finally{menuEl.classList.remove('preparing');playBtn.disabled=false;playBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3L22 12 5 21Z" fill="currentColor"/></svg> JOGAR';finishGameMouseCapture();}
  });

  document.getElementById('customPlay').addEventListener('click',async()=>{if(matchPreparing||friendBattle||!battleBridgeCompatible())return;const button=document.getElementById('customPlay');button.disabled=true;try{AudioSys.init();AudioSys.stopLobbyMusic();menuEl.classList.add('preparing');beginGameMouseCapture();const rules=normalizeCustomRules({bots:Number(document.getElementById('customBots').value),storm:document.getElementById('customStorm').checked,building:document.getElementById('customBuilding').checked});await startMatchResponsive({...battlePreferences(),customRules:rules},stage=>document.getElementById('assetStatus').textContent=stage);if(!game?.customRules||game.bots.length!==rules.bots)throw Error('Partida personalizada não inicializada');menuEl.classList.add('hidden');}catch(e){console.error(e);if(game)window.quitToMenu();document.getElementById('assetStatus').textContent='Falha ao iniciar partida personalizada.';}finally{button.disabled=false;menuEl.classList.remove('preparing');finishGameMouseCapture();}});
  document.getElementById('eventTraining').addEventListener('click',async()=>{if(matchPreparing||friendBattle||playBtn.disabled&&document.getElementById('assetStatus').textContent.includes('Preparando'))return;try{AudioSys.init();AudioSys.stopLobbyMusic();menuEl.classList.add('preparing');beginGameMouseCapture();await window.startMatchResponsive({...battlePreferences(),mapId:'classic',training:true},stage=>document.getElementById('assetStatus').textContent=stage);if(!game?.training)throw Error('Treino não iniciado');menuEl.classList.add('hidden');}catch(e){console.error(e);if(game)window.quitToMenu();}finally{menuEl.classList.remove('preparing');finishGameMouseCapture();}});
  // voltar ao menu (na tela de vitória/derrota)
  if (menuBtn) {
    menuBtn.addEventListener('click', () => window.quitToMenu());
  }
})();

