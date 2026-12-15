// menu.js — menu inicial: jogar, configurar teclas e volume (salvos no navegador)

(function () {
  const menuEl = document.getElementById('menu');
  const bindList = document.getElementById('bindList');
  const volMenu = document.getElementById('volMenu');
  const volInv = document.getElementById('volInv');
  const playBtn = document.getElementById('playBtn');
  const menuBtn = document.getElementById('menuBtn');

  const BIND_DEFS = [
    { act: 'jump',    label: '🦘 Pular' },
    { act: 'crouch',  label: '🧎 Agachar' },
    { act: 'sprint', label:'🏃 Correr' },
    { act: 'wall',    label: '🧱 Parede' },
    { act: 'ramp',    label: '📐 Rampa' },
    { act: 'floor',   label: '⬜ Chão/Piso' },
    { act: 'pyramid', label: '🔺 Pirâmide' },
    { act: 'pickaxe', label: '⛏️ Picareta' },
    { act: 'map',     label: '🗺️ Mapa' },
  ];

  window.captureBind = null;

  // carrega configurações salvas
  try {
    const saved = JSON.parse(localStorage.getItem('br3d_binds') || 'null');
    if (saved) {Object.assign(binds,saved);if(!saved.sprint&&saved.crouch==='ShiftLeft')binds.crouch='ControlLeft';if(binds.crouch===binds.sprint)binds.crouch='ControlLeft';const defaults={jump:'Space',crouch:'ControlLeft',sprint:'ShiftLeft',wall:'KeyQ',ramp:'Mouse3',floor:'Mouse4',pyramid:'KeyC',pickaxe:'KeyG',map:'KeyM'};for(const k of Object.keys(defaults))if(['KeyE','KeyF','Digit0','Digit9','Numpad0','Numpad9'].includes(binds[k]))binds[k]=defaults[k];}
  } catch (e) { /* ignora config corrompida */ }
  let vol = parseFloat(localStorage.getItem('br3d_vol'));
  if (isNaN(vol)) vol = 0.7;
  volMenu.value = Math.round(vol * 100);
  if (volInv) volInv.value = Math.round(vol * 100);
  AudioSys.setVolume(vol);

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
      btn.className = 'bindBtn';
      btn.textContent = window.captureBind === def.act ? 'pressione...' : keyName(binds[def.act]);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.captureBind = def.act;
        renderBinds();
      });
      row.appendChild(label);
      row.appendChild(btn);
      bindList.appendChild(row);
    }
  }
  renderBinds();

  // captura da próxima tecla / botão do mouse
  window.addEventListener('keydown', (e) => {
    if (!window.captureBind) return;
    e.preventDefault();
    e.stopPropagation();
    if (!['Escape','KeyE','KeyF','Digit0','Digit9','Numpad0','Numpad9'].includes(e.code)) {
      binds[window.captureBind] = e.code;
      saveBinds();
    }
    window.captureBind = null;
    renderBinds();
  }, true);

  window.addEventListener('mousedown', (e) => {
    if (!window.captureBind) return;
    if (e.target.classList && e.target.classList.contains('bindBtn')) return;
    if (e.button === 0) return; // clique esquerdo é fixo (atirar)
    e.preventDefault();
    e.stopPropagation();
    binds[window.captureBind] = 'Mouse' + e.button;
    saveBinds();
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
      playBtn.disabled=true;playBtn.textContent='PREPARANDO PARTIDA…';menuEl.classList.add('preparing');
      await window.startMatchResponsive(battlePreferences(),stage=>document.getElementById('assetStatus').textContent=stage);
      if(!game?.player||game.bots.length!==BATTLE_BOTS)throw Error('Partida não inicializada por completo');
      menuEl.classList.add('hidden');
    }catch(error){
      console.error('[Battle] Falha ao iniciar partida:',error);
      if(game){disposeScene(game.scene);game=null;}
      menuEl.classList.remove('hidden');
      document.getElementById('assetStatus').textContent='Falha ao iniciar: '+error.message;
      AudioSys.startLobbyMusic();return;
    }finally{menuEl.classList.remove('preparing');playBtn.disabled=false;playBtn.textContent='▶ JOGAR';}
    canvas.tabIndex = 0; canvas.focus();
    try { canvas.requestPointerLock()?.catch(() => {}); } catch {}
  });

  // voltar ao menu (na tela de vitória/derrota)
  if (menuBtn) {
    menuBtn.addEventListener('click', () => window.quitToMenu());
  }
})();
