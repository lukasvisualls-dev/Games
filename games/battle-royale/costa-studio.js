// Costa Boreal • independent, declarative solo map layers
const CostaStudio=(()=>{
const types={select:'Selecionar / mover',house:'Casa',cabin:'Cabana',apartments:'Prédio',warehouse:'Galpão',barn:'Celeiro',factory:'Fábrica',shop:'Loja',school:'Escola',church:'Igreja',ruin:'Ruína',clinic:'Clínica',workshop:'Oficina',cargo:'Contêiner',station:'Posto',fence:'Cerca',wall:'Muro',road:'Asfalto',dirt:'Terra',tree:'Árvore',forest:'Bosque',bush:'Arbusto',grass:'Mato',raise:'Elevar',lower:'Escavar',level:'Aplainar',lake:'Lago',river:'Rio',snow:'Neve',lava:'Vulcânico',woods:'Bioma florestal',plain:'Campo',sedan25:'Sedã',hatch25:'Hatch',coupe25:'Cupê',van25:'Van',offroad25:'Off-road',suv25:'SUV',chest:'Baú',fuzil:'M4',sniper:'AWM',grenade:'Granada',spawn:'Início do jogador',bot:'Pouso de bot',relocate:'Mover prédio original',remove:'Retirar prédio original'};
const designs={
  'post-rail':'Cerca com portão',worm:'Cerca zigue-zague',hybrid:'Cerca mista',stake:'Estacas cruzadas',palisade:'Paliçada',estateFence:'Grade residencial',polygonal:'Muro de pedras',vineyardWall:'Muro de vinhedo',terraceRail:'Guarda-corpo',
  clothesline:'Varal',gardenPortal:'Portal de jardim',gazebo:'Coreto',arcade:'Arcada',playFrame:'Brinquedo',labyrinth:'Labirinto',basin:'Tanque',edging:'Borda de canteiro',waterMill:'Moinho de água',
  driveway:'Entrada de garagem',platform:'Plataforma',roadJunction:'Cruzamento',roundabout:'Rotatória',culvert:'Bueiro',hillside:'Caminho de encosta',ramp:'Rampa',boulders:'Rochas'
 };
 const speciesNames=['Abeto azul','Pinheiro silvestre','Lariço','Bétula','Araucária','Carvalho','Bordo japonês','Abeto norueguês','Salgueiro','Acácia','Cedro do Atlas','Baobá'];
 const species=Object.fromEntries(speciesNames.map((s,i)=>['grove'+i,s]));
Object.assign(types,designs,species);const buildings=Object.keys(types).slice(1,13),lines=['fence','road','dirt','wall','river'],soil=['raise','lower','level','lake','river'],biomes=['snow','lava','woods','plain'];
const key='fortzone.costa.studio.v1',clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let draft=[],active=[],undo=[],redo=[],current=-1,name='Minha Costa',panel,layer,launch,mode='',pos,anchor,drag,keys={},az=0,pitch=-.64,land=new Map(),bio=new Map(),original=[],last;
const valid=n=>Number.isFinite(n)&&Math.abs(n)<=15980;
function check(data){
 if(data?.map!=='costa'||data.version!==1||!Array.isArray(data.items)||data.items.length>1500)throw Error('Mapa incompatível ou acima de 1.500 operações');
 let cost=0;
 return data.items.map(({t,x,z,X,Z,r,h,a,v,color})=>{
 if(!Object.hasOwn(types,t)||t==='select'||![x,z,X,Z].every(valid)||(!lines.includes(t)&&(x!==X||z!==Z))||![r,h,a,v].every(Number.isFinite)||r<1||r>240||h<1||h>100||Math.abs(a)>360||v<0||v>100||!Number.isInteger(v))throw Error('Objeto inválido');
 cost+=lines.includes(t)?Math.hypot(X-x,Z-z)/4+1:buildings.includes(t)||t==='station'?60:['forest','grass'].includes(t)?v:4;
 if(cost>18000)throw Error('Reduza a quantidade de objetos ou o comprimento das linhas');
 return {t,x,z,X,Z,r,h,a,v,color:typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color)?color:''};
 });
}
function documentOf(items=draft){return {map:'costa',version:1,items}}
function index(map,o){
 const {x,z,X,Z,r}=o;
 for(let i=Math.floor((Math.min(x,X)-r)/128);i<=Math.floor((Math.max(x,X)+r)/128);i++)
 for(let j=Math.floor((Math.min(z,Z)-r)/128);j<=Math.floor((Math.max(z,Z)+r)/128);j++){
 const k=i*512+j;if(!map.has(k))map.set(k,[]);map.get(k).push(o)}
}
function distance(o,x,z){
 const u=o.X-o.x,w=o.Z-o.z,k=clamp(((x-o.x)*u+(z-o.z)*w)/(u*u+w*w||1),0,1);
 return Math.hypot(x-o.x-u*k,z-o.z-w*k)
}
function begin(m){
 mode=m||'';active=m?check(documentOf()):[];original=[];land.clear();bio.clear();
 for(const o of active){
 if(soil.includes(o.t))index(land,o);
 if(biomes.includes(o.t))index(bio,o);
 }
}
function height(x,z,y){
 if(!land.size)return y;
 for(const o of land.get(Math.floor(x/128)*512+Math.floor(z/128))||[]){
 const k=clamp(1-distance(o,x,z)/o.r,0,1),f=k*k*(3-2*k);
 if(o.t==='raise'||o.t==='lower')y+=(o.t==='raise'?1:-1)*o.h*f;
 else y+=((o.t==='level'?o.h:-o.h)-y)*Math.min(1,3*f)
 }
 return clamp(y,-120,450)
}
function region(x,z,b){
 if(!bio.size)return b;
 for(const o of bio.get(Math.floor(x/128)*512+Math.floor(z/128))||[])if(distance(o,x,z)<=o.r)b={snow:+(o.t==='snow'),lava:+(o.t==='lava'),forest:+(o.t==='woods')};
 return b
}
function omit(s){
 if(!mode)return false;
 original.push({x:s.x,z:s.z,t:s.kind||'house',a:s.f===-1?180:0,v:(s.serial||0)%24});
 return active.some(o=>o.t==='remove'&&Math.hypot(o.x-s.x,o.z-s.z)<.1)
}
function segments(o,fn){
 const d=Math.hypot(o.X-o.x,o.Z-o.z),n=Math.max(1,Math.ceil(d/4));
 for(let i=0;i<n;i++)fn(o.x+(o.X-o.x)*(i+.5)/n,o.z+(o.Z-o.z)*(i+.5)/n,d/n,Math.atan2(o.X-o.x,o.Z-o.z))
}
let env,makeNative,unit,colors;
const structure=t=>buildings.includes(t)||t==='cargo'||t==='station';
function paint(root,color){
 if(!color)return;
 const cache=new Map();
 function tint(m){
  if(!m?.color)return m;
  if(!cache.has(m)){const c=m.clone();c.userData.studioTint=true;c.color.set(color);cache.set(m,c)}
  return cache.get(m)
 }
 root.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(tint):tint(n.material)})
}
function populate(e,fn,registry){
 env=e;makeNative=fn;unit=new THREE.BoxGeometry();colors=new Map();
 if(mode!=='test')return;
 for(const o of active){
  const {x,z,t}=o;
  if(t==='chest')e.chestSpots.push({x,z,y:arenaMeshHeight(x,z)+.15});
  if(t.endsWith('25')||['chest','grenade','fuzil','sniper','bot','spawn','remove'].includes(t)||soil.includes(t)||biomes.includes(t))continue;
  const obj=object(o,registry);
  e.scene.add(obj)
 }
}
function material(m){
 if(typeof m!=='number')return m;
 if(!colors.has(m))colors.set(m,new THREE.MeshStandardMaterial({color:m}));
 return colors.get(m)
}
function object(o,registry,thumb=false){
 const {x,z,t,v,r,h}=o,theta=lines.includes(t)?0:o.a*Math.PI/180,C=Math.cos(theta),S=Math.sin(theta);
 const y=thumb?0:arenaMeshHeight(x,z);
 const root=new THREE.Group(),bounds=[],batches=new Map();
 root.name='Costa • '+t;
 root.position.set(x,y,z);root.rotation.y=lines.includes(t)?0:theta;
 function batch(m,shape,matrix){
  m=material(m);
  const key=m.uuid+shape.uuid;
  if(!batches.has(key))batches.set(key,{m,shape,spots:[]});
  const spot={mat:matrix};batches.get(key).spots.push(spot);return spot
 }
 const piece=(m,X,Y,Z,w,H,d,rx=0,ry=0,rz=0,geo=unit)=>batch(m,geo,env.mtx(X,Y,Z,w,H,d,rx,ry,rz));
 function solid(X,Y,Z,w,H,d,flags){
  const b={X,Y,Z,w,H,d,...flags};bounds.push(b);return b
 }
 function prop(id,X,Y,Z,H,ang=0,collide=true){
  const model=env.models[id];if(!model)return;
  const s=H/model.size.y,mat=env.mtx(X,Y,Z,s,s,s,0,ang);
  for(const p of model.parts)batch(p.material,p.geometry,mat.clone().multiply(p.transform));
  if(collide)solid(X,Y,Z,model.size.x*s*.88,H,model.size.z*s*.88)
 }
 const wx=(u,w)=>x+C*u+S*w,wz=(u,w)=>z-S*u+C*w;
 const ground=(u,w)=>thumb?0:arenaMeshHeight(wx(u,w),wz(u,w))-y;
 if(Object.hasOwn(designs,t)||Object.hasOwn(species,t)){
  for(const {geo,m} of Costa32.models(t))piece(m,0,0,0,1,1,1,0,0,0,geo);
  if(registry)Costa32.bounds(t,solid)
 }else if(structure(t)){
  const kit=makeNative(o,{piece,solid,prop,root});
  if(registry){
   const seen=new Set(),transform=p=>{if(!p||seen.has(p))return;seen.add(p);const X=p.x,Z=p.z;p.x=wx(X,Z);p.z=wz(X,Z);if(Number.isFinite(p.y))p.y+=y};
   for(const list of ['doors','lootSpots','houses','buildings','containers']){
    const dst=registry[list]||env[list];for(const p of kit[list]){transform(p);dst.push(p)}
   }
   for(const b of bounds)transform(b.botDoor);
   if(t==='station'){transform(kit.site);kit.site.pumps.forEach(transform);registry.stations.push(kit.site)}
   registry.reserve(x,z,10,10)
  }
 }else if(t.endsWith('25'))root.add(BattleVehicles.studioCar(t));
 else if(['tree','forest','grass','bush'].includes(t)){
  const count=t==='forest'||t==='grass'?Math.max(1,v):1;
  for(let i=0;i<count;i++){
   const d=r*Math.sqrt(i/count),X=d*Math.cos(i*2.4),Z=d*Math.sin(i*2.4),Y=ground(X,Z);
   if(t==='grass')prop('tuft'+i%6,X,Y,Z,.85,i,false);
   else{
    const list=FZ2Bosque.LISTAS[t==='bush'?'moita':'copa'],n=list[(v+i)%list.length],H=t==='bush'?1.65:8+(i%4);
    prop(FZ2Bosque.id(n),X,Y,Z,H,i,false);if(t!=='bush')solid(X,Y,Z,.48,H*.65,.48,{tree:true})
   }
  }
 }else if(t==='chest')prop('wooden_crate_01',0,0,0,1);
 else if(t==='fuzil'||t==='sniper'){
  const gun=buildGunMesh(makeWeapon(t,RARITIES[0]));gun.position.y=.48;root.add(gun)
 }else if(t==='grenade'){
  piece(0x5e7143,0,.14,0,.11,.14,.11,0,0,0,new THREE.SphereGeometry(1,12,10));piece(0x333333,0,.295,0,.085,.07,.09)
 }else if(lines.includes(t)&&t!=='river'){
  const length=Math.hypot(o.X-x,o.Z-z),u=(o.X-x)/(length||1),w=(o.Z-z)/(length||1);
  segments(o,(a,b,d,yaw)=>{
   const X=a-x,Z=b-z,Y=ground(X,Z),road=t==='road'||t==='dirt';
   if(road){
    const dy=ground(X+u*d/2,Z+w*d/2)-ground(X-u*d/2,Z-w*d/2);
    const mat=env.mtx(X,Y+.065,Z,Math.min(30,r),.095,Math.hypot(d,dy)+.08,-Math.atan2(dy,d));
    mat.premultiply(new THREE.Matrix4().makeRotationY(yaw)).setPosition(X,Y+.065,Z);
    batch(t==='road'?0x3d4347:0xa67448,unit,mat)
   }else{
    const H=t==='wall'?Math.min(8,h):1.25;
    if(t==='wall')piece(0x969189,X,Y+H/2,Z,.23,H,d+.05,0,yaw);
    else{piece(env.oak,X,Y+.6,Z,.16,1.25,.16);for(const B of [.45,1])piece(env.oak,X,Y+B,Z,.12,.13,d+.02,0,yaw)}
    for(let j=.2;j<d;j+=.4)solid(X+u*(j-d/2),Y,Z+w*(j-d/2),.45,H,.45,{fence:true})
   }
  })
 }else{
  const c=({snow:0xf0faff,lava:0xe74d18,plain:0xa1ba58,woods:0x178751,river:0x369fff,lake:0x369fff,remove:0xff4545,bot:0xf59848})[t]||0x2ee4cd;
  if(thumb||t==='spawn'||t==='bot'||t==='remove'){
   piece(c,0,.12,0,2,.22,2,0,0,0,new THREE.CylinderGeometry(1,1,1,24));
   piece(c,0,1,0,.08,2,.08);piece(c,.55,1.7,0,1.1,.6,.05)
  }
 }
 for(const {m,shape,spots} of batches.values()){
  const mesh=new THREE.InstancedMesh(shape,m,spots.length);
  mesh.userData.sharedBattleGeometry=mesh.userData.sharedBattleMaterial=true;
  mesh.receiveShadow=true;
  const hide=new THREE.Matrix4().makeScale(0,0,0);
  spots.forEach((p,i)=>{
   let value=p.mat,gone=p.gone;
   function sync(){mesh.setMatrixAt(i,gone?hide:value);mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null}
   sync();
   if(registry)Object.defineProperties(p,{mat:{get:()=>value,set:a=>{value=a;sync()}},gone:{get:()=>gone,set:a=>{gone=a;sync()}}})
  });
  root.add(mesh)
 }
 if(registry)for(const b of bounds){
  const {X,Y,Z,w,H,d,...flags}=b;
  const step=Math.abs(S*C)>.001?.55:1e6,nx=Math.ceil(w/step),nz=Math.ceil(d/step);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const U=X+w*((i+.5)/nx-.5),W=Z+d*((j+.5)/nz-.5);
   const box=env.solid(wx(U,W),y+Y,wz(U,W),Math.abs(C)*w/nx+Math.abs(S)*d/nz,H,Math.abs(S)*w/nx+Math.abs(C)*d/nz,flags);
   Object.defineProperty(box,'removed',{configurable:true,get:()=>b.removed,set:k=>b.removed=k});
   if(b.surfaceY)box.surfaceY=(a,c)=>y+b.surfaceY(C*(a-x)-S*(c-z),S*(a-x)+C*(c-z))
  }
 }
 paint(root,o.color);return root
}

