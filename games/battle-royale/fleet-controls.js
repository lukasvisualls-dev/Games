// Context bindings are local. Peers exchange intentions, never keyboard codes.
const FleetControls=(()=>{
 const defaults={drive:'KeyF',ride:'KeyG',throttle:'KeyW',reverse:'KeyS',left:'KeyA',right:'KeyD',brake:'Space',boost:'ShiftLeft',horn:'KeyK',lights:'KeyL',fill:'KeyR',up:'ArrowUp',down:'ArrowDown'};
 const labels={drive:'Dirigir / sair',ride:'Entrar como passageiro',throttle:'Acelerar',reverse:'Frear / ré',left:'Virar à esquerda',right:'Virar à direita',brake:'Freio de mão',boost:'Potência extra',horn:'Buzina',lights:'Faróis',fill:'Abastecer / interromper',up:'Planador · subir',down:'Planador · descer'};
 for(let i=1;i<=6;i++){defaults['seat'+i]='Ctrl+Digit'+i;labels['seat'+i]='Assento '+i+(i===1?' · motorista':'');}
 const storage='fz-fleet-controls-v1',keys={...defaults},actions=Object.keys(defaults);
 const canon=s=>s.replace(/^ShiftRight$/,'ShiftLeft').replace(/^ControlRight$/,'ControlLeft');
 const conflict=(id,key)=>actions.some(k=>k!==id&&keys[k]===key);
 function valid(key){return typeof key==='string'&&/^(Ctrl\+)?(Key[A-Z]|Digit\d|Arrow(Left|Right|Up|Down)|ShiftLeft|ControlLeft|Space)$/.test(key);}
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  if(saved&&actions.every(k=>valid(saved[k]))&&new Set(actions.map(k=>saved[k])).size===actions.length)for(const k of actions)keys[k]=saved[k];
 }catch{}
 function reconcile(){
  const reserved=['map','camera','inventory','heal','shield','interact'].map(id=>canon(binds[id]));
  for(const k of actions)if(reserved.includes(keys[k])){
   const alt=Array.from('KLYTOIBNMHJZAXCVQWEFDSG',l=>'Key'+l).find(code=>!reserved.includes(code)&&!conflict(k,code));
   if(alt)keys[k]=alt;
  }
 }
 function reset(){Object.assign(keys,defaults);try{localStorage.removeItem(storage);}catch{}}
 function label(id){return keys[id].split('+').map(k=>k==='Ctrl'?'Ctrl':keyName(k)).join('+');}
 function capture(id,e){
  const code=canon(e.code),key=(e.ctrlKey&&code!=='ControlLeft'?'Ctrl+':'')+code;
  if(!valid(key)||['map','camera','inventory','heal','shield','interact'].some(k=>key===binds[k]))return 'Tecla reservada. Escolha outra.';
  if(conflict(id,key))return 'Essa tecla já está em uso nos veículos.';
  keys[id]=key;try{localStorage.setItem(storage,JSON.stringify(keys));}catch{return 'Controle alterado apenas nesta sessão.';}
  return 'Controle do veículo salvo.';
 }
 function held(k){
  const [prefix,main]=keys[k].split('+'),c=main||prefix;
  return !!((!main||input.keys.ControlLeft||input.keys.ControlRight)&&(input.keys[c]||c==='ShiftLeft'&&input.keys.ShiftRight||c==='ControlLeft'&&input.keys.ControlRight));
 }
 function sample(){
  const cmd={};for(const k of ['throttle','reverse','left','right','brake','boost','up','down'])cmd[k]=held(k);
  if(FortzoneSettings.get('boostMode')==='toggle')cmd.boost=!!input.boostOn;
  cmd.sensitivity=FortzoneSettings.get('steering')/100;
  return cmd;
 }
 function remote(data){
  const cmd={};for(const k of ['throttle','reverse','left','right','brake','boost','up','down'])cmd[k]=data?.[k]===true;
  cmd.sensitivity=Number.isFinite(data?.sensitivity)?Math.min(1.5,Math.max(.5,data.sensitivity)):1;
  return cmd;
 }
 function press(e,p){
  if(p.phase!=='playing'||invOpen||bigMapOpen)return false;
  const v=BattleVehicles.current(p),code=canon(e.code),k=actions.find(a=>keys[a]===((e.ctrlKey&&code!=='ControlLeft'?'Ctrl+':'')+code));
  if(!v&&(!(k==='drive'||k==='ride')||!BattleVehicles.nearby(p)||p.healing))return false;
  if(!k)return false;
  e.preventDefault();input.keys[e.code]=true;
  if(!e.repeat){
   if(k==='boost')input.boostOn=!input.boostOn;
   if(['drive','ride','lights','horn','fill'].includes(k)||k.startsWith('seat'))input.vehicleAction=k;
  }
  return true;
 }
 function prompt(node,text,seated){
  if(seated){node.textContent=text;return;}
  if(node.dataset.label===text&&node.querySelector('.fleetChoice'))return;
  node.dataset.label=text;
  const name='',choices=text.split('\n');
  node.replaceChildren(document.createTextNode(name));
  for(const choice of choices){
   const row=document.createElement('div'),key=document.createElement('kbd'),icon=document.createElement('i');
   const split=choice.indexOf('] ');
   if(split<0){row.textContent=choice;node.append(row);continue;}
   row.className='fleetChoice';key.textContent=choice.slice(1,split);
   icon.className='steeringIcon';
   icon.setAttribute('aria-hidden','true');
   row.append(key);if(choice.endsWith('Dirigir'))row.append(icon);row.append(document.createTextNode(choice.slice(split+2)));node.append(row);
  }
 }
 function render(root,redraw){
  const title=document.createElement('strong');title.className='fleetKeysTitle';title.textContent='Veículos · terra, água e ar';root.append(title);
  for(const id of actions){
   const row=document.createElement('div'),btn=document.createElement('button'),name=document.createElement('span');
   row.className='bindRow';name.textContent=labels[id];btn.type='button';btn.className='bindBtn';btn.dataset.fleetBind=id;
   btn.textContent=window.captureBind==='fleet:'+id?'pressione...':label(id);
   btn.onclick=e=>{e.stopPropagation();window.captureBind='fleet:'+id;redraw();};
   row.append(name,btn);root.append(row);
  }
 }
 return {keys,reconcile,label,press,prompt,render,reset,capture,sample,remote,actions};
})();
