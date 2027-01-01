// Tactical map: live world coordinates, no invented locations or rewards.
const BattleTacticalMap=(()=>{
 const root=document.getElementById('bigMap'),cv=document.getElementById('bigMapCanvas'),ctx=cv.getContext('2d'),S=cv.width;
 let match=null,base=null,zoom=1,tx=0,ty=0,drag=null,waypoint=null,lastDraw=-Infinity;
 const byId=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const project=(x,z)=>({x:((x-FZ31Regiao.x)/FZ31Regiao.meio*.5+.5)*S,y:((z-FZ31Regiao.z)/FZ31Regiao.meio*.5+.5)*S});
 const unproject=(x,y)=>({x:FZ31Regiao.x+(x/S-.5)*FZ31Regiao.lado,z:FZ31Regiao.z+(y/S-.5)*FZ31Regiao.lado});
 const screen=(x,z)=>{const p=project(x,z);return {x:p.x*zoom+tx,y:p.y*zoom+ty};};
 const limit=()=>{tx=clamp(tx,S*(1-zoom),0);ty=clamp(ty,S*(1-zoom),0);};
 function reset(){match=null;base=null;zoom=1;tx=ty=0;waypoint=null;drag=null;lastDraw=-Infinity;}
 function terrain(){
  const b=document.createElement('canvas');b.width=b.height=S;const c=b.getContext('2d'),N=512,img=c.createImageData(N,N);
  const height=(x,z)=>activeMapId==='classic'?terrainHeight(x,z):arenaMeshHeight(x,z);
  const heights=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=unproject((i+.5)*S/N,(j+.5)*S/N);heights[j*N+i]=height(p.x,p.z);}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const k=j*N+i,h=heights[k],desert=activeMapId==='serra'&&i>N/2;
   const wp=ACTIVE_MAP.world||activeMapId==='costa'?unproject((i+.5)*S/N,(j+.5)*S/N):null,col=activeMapId==='costa'?Costa32.mapColor(wp.x,wp.z,h):wp?ACTIVE_MAP.world.mapColor(h,wp.x,wp.z):h<0?[32,63,70]:h<3?[160,149,110]:h>70?[118,113,90]:desert?[159,143,105]:[84,96,63];
   const shade=h<0?0:clamp((heights[j*N+Math.max(0,i-1)]-h)*1.8,-23,23)+(Math.floor(h/8)%2?4:-4);
   img.data.set([col[0]+shade,col[1]+shade,col[2]+shade,255],k*4);
  }
  const temp=document.createElement('canvas');temp.width=temp.height=N;temp.getContext('2d').putImageData(img,0,0);c.drawImage(temp,0,0,S,S);
  game.mapCanvas=temp;
  for(const {a,b} of MAP_ROADS){const p=project(a.x,a.z),q=project(b.x,b.z);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.lineWidth=2;c.strokeStyle='#35434b';c.stroke();c.lineWidth=1;c.strokeStyle='#c4c5aa';c.stroke();}
  for(const lane of game.world.urban?.lanes||[]){
   const p=project(lane.a,lane.z),q=project(lane.b,lane.z);
   c.strokeStyle='#cabf99';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();
  }
  for(const m of game.world.wild?.mines||[])if(m.kind==='mine'){
   const p=project(m.x,m.z);
   c.strokeStyle='#f3bf6f';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,4,Math.PI,2*Math.PI);c.stroke();
  }
  for(const h of game.world.urban?.buildings||game.world.houses||[]){const p=project(h.x,h.z),w=Math.max(2,h.width*S/FZ31Regiao.lado),d=Math.max(2,h.depth*S/FZ31Regiao.lado);c.fillStyle='#b9c4b8';c.fillRect(p.x-w/2,p.y-d/2,w,d);}
  if(activeMapId==='serra')for(const s of BattleAssets.scans){if(s.decorative)continue;const p=project(s.x,s.z),w=s.width*S/FZ31Regiao.lado,d=s.depth*S/FZ31Regiao.lado;c.fillStyle='#87928a66';c.fillRect(p.x-w/2,p.y-d/2,w,d);c.strokeStyle='#b7c9b58a';c.strokeRect(p.x-w/2,p.y-d/2,w,d);}
  c.strokeStyle='#d2e5da27';c.lineWidth=1;for(let i=1;i<8;i++){const k=i*S/8;c.beginPath();c.moveTo(k,0);c.lineTo(k,S);c.moveTo(0,k);c.lineTo(S,k);c.stroke();}
  return b;
 }
 function label(t,x,y,color='#eff6f3',size=12){ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#08171bdc';ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y);}
 function dot(x,z,color,r=5){const p=screen(x,z);ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#08161e';ctx.lineWidth=1.5;ctx.stroke();return p;}
 function circle(x,z,r,color,dash=[]){const p=screen(x,z);ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,r*S/FZ31Regiao.lado*zoom),0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
 function draw(force=false){
  if(!game||!bigMapOpen)return;
  const now=performance.now();if(!force&&now-lastDraw<90)return;lastDraw=now;
  if(match!==game){reset();match=game;base=terrain();}
  ctx.fillStyle='#0c2634';ctx.fillRect(0,0,S,S);ctx.drawImage(base,tx,ty,S*zoom,S*zoom);
  const z=game.zone,p=game.player,position=p.phase==='bus'?game.bus.group.position:p.pos;
  const zone=screen(z.x,z.z);ctx.beginPath();ctx.rect(0,0,S,S);ctx.arc(zone.x,zone.y,Math.max(0,z.radius*S/FZ31Regiao.lado*zoom),0,Math.PI*2,true);ctx.fillStyle='#7745b345';ctx.fill('evenodd');
  circle(z.x,z.z,z.radius,'#b37bf9');if(z.state!=='done')circle(z.targetX,z.targetZ,z.targetRadius,'#effbf0',[7,5]);
  
  const labels=[];
  for(const c of activeMapId==='costa'?[{name:'Ilha do Mel',x:0,z:0},...Costa32.landmarks.filter(c=>c.name==='Cachoeira do Mel'||c.metro||c.name.startsWith('Fazenda do Arroz')||(FZ31Regiao.atual||zoom>=2.4)&&(c.name.startsWith('Ferro-velho')||c.name.startsWith('Moinho '))),...CITIES,...(game.fieldDistricts||[]),...((FZ31Regiao.atual||zoom>=2.4)?Costa32.hamlets:[])]:[...CITIES,...(game.fieldDistricts||[])]){
   const v=screen(c.x,c.z),w=c.name.length*(zoom>1.4?3.9:3.3);
   if(v.x<-w||v.y<0||v.x>S+w||v.y>S+20)continue;
   if(labels.some(l=>Math.abs(l.x-v.x)<l.w+w+8&&Math.abs(l.y-v.y)<17))continue;
   labels.push({...v,w});label(c.name||'Cidade',v.x,v.y-10,'#e8f0e8',zoom>1.4?12:10);}
  if(activeMapId==='serra'&&zoom>=1.5)for(const s of BattleAssets.scans){if(!s.decorative){const v=screen(s.x,s.z);label(s.id,v.x,v.y+10,'#d2ded8',10);}}
  if(byId('tacVehicles').checked)for(const v of game.vehicles||[]){if(v.destroyed)continue;
   if(v.jet||v.tank){const p=dot(v.group.position.x,v.group.position.z,v.jet?'#9dcaff':'#c5ad84',6);if(zoom>=1.3||game.training)label(v.name,p.x,p.y-10,'#ffffff',11);continue;}
   if(v.watercraft){
    const p=dot(v.group.position.x,v.group.position.z,'#62e9ff',6);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-v.yaw);
    ctx.fillStyle='#00364f';ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-2.6,-3);ctx.lineTo(2.6,-3);ctx.closePath();ctx.fill();ctx.restore();
    if(zoom>=1.75)label('Lancha',p.x,p.y-10,'#b5faff',11);continue;
   }
   const p=dot(v.group.position.x,v.group.position.z,'#94e7ad',4);if(zoom>=1.75){ctx.strokeStyle='#0d3521';ctx.strokeRect(p.x-2,p.y-2,4,4);}}
  if(byId('tacCoins').checked)for(const c of game.nCoins||[]){if(c.taken)continue;const v=dot(c.x,c.z,'#e8be55',6);ctx.font='bold 9px system-ui';ctx.fillStyle='#342400';ctx.textAlign='center';ctx.fillText('N',v.x,v.y+3);}
  if(byId('tacChests').checked)for(const c of game.chests||[]){if(!c.opened&&!c.eventKind){const v=screen(c.x,c.z);ctx.fillStyle='#f6d78b';ctx.fillRect(v.x-2,v.y-2,4,4);}}
  // Rivais nao compartilham localizacao em tempo real.
  if(game.bus&&!game.bus.done){const b=game.bus.group.position,v=screen(b.x,b.z);label('✈',v.x,v.y,'#e2c5ff',20);}
  for(const m of [...BattleEvents.markers({tactical:true}),...FZ311War.markers(game).map(o=>({...o,label:o.text}))]){const v=dot(m.x,m.z,m.color,7);label(m.label,v.x,v.y-12,m.color,11);}
  const self=screen(position.x,position.z);
  if(waypoint){const w=screen(waypoint.x,waypoint.z);ctx.beginPath();ctx.moveTo(self.x,self.y);ctx.lineTo(w.x,w.y);ctx.setLineDash([6,5]);ctx.strokeStyle='#ffe17a';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);dot(waypoint.x,waypoint.z,'#ffe17a',8);label('DESTINO',w.x,w.y-13,'#ffe17a',11);}
  if(p.alive){ctx.save();ctx.translate(self.x,self.y);const yaw=p.phase==='bus'?game.bus.group.rotation.y:game.camYaw;ctx.rotate(Math.PI-yaw);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-23,-46);ctx.lineTo(23,-46);ctx.closePath();ctx.fillStyle='#5ae6ff30';ctx.fill();ctx.beginPath();ctx.arc(0,0,13+8*(now%1600)/1600,0,Math.PI*2);ctx.strokeStyle='rgba(100,235,255,'+(1-(now%1600)/1600)+')';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.closePath();ctx.fillStyle='#ffdc42';ctx.fill();ctx.strokeStyle='#09394b';ctx.stroke();ctx.restore();label('VOCÊ',self.x,self.y+28,'#ffdc42');}
  byId('tacMapName').textContent=ACTIVE_MAP.name;byId('tacAlive').textContent=livingEntities().length+' vivos';byId('tacZone').textContent=game.training||game.customRules?.storm===false?'Sem tempestade':z.statusText()+' · '+String(z.dps).replace('.',',')+' PV/s';
  byId('tacGrid').textContent='Posição '+String.fromCharCode(65+clamp(Math.floor(((position.x-FZ31Regiao.x)/FZ31Regiao.meio*.5+.5)*8),0,7))+(1+clamp(Math.floor(((position.z-FZ31Regiao.z)/FZ31Regiao.meio*.5+.5)*8),0,7));
  byId('tacDestination').textContent=waypoint?'Destino · '+Math.round(Math.hypot(waypoint.x-position.x,waypoint.z-position.z)).toLocaleString('pt-BR')+' m':'Clique para marcar um destino';
  byId('tacScale').textContent=Math.round(FZ31Regiao.lado/8)+' m por quadrícula';
 }
 function point(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*S/r.width,y:(e.clientY-r.top)*S/r.height};}
 function magnify(value,x=S/2,y=S/2){const next=clamp(value,1,16);tx=x-(x-tx)*next/zoom;ty=y-(y-ty)*next/zoom;zoom=next;limit();draw(true);}
 byId('tacPlus').onclick=()=>magnify(zoom*1.35);byId('tacMinus').onclick=()=>magnify(zoom/1.35);
 byId('tacCenter').onclick=()=>{if(!game)return;const p=project(game.player.pos.x,game.player.pos.z);zoom=Math.max(zoom,2);tx=S/2-p.x*zoom;ty=S/2-p.y*zoom;limit();draw(true);};
 byId('tacClear').onclick=()=>{waypoint=null;if(game?.player?.alive)BattleEvents.request({kind:'ping',clear:true});draw(true);};byId('tacClose').onclick=()=>{if(bigMapOpen)toggleBigMap();};
 for(const id of ['tacVehicles','tacCoins','tacChests'])byId(id).onchange=()=>draw(true);
 cv.onwheel=e=>{e.preventDefault();const p=point(e);magnify(zoom*(e.deltaY<0?1.15:1/1.15),p.x,p.y);};
 cv.onpointerdown=e=>{if(e.button!==0)return;const p=point(e);drag={...p,tx,ty,moved:false};try{cv.setPointerCapture(e.pointerId);}catch(err){if(err.name!=='NotFoundError')throw err;}};
 cv.onpointermove=e=>{if(!drag)return;const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){tx=drag.tx+dx;ty=drag.ty+dy;limit();draw(true);}};
 cv.onpointerup=e=>{if(!drag)return;const p=point(e);if(!drag.moved){waypoint=unproject(clamp((p.x-tx)/zoom,0,S),clamp((p.y-ty)/zoom,0,S));if(game?.player?.alive)BattleEvents.request({kind:'ping',type:['destino','inimigo','loot','veiculo'][Number(byId('eventPingType').value)||0],...waypoint});draw(true);}drag=null;};
 cv.onpointercancel=()=>drag=null;
 function local(c){
  if(match!==game){reset();match=game;base=terrain();}
  const p=game.player,at=p.phase==='bus'?game.bus.group.position:p.pos;
  const buildings=game.world.urban?.buildings||[],d=c.canvas.width,M=d/2;
  const city=buildings.some(h=>Math.abs(h.x-at.x)<88&&Math.abs(h.z-at.z)<88);
  const span=p.phase!=='playing'?1800:city?156:BattleVehicles.current(p)?430:275;
  const k=d/span,X=x=>M+(x-at.x)*k,Z=z=>M+(z-at.z)*k;
  c.save();c.fillStyle='#203f46';c.fillRect(0,0,d,d);
  c.drawImage(game.mapCanvas,X(FZ31Regiao.x-FZ31Regiao.meio),Z(FZ31Regiao.z-FZ31Regiao.meio),FZ31Regiao.lado*k,FZ31Regiao.lado*k);
  const line=(x,z,u,v,w,color)=>{c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(u),Z(v));c.stroke();};
  for(const {a,b} of MAP_ROADS){if(Math.min(a.x,b.x)>at.x+span||Math.max(a.x,b.x)<at.x-span||Math.min(a.z,b.z)>at.z+span||Math.max(a.z,b.z)<at.z-span)continue;line(a.x,a.z,b.x,b.z,10*k,'#3e4137');line(a.x,a.z,b.x,b.z,7*k,'#cbc2a5');}
  for(const {a,b,z} of game.world.urban?.lanes||[])if(Math.abs(at.z-z)<span)line(a,z,b,z,5.5*k,'#b0a78d');
  for(const b of game.world.wild?.boulders||[]){
   if(Math.abs(b.cx-at.x)>span||Math.abs(b.cz-at.z)>span)continue;
   c.fillStyle='#48483d';c.beginPath();c.ellipse(X(b.cx),Z(b.cz),k*(b.maxX-b.minX)*.38,k*(b.maxZ-b.minZ)*.38,0,0,Math.PI*2);c.fill();
  }
  for(const list of [buildings,game.world.urban?.containers||[]])for(const b of list){
   if(Math.abs(b.x-at.x)>span||Math.abs(b.z-at.z)>span)continue;
   const w=k*(b.width||2.62),h=k*(b.depth||6.15),x=X(b.x)-w/2,z=Z(b.z)-h/2;
   c.fillStyle='#2b2b23';c.fillRect(x-1,z-1,w+3,h+4);c.fillStyle=b.width?'#d5ba87':'#899698';c.fillRect(x,z,w,h);
   c.fillStyle='#0002';c.fillRect(x,z,w,h*.45);
  }
  for(const obj of game.chests)if(!obj.opened&&!obj.eventKind&&Math.abs(at.x-obj.x)<span&&Math.abs(at.z-obj.z)<span&&BattleEvents.visible(obj)){c.fillStyle='#ffe496';c.fillRect(X(obj.x)-3,Z(obj.z)-3,6,6);}
  for(const m of [...BattleEvents.markers(),...FZ311War.markers(game)]){c.fillStyle=m.color;c.beginPath();c.arc(X(m.x),Z(m.z),9,0,7);c.fill();}
  const zone=game.zone;
  for(const [x,z,r,color] of [[zone.x,zone.z,zone.radius,'#bb8fe7'],[zone.targetX,zone.targetZ,zone.targetRadius,'#fbf8ea']]){
   if(!(r>0)||!Number.isFinite(x+z+r))continue;c.beginPath();c.arc(X(x),Z(z),k*r,0,7);c.strokeStyle=color;c.lineWidth=3;c.stroke();
  }
  c.fillStyle='white';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText('N',M,24);
  c.translate(M,M);c.rotate(Math.PI-(p.phase==='bus'?game.bus.group.rotation.y:game.camYaw));
  c.beginPath();c.moveTo(0,-21);c.lineTo(14,15);c.lineTo(0,9);c.lineTo(-14,15);c.closePath();c.fillStyle='#ffdc42';c.fill();c.lineWidth=3;c.strokeStyle='#312812';c.stroke();c.restore();
 }
 function overview(){
  byId('tacPractice').parentElement.style.display=game?.training?'':'none';
  zoom=1;tx=ty=0;draw(true);
 }
 return {draw,reset,local,overview,get waypoint(){return waypoint;},get zoom(){return zoom;}};
})();