function loot(g){for(const {x,z,t} of active)if(['fuzil','sniper','grenade'].includes(t))spawnPickup(g,x,z,t==='grenade'?makeGrenade(0):makeWeapon(t,RARITIES[0]),arenaMeshHeight(x,z)+.35)}

const $=id=>panel.querySelector('#cs'+id);
function note(s){$('msg').textContent=s}
function attempt(fn){try{fn()}catch(e){note(e.message)}}
function historyPush(){undo.push(JSON.stringify(draft));if(undo.length>40)undo.shift();redo=[]}
function edit(items,i=-1){const next=check(documentOf(items));historyPush();draft=next;current=i;anchor=null;moving=false;preview()}
function restore(a,b){if(!a.length)return;b.push(JSON.stringify(draft));draft=JSON.parse(a.pop());current=-1;anchor=null;preview()}
function maps(){return new Map(JSON.parse(localStorage.getItem(key)||'[]'))}
function refresh(){
 const s=$('maps');s.replaceChildren(new Option('Abrir mapa salvo…',''));
 for(const [n] of maps())s.add(new Option(n,n))
}
function save(){
 name=$('name').value.trim();if(!name)throw Error('Digite um nome');
 const data=maps(),prev=data.get(name);
 const now=documentOf(check(documentOf()));data.set(name,{now,before:JSON.stringify(prev?.now)===JSON.stringify(now)?prev?.before:prev?.now});
 localStorage.setItem(key,JSON.stringify([...data]));refresh();note('Salvo neste dispositivo • '+name)
}
function load(n,d){const items=check(d);edit(items);$('name').value=name=n}
let walking=false,baseWorld,flight,hover,ghost,ghostKey,choice='',stamp='',outline,markers=[],turning=null;
const tabs={
 'Construções':buildings.concat('cargo','station'),
 'Konstrukt':Object.keys(designs),
 'Árvores':Object.keys(species),
 'Natureza':['tree','forest','bush','grass','woods','snow','lava','plain'],
 'Vias e cercas':['road','dirt','wall','fence'],
 'Terreno':['raise','lower','level','lake','river'],
 'Veículos':Object.keys(types).filter(t=>t.endsWith('25')),
 'Itens':['chest','fuzil','sniper','grenade','spawn','bot'],
 'Originais':['relocate','remove']
};
const style=`
#lockHint,#hud,#eventWorldMarkers,#crosshair,#eventCompass{display:none!important}
#csPanel{--mint:#65f2d0;--ink:#0c1822;position:fixed;inset:0;pointer-events:none;z-index:2147483646;color:#edf6ff;font:13px/1.35 system-ui,sans-serif;user-select:none;text-align:left}
#csPanel *{box-sizing:border-box;font:inherit;color:inherit;letter-spacing:0;text-transform:none;text-shadow:none}
#csPanel section{pointer-events:auto;position:absolute;background:#0b1723f2;border:1px solid #62819466;border-radius:14px;box-shadow:0 5px 22px #0003;padding:12px;overflow:auto;scrollbar-width:thin;scrollbar-color:#59717f transparent}
#csPanel button,#csPanel input,#csPanel select{margin:0;border-radius:7px;padding:7px;border:1px solid transparent;background:#223343;cursor:pointer;min-width:0;line-height:1.3;max-width:100%}
#csPanel input:not([type=color]),#csPanel select{width:100%}
#csPanel input{cursor:text;background:#07131c;border-color:#304655}
#csPanel input[type=range]{accent-color:var(--mint);padding:0;cursor:pointer}
#csPanel button:hover,#csPanel button.on{border-color:var(--mint);color:var(--mint);background:#193a40}
#csPanel button.main{background:var(--mint);color:#042929;font-weight:750}
#csPanel button[data-k=del]{color:#ffb4a2}
#csPanel b{display:block;font-size:15px;font-weight:750;margin:3px 0 6px}
#csPanel small{color:#93b0c5;font-size:11px}
#csPanel .stack{display:grid;gap:7px;top:14px;width:206px;max-height:calc(100vh - 202px)}
#csPanel .row{display:flex;gap:5px;align-items:center}
#csPanel .row>*{flex:1}
#csPanel #csstatus{top:14px;left:50%;transform:translateX(-50%);max-width:calc(100% - 465px);padding:8px 16px;text-align:center;pointer-events:none}
#csPanel #cscatalog{bottom:12px;left:14px;right:14px;padding:9px 12px}
#csPanel nav,#csitems{display:flex;gap:6px;overflow:auto;scrollbar-width:thin;scrollbar-color:#4d6b77 transparent}
#csPanel nav button{white-space:nowrap;background:transparent;font-weight:600}
#csPanel #csitems button{padding:3px;flex:0 0 119px;display:grid;place-items:center;gap:1px;font-size:12px;margin-top:5px}
#csPanel canvas{display:block;width:106px;height:64px;pointer-events:none}
#csPanel #csback,#csPanel.walk section:not(#csback){display:none}
#csPanel.walk #csback{display:block;bottom:20px;left:50%;transform:translateX(-50%);text-align:center}
#csPanel summary{cursor:pointer;color:var(--mint)}
#csPanel details>*{margin-top:5px}
#csPanel [hidden]{display:none!important}
@media(max-width:950px),(max-height:630px){#csPanel{font-size:11px}#csPanel .stack{width:170px;gap:4px;max-height:calc(100vh - 178px)}#csPanel section{padding:8px}#csPanel button,#csPanel input,#csPanel select{padding:5px}#csPanel #csstatus{max-width:calc(100% - 390px)}#csPanel canvas{height:49px;width:82px}#csPanel #csitems button{flex-basis:94px}#csPanel #cscatalog{bottom:5px}}
`;
function button(k,l,main=false){return '<button type="button" class="'+(main?'main':'')+'" data-k="'+k+'">'+l+'</button>'}
function menu(){
 panel.innerHTML='<style>'+style+'</style>'+ `
 <section class="stack" style="left:14px">
 <small>COSTA BOREAL  /  3D</small><b id="cslabel">Selecionar</b>
 <select hidden id="cstool"></select>
 <div class="row">${button('select','Selecionar')}${button('move','Mover')}</div>
 <div class="row">${button('dup','Duplicar')}${button('del','Excluir')}</div>
 <div class="row">${button('undo','↶ Desfazer')}${button('redo','↷ Refazer')}</div>
 <small>Giro em graus · Q / E</small>
 <div class="row">${button('minus','−15°')}<input aria-label="Graus" type="number" id="csa" value="0">${button('plus','+15°')}</div>
 <input aria-label="Girar" type="range" min="0" max="360" id="csangle" value="0">
 <div class="row"><span>Cor</span><input type="color" aria-label="Pintura" id="cscolor" value="#d08043">${button('reset','Original')}</div>
 <label id="csradius">Raio / largura (m)<input type="number" id="csr" min="1" max="240" value="45"></label>
 <label id="csdepth">Altura / fundo (m)<input type="number" id="csh" min="1" max="100" value="6"></label>
 <label id="csvariant"><span id="cswhat">Modelo</span><input type="number" id="csv" min="0" max="100" value="4"></label>
 <details><summary>Cidades e cavernas</summary><select id="cscity"></select>${button('fly','Voar até lá')}</details>
 </section>
 <section id="csstatus"><span id="csmsg"></span><br><small id="csxyz"></small></section>
 <section class="stack" style="right:14px">
 <small>MEUS MAPAS</small><input id="csname" aria-label="Nome do mapa" maxlength="50"><select id="csmaps"></select>
 ${button('save','Salvar mapa',true)}${button('walk','Testar a pé  ·  F6')}${button('test','Jogar solo')}${button('apply','Reconstruir cenário')}
 <details><summary>Arquivos e versões</summary><div class="row">${button('in','Importar')}${button('out','Exportar')}</div>${button('old','Versão anterior')}${button('clear','Restaurar original')}</details>
 <input type="file" id="csfile" hidden accept=".json">
 <small>Botão direito ou setas para olhar · WASD voar · Espaço subir · C descer · Shift acelerar · Esc cancelar</small>${button('exit','Voltar ao menu')}
 </section>
 <section id="cscatalog"><nav id="cstabs"></nav><div id="csitems"></div></section>
 <section id="csback">${button('walk','Voltar ao voo  ·  F6',true)}<br><small>WASD andar · Espaço pular · E porta · Esc soltar mouse</small></section>`;
 for(const [v,l] of Object.entries(types))$('tool').add(new Option(l,v));
 CITIES.concat(Costa32.landmarks).forEach((city,i)=>$('city').add(new Option(city.name,i)));
 $('name').value=name;
 for(const [tab,list] of Object.entries(tabs)){
  const b=document.createElement('button');b.textContent=tab;b.onclick=()=>{for(const item of $('tabs').children)item.classList.toggle('on',item===b);gallery(list)};
  $('tabs').append(b)
 }
 panel.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>attempt(()=>action(b.dataset.k)));
 $('angle').oninput=()=>rotate(+$('angle').value);
 $('a').onchange=()=>rotate(+$('a').value);
 $('color').oninput=()=>{choice=$('color').value;updateSelected({color:choice})};
 for(const k of ['v','r','h'])$(k).onchange=()=>attempt(()=>updateSelected({[k]:+$(k).value}));
 $('tool').onchange=()=>choose($('tool').value);
 $('tabs').firstChild.click()
}
function gallery(list){
 $('items').replaceChildren();
 for(const t of list){
  const card=document.createElement('button'),cv=document.createElement('canvas');cv.width=212;cv.height=128;card.dataset.type=t;
  card.append(cv,document.createTextNode(types[t]));card.onclick=()=>choose(t);$('items').append(card);
  if(soil.includes(t)||biomes.includes(t)||['relocate','remove'].includes(t)){
   const ctx=cv.getContext('2d');ctx.fillStyle='#89eed9';ctx.font='bold 65px system-ui';ctx.textAlign='center';ctx.fillText(({raise:'⛰ ↑',lower:'⛰ ↓',level:'≋',lake:'◉',river:'≈',woods:'♣',plain:'▱',snow:'❄',lava:'▲',remove:'×',relocate:'✥'})[t],106,84)
  }else attempt(()=>thumbnail(cv,t))
 }
 $('items').scrollLeft=0
}
let thumbRenderer;
function thumbnail(cv,t){
 const o={t,x:0,z:0,X:lines.includes(t)?8:0,Z:0,v:4,r:5,h:3,a:0},obj=object(o,null,true);
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,212/128,.01,400);
 const sun=new THREE.DirectionalLight(0xfff1d4,2);sun.position.set(4,9,6);
 scene.add(obj,new THREE.HemisphereLight(0xf4faff,0xaacacc,2.2),sun);
 const box=new THREE.Box3().setFromObject(obj),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
 if(!size.length())throw Error('Sem modelo para '+types[t]);
 cam.position.set(1,.72,1.55).normalize().multiplyScalar(size.length()*1.64).add(center);cam.lookAt(center);
 if(!thumbRenderer){thumbRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true});thumbRenderer.setSize(212,128)}
 thumbRenderer.render(scene,cam);cv.getContext('2d').drawImage(thumbRenderer.domElement,0,0);free(obj)
}
function fields(t){
 $('label').textContent=types[t];
 $('radius').hidden=!['road','dirt','forest','grass',...soil,...biomes].includes(t);
 $('depth').hidden=!soil.includes(t)&&t!=='wall';
 $('variant').hidden=!(structure(t)||t.endsWith('25')||['tree','forest','grass','bush'].includes(t));
 $('what').textContent=t.endsWith('25')?'Combustível (%)':t==='grass'||t==='forest'?'Quantidade':'Variante';
 panel.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('on',b.dataset.type===t))
}
function choose(t){
 current=-1;moving=false;anchor=null;choice='';$('tool').value=t;
 $('r').value=soil.includes(t)?65:lines.includes(t)?8:45;$('v').value=t.endsWith('25')?100:['forest','grass'].includes(t)?15:4;
 fields(t);preview();note(t==='select'?'Clique em um objeto':lines.includes(t)?'Marque o início e o fim':types[t]+' · clique no terreno')
}
function updateSelected(opts){
 if(current>=0)edit(draft.map((o,i)=>i===current?{...o,...opts}:o),current);
 else ghostKey=''
}
function rotate(a){
 a=((a%360)+360)%360;$('angle').value=$('a').value=a;
 const o=draft[current];
 if(o&&lines.includes(o.t)){
 const k=(a-o.a)*Math.PI/180,u=o.X-o.x,w=o.Z-o.z;
 updateSelected({a,X:o.x+Math.cos(k)*u+Math.sin(k)*w,Z:o.z-Math.sin(k)*u+Math.cos(k)*w})
 }else updateSelected({a})
}

