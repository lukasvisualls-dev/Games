/* FORTZONE 2.0 · efeitos em lotes: explosões, fumaça, faíscas, marcas de tiro
 * e respingos. Dois sistemas de partículas por partida; nada é criado por tiro. */
const FZ2FX=(()=>{
 const MAX=900,HOLES=220;let scene=null,soft=null,glow=null,holes=null,holeAt=0,light=null,lightT=0,lightMax=0,lightLife=.05,rings=[];
 let atlas=null;
 function puffTexture(){
  if(atlas)return atlas;const N=128,d=new Uint8Array(N*N*4),src=FZ2Render.noiseTexture().image.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x-63.5)/64,v=(y-63.5)/64,r=Math.hypot(u,v),n=src[((y*2)*256+x*2)*4]/255,m=src[((y*2)*256+x*2)*4+1]/255,a=Math.max(0,1-r)*(.35+1.1*n)*Math.min(1,(1-r)*2.6);d.set([170+85*n,170+85*m,255,255*Math.max(0,Math.min(1,a*1.35))],(y*N+x)*4);}
  atlas=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);atlas.magFilter=THREE.LinearFilter;atlas.minFilter=THREE.LinearMipmapLinearFilter;atlas.generateMipmaps=true;atlas.needsUpdate=true;return atlas;
 }
 function system(additive){
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
  const n=additive?MAX>>1:MAX,A={ip:4,iv:4,ic:4,is:4};for(const [k,s] of Object.entries(A)){const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);}g.instanceCount=n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{now:{value:0},tex:{value:puffTexture()},sun:FZ2Render.skyUniforms.direct,amb:FZ2Render.skyUniforms.horizon,add:{value:additive?1:0}},
   vertexShader:`attribute vec4 ip,iv,ic,is;uniform float now;varying vec2 u;varying vec4 c;varying float k;
    void main(){float t=now-ip.w,L=iv.w;k=t/max(L,.001);if(t<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
     float drag=is.w;vec3 p=ip.xyz+iv.xyz*(drag>0.?(1.-exp(-drag*t))/drag:t);p.y+=.5*is.z*t*t;
     float s=mix(is.x,is.y,1.-pow(1.-k,2.));vec4 v=viewMatrix*vec4(p,1.);
     vec2 q=position.xy;
     if(ic.a>1.5){vec3 d=(viewMatrix*vec4(iv.xyz+vec3(0.,is.z*t,0.),0.)).xyz;vec2 a=normalize(d.xy+1e-4);float len=min(.9,length(d.xy)*.035);v.xy+=a*q.y*max(len,s)+vec2(-a.y,a.x)*q.x*s*.35;}
     else{float r=ip.x*7.+ip.z*3.+t*.35*sign(sin(ip.x*91.));v.xy+=mat2(cos(r),-sin(r),sin(r),cos(r))*q*s;}
     u=uv2(position);c=ic;gl_Position=projectionMatrix*v;}`.replace('u=uv2(position)','u=position.xy+.5'),
   fragmentShader:`uniform sampler2D tex;uniform vec3 sun,amb;uniform float add;varying vec2 u;varying vec4 c;varying float k;
    void main(){vec4 t=texture2D(tex,u);
     if(c.a>1.5){float a=smoothstep(.5,.0,abs(u.x-.5))*(1.-k);gl_FragColor=vec4(c.rgb*a,a);return;}
     float fade=add>.5?pow(1.-k,1.6):smoothstep(0.,.08,k)*pow(1.-k,1.25),a=t.a*c.a*fade;
     vec3 l=add>.5?c.rgb*(.6+.8*t.r):c.rgb*(amb*.75+sun*(.28+.45*t.r*smoothstep(.1,.9,u.y)));gl_FragColor=vec4(l,add>.5?a:a);}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=additive?801:800;mesh.name='fz2-particulas';mesh.userData.n=n;mesh.userData.i=0;return mesh;
 }
 function ensure(){
  if(scene===game.scene)return;scene=game.scene;soft=system(false);glow=system(true);scene.add(soft,glow);rings=[];
  light=new THREE.PointLight(0xffb066,0,26,1.6);scene.add(light);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(5,5,5,1)');g.addColorStop(.22,'rgba(14,13,12,.95)');g.addColorStop(.42,'rgba(120,114,104,.55)');g.addColorStop(1,'rgba(90,86,80,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
  holes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),HOLES);holes.frustumCulled=false;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<HOLES;i++)holes.setMatrixAt(i,z);holes.renderOrder=5;scene.add(holes);
 }
 const now=()=>game.events?.time??0;
 function emit(sys,x,y,z,vx,vy,vz,life,c,a,s0,s1,g=0,drag=0){
  const d=sys.userData,i=d.i=(d.i+1)%d.n,A=sys.geometry.attributes;A.ip.setXYZW(i,x,y,z,now());A.iv.setXYZW(i,vx,vy,vz,life);A.ic.setXYZW(i,c[0],c[1],c[2],a);A.is.setXYZW(i,s0,s1,g,drag);for(const k of ['ip','iv','ic','is'])A[k].needsUpdate=true;
 }
 const R=(a=1)=>(Math.random()-.5)*2*a,amount=()=>({low:.4,normal:1,high:1.5}[FortzoneSettings.get('particles')]||1);
 function far(x,z,d=220){const p=camera.position;return (p.x-x)**2+(p.z-z)**2>d*d;}
 function flash(x,y,z,power,life){if(!light)return;light.position.set(x,y,z);light.intensity=lightMax=power;lightT=lightLife=life;}
 function explosion(x,y,z,r=7){
  ensure();const d=camera.position.distanceTo(new THREE.Vector3(x,y,z));FZ2Combat.shake(Math.max(0,1.5*(1-d/60)));FZ2Destroy.blast(x,y,z,r*1.7);flash(x,y+1,z,16,.42);if(far(x,z,420))return;const q=amount(),k=r/7;
  for(let i=0;i<26*q;i++){const a=Math.random()*6.28,u=Math.random()*5*k;emit(glow,x+Math.cos(a)*u*.2,y+.5+Math.random()*k,z+Math.sin(a)*u*.2,Math.cos(a)*u*1.7,1.6+Math.random()*5*k,Math.sin(a)*u*1.7,.32+Math.random()*.42,[6+R(2),2.1+R(.8),.45],.95,1.1*k,3.9*k,1,3);}
  for(let i=0;i<34*q;i++){const a=Math.random()*6.28,u=Math.random()*4*k,g=.10+Math.random()*.14;emit(soft,x+Math.cos(a)*u*.35,y+.4+Math.random()*1.4,z+Math.sin(a)*u*.35,Math.cos(a)*u*1.5,1.4+Math.random()*4.6*k,Math.sin(a)*u*1.5,1.8+Math.random()*2.6,[g*1.1,g,g*.92],.85,1.3*k,5.8*k,.25,1.6);}
  for(let i=0;i<20*q;i++){const a=i/20*6.28;emit(soft,x,y+.25,z,Math.cos(a)*13*k,.4,Math.sin(a)*13*k,.9+Math.random()*.5,[.50,.43,.34],.42,1,3.8*k,0,3.2);}
  for(let i=0;i<46*q;i++)emit(glow,x,y+.5,z,R(17)*k,4+Math.random()*16*k,R(17)*k,.5+Math.random()*.9,[7,3.2,.8],2,.07,.03,-19,.6);
  for(let i=0;i<16*q;i++)emit(soft,x,y+.4,z,R(11),5+Math.random()*10,R(11),1.2,[.10,.09,.08],2,.16,.12,-20,.3);
  AudioSys.play(d>90?'blastFar':'blast',{x,y,z});
 }
 function smoke(x,y,z,left){ensure();if(far(x,z))return;for(let i=0;i<3;i++){const a=Math.random()*6.28,r=Math.random()*4.4;emit(soft,x+Math.cos(a)*r,y+.3+Math.random()*2.4,z+Math.sin(a)*r,R(.35),.12+Math.random()*.3,R(.35),2.6+Math.random()*1.6,[.72,.74,.76],.9,2.6,5.4,0,.2);}}
 function impact(kind,x,y,z,n){
  ensure();if(far(x,z,120))return;const q=amount(),N=n||[0,1,0];
  const C={stone:[.62,.59,.54],metal:[.35,.35,.36],wood:[.50,.36,.22],ground:[.50,.40,.29],cloth:[.42,.04,.03],shield:[.25,.6,1.2]}[kind]||[.6,.55,.5];
  if(kind==='metal'||kind==='shield')for(let i=0;i<9*q;i++)emit(glow,x,y,z,N[0]*4+R(4),N[1]*3+Math.random()*4,N[2]*4+R(4),.16+Math.random()*.3,kind==='shield'?[.7,2.2,5]:[6,3.2,1],2,.035,.02,-13,1);
  if(kind!=='shield')for(let i=0;i<(kind==='cloth'?6:4)*q;i++)emit(soft,x,y,z,N[0]*1.7+R(.8),N[1]*1.5+Math.random()*1.1,N[2]*1.7+R(.8),.35+Math.random()*.6,C,kind==='cloth'?.85:.62,.10,kind==='cloth'?.42:.78,-1.2,2.4);
  if(['stone','wood','ground'].includes(kind))for(let i=0;i<5*q;i++)emit(soft,x,y,z,N[0]*3+R(2.2),N[1]*2+Math.random()*3.4,N[2]*3+R(2.2),.4+Math.random()*.4,C.map(v=>v*.6),2,.05,.04,-15,.4);
 }
 function splash(x,z,k=1){ensure();if(far(x,z,140))return;for(let i=0;i<14*amount();i++)emit(soft,x+R(.15),.05,z+R(.15),R(1.3)*k,2+Math.random()*4.2*k,R(1.3)*k,.45+Math.random()*.35,[1,1.04,1.08],.72,.10*k,.42*k,-13,.6);AudioSys.play('splash',{x,y:0,z});}
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),SC=new THREE.Vector3();
 // A face atingida é a mais próxima da caixa de colisão.
 function face(a,x,y,z){const d=[[Math.abs(x-a.minX),[-1,0,0]],[Math.abs(x-a.maxX),[1,0,0]],[Math.abs(z-a.minZ),[0,0,-1]],[Math.abs(z-a.maxZ),[0,0,1]],[Math.abs(y-a.top),[0,1,0]]];if(Number.isFinite(a.bottom))d.push([Math.abs(y-a.bottom),[0,-1,0]]);d.sort((p,q)=>p[0]-q[0]);return d[0][1];}
 function hole(a,x,y,z,kind){
  ensure();const n=face(a,x,y,z);impact(kind,x,y,z,n);if(a.rock||a.tree||a.coastRock||a.surfaceY||far(x,z,90))return;
  const p=V.set(n[0]?(n[0]<0?a.minX:a.maxX):x,n[1]?(n[1]>0?a.top:a.bottom):y,n[2]?(n[2]<0?a.minZ:a.maxZ):z).add(new THREE.Vector3(...n).multiplyScalar(.012));
  Q.setFromUnitVectors(Z,new THREE.Vector3(...n));const s=(kind==='metal'?.10:.15)*(.8+Math.random()*.5);holes.setMatrixAt(holeAt=(holeAt+1)%HOLES,M.compose(p,Q,SC.set(s,s,1)));holes.instanceMatrix.needsUpdate=true;
 }
 // 2.4.5: atirar acendia uma luz de 55 ms e, so em terceira pessoa, duas
 // nuvens de fumaca -- em primeira pessoa, que e como se joga, nao havia
 // nada na tela. Agora sai fogacho, faisca e estojo, e o clarao tem o peso
 // da classe da arma: uma sniper ilumina bem mais que uma pistola.
 // Vetor reaproveitado: o fogacho criava dois objetos por disparo, e uma
 // metralhadora dispara 11 vezes por segundo.
 const _bocal=new THREE.Vector3();
 const FOGACHO={sniper:[5.4,.088,1.55],escopeta:[6.1,.095,1.7],lmg:[4.0,.062,1.15],fuzil:[4.1,.066,1.2],revolver:[3.7,.062,1.05],pistola:[2.9,.05,.9],smg:[2.6,.046,.85]};
 function muzzle(p,w){
  ensure();if(w.attachments&8||w.typeId==='vss')return;
  const y=game.camYaw,m=_bocal.set(p.pos.x+Math.sin(y)*1.1,p.pos.y+1.45,p.pos.z+Math.cos(y)*1.1);
  const [pot,vida,esc]=FOGACHO[w.baseId]||FOGACHO[w.typeId]||[3.4,.058,1];
  flash(m.x,m.y,m.z,pot,vida);
  if(far(m.x,m.z,160)){if(!p.firstPerson&&!standardAiming())for(let i=0;i<2;i++)emit(soft,m.x,m.y,m.z,Math.sin(y)*2+R(.3),.3+Math.random()*.4,Math.cos(y)*2+R(.3),.5+Math.random()*.4,[.6,.6,.6],.16,.12,.75,.3,3);return;}
  const q=amount(),fx=Math.sin(y),fz=Math.cos(y),dx=Math.cos(y),dz=-Math.sin(y);
  for(let i=0;i<3*q;i++)emit(glow,m.x+fx*.18,m.y+R(.03),m.z+fz*.18,fx*(3+Math.random()*5)+R(.7),R(.6),fz*(3+Math.random()*5)+R(.7),.042+Math.random()*.034,[7.5,4.2+R(.8),1.1],.95,.1*esc,.34*esc,0,9);
  for(let i=0;i<4*q;i++)emit(glow,m.x+fx*.22,m.y,m.z+fz*.22,fx*(7+Math.random()*9)+R(2.2),1.1+R(1.6),fz*(7+Math.random()*9)+R(2.2),.1+Math.random()*.13,[8,2.6,.5],2,.022,.004,-7,2.4);
  // Estojo: salta para a direita da arma e cai. A escopeta so ejeta em metade
  // dos disparos, que e quando a bomba e acionada.
  if(w.baseId!=='escopeta'||Math.random()<.5)
   emit(glow,m.x+dx*.12,m.y-.05,m.z+dz*.12,dx*(2.1+Math.random()*1.3)+R(.5),1.9+Math.random()*1.1,dz*(2.1+Math.random()*1.3)+R(.5),.62,[4.4,3.1,1.2],.95,.034,.03,-9.8,.25);
  if(!p.firstPerson&&!standardAiming())for(let i=0;i<2;i++)emit(soft,m.x,m.y,m.z,Math.sin(y)*2+R(.3),.3+Math.random()*.4,Math.cos(y)*2+R(.3),.5+Math.random()*.4,[.6,.6,.6],.16,.12,.75,.3,3);
  // Em primeira pessoa o cano fica fora de quadro, mas a fumaca que sobe
  // depois do tiro aparece. Uma so, para nao tapar a mira.
  else emit(soft,m.x+fx*.3,m.y,m.z+fz*.3,fx*1.3+R(.25),.75+Math.random()*.5,fz*1.3+R(.25),.42+Math.random()*.3,[.62,.6,.58],.1,.09,.5,.22,3.4);
 }
 function update(dt){
  if(!game)return;ensure();const t=now();soft.material.uniforms.now.value=glow.material.uniforms.now.value=t;
  if(lightT>0){lightT-=dt;light.intensity=lightMax*Math.max(0,lightT/lightLife);}else if(light.intensity)light.intensity=0;
  FZ2Destroy.update(dt);
  // Veículos danificados: fumaça progressiva e fogo.
  for(const v of game.vehicles||[]){if(v.destroyed||far(v.group.position.x,v.group.position.z,160))continue;const full=v.amphibious?650:250,h=v.harvest.hp/full;
   if(h<.5&&Math.random()<dt*(h<.25?22:9)){const p=v.group.localToWorld(new THREE.Vector3(R(.4),v.height*.62,v.length*.34)),g=h<.25?.07:.36;emit(soft,p.x,p.y,p.z,R(.3),1.4,R(.3),1.6,[g,g,g],.6,.4,1.9,.4,.6);if(h<.25)emit(glow,p.x,p.y-.1,p.z,R(.3),1.3,R(.3),.42,[5,1.8,.35],.8,.55,.2,.6,1);}
   if(Math.abs(v.speed)>5&&!v.watercraft&&!v.airborne&&Math.random()<dt*Math.min(26,Math.abs(v.speed)*1.5)){const p=v.group.localToWorld(new THREE.Vector3(Math.random()<.5?-v.width*.38:v.width*.38,.12,-v.length*.36)),road=FortzoneCoast.roadDistance(p.x,p.z)<5.2,b=ACTIVE_MAP.bounce||[.36,.32,.24],k=1.5;if(!road||ACTIVE_MAP.world&&activeMapId==='deserto')emit(soft,p.x,p.y,p.z,R(.5)-Math.sin(v.yaw)*1.2,.5+Math.random()*.6,R(.5)-Math.cos(v.yaw)*1.2,.9+Math.random()*.7,b.map(q=>Math.min(1,q*k)),.42,.45,2.3,.1,1.4);}
  }
 }
 return {explosion,smoke,impact,splash,hole,muzzle,update,emit,get soft(){ensure();return soft},get glow(){ensure();return glow},flash};
})();
