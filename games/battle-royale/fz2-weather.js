/* FORTZONE 2.0 · chuva, neve e areia. Um único lote de pontos por partida,
 * calculado na GPU. Coberturas próximas interrompem a precipitação. */
const FZ2Weather=(()=>{
 const COUNT=4200,BOX=30;
 function make(){
  const geo=new THREE.InstancedBufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));geo.setIndex([0,1,2,0,2,3]);
  const seed=new Float32Array(COUNT*4);let n=91177;const r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  for(let i=0;i<seed.length;i++)seed[i]=r();
  geo.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));geo.instanceCount=COUNT;
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{clock:{value:0},eye:{value:new THREE.Vector3()},rain:{value:0},snow:{value:0},sand:{value:0},tint:{value:new THREE.Color()},roof:{value:1e6}},
   vertexShader:`attribute vec4 seed;uniform float clock,rain,snow,sand,roof;uniform vec3 eye;varying vec2 q;varying float a;
    void main(){
     float kind=rain>=max(snow,sand)?0.:snow>=sand?1.:2.,amount=max(rain,max(snow,sand));
     float fall=kind<.5?17.+seed.w*5.:kind<1.5?1.5+seed.w*1.1:1.2;
     vec3 wind=kind<.5?vec3(2.4+rain*(1.4+.65*sin(clock*.8)),0.,.9+rain):kind<1.5?vec3(2.2+sin(clock*.6+seed.x*9.)*.9,0.,1.+cos(clock*.8+seed.y*8.)):vec3(15.+seed.w*7.,0.,5.);
     vec3 p=seed.xyz*vec3(${BOX}.,18.,${BOX}.);p.y-=clock*fall;p+=wind*clock;
     vec3 o=eye-vec3(${BOX/2}.,6.,${BOX/2}.);
     p=o+mod(p-o,vec3(${BOX}.,18.,${BOX}.));
     vec3 dir=normalize(kind<.5?vec3(wind.x*.8,-fall,wind.z*.8):vec3(0.,1.,0.));
     vec3 view=normalize(p-cameraPosition),side=normalize(cross(view,dir));
     float w=kind<.5?.0075:kind<1.5?.022+.022*seed.w:.035+.05*seed.w,h=kind<.5?-.48:w;
     vec3 b=kind<.5?dir*h:normalize(cross(side,view))*w;
     p+=side*position.x*w+b*(position.y-.5);
     q=vec2(position.x*2.,position.y*2.-1.);
     float dist=length(p-cameraPosition);
     a=step(seed.w,amount)*smoothstep(${BOX/2}.,6.,dist)*smoothstep(.4,1.4,dist)*(kind<.5?.52:kind<1.5?.9:.34);
     if(p.y>roof-.2||eye.y<-.1)a=0.;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     if(kind<.5)q.y=0.;
    }`,
   fragmentShader:`uniform vec3 tint;varying vec2 q;varying float a;void main(){float k=a*smoothstep(1.,.25,length(q));if(k<.004)discard;gl_FragColor=vec4(tint,k);}`});
  const mesh=new THREE.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=900;mesh.name='fz2-precipitacao';return mesh;
 }
 let roofAt=0,roof=1e6;
 function particles(e,w,dt){
  const rain=w.rain||0,snow=w.snow||0,sand=w.sand||0,amount=Math.max(rain,snow,sand);
  FZ2Render.windClock.value=e.time;BorealFX.weather({rain},e.time,dt);const force=.42+BorealFX.gust.value*.7+rain*1.15+sand*1.4+snow*.6;FZ2Render.windForce.value+=(force-FZ2Render.windForce.value)*Math.min(1,dt*.8);
  // 2.4.8: o vento tinha uma direcao fixa escrita no shader. Aqui ela gira
  // devagar, quase uma volta a cada dez minutos de partida, entao a mata nao
  // deita sempre para o mesmo lado.
  {const a=e.time*.0105;FZ2Render.windDir.value.set(Math.cos(a),Math.sin(a)*.72+.28).normalize();}
  if(amount<.02){if(e.rainMesh)e.rainMesh.visible=false;return;}
  if(!e.rainMesh){e.rainMesh=make();game.scene.add(e.rainMesh);}
  const m=e.rainMesh,u=m.material.uniforms,p=camera.position,now=performance.now();
  if(now-roofAt>180){roofAt=now;roof=1e6;for(const c of nearbyColliders(game.worldColliders,p.x,p.z,.05))if(!c.tree&&Number.isFinite(c.top)&&(c.bottom??c.top)>p.y-.3&&circleRectOverlapXZ(p.x,p.z,.05,c))roof=Math.min(roof,c.bottom??c.top);}
  const low=FortzoneSettings.get('particles')==='low';m.geometry.instanceCount=low?1200:COUNT;
  // Sob um telhado, a água só aparece fora do prédio: não desenha a coluna interna.
  m.visible=roof>1e5||roof-p.y>6;
  u.clock.value=e.time;u.eye.value.copy(p);u.rain.value=rain;u.snow.value=snow;u.sand.value=sand;
  const h=FZ2Render.skyUniforms.haze.value;u.tint.value.copy(h).multiplyScalar(rain>=snow&&rain>=sand?1.5:snow>=sand?1.55:1.05);u.tint.value.r+=.03;u.tint.value.g+=.03;u.tint.value.b+=.035;
 }
 return {particles};
})();