function free(obj){
 if(!obj)return;
 obj.removeFromParent();obj.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isLineLoop||m.geometry?.type==='PlaneGeometry'&&m.parent===obj&&!m.userData.sharedBattleGeometry){m.geometry?.dispose();m.material?.dispose()}if(m.material?.userData?.studioTint)m.material.dispose()})
}
function clearGhost(){free(ghost);ghost=null;ghostKey=''}
function terrain(){
 const effects=draft.filter(o=>soil.includes(o.t)||biomes.includes(o.t)),s=JSON.stringify(effects);
 if(stamp===s)return false;
 stamp=s;land.clear();bio.clear();
 for(const o of effects)index(soil.includes(o.t)?land:bio,o);
 arenaHeightCache=null;
 const done=new Set();
 game.scene.traverse(n=>{
  const g=n.geometry,p=g?.attributes.position,b=g?.attributes.studioBiome;if(!b||!p)return;
  if(!done.has(p)){
   done.add(p);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),v=CostaNature.region(x,z);
    p.setY(i,arenaMeshHeight(x,z));b.setXYZ(i,v.snow,v.lava,v.forest)
   }
   const grid=new THREE.PlaneGeometry(32000,32000,880,880);
   if(grid.attributes.position.count===p.count){
    grid.setAttribute('position',p);grid.computeVertexNormals();g.attributes.normal.array.set(grid.attributes.normal.array);g.attributes.normal.needsUpdate=true
   }
   p.needsUpdate=b.needsUpdate=true
  }
  if(g.boundingBox){g.boundingBox.min.y=-125;g.boundingBox.max.y=455;g.boundingBox.getBoundingSphere(g.boundingSphere)}
 });
 return true
}
function regionMark(o){
 const g=new THREE.Group(),r=o.r,angle=Math.atan2(o.X-o.x,o.Z-o.z),length=Math.hypot(o.X-o.x,o.Z-o.z);
 g.position.set(o.x,0,o.z);const pts=[];
 for(let i=0;i<=96;i++){
  const a=i*Math.PI/48+angle-Math.PI/2,X=Math.sin(a)*r+(i<=48?o.X-o.x:0),Z=Math.cos(a)*r+(i<=48?o.Z-o.z:0);
  pts.push(new THREE.Vector3(X,Math.max(0,arenaMeshHeight(o.x+X,o.z+Z))+.6,Z))
 }
 const ring=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x8cebd7}));g.add(ring);
 if(o.t==='lake'||o.t==='river'){
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(2*r,length+2*r,24,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x246889,roughness:.24,side:THREE.DoubleSide}));
  sheet.position.set((o.X-o.x)/2,.01,(o.Z-o.z)/2);sheet.rotation.y=angle;g.add(sheet)
 }
 return g
}
function preview(){
 if(!layer)return;
 clearGhost();const changed=terrain();
 if(outline){outline.removeFromParent();outline.dispose();outline=null}
 const old=markers;
 markers=draft.map((o,i)=>{
  const k=JSON.stringify(o);if(!changed&&old[i]?.userData.key===k)return old[i];
  const ob=soil.includes(o.t)||biomes.includes(o.t)?regionMark(o):object(o);
  ob.userData.key=k;layer.add(ob);return ob
 });
 old.forEach((m,i)=>{if(markers[i]!==m)free(m)});
 const sel=markers[current];
 if(sel){
  outline=new THREE.BoxHelper(sel,0x63ffda);outline.material.depthTest=false;outline.renderOrder=100;layer.add(outline)
 }
 note(draft.length+' alterações · '+(sel?types[draft[current].t]:'Costa Boreal'))
}
function pointAt(x,y,select=false){
 camera.updateMatrixWorld(true);
 const rect=renderer.domElement.getBoundingClientRect(),caster=new THREE.Raycaster();
 caster.setFromCamera({x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height},camera);
 if(select){
  layer.updateMatrixWorld(true);
  const hit=caster.intersectObjects(markers,true)[0];
  if(hit){let obj=hit.object;while(obj.parent!==layer)obj=obj.parent;return {index:markers.indexOf(obj)}}
 }
 const p=new THREE.Vector3();
 for(let d=0;d<6500;d+=Math.max(.4,d*.003)){
  caster.ray.at(d,p);if(!valid(p.x)||!valid(p.z))break;
  if(p.y<=Math.max(0,arenaMeshHeight(p.x,p.z)))return {x:+p.x.toFixed(2),z:+p.z.toFixed(2)}
 }
}
function follow(){
 const orig=moving?draft[current]:null,t=orig?.t||$('tool').value;
 if(!hover||turning||['select','remove','relocate'].includes(t)){clearGhost();return}
 const hit=pointAt(...hover);if(!hit){clearGhost();return}
 const {x,z}=hit,a=+$('a').value,r=clamp(+$('r').value,1,240),v=clamp(Math.round(+$('v').value),0,100);
 let o=orig?{...orig,x,z,X:orig.X+x-orig.x,Z:orig.Z+z-orig.z}:{t,x:anchor?.x??x,z:anchor?.z??z,X:x,Z:z,v,r,h:clamp(+$('h').value,1,100),a,color:choice};
 if(lines.includes(t)&&!anchor&&!orig)o.X=x+5;
 const fixed=lines.includes(t)||soil.includes(t)||biomes.includes(t);
 const k=JSON.stringify(fixed?o:[t,a,r,v,o.color,o.h]);
 if(k!==ghostKey){
  clearGhost();ghostKey=k;
  ghost=soil.includes(t)||biomes.includes(t)?regionMark(o):object(o);
  ghost.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.userData.studioTint=true;n.material.transparent=true;n.material.opacity=.79}});
  layer.add(ghost)
 }
 if(!fixed&&ghost)ghost.position.set(x,arenaMeshHeight(x,z),z)
}
function rebuildWalk(){
 const list=baseWorld.slice(),prev=env.colliders,doors=[],kit={houses:[],buildings:[],stations:[],containers:[],reserve(){}};
 const before=[env.doors.length,env.houses.length,env.lootSpots.length,prev.length];
 try{
  for(const o of draft){
   if(structure(o.t)||Object.hasOwn(designs,o.t)||Object.hasOwn(species,o.t)||['wall','fence','forest','tree'].includes(o.t))layer.add(object(o,kit));
   else if(o.t.endsWith('25')){
    const y=arenaMeshHeight(o.x,o.z);env.solid(o.x,y,o.z,2,1.65,4.2,{})
   }
  }
  list.push(...prev.slice(before[3]));doors.push(...env.doors.slice(before[0]))
 }finally{
  env.doors.length=before[0];env.houses.length=before[1];env.lootSpots.length=before[2];prev.length=before[3]
 }
 game.worldColliders=list;prepareWorldCollisionIndex(list);game.frameColliders=frameCollisionList(list);walkDoors=doors
}
let walkDoors=[];
function walk(){
 const p=game.player;
 keys={};input.keys={};turning=null;hover=null;clearGhost();
 if(!walking){
  save();flight={p:camera.position.clone(),az,pitch};
  const hit=pointAt(innerWidth/2,innerHeight/2)||camera.position;
  for(let i=0;i<draft.length;i++)if(structure(draft[i].t)||Object.hasOwn(designs,draft[i].t)||Object.hasOwn(species,draft[i].t)||['wall','fence','forest','tree'].includes(draft[i].t))markers[i].visible=false;
  if(outline)outline.visible=false;
  rebuildWalk();
  let x=hit.x,z=hit.z,y=terrainHeight(x,z);
  for(let i=0;i<240;i++){
   const d=i*.22,u=hit.x+d*Math.sin(i*2.4),w=hit.z+d*Math.cos(i*2.4),h=terrainHeight(u,w);
   if(h<0||nearbyColliders(game.worldColliders,u,w,.45).some(b=>!b.removed&&!b.supportOnly&&u>=b.minX-.45&&u<=b.maxX+.45&&w>=b.minZ-.45&&w<=b.maxZ+.45&&b.top>h+.25&&b.bottom<h+2))continue;
   x=u;z=w;y=h;break
  }
  p.startFreefall();p.pos.set(x,y+.18,z);p.vy=0;p.land();p.mesh.visible=true;p.mesh.position.copy(p.pos);
  game.camYaw=az;game.camPitch=-.14;walking=true;panel.classList.add('walk');captureGameMouse()
 }else{
  walking=false;document.exitPointerLock?.();p.mesh.visible=false;
  game.worldColliders=baseWorld;game.frameColliders=frameCollisionList(baseWorld);
  for(const m of [...layer.children])if(m!==outline&&!markers.includes(m))free(m);
  for(const m of markers)m.visible=true;
  if(outline)outline.visible=true;
  walkDoors=[];camera.position.copy(flight.p);az=flight.az;pitch=flight.pitch;camera.rotation.set(pitch,az,0,'YXZ');panel.classList.remove('walk');note('Modo de voo')
 }
}
function frame(dt,t){
 if(walking){
  game.frameColliders=frameCollisionList(game.worldColliders);
  game.player.update(dt);updateCamera(dt);camera.updateMatrixWorld();game.world.update(game.player.pos,t,false,camera);renderer.render(game.scene,camera);return
 }
 az+=((+!!keys.ArrowLeft)-(+!!keys.ArrowRight))*dt*1.9;
 pitch=clamp(pitch+(+!!keys.ArrowUp- +!!keys.ArrowDown)*dt*1.5,-1.57,1.57);
 camera.rotation.set(pitch,az,0,'YXZ');
 const p=camera.position,d=new THREE.Vector3(+!!keys.KeyD- +!!keys.KeyA,0,+!!keys.KeyS- +!!keys.KeyW).applyQuaternion(camera.quaternion);
 d.y+=+!!keys.Space- +!!(keys.KeyC||keys.ControlLeft);p.addScaledVector(d.normalize(),dt*(keys.ShiftLeft?360:52));
 p.x=clamp(p.x,-15980,15980);p.z=clamp(p.z,-15980,15980);p.y=clamp(p.y,Math.max(0,arenaMeshHeight(p.x,p.z))+2,1600);
 camera.updateMatrixWorld();game.world.update(p,t,false,camera);follow();
 $('xyz').textContent='X '+Math.round(p.x)+'   Z '+Math.round(p.z)+'   Alt. '+Math.round(p.y)+' m';
 renderer.render(game.scene,camera)
}


