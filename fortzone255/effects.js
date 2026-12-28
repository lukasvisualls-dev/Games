// Costa Boreal, laboratório WebGL. Unidades em metros e segundos.
const BorealFX=(()=>{
 const T=THREE,V=T.Vector3,time={value:0},rain={value:0},gust={value:0};
 let actors=new WeakMap(),lastScene;
 function weather(w,t,dt){
  time.value=t;
  const intensity=Math.min(1,Math.max(0,w.rain||0));
  rain.value+=(intensity-rain.value)*(1-Math.exp(-dt*(intensity>rain.value?1.7:.13)));
  gust.value=(.12+intensity*.88)*(.56+.27*Math.sin(1.17*t)+.17*Math.sin(2.27*t));
 }
 function surface(m,glass){
  if(!m||m.userData.borealSurface)return m;
  m.userData.borealSurface=true;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-boreal'+glass;
  m.onBeforeCompile=function(s,r){
   before.call(this,s,r);Object.assign(s.uniforms,{bRain:rain,bTime:time,bGust:gust});
   const decl='varying vec3 bLocal;\n';
   s.vertexShader=decl+s.vertexShader.replace('#include <project_vertex>','bLocal=position;\n#include <project_vertex>');
   s.fragmentShader=decl+'uniform float bTime,bRain,bGust;\n'+s.fragmentShader.replace('#include <opaque_fragment>',finish('#include <opaque_fragment>')).replace('#include <output_fragment>',finish('#include <output_fragment>'));
  };
  function finish(end){return (glass?`
   if(bRain>.005){
    vec2 q=vec2(bLocal.x+bLocal.z,bLocal.y+.24*bLocal.z)*48.;
    q.x+=sin(q.y*.09+bTime)*bGust;
    float n=fract(sin(floor(q.x)*79.31)*3921.4);
    q.y+=bTime*(.6+2.6*n);q.y*=.43;q.y+=n*13.;
    vec2 d=fract(q)-.5;float drop=(1.-smoothstep(.075,.175,length(d)))*smoothstep(.12,.8,n)*bRain;
    outgoingLight=mix(outgoingLight,vec3(.74,.88,1.),drop*.68);
    diffuseColor.a+=drop*(1.-diffuseColor.a)*.6;
   }`:`
   outgoingLight+=diffuseColor.rgb*pow(max(0.,dot(normalize(vViewPosition),normal)),10.)*.72;
   ` )+'\n'+end}
  m.needsUpdate=true;return m
 }
 // Small chains with pinned roots on the Pilot's hairline. Positions are head-local.
 function hair(c){
  const head=c.rig.head,N=84,K=7,data=new Float32Array(N*K*6),points=[],old=[],lengths=[];
  head.updateWorldMatrix(true,false);
  const inv=head.getWorldQuaternion(new T.Quaternion()).invert().multiply(c.group.getWorldQuaternion(new T.Quaternion()));
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(data,3);g.setAttribute('position',pos);
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:0x344376,transparent:true,opacity:.63,depthWrite:false}));
  lines.frustumCulled=false;lines.name='BorealStrands';lines.quaternion.copy(inv);head.add(lines);
  for(let i=0;i<N;i++){
   const a=(i/(N-1)-.5)*3.54,r=.112+.007*Math.sin(i*61);
   lengths.push((.34+.10*Math.cos(a)+.037*Math.sin(i*6.9))/K);
   for(let j=0;j<=K;j++){
    const p=new V(Math.sin(a)*r,.098-j*lengths[i],-Math.cos(a)*r-.012-j*.009);
    points.push(p);old.push(p.clone())
   }
  }
  const delta=new V(),wind=new V(),q=new T.Quaternion();
  return dt=>{
   lines.visible=c.model.getObjectByName('Hair').visible;
   if(!lines.visible)return;
   wind.set(FZ2Render.windDir.value.x,0,FZ2Render.windDir.value.y).applyQuaternion(lines.getWorldQuaternion(q).invert());
   for(let i=0;i<N;i++)for(let j=1;j<=K;j++){
    const k=i*(K+1)+j,p=points[k],prev=old[k],a=points[k-1],root=points[k-j];
    delta.subVectors(p,prev).multiplyScalar(Math.exp(-dt*9));prev.copy(p);
    p.add(delta).addScaledVector(wind,(.5+gust.value*4+Math.sin(time.value*3+i)*.35)*dt*dt);
    p.y-=8*dt*dt;p.x+=(root.x-p.x)*dt*dt*52;
    p.z+=(root.z-j*.009-p.z)*dt*dt*68;
    p.z=Math.min(root.z-.003*j,p.z);p.x=root.x+Math.max(-.012*j,Math.min(.012*j,p.x-root.x));
    p.sub(a).setLength(lengths[i]).add(a);
    const offset=(i*K+j-1)*6;a.toArray(data,offset);p.toArray(data,offset+3)
   }
   pos.needsUpdate=true
  }
 }
 function actor(a,dt){
  const c=a.char;if(!c?.group||a.phase!=='playing'||a.vehicleId>=0)return;
  let state=actors.get(c);
  if(!state){state={hp:a.hp,vy:0,v:0,angle:0,hair:c.pilot?hair(c):null};actors.set(c,state)}
  state.hair?.(dt);
  const hit=Math.max(0,(state.hp||0)-(a.hp||0));
  if(a.onGround&&state.vy<-2)state.v+=Math.min(1.8,-state.vy*.105);
  state.v+=Math.min(hit*.029,1.5);state.hp=a.hp;state.vy=a.vy||0;
  if(!a.alive||a.prone||a.traversal){state.v=state.angle=0;return}
  state.v-=dt*(95*state.angle+12*state.v);state.angle=Math.min(.22,state.angle+state.v*dt);
  c.group.rotation.x=state.angle;
 }
 function tick(game,dt){
  dt=Math.min(.04,dt);
  if(lastScene!==game.scene){lastScene=game.scene;actors=new WeakMap()}
  actor(game.player,dt);
 }
 return {weather,tick,surface,time,gust,rain}
})();
BorealFX.bottle=function(g,r,blue){
 const liquid=new THREE.Mesh(new THREE.CylinderGeometry(r*.91,r*.91,.106,28),new THREE.MeshStandardMaterial({color:blue?0x1179de:0xeb7525,roughness:.17,metalness:.12}));
 liquid.name='BorealLiquid';g.add(liquid);
 const pos=liquid.geometry.attributes.position,base=pos.array.slice(),up=new THREE.Vector3(),q=new THREE.Quaternion();
 let x=0,z=0,vx=0,vz=0,last=0;
 liquid.onBeforeRender=()=>{
  const t=performance.now()*.001,dt=Math.min(.04,t-last);last=t;
  up.set(0,1,0).applyQuaternion(g.getWorldQuaternion(q).invert());
  vx+=dt*(-60*(x+up.x)-7*vx);vz+=dt*(-60*(z+up.z)-7*vz);x+=dt*vx;z+=dt*vz;
  for(let i=0;i<pos.count;i++)if(base[i*3+1]>0)pos.setY(i,.03+Math.max(-.035,Math.min(.035,x*base[i*3]+z*base[i*3+2])));
  pos.needsUpdate=true
 };
 liquid.position.y=-.018
};
