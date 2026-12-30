const Lab308=(()=>{
 const fields={homes:'Casas novas · sobrados',trees:'Árvores',grass:'Mato e flores',land:'Geometria do terreno',build:'Construções',props:'Objetos de cenário',cars:'Veículos',shadow:'Sombras',fog:'Neblina',volume:'Neblina volumétrica',collision:'Colisões de cenário'};
 const $=s=>document.getElementById('fps'+s),num=n=>Math.min(75,Math.max(0,Math.round(Number(n)||0)));
 let a;
 function init(play){
 document.head.insertAdjacentHTML('beforeend',`<style>
 #fpsPanel{position:fixed;z-index:10020;top:4vh;left:14px;color:#e6edf4;font:14px/1.35 system-ui,sans-serif;width:min(276px,82vw);border:1px solid #506471;background:#08131ef5;border-radius:10px;box-shadow:0 6px 22px #0005;max-height:92vh;overflow:auto;pointer-events:auto}
 #fpsPanel header,#fpsPanel label,#fpsLaunch{display:flex;align-items:center;justify-content:space-between;gap:6px}
 #fpsPanel header{padding:10px 12px;background:#102637;color:#ffce54;font-weight:800;cursor:pointer}
 #fpsPanel section,#fpsLaunch{padding:10px 12px}#fpsPanel label{min-height:28px;cursor:pointer;border-top:1px solid #ffffff12}
 #fpsPanel input[type=checkbox]{width:17px;height:17px;accent-color:#50dfbd}
 #fpsPanel button,#fpsLaunch button,#fpsPanel select,#fpsPanel input[type=number],#fpsLaunch input{font:600 13px system-ui;color:white;background:#233a4c;border:1px solid #486174;border-radius:5px;cursor:pointer;padding:5px 7px}
 #fpsPanel button:hover,#fpsLaunch button:hover{border-color:#ffce54}#fpsPanel input[type=number],#fpsLaunch input{width:54px}
 #fpsPanel small,#fpsLaunch small{display:block;color:#bfd1dc;font-size:12px}
 #fpsStats{padding:8px 12px;font-variant-numeric:tabular-nums;color:#80f6da;font-size:17px;font-weight:bold}
 #fpsPanel [hidden],#fpsPanel[hidden]{display:none!important}
 #fpsPanel footer,#fpsQuick{display:flex;gap:5px;margin:6px 0}#fpsPanel footer button,#fpsQuick button{flex:1}
 #fpsLaunch{background:#102638;border-left:3px solid #ffc343;margin:6px 0;flex-wrap:wrap;color:white}
 #fpsPanel #fpsRun,#fpsLaunch button{color:#08131e;background:#ffcd56}
 #fpsPanel.compact{pointer-events:none;width:215px;opacity:.9}#fpsPanel.compact header{pointer-events:auto}
 </style>`);
 $('Launch').querySelector('button').onclick=()=>{if(document.getElementById('playBtn').disabled)return;BattleMenu.home();play('lab308')};
 const panel=document.createElement('aside');panel.id='fpsPanel';panel.hidden=true;
 panel.innerHTML='<header id="fpsHead">COSTA · TESTE FPS <button>F8</button></header><div id="fpsStats"></div><section id="fpsBody"><small id="fpsCompare"></small><label>Limite de bots <input type="number" min="0" max="75" id="fpsBots"></label><div id="fpsQuick">'+[0,1,10,25,50,75].map(n=>'<button>'+n+'</button>').join('')+'</div>'+Object.entries(fields).map(([k,s])=>'<label>'+s+'<input type="checkbox" id="fps'+k+'"></label>').join('')+'<label>Distância<select id="fpsFar"><option value="0">Original</option>'+[300,600,1200,2400,4000].map(n=>'<option value="'+n+'">'+n+' m</option>').join('')+'</select></label><small>Ferrovia ausente desde 3.0.6. O chão continua sustentando o jogador.</small><footer><button id="fpsReset">Restaurar</button><button id="fpsRun">Jogar · F8</button></footer><small id="fpsMsg"></small></section>';
 document.body.append(panel);
 $('Head').onclick=$('Run').onclick=toggle;
 $('Bots').onchange=e=>bots(num(e.target.value));
 $('Quick').onclick=e=>{if(e.target.tagName==='BUTTON')bots(+e.target.textContent)};
 $('Far').onchange=e=>{a.far=+e.target.value;reset()};
 for(const k in fields)$(k).onchange=e=>{
 if(!e.target.checked&&k==='cars'&&BattleVehicles.current(a.g.player)){e.target.checked=true;$('Msg').textContent='Desembarque antes de desligar.';return}
 a[k]=e.target.checked;reset()
 };
 $('Reset').onclick=()=>defaults(75);
 window.addEventListener('keydown',e=>{
 if(!a||matchPreparing)return;
 if(e.code==='F8'||(a.open&&e.code==='Escape')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();return}
 if(a.open&&panel.contains(e.target))e.stopImmediatePropagation();
 },true);
 panel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})
 }
 function toggle(){
 if(!a||bigMapOpen||invOpen)return;
 const open=a.open=!a.open;
 $('Panel').classList.toggle('compact',!open);$('Body').hidden=!open;
 if(open){document.exitPointerLock();input.keys={};input.mouseDown=false;syncGameMouse()}else captureGameMouse()
 }
 function reset(){
 if(a.avg){a.ref=a.avg;a.avg=0}
 a.ms=a.frames=0;a.skip=2;
 $('Compare').textContent=a.ref?'Anterior · '+a.ref.toFixed(1)+' FPS':'Aguardando primeira medição';
 $('Stats').textContent='Medindo…'
 }
 function bots(n){
 const g=a.g;
 for(let i=0;i<a.pool.length;i++){
 const b=a.pool[i];
 if(i>=n){
 if(!b.labPaused){b.labAlive=b.alive;b.alive=false;b.labPaused=true}
 b.mesh.visible=b.shadow.visible=false;b.tag.sprite.visible=false
 }else if(b.labPaused){
 b.alive=b.labAlive;b.labPaused=false;
 if(b.alive&&b.phase==='bus'&&g.bus.done)b.startAir(g.bus.group.position)
 }
 }
 g.bots=a.pool.slice(0,n);g.botLOD.count=n;
 for(const b of g.bots)if(b.target?.labPaused)b.target=null;
 $('Bots').value=n;reset()
 }
 function defaults(n){
 for(const k in fields)a[k]=$(k).checked=true;
 a.far=0;$('Far').value='0';$('Msg').textContent='Desmarque para desligar. A partida continua.';bots(n)
 }
 function start(g){
 a=g.lab;a.g=g;a.pool=g.bots.slice();a.groups={};
 for(const k in fields)a.groups[k]=new Set();
 const add=(k,o)=>{if(o)a.groups[k].add(o)};
 for(const o of g.scene.children){
 const s=o.name||'';
 if(o.userData.lab308)add(o.userData.lab308,o);
 else if(s==='Terreno')add('land',o);
 else if(s.startsWith('Costa · prado'))add('grass',o);
 else if(s==='Costa · arquitetura')add('build',o);
 else if(s==='Costa · modelo'||s==='Costa · rochas')add('props',o);
 else if(s.includes('biomas e fauna'))for(const c of o.children)if(c.isGroup&&c.children.some(x=>x.isInstancedMesh))add('grass',c);
 }
 for(const o of g.props||[])if(!o.userData.lab308)add(o.userData.labBuilding?'build':'props',o);
 for(const v of g.vehicles)add('cars',v.group);
 $('Panel').hidden=false;$('Panel').classList.remove('compact');$('Body').hidden=false;
 a.open=true;defaults(num($('Initial').value))
 }
 function render(fn,elapsed){
 const g=a.g,hidden=[],fog=g.scene.fog,sh=renderer.shadowMap.enabled;
 try{
 for(const k in a.groups)if(!a[k])for(const o of a.groups[k])if(o.visible){hidden.push(o);o.visible=false}
 if(!a.volume&&g.detail300?.haze?.visible){hidden.push(g.detail300.haze);g.detail300.haze.visible=false}
 if(!a.fog)g.scene.fog=null;
 if(!a.shadow)renderer.shadowMap.enabled=false;
 fn()
 }finally{
 for(const o of hidden)o.visible=true;
 g.scene.fog=fog;renderer.shadowMap.enabled=sh
 }
 if(a.skip>0){a.skip--;return}
 if(document.hidden||elapsed>3000)return;
 a.frames++;a.ms+=elapsed;
 if(a.ms>=1500){
 a.avg=1000*a.frames/a.ms;
 $('Stats').textContent=a.avg.toFixed(1)+' FPS · '+(a.ms/a.frames).toFixed(1)+' ms';
 $('Compare').textContent=(a.ref?'Anterior '+a.ref.toFixed(1)+' FPS · ':'')+g.bots.filter(b=>b.alive).length+' bots vivos';
 a.frames=a.ms=0
 }
 }
 function close(g){if(a?.g!==g)return;g.bots=a.pool;a=null;$('Panel').hidden=true}
 return {init,start,render,close}
})();