let copied;
function place(x,z){
 const t=$('tool').value;
 if(t==='select'){
 let best=24;current=-1;
 draft.forEach((o,i)=>{let d=distance(o,x,z);if(d<=best){best=d;current=i}});
 selectAt(current);return
 }
 if(t==='remove'||t==='relocate'){
 const s=original.filter(o=>Math.hypot(x-o.x,z-o.z)<17).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];
 if(!s)throw Error('Clique perto do centro de um prédio');x=s.x;z=s.z;if(t==='relocate'){const b={x,z,X:x,Z:z,t:'remove',v:s.v,a:s.a,r:2,h:1};edit([...draft,b,{...b,t:s.t}],draft.length+1);moving=true;note('Marque o destino do prédio equivalente');return}
 }
 if(lines.includes(t)&&!anchor){anchor={x,z};note('Marque o segundo ponto');return}
 const o={t,color:choice,x:anchor?.x??x,z:anchor?.z??z,X:x,Z:z,r:+$('r').value,h:+$('h').value,a:+$('a').value,v:+$('v').value};
 if(soil.includes(t))o.r=Math.max(o.r,35);
 edit([...draft,o],draft.length);selectAt(current)
}
let moving=false;
function clickAt(x,z){
 if(moving&&draft[current]){
 const o=draft[current];moving=false;
 edit(draft.map((p,i)=>i===current?{...o,x,z,X:o.X+x-o.x,Z:o.Z+z-o.z}:p),current)
 }else place(x,z)
}
function action(k){
 const o=draft[current];
 switch(k){
 case 'walk':walk();break;
 case 'select':choose('select');break;
 case 'minus':rotate(+$('a').value-15);break;
 case 'plus':rotate(+$('a').value+15);break;
 case 'reset':choice='';updateSelected({color:''});break;
 case 'dup':if(o){copied=o;action('paste')}else note('Selecione o objeto primeiro');break;
 case 'fly':{const town=CITIES.concat(Costa32.landmarks)[+$('city').value];camera.position.set(town.x,arenaMeshHeight(town.x,town.z)+110,town.z+145);az=0;pitch=-.64;camera.rotation.set(pitch,az,0,'YXZ');break}
 case 'save':save();break;
 case 'undo':restore(undo,redo);break;
 case 'redo':restore(redo,undo);break;
 case 'move':if(o){moving=true;$('tool').value='select';note('Clique no destino')}break;
 case 'change':if(o)edit(draft.map(p=>p===o?{...p,r:+$('r').value,h:+$('h').value,a:+$('a').value,v:+$('v').value}:p),current);break;
 case 'copy':if(o){copied=o;note('Copiado')}break;
 case 'paste':if(copied){edit([...draft,copied],draft.length);moving=true;note('Clique no destino da cópia')}break;
 case 'del':if(o)edit(draft.filter(p=>p!==o));break;
 case 'old':{const v=maps().get($('name').value)?.before;if(v)load($('name').value,v);else note('Ainda não há versão anterior');break}
 case 'clear':edit([]);break;
 case 'out':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(documentOf())],{type:'application/json'}));a.download='costa.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break}
 case 'in':$('file').click();break;
 case 'exit':case 'apply':case 'test':
 if(k!=='exit')save();
 close();window.quitToMenu();if(k!=='exit')launch(k==='test'?'test':'edit');break;
 }
}
function close(){if(panel){if(walking)walk();clearGhost();thumbRenderer?.dispose();thumbRenderer?.forceContextLoss();thumbRenderer=null;pos=camera.position.clone();panel.remove();panel=null;layer=null;keys={};drag=null;anchor=null;moving=false}begin('')}
function open(){
 current=-1;document.exitPointerLock?.();layer=new THREE.Group();game.scene.add(layer);
 camera.position.copy(pos||new THREE.Vector3(0,155,230));camera.rotation.set(pitch,az,0,'YXZ');
 panel=document.createElement('aside');panel.id='csPanel';document.body.append(panel);
 baseWorld=game.worldColliders;markers=[];stamp=JSON.stringify(draft.filter(o=>soil.includes(o.t)||biomes.includes(o.t)));menu();
 $('maps').onchange=e=>attempt(()=>{let n=e.target.value;if(n)load(n,maps().get(n).now)});
 $('file').onchange=async e=>{const file=e.target.files[0];if(!file||file.size>500000)return note('Arquivo inválido');let s=await file.text();attempt(()=>load('Importado',JSON.parse(s)))};
 attempt(refresh);preview();fields('select')
}
function handle(e){
 if(!panel)return;
 const inside=e.target instanceof Node&&panel.contains(e.target);
 if(inside&&!e.type.startsWith('key')){hover=null;if(e.type==='pointerdown')keys={};return}
 if(inside&&['INPUT','SELECT'].includes(e.target.tagName)&&e.type.startsWith('key')&&e.code!=='F6'&&!e.ctrlKey){e.stopImmediatePropagation();return}
 e.stopImmediatePropagation();e.preventDefault();
 const down=e.type==='keydown';
 if(down&&!e.repeat&&e.code==='F6'){attempt(walk);return}
 if(walking){
  if(e.type==='keydown'||e.type==='keyup'){
   input.keys[e.code]=down;
   if(down&&!e.repeat&&e.code==='Space')input.jumpQueued=true;
   if(down&&!e.repeat&&e.code==='KeyE'){
    const p=game.player.pos,dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
    const door=[...walkDoors,...game.world.doors].filter(o=>dist(o)<3.6).sort((a,b)=>dist(a)-dist(b))[0];if(door)door.set(!door.open)
   }
  }
  if(e.type==='pointerdown')captureGameMouse();
  if(e.type==='mousemove'&&(document.pointerLockElement||e.buttons)){game.camYaw-=e.movementX*.003;game.camPitch=clamp(game.camPitch-e.movementY*.003,-1.45,1.45)}
  return
 }
 if(down||e.type==='keyup'){
  keys[e.code]=down&&!e.ctrlKey;
  if(down&&!e.repeat)attempt(()=>{
   if(e.code==='Escape'){choose('select');return}
   if(e.code==='KeyQ'||e.code==='KeyE')return rotate(+$('a').value+(e.code==='KeyQ'?-15:15));
   const k=e.ctrlKey?({KeyS:'save',KeyZ:'undo',KeyY:'redo',KeyC:'copy',KeyV:'paste'})[e.code]:e.code==='Delete'?'del':null;if(k)action(k)
  });
  return
 }
 if(e.type==='mousemove'&&turning&&document.pointerLockElement===renderer.domElement){
  az-=e.movementX*.005;pitch=clamp(pitch-e.movementY*.005,-1.57,1.57);return
 }
 if(e.type==='wheel')camera.translateZ(Math.sign(e.deltaY)*Math.max(1,Math.min(26,camera.position.y*.09)));
 if(e.type==='pointerup'||e.type==='pointercancel'){turning=null;return}
 if(e.type==='pointermove'){
  if(turning&&(e.buttons&6)){
   az-=(e.movementX||e.clientX-turning[0])*.006;pitch=clamp(pitch-(e.movementY||e.clientY-turning[1])*.006,-1.57,1.57);
   turning=[e.clientX,e.clientY];return
  }
  turning=null;hover=[e.clientX,e.clientY]
 }
 if(e.type!=='pointerdown')return;
 document.activeElement?.blur();
 if(e.button===2||e.button===1){turning=[e.clientX,e.clientY];renderer.domElement.setPointerCapture?.(e.pointerId);return}
 if(e.button!==0)return;
 attempt(()=>{
 const hit=pointAt(e.clientX,e.clientY,!moving&&$('tool').value==='select');
 if(!hit)return;
 if(hit.index!=null){selectAt(hit.index);return}
 clickAt(hit.x,hit.z)
 })
}
for(const event of ['keydown','keyup','mousedown','mousemove','mouseup','click','wheel','contextmenu','pointerdown','pointerup','pointermove','pointercancel'])window.addEventListener(event,handle,{capture:true,passive:false});
window.addEventListener('blur',()=>{keys={};turning=null});
function selectAt(i){
 current=i;moving=false;anchor=null;preview();$('tool').value='select';
 const o=draft[i];if(!o)return fields('select');
 fields(o.t);choice=o.color||'';$('color').value=choice||'#d08043';
 for(const k of ['a','r','h','v'])$(k).value=o[k];
 $('angle').value=o.a;note(types[o.t]+' · Q / E para girar')
}


function install(play){
 launch=play;
 const b=document.createElement('button');b.id='costaStudio';b.textContent='EDITAR COSTA BOREAL';b.style.cssText='position:fixed;top:12%;right:2%;z-index:99999;background:#087868;color:white;padding:12px 20px;cursor:pointer;pointer-events:auto;border:1px solid #84eedf;border-radius:7px';
 b.onclick=()=>launch('edit');document.getElementById('menu').append(b)
}
return {install,begin,open,close,frame,height,region,populate,omit,loot,get items(){return mode==='edit'?active.filter(o=>soil.includes(o.t)||biomes.includes(o.t)):active},paint,get inEditor(){return mode==='edit'},get walking(){return walking},get editing(){return !!panel}}
})();

