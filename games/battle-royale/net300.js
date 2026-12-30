// Monotonic clocks. Echo only server-issued samples, bound backdating at the host.
function rivalTiming(net){
 const sent=new Map(),states=[],targets=new Map();
 let last=-Infinity,offset=0,rtt=0,ready=false;
 const now=()=>performance.now();
 return {
  tick(){
   const t=now();
   if(net.role==='host'){
    for(const e of [net.humans[0],...game.bots]){
     if(!e.alive)continue;
     let a=targets.get(e);if(!a)targets.set(e,a=[]);
     a.push({t,p:e.pos.clone()});while(a.length>1&&a[1].t<t-200)a.shift()
    }
   }else{
    const e=net.humans[0],u=t+offset-85;
    while(states.length>1&&states[1].t<=u)states.shift();
    const [a,b]=states;
    if(a&&b&&b.t>a.t&&a.p.distanceToSquared(b.p)<100&&e.vehicleId<0&&e.alive&&e.phase==='playing'){
     e.pos.lerpVectors(a.p,b.p,Math.max(0,Math.min(1,(u-a.t)/(b.t-a.t))));e.mesh.position.copy(e.pos)
    }
   }
  },
  target(e,ms){
   const a=targets.get(e);if(!ms||!a?.length)return e.pos;
   const t=now()-ms;let i=a.length-1;
   while(i>0&&a[i].t>t)i--;
   return e.pos.distanceToSquared(a[i].p)<49?a[i].p:e.pos
  },
  frame(){
   const t=now();
   if(net.role==='guest')return {echo:last===-Infinity?null:last,clock:ready?t+offset:null};
   sent.set(t,t);if(sent.size>32)sent.delete(sent.keys().next().value);
   return {stamp:t,rtt}
  },
  receive(b){
   const t=now();
   if(net.role==='host'){
    if(sent.has(b.echo)){sent.delete(b.echo);const ms=Math.min(500,t-b.echo);rtt=rtt?.85*rtt+.15*ms:ms}
    net.delay=Number.isFinite(b.clock)?Math.max(0,Math.min(140,rtt*.65+15,t-b.clock)):0
   }else if(Number.isFinite(b.stamp)&&Number.isFinite(b.rtt)&&b.stamp>last){
    last=b.stamp;rtt=Math.min(500,Math.max(0,b.rtt));
    const estimate=last+rtt/2-t;offset=ready?.86*offset+.14*estimate:estimate;ready=true;
    if(b.other?.phase==='playing'&&Array.isArray(b.other.p)&&b.other.p.length===3&&b.other.p.every(Number.isFinite)){
     states.push({t:last,p:new THREE.Vector3(...b.other.p)});if(states.length>10)states.shift()
    }else states.length=0
   }
   net.rtt=rtt;net.offset=offset
  }
 }
}
function installQueue(){
 const area=document.querySelector('#friends23 article');if(!area)return;
 const box=document.createElement('div');
 box.innerHTML='<p>Partida rápida · WebSocket · 2 jogadores</p><input aria-label="Servidor WebSocket" placeholder="ws://IP:8791" style="width:55%"><input aria-label="Fila" value="livre" maxlength="25" style="width:24%"><button>Procurar rival</button><p role="status"></p>';
 area.append(box);const [addr,key]=box.querySelectorAll('input'),btn=box.querySelector('button'),msg=box.lastChild;
 let socket,session;
 function stop(){const ws=socket;socket=null;ws?.close();session?.close();session=null;btn.textContent='Procurar rival';msg.textContent='Sala encerrada.'}
 btn.onclick=()=>{
  if(socket)return stop();
  try{
   if(game||matchPreparing||!/^[-\w]{1,25}$/.test(key.value))throw Error('Confira a fila ou saia da partida.');
   const url=new URL(addr.value.trim()||'ws://127.0.0.1:8791');
   if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password)throw Error('Endereço inválido.');
   url.pathname='/fortzone';url.search='';url.searchParams.set('queue','3.0.0:'+key.value);
   const ws=socket=new WebSocket(url);btn.textContent='Cancelar';msg.textContent='Conectando…';
   ws.onopen=()=>msg.textContent='Procurando adversário…';
   ws.onmessage=({data})=>{
    if(ws!==socket)return;
    try{
     const p=JSON.parse(data);
     if(!session)session=JarvisFriendMultiplayer.connect({...p,websocket:true,name:'Você',remoteName:'Rival',send:(kind,body)=>{if(ws.bufferedAmount>4000000)throw Error('Rede congestionada');ws.send(JSON.stringify({kind,room:p.room,body}))},onEnd:stop});
     else session.receive(p)
    }catch(e){stop();msg.textContent=e.message}
   };
   ws.onclose=()=>{if(socket===ws){stop();msg.textContent='Conexão encerrada. Confira o servidor e a fila.'}}
  }catch(e){msg.textContent=e.message}
 };
 addEventListener('pagehide',stop);window.endRivals300=()=>{if(!socket)return false;stop();return true};
 window.queue300=()=>session?.phase
}