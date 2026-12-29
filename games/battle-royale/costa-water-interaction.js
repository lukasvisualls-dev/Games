/* FORTZONE • Interação com água e ambiente posicional. Efeitos originais, áudio MIT
   fornecido pelo jogador; créditos em assets/boreal-audio/ORIGEM.txt. */
const CostaWaterFX=(()=>{
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const R=48,D=88, maxWet=16;
 let owner=null, rings=[], drops=[], ringAt=0,dropAt=0,fx=null,tracking=new WeakMap(),sample=0, splashAt=0,clock=0;
 const point=()=>new THREE.Vector3();
 function surface(x,z,t,rain){
  const a=Math.floor(x/20)*20,b=Math.floor(z/20)*20;
  const interp=(n,k,f)=>f(k)+(n-k)/20*(f(k+20)-f(k));
  return (.075+.05*rain)*(interp(x,a,u=>Math.sin(.11*u+t))+interp(z,b,u=>Math.sin(.079*u-t*.83)));
 }
 const ground=(x,z)=>arenaMeshHeight(x,z);
 function layer(scene,count,geometry,ring){
  const a=new Float32Array(count);geometry.setAttribute('fxOpacity',new THREE.InstancedBufferAttribute(a,1).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
   vertexShader:ring?'attribute float fxOpacity;varying float alpha;varying vec2 tex;void main(){alpha=fxOpacity;tex=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}':'attribute float fxOpacity;varying float alpha;varying vec2 tex;void main(){alpha=fxOpacity;tex=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*p;}',
   fragmentShader:ring?'varying float alpha;varying vec2 tex;void main(){vec2 p=(tex-.5)*2.;float r=length(p);float t=atan(p.x,p.y);float bend=r+.047*sin(t*5.)+.025*sin(t*11.);float arc=(1.-smoothstep(.018,.135,abs(bend-.71)))*smoothstep(-.05,.63,-p.y);float wake=(1.-smoothstep(.035,.19,abs(abs(p.x)-.23-.30*(-p.y)+.035*sin(p.y*15.))))*smoothstep(.03,.40,-p.y)*(1.-smoothstep(.62,1.,-p.y));float grain=.47+.53*smoothstep(-.2,.9,sin(p.x*36.+p.y*22.)*sin(p.y*27.-p.x*10.));float a=alpha*grain*(arc*.8+wake*.37);if(a<.008)discard;gl_FragColor=vec4(.69,.88,.91,a);}':'varying float alpha;varying vec2 tex;void main(){vec2 p=(tex-.5)*2.;float d=dot(p,p);float a=alpha*exp(-d*3.5)*(1.-smoothstep(.55,1.,d));if(a<.009)discard;gl_FragColor=vec4(.67,.86,.91,a);}'});
  const mesh=new THREE.InstancedMesh(geometry,m,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.renderOrder=5;mesh.count=0;scene.add(mesh);
  return {mesh,a,attribute:geometry.getAttribute('fxOpacity')};
 }
 function begin(g){
  if(owner===g&&fx)return;
  if(owner)dispose(owner);
  owner=g;rings=Array.from({length:R},()=>({age:2,life:1}));drops=Array.from({length:D},()=>({age:2,life:1}));ringAt=dropAt=0;tracking=new WeakMap();sample=0;splashAt=0;
  fx={ring:layer(g.scene,R,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),true),drop:layer(g.scene,D,new THREE.PlaneGeometry(1,1),false),pose:new THREE.Object3D(),wheel:point()};
 }
 function emit(x,z,force,vx=0,vz=0,kind='foot'){
  if(!fx||ground(x,z)>.04)return false;
  const f=clamp(force,.16,1),r=rings[ringAt++%R],yaw=Math.atan2(vx,vz);
  Object.assign(r,{age:0,life:kind==='boat'?1.05:.78,x,z,force:f,yaw,radius:kind==='boat'?1.05:kind==='wheel'?.58:.42});
  const count=kind==='foot'?2:kind==='swim'?3:2+Math.round(f*2);
  for(let i=0;i<count;i++){
   const a=Math.random()*Math.PI*2,p=drops[dropAt++%D],v=.22+Math.random()*(.75+f*.65),lift=.35+Math.random()*.85*f;
   Object.assign(p,{age:0,life:.24+Math.random()*.22,x,z,vx:Math.cos(a)*v-vx*.10,vz:Math.sin(a)*v-vz*.10,vy:lift,scale:.045+Math.random()*.035+f*.025});
  }
  return true;
 }
 function pack(layer,entries,isRing,t,rain){
  let n=0;const o=fx.pose;
  for(const p of entries){if(p.age>=p.life)continue;const k=p.age/p.life;
   if(isRing){const s=p.radius*(.65+1.30*k);o.position.set(p.x,surface(p.x,p.z,t,rain)+.065,p.z);o.rotation.set(0,p.yaw,0);o.scale.set(s,1,s*1.55);}
   else{const x=p.x+p.vx*p.age,z=p.z+p.vz*p.age,y=surface(x,z,t,rain)+.045+p.vy*p.age-4.2*p.age*p.age;if(y<-.07||ground(x,z)>.1)continue;o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.set(p.scale,p.scale*(1.25+k*.7),1);}
   o.updateMatrix();layer.mesh.setMatrixAt(n,o.matrix);layer.a[n]=(isRing?.31:.37)*(1-k)*(isRing?p.force:1);n++;
  }
  layer.mesh.count=n;layer.mesh.instanceMatrix.needsUpdate=true;layer.attribute.needsUpdate=true;
 }
 function collect(g,dt,t){
  const me=g.player;if(!me||!me.pos)return;let wet=0;
  for(const e of [me,...(g.bots||[])]){
   if(!e.alive||e.phase!=='playing'||e.vehicleId>=0||e.pos.distanceToSquared(me.pos)>80*80)continue;
   const {x,y,z}=e.pos,prev=tracking.get(e);if(!prev){tracking.set(e,{x,z,travel:0,foot:1});continue;}
   const dx=x-prev.x,dz=z-prev.z,d=Math.hypot(dx,dz);prev.x=x;prev.z=z;
   if(d>12||y>.42||y<-1.75||ground(x,z)>.03||d<.025){prev.travel=0;continue;}
   if(++wet>maxWet)continue;const speed=d/dt,swim=y<-.87;
   prev.travel+=d;if(prev.travel<(swim?.63:.44))continue;prev.travel=0;prev.foot*=-1;
   const ax=x-dz/d*.16*prev.foot,az=z+dx/d*.16*prev.foot,force=clamp(speed/6,.22,.86);
   if(emit(ax,az,force,dx/dt,dz/dt,swim?'swim':'foot'))playSplash(ax,az,force,e===me);
  }
  for(const v of g.vehicles||[]){
   if(v.destroyed||v.airborne||v.group.position.distanceToSquared(me.pos)>110*110||Math.abs(v.speed)<.5)continue;
   const speed=Math.abs(v.speed),force=clamp(speed/17,.24,1);
   const dx=Math.sin(v.yaw||0)*v.speed,dz=Math.cos(v.yaw||0)*v.speed;
   const {x,y,z}=v.group.position,prev=tracking.get(v)||{travel:1};tracking.set(v,prev);prev.travel+=speed*dt;if(prev.travel<(v.watercraft?1.2:.95))continue;prev.travel=0;
   let hit=false;
   if(v.watercraft&&y<.8&&ground(x,z)<-.08){
    const s=Math.sin(v.yaw||0),c=Math.cos(v.yaw||0);
    for(const side of [-1,1])hit=emit(x+s*.9+c*.66*side,z+c*.9-s*.66*side,force,dx,dz,'boat')||hit;
   }else if(y<1.8){
    for(const w of (v.wheels||[]).slice(0,8)){
     w.node.getWorldPosition(fx.wheel);const p=fx.wheel;
     if(p.y-(w.radius||.3)<.27&&p.y+(w.radius||.3)>-.65&&ground(p.x,p.z)<.03)hit=emit(p.x,p.z,force,dx,dz,'wheel')||hit;
    }
   }
   if(hit)playSplash(x,z,force,v.driver===me||v.passenger===me);
  }
 }
 function tick(g,dt,t){
  if(!g?.scene||!g.player)return;if(owner!==g||!fx)begin(g);clock=t;
  for(const p of rings)p.age+=dt;for(const p of drops)p.age+=dt;
  sample+=dt;if(sample>=.09){const step=sample;sample=0;collect(g,step,t);}
  const rain=g.fz2Weather?.rain||0;pack(fx.ring,rings,true,t,rain);pack(fx.drop,drops,false,t,rain);
 }
 function dispose(g){if(owner!==g)return;for(const l of [fx?.ring,fx?.drop])if(l){g.scene.remove(l.mesh);l.mesh.geometry.dispose();l.mesh.material.dispose();l.mesh.dispose?.();}owner=null;fx=null;stopAudio();}
 // Lightweight ambient mixer: source buffers decoded only once, actual gain follows listener.
 const files=['beach','forest','sea','shore','rain','mountain','waterfall','idle','drive','accelerate','splash','thunder'],buffers={},loops={};
 let ac=null,loading=false,lastMix=-1,audioOwner=null,voices=0,ambienceReady=false,motorReady=false;
 const channel=k=>clamp(Number(FortzoneSettings.get(k))/100||0);
 function prepare(){
  const ctx=AudioSys.ctx;if(!ctx||ctx.state!=='running'||loading||ac===ctx)return;
  ac=ctx;loading=true;
  Promise.allSettled(files.map(async n=>{const r=await fetch('assets/boreal-audio/'+n+'.ogg');if(!r.ok)throw Error(n);buffers[n]=await ctx.decodeAudioData(await r.arrayBuffer());})).then(()=>{
   ambienceReady=!!(buffers.forest&&buffers.sea&&buffers.shore&&buffers.mountain&&buffers.rain);motorReady=!!(buffers.idle&&buffers.drive&&buffers.accelerate);loading=false;
  });
 }
 function loop(n,goal,pan=0){
  if(!buffers[n]||!ac)return;let l=loops[n];if(!l&&goal>.001){
   const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=buffers[n];s.loop=true;g.gain.value=0;s.connect(g).connect(p).connect(AudioSys.master);s.start(0,Math.random()*s.buffer.duration);l=loops[n]={s,g,p};
  }if(l){l.g.gain.setTargetAtTime(goal,ac.currentTime,.7);l.p.pan.setTargetAtTime(clamp(pan,-1,1),ac.currentTime,.4);}
 }
 function stopAudio(){for(const n of Object.keys(loops)){const l=loops[n];try{l.s.stop()}catch{}l.s.disconnect();l.g.disconnect();l.p.disconnect();delete loops[n];}lastMix=-1;audioOwner=null;}
 function one(n,volume,pan=0,duration){
  if(!ac||ac.state!=='running'||!buffers[n]||voices>=6||volume<.002)return false;
  const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner(),t=ac.currentTime;s.buffer=buffers[n];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.025);const len=Math.min(duration||s.buffer.duration,s.buffer.duration);g.gain.setValueAtTime(volume,t+Math.max(.03,len-.18));g.gain.linearRampToValueAtTime(0,t+len);p.pan.value=clamp(pan,-1,1);s.connect(g).connect(p).connect(AudioSys.master);voices++;s.onended=()=>{voices--;s.disconnect();g.disconnect();p.disconnect();};s.start(t,Math.random()*Math.max(0,s.buffer.duration-len-.02),len);return true;
 }
 function playSplash(x,z,force,own){
  if(!buffers.splash||!ac||ac.currentTime<splashAt)return;const a=own?{gain:1,pan:0}:AudioSys.spatial('steps',{x,y:0,z});if(a&&one('splash',(.012+.018*force)*channel('steps')*a.gain,a.pan,.46))splashAt=ac.currentTime+.085;
 }
 function region(x,z,y){
  let distance=ground(x,z)<0?0:180,steep=0;
  if(distance)for(const r of [12,28,55,90,140]){for(let j=0;j<12;j++){const a=j*Math.PI/6;if(ground(x+Math.cos(a)*r,z+Math.sin(a)*r)<0)distance=Math.min(distance,r);}if(distance<180)break;}
  for(const [dx,dz] of [[20,0],[-20,0],[0,20],[0,-20]])steep=Math.max(steep,Math.abs(ground(x+dx,z+dz)-y));
  const mountain=smooth((y-42)/95)*.85+smooth((steep-5)/22)*.15;
  const coast=smooth(1-distance/145),near=smooth(1-distance/42),biome=typeof CostaNature!=='undefined'?CostaNature.region(x,z):{forest:0,snow:0};
  return {coast,near,mountain:clamp(mountain),forest:clamp((.4+.6*(biome.forest||0))*(1-mountain)*(1-coast)),fall:near*smooth((steep-7)/20)*(1-(biome.snow||0))};
 }
 function audio(f){
  prepare();if(!ac||!owner||owner!==game||!game?.player)return;
  if(game.matchEnded||game.victory||game.player.phase!=='playing'){if(audioOwner)stopAudio();return;}
  if(ac.currentTime-lastMix<.22)return;lastMix=ac.currentTime;audioOwner=game;
  const p=game.player.pos,y=ground(p.x,p.z),r=region(p.x,p.z,y),a=channel('ambient'),rain=game.fz2Weather?.rain||0;
  const air=p.y>y+12,sub=p.y<-1.5,k=(air?.25:sub?.38:1)*.27;
  loop('beach',a*k*.038*r.coast*(1-r.near*.4));loop('sea',a*k*.07*r.coast*(1-r.near*.40));loop('shore',a*k*.095*r.near);
  loop('forest',a*k*.055*r.forest*(1-rain*.6));loop('mountain',a*k*.075*r.mountain);
  loop('waterfall',a*k*.05*r.fall);loop('rain',a*.013*rain);
  const speed=Number.isFinite(f.vehicle)?Math.abs(f.vehicle):0,ratio=clamp(speed/(f.maxSpeed||32)),v=Number.isFinite(f.vehicle)?channel('vehicles')*(f.vehicleGain??1):0,pan=f.motorPan||0;
  loop('idle',v*.027*(1-smooth(ratio/.2)),pan);loop('drive',v*.034*smooth(ratio/.2)*(1-smooth((ratio-.55)/.45)),pan);loop('accelerate',v*.025*smooth((ratio-.4)/.6),pan);
 }
 function thunder(delay){return one('thunder',.030*channel('ambient')/(1+Math.max(0,delay)*.6),0,3);}
 return {tick,dispose,audio,thunder,region,emit,readySplash:()=>!!buffers.splash,readyAmbient:()=>ambienceReady,readyMotor:()=>motorReady,stats:()=>({rings:fx?.ring.mesh.count||0,drops:fx?.drop.mesh.count||0,loops:Object.keys(loops),gains:Object.fromEntries(Object.entries(loops).map(([n,l])=>[n,l.g.gain.value])),loaded:Object.keys(buffers)})};
})();
