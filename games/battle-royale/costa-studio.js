// Costa Boreal • independent, declarative solo map layers
const CostaStudio=(()=>{
const types={select:'Selecionar / mover',house:'Casa',cabin:'Cabana',apartments:'Prédio',warehouse:'Galpão',barn:'Celeiro',factory:'Fábrica',shop:'Loja',school:'Escola',church:'Igreja',ruin:'Ruína',clinic:'Clínica',workshop:'Oficina',cargo:'Contêiner',station:'Posto',fence:'Cerca',wall:'Muro',road:'Asfalto',dirt:'Terra',tree:'Árvore',forest:'Bosque',bush:'Arbusto',grass:'Mato',raise:'Elevar',lower:'Escavar',level:'Aplainar',lake:'Lago',river:'Rio',snow:'Neve',lava:'Vulcânico',woods:'Bioma florestal',plain:'Campo',sedan25:'Sedã',hatch25:'Hatch',coupe25:'Cupê',van25:'Van',offroad25:'Off-road',suv25:'SUV',chest:'Baú',fuzil:'M4',sniper:'AWM',grenade:'Granada',spawn:'Início do jogador',bot:'Pouso de bot',relocate:'Mover prédio original',remove:'Retirar prédio original'};
const buildings=Object.keys(types).slice(1,13),lines=['fence','road','dirt','wall','river'],soil=['raise','lower','level','lake','river'],biomes=['snow','lava','woods','plain'];
const key='fortzone.costa.studio.v1',clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let draft=[],active=[],undo=[],redo=[],current=-1,name='Minha Costa',panel,layer,launch,mode='',pos,anchor,drag,keys={},az=0,pitch=-.64,land=new Map(),bio=new Map(),original=[],last;
const valid=n=>Number.isFinite(n)&&Math.abs(n)<=3980;
function check(data){
 if(data?.map!=='costa'||data.version!==1||!Array.isArray(data.items)||data.items.length>1500)throw Error('Mapa incompatível ou acima de 1.500 operações');
 let cost=0;
 return data.items.map(({t,x,z,X,Z,r,h,a,v})=>{
 if(!Object.hasOwn(types,t)||t==='select'||![x,z,X,Z].every(valid)||(!lines.includes(t)&&(x!==X||z!==Z))||![r,h,a,v].every(Number.isFinite)||r<1||r>240||h<1||h>100||Math.abs(a)>360||v<0||v>100||!Number.isInteger(v))throw Error('Objeto inválido');
 cost+=lines.includes(t)?Math.hypot(X-x,Z-z)/4+1:buildings.includes(t)||t==='station'?60:['forest','grass'].includes(t)?v:4;
 if(cost>18000)throw Error('Reduza a quantidade de objetos ou o comprimento das linhas');
 return {t,x,z,X,Z,r,h,a,v};
 });
}
function documentOf(items=draft){return {map:'costa',version:1,items}}
function index(map,o){
 const {x,z,X,Z,r}=o;
 for(let i=Math.floor((Math.min(x,X)-r)/128);i<=Math.floor((Math.max(x,X)+r)/128);i++)
 for(let j=Math.floor((Math.min(z,Z)-r)/128);j<=Math.floor((Math.max(z,Z)+r)/128);j++){
 const k=i*128+j;if(!map.has(k))map.set(k,[]);map.get(k).push(o)}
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
 for(const o of land.get(Math.floor(x/128)*128+Math.floor(z/128))||[]){
 const k=clamp(1-distance(o,x,z)/o.r,0,1),f=k*k*(3-2*k);
 if(o.t==='raise'||o.t==='lower')y+=(o.t==='raise'?1:-1)*o.h*f;
 else y+=((o.t==='level'?o.h:-o.h)-y)*Math.min(1,3*f)
 }
 return clamp(y,-120,450)
}
function region(x,z,b){
 if(!bio.size)return b;
 for(const o of bio.get(Math.floor(x/128)*128+Math.floor(z/128))||[])if(distance(o,x,z)<=o.r)b={snow:+(o.t==='snow'),lava:+(o.t==='lava'),forest:+(o.t==='woods')};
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
function populate(env,building,cargo,reserve,stations){
 const {piece,solid,tree,chestSpots}=env;
 for(const o of active){
 const {x,z,t,v,a,r,h}=o,y=arenaMeshHeight(x,z),f=Math.cos(a*Math.PI/180)<0?-1:1;
 const site={x,z,y,f,serial:v,city:0,kind:t,custom:true};
 if(buildings.includes(t)){building(site);reserve(x,z,9,9)}
 if(t==='station')stations.push(site);
 if(t==='cargo')cargo(x,z,y,v,f,true);
 if(t==='chest')chestSpots.push({x,z,y:y+.15});
 if(t==='tree')tree(x,z);
 if(t==='bush')env.mato(x,y,z,1.5,a);
 if(t==='grass'||t==='forest')for(let k=0;k<v;k++){
 const d=r*Math.sqrt(k/v),X=x+d*Math.cos(k*2.4),Z=z+d*Math.sin(k*2.4);
 if(t==='forest')tree(X,Z);else env.mato(X,arenaMeshHeight(X,Z),Z,.65,k)
 }
 if(['road','dirt','wall','fence'].includes(t))segments(o,(X,Z,d,yaw)=>{
 const u=Math.sin(yaw),w=Math.cos(yaw),Y=arenaMeshHeight(X,Z);
 if(t==='road'||t==='dirt'){
 const dy=arenaMeshHeight(X+u*d/2,Z+w*d/2)-arenaMeshHeight(X-u*d/2,Z-w*d/2);
 piece(t==='road'?0x44494d:0x906337,X,Y+.068,Z,Math.min(r,30),.09,Math.hypot(d,dy)+.15,-Math.atan2(dy,d),yaw);
 }else{
 const wall=t==='wall',H=wall?Math.min(h,8):1.2;
 if(wall)piece(0x969189,X,Y+H/2,Z,.23,H,d+.05,0,yaw);
 else{piece(env.oak,X,Y+.6,Z,.15,1.2,.15);for(const b of [.45,1])piece(env.oak,X,Y+b,Z,.12,.13,d+.02,0,yaw)}
 const n=Math.ceil(d/.45);for(let j=0;j<n;j++){const l=d*((j+.5)/n-.5);solid(X+l*u,Y,Z+l*w,.46,H,.46,{fence:true})}
 }
 });
 }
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
 data.set(name,{now:documentOf(check(documentOf())),before:prev?.now});
 localStorage.setItem(key,JSON.stringify([...data]));refresh();note('Salvo neste dispositivo • '+name)
}
function load(n,d){const items=check(d);edit(items);$('name').value=name=n}
function preview(){
 if(!layer)return;
 while(layer.children.length){const c=layer.children[0];layer.remove(c);c.geometry.dispose();c.material.dispose()}
 for(const [i,o] of draft.entries()){
 if(i!==current&&active[i]&&JSON.stringify(active[i])===JSON.stringify(o))continue;const {x,z,t,X,Z,r}=o,line=lines.includes(t),area=soil.includes(t)||biomes.includes(t)||['grass','forest'].includes(t);
 const color=i===current?0xffdf49:t==='remove'?0xff3947:soil.includes(t)?0x4cc9ff:0x61ffcb;
 const big=buildings.includes(t)||t==='station';
 const mesh=new THREE.Mesh(line?new THREE.BoxGeometry(t==='road'||t==='dirt'?r:t==='river'?2*r:.65,.8,Math.hypot(X-x,Z-z)):area?new THREE.CylinderGeometry(r,r,.55,48):new THREE.BoxGeometry(big?13:3,big?7:3,big?12:3),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.53,depthWrite:false}));
 mesh.position.set((x+X)/2,Math.max(0,arenaMeshHeight(x,z))+(big?3.5:1),(z+Z)/2);
 mesh.rotation.y=line?Math.atan2(X-x,Z-z):o.a*Math.PI/180;layer.add(mesh)
 }
 note(draft.length+' operações • Aplicar reconstrói o mapa')
}
let copied;
function place(x,z){
 const t=$('tool').value;
 if(t==='select'){
 let best=24;current=-1;
 draft.forEach((o,i)=>{let d=distance(o,x,z);if(d<=best){best=d;current=i}});
 preview();if(current>=0){const o=draft[current];note(types[o.t]+' • clique em Mover e marque o destino');for(const k of ['a','r','h','v'])$(k).value=o[k]}
 return
 }
 if(t==='remove'||t==='relocate'){
 const s=original.filter(o=>Math.hypot(x-o.x,z-o.z)<17).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];
 if(!s)throw Error('Clique perto do centro de um prédio');x=s.x;z=s.z;if(t==='relocate'){const b={x,z,X:x,Z:z,t:'remove',v:s.v,a:s.a,r:2,h:1};edit([...draft,b,{...b,t:s.t}],draft.length+1);moving=true;note('Marque o destino do prédio equivalente');return}
 }
 if(lines.includes(t)&&!anchor){anchor={x,z};note('Marque o segundo ponto');return}
 const o={t,x:anchor?.x??x,z:anchor?.z??z,X:x,Z:z,r:+$('r').value,h:+$('h').value,a:+$('a').value,v:+$('v').value};
 if(soil.includes(t))o.r=Math.max(o.r,35);
 edit([...draft,o],draft.length)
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
 case 'fly':{const town=CITIES[+$('city').value];camera.position.set(town.x,arenaMeshHeight(town.x,town.z)+110,town.z+145);az=0;pitch=-.64;camera.rotation.set(pitch,az,0,'YXZ');break}
 case 'save':save();break;
 case 'undo':restore(undo,redo);break;
 case 'redo':restore(redo,undo);break;
 case 'move':if(o){moving=true;note('Clique no destino')}break;
 case 'change':if(o)edit(draft.map(p=>p===o?{...p,r:+$('r').value,h:+$('h').value,a:+$('a').value,v:+$('v').value}:p),current);break;
 case 'copy':if(o){copied=o;note('Copiado')}break;
 case 'paste':if(copied){edit([...draft,copied],draft.length);moving=true;note('Clique no destino da cópia')}break;
 case 'del':if(o)edit(draft.filter(p=>p!==o));break;
 case 'old':load($('name').value,maps().get($('name').value)?.before);break;
 case 'clear':edit([]);break;
 case 'out':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(documentOf())],{type:'application/json'}));a.download='costa.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break}
 case 'in':$('file').click();break;
 case 'exit':case 'apply':case 'test':
 if(k!=='exit')save();
 close();window.quitToMenu();if(k!=='exit')launch(k==='test'?'test':'edit');break;
 }
}
function close(){if(panel){pos=camera.position.clone();panel.remove();panel=null;layer=null;keys={};drag=null;anchor=null;moving=false}begin('')}
function open(){
 current=-1;document.exitPointerLock?.();layer=new THREE.Group();game.scene.add(layer);
 camera.position.copy(pos||new THREE.Vector3(0,155,230));camera.rotation.set(pitch,az,0,'YXZ');
 panel=document.createElement('aside');panel.id='csPanel';
 panel.innerHTML='<style>#lockHint,#hud,#crosshair,#eventWorldMarkers{display:none!important}#csPanel{position:fixed;z-index:2147483646;top:12px;left:12px;width:242px;max-height:94vh;overflow:auto;padding:15px;background:#0a1925ed;color:#eefaff;font:14px/1.5 sans-serif;border-radius:12px;pointer-events:auto;cursor:auto}#csPanel *{box-sizing:border-box;font:inherit;color:inherit;pointer-events:auto}#csPanel button,#csPanel input,#csPanel select{background:#203d50;padding:6px;border:0;border-radius:5px;margin:2px;cursor:pointer}#csPanel button:hover,#csPanel button[data-k=apply]{background:#087868}#csPanel select,#csname{width:97%}#csPanel small{display:block;color:#8cebd7;font-size:12px}</style><b>COSTA BOREAL · EDITOR</b><small id="csxyz"></small><input maxlength="50" id="csname"><select id="csmaps"></select><select id="cscity"></select><select id="cstool"></select><div id="csfields"></div><div id="csbuttons"></div><input type="file" hidden id="csfile" accept=".json"><small id="csmsg"></small><p>WASD voar · Espaço/C subir/descer · Shift acelerar · botão direito olhar · roda avançar · clique colocar. Linhas usam dois pontos. Prédios viram 0° ou 180°. Água no nível do mar.</p>';
 document.body.append(panel);$('name').value=name;
 CITIES.forEach((city,i)=>$('city').add(new Option(city.name,i)));for(const [v,l] of Object.entries(types))$('tool').add(new Option(l,v));
 $('tool').onchange=()=>{moving=false;anchor=null;note(types[$('tool').value])};
 for(const [k,l,v] of [['r','Raio / largura (m)',40],['h','Altura / fundo (m)',5],['a','Rotação (°)',0],['v','Variante / nº / combustível',20]])$('fields').insertAdjacentHTML('beforeend','<label style="display:block">'+l+' <input style="width:60px" type="number" id="cs'+k+'" value="'+v+'"></label>');
 for(const [k,l] of Object.entries({fly:'Ir à cidade',move:'Mover',change:'Ajustar',del:'Excluir',copy:'Copiar',paste:'Colar',undo:'Desfazer',redo:'Refazer',save:'Salvar',old:'Versão anterior',out:'Exportar',in:'Importar',clear:'Original',apply:'Aplicar em 3D',test:'Jogar solo',exit:'Sair'})){
 const b=document.createElement('button');b.dataset.k=k;b.textContent=l;b.onclick=()=>attempt(()=>action(k));$('buttons').append(b)
 }
 $('maps').onchange=e=>attempt(()=>{let n=e.target.value;if(n)load(n,maps().get(n).now)});
 $('file').onchange=async e=>{const file=e.target.files[0];if(!file||file.size>500000)return note('Arquivo inválido');let s=await file.text();attempt(()=>load('Importado',JSON.parse(s)))};
 attempt(refresh);preview()
}
function frame(dt,t){
 const p=camera.position,d=new THREE.Vector3(+!!keys.KeyD- +!!keys.KeyA,0,+!!keys.KeyS- +!!keys.KeyW).applyQuaternion(camera.quaternion);
 d.y+=+!!keys.Space- +!!(keys.KeyC||keys.ControlLeft);p.addScaledVector(d.normalize(),dt*(keys.ShiftLeft?360:52));
 p.x=clamp(p.x,-3980,3980);p.z=clamp(p.z,-3980,3980);p.y=clamp(p.y,Math.max(0,arenaMeshHeight(p.x,p.z))+2,1600);
 camera.updateMatrixWorld();game.world.update(p,t,false,camera);
 $('xyz').textContent='X '+Math.round(p.x)+'   Z '+Math.round(p.z)+'   Alt. '+Math.round(p.y)+' m';
 renderer.render(game.scene,camera)
}
function input(e){
 const mouse=({pointerdown:'mousedown',pointerup:'mouseup',pointermove:'mousemove'})[e.type];
 if(!panel)return;
 if(mouse==='mouseup')drag=false;
 const inside=panel.contains(e.target);if(inside&&e.type==='mousedown')keys={};
 if(inside&&!e.type.startsWith('key'))return;
 if(inside&&['INPUT','SELECT'].includes(e.target.tagName)&&e.type.startsWith('key')){e.stopImmediatePropagation();return;}
 e.stopImmediatePropagation();e.preventDefault();
 if(e.type==='keydown'||e.type==='keyup'){
 keys[e.code]=e.type==='keydown'&&!e.ctrlKey;
 if(e.type==='keydown'&&!e.repeat){const k=e.ctrlKey?({KeyS:'save',KeyZ:'undo',KeyY:'redo',KeyC:'copy',KeyV:'paste'})[e.code]:e.code==='Delete'?'del':null;if(k)attempt(()=>action(k))}
 return
 }
 if(e.type==='wheel')camera.translateZ(Math.sign(e.deltaY)*18);
 if(mouse==='mousemove'&&drag){az-=e.movementX*.004;pitch=clamp(pitch-e.movementY*.004,-1.56,1.5);camera.rotation.set(pitch,az,0,'YXZ')}
 if(mouse!=='mousedown')return;
 if(e.button===2){drag=true;return}
 if(e.button!==0)return;
 document.activeElement?.blur();camera.updateMatrixWorld(true);
 const rect=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
 ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
 const p=new THREE.Vector3();
 for(let d=0;d<6500;d+=1){ray.ray.at(d,p);if(!valid(p.x)||!valid(p.z))break;if(p.y<=Math.max(0,arenaMeshHeight(p.x,p.z))){attempt(()=>clickAt(Math.round(p.x),Math.round(p.z)));break}}
}
for(const event of ['keydown','keyup','mousedown','mousemove','mouseup','click','wheel','contextmenu','pointerdown','pointerup','pointermove'])window.addEventListener(event,input,{capture:true,passive:false});
window.addEventListener('blur',()=>{keys={};drag=false});
function install(play){
 launch=play;
 const b=document.createElement('button');b.id='costaStudio';b.textContent='EDITAR COSTA BOREAL';b.style.cssText='position:fixed;top:12%;right:2%;z-index:99999;background:#087868;color:white;padding:12px 20px;cursor:pointer;pointer-events:auto;border:1px solid #84eedf;border-radius:7px';
 b.onclick=()=>launch('edit');document.getElementById('menu').append(b)
}
return {install,begin,open,close,frame,height,region,populate,omit,loot,get items(){return active},get editing(){return !!panel}}
})();
