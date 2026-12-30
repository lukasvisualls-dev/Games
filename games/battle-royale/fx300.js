const graphics300={level:2,shake:true,fov:true};
function installFX300(){
 const a=document.querySelector('#battlePerformanceToggle').parentElement;
 a.insertAdjacentHTML('afterend','<label class="lobbyCamera">Neblina volumétrica <select id="quality300"><option>Desligada</option><option>Leve</option><option>Alta</option><option>Ultra</option></select></label><label class="volRow">Tremor de câmera<input type="checkbox" id="shake300"></label><label class="volRow">Campo de visão dinâmico<input type="checkbox" id="fov300"></label>');
 const q=document.querySelector('#quality300'),s=document.querySelector('#shake300'),f=document.querySelector('#fov300');
 s.checked=f.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;q.selectedIndex=1;
 try{const x=JSON.parse(localStorage.getItem('fortzone.graphics300'));if([0,1,2,3].includes(x?.level)){q.selectedIndex=x.level;s.checked=x.shake;f.checked=x.fov}}catch{}
 function read(){Object.assign(graphics300,{level:q.selectedIndex,shake:s.checked,fov:f.checked});try{localStorage.setItem('fortzone.graphics300',JSON.stringify(graphics300))}catch{}}
 q.onchange=f.onchange=s.onchange=read;read()
}
function speedFov300(p){
 if(!graphics300.fov||!p.alive||p.phase!=='playing')return 0;
 return Math.min(10,Math.abs(BattleVehicles.current(p)?.speed||0)*.22+(p.running?6:0))
}
function field300(g){
 const T=THREE,p=g.player,root=new T.Group();
 g.scene.add(root);
 const haze=new T.Mesh(new T.BoxGeometry(112,14,112),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.BackSide,uniforms:{time:{value:0},steps:{value:8}},
 vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 wp;uniform float time,steps;
 void main(){vec3 ray=wp-cameraPosition;float len=min(length(ray),52.);vec3 d=normalize(ray);float fog=0.;
 for(int i=0;i<4;i++){if(float(i)>=steps)break;vec3 p=cameraPosition+d*len*(float(i)+.5)/steps;
 float n=sin(p.x*.065+time*.16)*cos(p.z*.09-time*.11)+.35*sin(p.z*.21+p.x*.11);
 fog+=smoothstep(-.32,1.2,n)*exp(-abs(p.y-cameraPosition.y+1.2-n)*.5);}
 gl_FragColor=vec4(.74,.84,.94,1.-exp(-fog*len*.005/steps));}`
 }));root.add(haze);
 let hp=p.hp,seq=p.shotSeq,ground=p.onGround,kick=0,slow=0,fast=0,limited=false;
 return {root,haze,step(dt,t){
  const q=graphics300.level;
  root.visible=p.phase==='playing'&&p.alive;if(!root.visible)return;
  // Avoid rapid toggles near the threshold, and respect a deliberate 30 FPS cap.
  const cap=Number(FortzoneSettings.get('fpslimit'))||60;
  if(dt>1/Math.min(48,cap*.85)){slow+=dt;fast=0}
  else if(dt>0&&dt<1/Math.min(55,cap*.95)){fast+=dt;slow=0}
  else {slow=fast=0}
  if(slow>1)limited=true;
  if(fast>8)limited=false;
  const near=p.pos.y-arenaMeshHeight(p.pos.x,p.pos.z)<32&&camera.position.distanceToSquared(p.pos)<56*56;
  haze.visible=q>=1&&!limited&&near&&g.lab?.volume!==false;
  if(haze.visible){haze.position.copy(camera.position);haze.material.uniforms.time.value=t;haze.material.uniforms.steps.value=q===3?4:q===2?3:2}
  kick=Math.max(kick*Math.exp(-dt*13),hp>p.hp?.014:0,seq!==p.shotSeq?.006:0,!ground&&p.onGround?.004:0);
  hp=p.hp;seq=p.shotSeq;ground=p.onGround;
  if(graphics300.shake&&!scopeHeld&&kick>.00005){camera.rotateZ(kick*Math.sin(t*93));camera.position.y+=kick*Math.cos(t*71);camera.updateMatrixWorld()}
 }}
}
function FX300(g,dt,t){if(g?.player?.phase==='playing')(g.detail300??=field300(g)).step(dt,performance.now()/1000);else if(g?.detail300)g.detail300.root.visible=false}
