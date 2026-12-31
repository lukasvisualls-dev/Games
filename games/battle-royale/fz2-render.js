/* FORTZONE 2.0 · renderizador. Céu atmosférico, ciclo solar, HDR, SSAO, bloom,
 * raios de sol e correção de cor. Tudo local, sem dependências externas. */
const FZ2Render=(()=>{
 const V3=THREE.Vector3,C=THREE.Color,clamp1=v=>Math.max(0,Math.min(1,v));
 // Névoa com perspectiva aérea: curva exponencial e luz solar espalhada.
 const sunView={value:new V3(0,1,0)},sunGlow={value:new C(0,0,0)};
 THREE.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
  uniform vec3 fogColor;varying float vFogDepth;
  #ifdef FOG_EXP2
   uniform float fogDensity;
  #else
   uniform float fogNear;uniform float fogFar;
  #endif
 #endif`;
 THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
  #ifdef FOG_EXP2
   float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #else
   float fogT=max(0.,vFogDepth-fogNear*.12)/max(1.,fogFar-fogNear*.12);
   // Approximate the long atmospheric tail without exp/pow at distance.
   float fogFactor;
   if(fogT<.12)fogFactor=1.-exp(-pow(fogT*1.30,1.45)*1.7);
   else {float u310=min(1.,fogT);fogFactor=-.004758+u310*(.58999+u310*(3.83747+u310*(-7.82501+u310*(6.13722-1.81946*u310))));}
   fogFactor=max(fogFactor,smoothstep(fogFar*.82,fogFar*1.06,vFogDepth));
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
 #endif`;
 // ---------- ruído em mosaico, usado pelas nuvens e pela água ----------
 let noise;
 function noiseTexture(){
  if(noise)return noise;
  const N=256,data=new Uint8Array(N*N*4),lattice=(p,s)=>{const g=new Float32Array(p*p);let n=s;for(let i=0;i<g.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;g[i]=n/4294967296;}return g;};
  const layers=[4,8,16,32,64,128].map((p,i)=>[p,lattice(p,771+i*97),lattice(p,5501+i*61)]);
  const at=(p,g,x,y)=>{const u=x/N*p,v=y/N*p,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),q=(m,n)=>g[(m%p)+(n%p)*p];
   return (q(i,j)*(1-s)+q(i+1,j)*s)*(1-t)+(q(i,j+1)*(1-s)+q(i+1,j+1)*s)*t;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   let f=0,k=0,w=.5,r=0;for(const [p,g,h] of layers){f+=w*at(p,g,x,y);r+=w*(1-Math.abs(2*at(p,h,x,y)-1));k+=w;w*=.52;}
   const i=(y*N+x)*4;data[i]=255*f/k;data[i+1]=255*r/k;data[i+2]=255*at(8,layers[1][2],x,y);data[i+3]=255*at(128,layers[5][1],x,y);
  }
  noise=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.anisotropy=4;noise.needsUpdate=true;return noise;
 }
 // ---------- estado atmosférico ----------
 // elevação solar em graus → [zênite, horizonte, cor direta, intensidade direta, ambiente, chão]
 const KEYS=[
  [-14,[.006,.011,.026],[.014,.022,.042],[.42,.55,.86],.42,.30],
  [-5,[.028,.046,.112],[.17,.145,.19],[.48,.55,.80],.34,.34],
  [1,[.105,.18,.37],[.80,.43,.22],[1,.47,.17],1.25,.50],
  [9,[.135,.275,.57],[.83,.66,.47],[1,.70,.42],2.5,.66],
  [24,[.125,.30,.68],[.66,.76,.88],[1,.90,.74],3.35,.78],
  [70,[.105,.285,.70],[.60,.75,.92],[1,.955,.86],3.75,.84]
 ];
 const sky={hour:10,elev:40,sun:new V3(.5,.7,.5),light:new V3(.5,.7,.5),zenith:new C(),horizon:new C(),direct:new C(),power:3,ambient:.8,cover:.38,wet:0,flash:0,rate:1/115,night:0,exposure:1};
 function sample(e){
  let i=0;while(i<KEYS.length-2&&e>KEYS[i+1][0])i++;
  const a=KEYS[i],b=KEYS[i+1],t=clamp1((e-a[0])/(b[0]-a[0])),m=(x,y)=>x+(y-x)*t;
  sky.zenith.setRGB(...a[1].map((v,k)=>m(v,b[1][k])));sky.horizon.setRGB(...a[2].map((v,k)=>m(v,b[2][k])));
  sky.direct.setRGB(...a[3].map((v,k)=>m(v,b[3][k])));sky.power=m(a[4],b[4]);sky.ambient=m(a[5],b[5]);
 }
 function setHour(h){
  sky.hour=((h%24)+24)%24;
  const phase=(sky.hour-6)/12*Math.PI,peak=(ACTIVE_MAP?.sunPeak??58)*Math.PI/180;
  const y=Math.sin(phase)*Math.sin(peak),az=-.5+Math.cos(phase)*1.35;
  const flat=Math.sqrt(Math.max(.02,1-y*y));
  sky.sun.set(Math.sin(az+.9)*flat,y,Math.cos(az+.9)*flat).normalize();
  sky.elev=Math.asin(sky.sun.y)*180/Math.PI;sample(sky.elev);
  sky.night=clamp1((-sky.elev-1)/8);
  // Abaixo do horizonte a luz direta passa a ser a da lua.
  if(sky.elev>-3)sky.light.copy(sky.sun).setY(Math.max(.10,sky.sun.y)).normalize();
  else sky.light.set(-sky.sun.x*.62,.72,-sky.sun.z*.62).normalize();
 }
 // ---------- domo do céu ----------
 const skyUniforms={sun:{value:sky.sun},moon:{value:new V3(0,1,0)},zenith:{value:sky.zenith},horizon:{value:sky.horizon},direct:{value:sky.direct},haze:{value:new C()},cover:{value:.4},clock:{value:0},night:{value:0},flash:{value:0},gloom:{value:0},noiseMap:{value:null},disc:{value:1}};
 const skyGLSL=`uniform vec3 sun,moon,zenith,horizon,direct,haze;uniform float cover,clock,night,flash,gloom,disc;uniform sampler2D noiseMap;
  float hash(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
  vec3 air(vec3 d){
   float h=max(d.y,0.),mu=max(dot(d,sun),0.);
   vec3 c=mix(horizon,zenith,1.-exp(-h*3.6));
   c+=horizon*.34*exp(-h*13.);
   c+=direct*(pow(mu,7.)*.12+pow(mu,42.)*.26+pow(mu,420.)*.75)*(1.-night)*(1.-gloom*.8);
   return c;
  }
  vec2 clouds(vec2 p,float cov){
   vec2 w=vec2(clock*.0021,clock*.0008);
   vec4 a=texture2D(noiseMap,p*.105+w),b=texture2D(noiseMap,p*.37-w*.6+a.gb*.05),c=texture2D(noiseMap,p*1.26+w*1.7);
   float f=a.r*.60+b.g*.27+c.r*.14;
   float e=mix(.72,.30,cov);
   return vec2(smoothstep(e,e+.21,f),f);
  }
  /* 2.5: nuvem com volume. A camada antiga era um desenho plano esticado no
     ceu; aqui o raio atravessa a camada em fatias, de baixo (base chata) para
     cima (topo estufado), e cada fatia sabe quanto sol chega ate ela. */
  #ifdef NUVEM_CHEIA
  // Nivel do filtro pela distancia: dentro do laco a placa nao sabe calcular
  // sozinha, e as nuvens saiam com cortes retos.
  float massa(vec3 q,float nivel){
   vec2 w=vec2(clock*.0021,clock*.0008);
   vec4 a=textureLod(noiseMap,q.xz*.047+w*.5,nivel),m=textureLod(noiseMap,q.xz*.19+w,nivel);
   float h=q.y,corte=mix(.63,.41,cover)-gloom*.066;
   float d=(a.r-.5)*.75+(m.r-.5)*1.25+.5-corte-h*h*.20-(1.-smoothstep(0.,.12,h))*.10;
   if(d<=0.)return 0.;
   vec4 b=textureLod(noiseMap,q.xz*.70-w*(.6+h*gloom*1.3)+h*vec2(.21,.13),nivel+.5),c=textureLod(noiseMap,q.xz*2.3+w*1.7-h*vec2(.23,.31),nivel+1.);
   d-=(1.-b.g)*.13*(.7+h)+(1.-c.r)*.075;
   return clamp(d*7.,0.,1.);
  }
  vec4 cumulos(vec3 d){
   float k=1./(d.y+.085),nivel=clamp(log2(k*.35),0.,4.),alfa=0.,mu=max(dot(d,sun),0.);vec3 soma=vec3(0.);
   vec3 rumo=normalize(vec3(sun.x,max(sun.y,.18),sun.z));
   vec2 luz=rumo.xz*.16;float sobe=rumo.y*.42;
   float grao=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 sombra=mix(zenith*.95+horizon*.42,horizon,.42)*(.80-.36*gloom);
   vec3 clara=direct*mix(1.12,.12,night)*(1.-gloom*.72);
   for(int i=0;i<PASSOS;i++){
    float h=(float(i)+grao)/float(PASSOS);vec2 onde=d.xz*k*(1.02+h*.36);vec3 q=vec3(onde.x,h,onde.y);
    float m=massa(q,nivel);if(m<=0.)continue;
    float t=massa(vec3(q.x+luz.x,min(1.,h+sobe*.5),q.z+luz.y),nivel+.6)*.9+massa(vec3(q.x+luz.x*2.4,min(1.,h+sobe),q.z+luz.y*2.4),nivel+1.)*.7;
    float sol=exp(-t*1.7-m*.35)*(1.-.35*exp(-m*3.));
    vec3 cor=sombra*(.55+.60*h)+clara*(.05+sol)+direct*pow(mu,9.)*exp(-m*2.2)*1.0*(1.-night);
    float a=m*(1.-exp(-9./float(PASSOS)*1.35));
    soma+=(1.-alfa)*a*cor;alfa+=(1.-alfa)*a;if(alfa>.97)break;
   }
   soma+=vec3(.7,.78,1.)*flash*1.5*alfa;
   return vec4(soma/max(alfa,.001),alfa);
  }
  #endif
  vec3 skyColor(vec3 d){
   vec3 c=air(d);
   if(night>.01&&d.y>0.){
    vec3 q=floor(d*190.);float s=hash(q);
    c+=vec3(.8,.9,1.)*step(.9972,s)*(.3+.7*fract(s*917.))*night*smoothstep(.03,.3,d.y)*.55;
    float m=dot(d,moon);c+=vec3(.86,.92,1.)*(smoothstep(.99945,.99962,m)*1.6+pow(max(m,0.),260.)*.09)*night;
   }
   c+=direct*smoothstep(.99955,.99985,dot(d,sun))*26.*disc*(1.-night)*(1.-gloom);
   if(d.y>.012){
    vec2 p=d.xz/(d.y+.085)*1.05;
    #ifdef NUVEM_CHEIA
     // Veu fino e alto por tras, cumulos na frente.
     vec2 fino=clouds(p*.42+7.,cover*.55);
     c=mix(c,horizon*.75+direct*(.42-.30*night),fino.x*.30*smoothstep(.02,.30,d.y)*(1.-gloom*.6));
     vec4 n=cumulos(d);
     c=mix(c,n.rgb,n.a*smoothstep(.012,.10,d.y));
     vec2 k=vec2(0.);
    #else
    vec2 k=clouds(p,cover);
    #endif
    if(k.x>.002){
     vec2 toSun=normalize(sun.xz+vec2(.001))*.17;
     float thick=clouds(p+toSun,cover).x*.62+clouds(p+toSun*2.2,cover).x*.38;
     float lit=exp(-thick*1.75)*(1.-.52*k.x*k.x);
     float mu=max(dot(d,sun),0.);
     vec3 shade=mix(zenith*1.05+horizon*.34,horizon,.35);
     vec3 cl=shade*(.64-.36*gloom)+direct*(.16+.92*lit)*mix(.96,.12,night)*(1.-gloom*.72)+direct*pow(mu,10.)*(1.-k.x)*1.1*(1.-night);
     cl+=vec3(.7,.78,1.)*flash*1.5;
     float fade=smoothstep(.012,.15,d.y);
     c=mix(c,cl,k.x*fade*.94);
    }
   }
   c=mix(c,haze,exp(-max(d.y,0.)*mix(17.,3.2,gloom))*.86);
   if(d.y<0.)c=haze;
   return c+vec3(.35,.4,.55)*flash*.3;
  }`;
 let dome;
 // Fatias por preset: o ceu ocupa meia tela, e em placa fraca fica o plano.
 const fatias=()=>({low:0,normal:9,high:13}[FortzoneSettings.get('vegetation')]??9);
 function makeDome(cheia=0){
  skyUniforms.noiseMap.value=noiseTexture();
  const m=new THREE.ShaderMaterial({uniforms:skyUniforms,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
   vertexShader:'varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:(cheia?'#define NUVEM_CHEIA\n#define PASSOS '+cheia+'\n':'')+skyGLSL+'varying vec3 dir;void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}'});
  const d=new THREE.Mesh(new THREE.SphereGeometry(100,48,28),m);d.frustumCulled=false;d.renderOrder=-1e4;d.name='fz2-ceu';
  d.userData.sharedBattleGeometry=d.userData.sharedBattleMaterial=true;return d;
 }
 // ---------- ambiente refletido ----------
 let pmrem=null,env=null,envKey='',envScene=null,envDome=null;
 function refreshEnvironment(scene){
  const key=[Math.round(sky.hour*5),Math.round(sky.cover*6),Math.round(skyUniforms.gloom.value*5),activeMapId].join();
  if(key===envKey&&env){scene.environment=env.texture;return;}
  envKey=key;pmrem??=new THREE.PMREMGenerator(renderer);
  if(!envScene){envScene=new THREE.Scene();envDome=makeDome();envScene.add(envDome);
   const floor=new THREE.Mesh(new THREE.CircleGeometry(60,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial());floor.position.y=-7;floor.name='chao';envScene.add(floor);}
  const g=ACTIVE_MAP?.bounce??[.20,.19,.13],lum=(sky.power*Math.max(.1,sky.light.y)*.21+.16)*(1-skyUniforms.gloom.value*.4);
  envScene.getObjectByName('chao').material.color.setRGB(g[0]*lum,g[1]*lum,g[2]*lum);
  const old=env;skyUniforms.disc.value=.0;env=pmrem.fromScene(envScene,.012,.1,200);skyUniforms.disc.value=1;old?.dispose();
  scene.environment=env.texture;
 }
 // ---------- clima e hora aplicados a cada quadro ----------
 let started=null,flashTimer=8,shadowTick=0;
 function begin(scene){
  started=scene;envKey='';dome=makeDome(fatias());scene.add(dome);
  const opt=game?.fz2Mode||{};
  sky.rate=opt.timeRate??1/115;sky.start=opt.hour??ACTIVE_MAP?.hour??(friendBattle?9.5:8+Math.random()*7);
  setHour(sky.start);flashTimer=6;
 }
 const gray=new C(),tint=new C();
 function camLimit(){
  const h=Math.max(0,camera.position.y-arenaMeshHeight(camera.position.x,camera.position.z));
  return h>85?Math.max(1070,h*1.7+400):sniperAiming()?900:480*FortzoneSettings.get('distance')/100+130;
 }
 function atmosphere(e,w,dt){
  const scene=game.scene;if(started!==scene)begin(scene);game.fz2Weather=w;
  setHour(game.survival?14+game.survival.seconds/30:game.training?10.6:sky.start+e.time*sky.rate);
  const storm=clamp1(w.rain*.85+w.fog*.55+(w.sand||0)*.7+(w.snow||0)*.5),cloudy=clamp1(w.strength);
  skyUniforms.cover.value+=((.30+(ACTIVE_MAP?.cloud??0)+cloudy*.42)-skyUniforms.cover.value)*Math.min(1,dt*.4+.0001+(e.time<.5?1:0));
  sky.cover=skyUniforms.cover.value;skyUniforms.gloom.value=storm;skyUniforms.clock.value=e.time;skyUniforms.night.value=sky.night;skyUniforms.moon.value.copy(sky.light);
  // Relâmpagos somente em tempestade de chuva.
  flashTimer-=dt;if(w.rain>.55&&flashTimer<=0){flashTimer=7+Math.random()*13;sky.flash=1;if(typeof FZ2Audio!=="undefined")FZ2Audio.thunder(.4+Math.random()*2.2);}
  sky.flash=Math.max(0,sky.flash-dt*(sky.flash>.6?7:3.2));skyUniforms.flash.value=sky.flash;
  const day=1-storm*.55;
  // Cor do horizonte: também é a cor da névoa, para o terreno sumir dentro do céu.
  const l=sky.horizon.r*.3+sky.horizon.g*.59+sky.horizon.b*.11;
  gray.setRGB(l*.86,l*.91,l*.95);if(w.sand)gray.lerp(tint.setRGB(.62*l*1.5,.36*l*1.5,.18*l*1.5),clamp1(w.sand*1.15));if(w.snow)gray.lerp(tint.setRGB(l*1.05,l*1.09,l*1.14),w.snow*.7);
  skyUniforms.haze.value.copy(sky.horizon).lerp(gray,clamp1(storm*1.05)).multiplyScalar(1-.24*storm);
  if(ACTIVE_MAP?.haze&&!sky.night)skyUniforms.haze.value.multiply(tint.setRGB(...ACTIVE_MAP.haze));
  const amb=FortzoneSettings.get('ambientLight')/100;
  if(e.sun){e.sun.color.copy(sky.direct);e.sun.intensity=sky.power*day*(1-cloudy*.30)*(1-storm*.5)+sky.flash*1.15;
   if(e.sun.castShadow&&e.sun.target){const p=focus();placeSun(e.sun,p);}}
  if(e.hemi){e.hemi.color.copy(sky.zenith).lerp(sky.horizon,.55);const m=Math.max(e.hemi.color.r,e.hemi.color.g,e.hemi.color.b,.02);e.hemi.color.multiplyScalar(1/m);
   const b=ACTIVE_MAP?.bounce??[.20,.19,.13],q=Math.max(...b);e.hemi.groundColor.setRGB(b[0]/q,b[1]/q,b[2]/q);
   e.hemi.intensity=(sky.ambient*.50+(sky.night*.15)+sky.flash*1.8)*amb*(1-storm*.12);}
  const f=scene.fog;if(f&&!(camera.position.y<-.16&&ACTIVE_MAP.sea!==false)){
   const a=w.fog,base=ACTIVE_MAP?.view??[900,4600];f.color.copy(skyUniforms.haze.value);
   if(sky.flash)f.color.addScalar(sky.flash*.12);
   f.near=base[0]*(1-a)+12*a;f.far=(base[1]*(1-a)+(150-60*(w.sand||0))*a)*(1-.38*sky.night);
   // Ease into the horizon before the local camera clips the world.
   const end=camLimit();
   f.near=Math.min(f.near,end*.46);f.far=Math.min(f.far,end);
   renderer.setClearColor(f.color);
  }
  if(quality.env)refreshEnvironment(scene);else scene.environment=null;
  leafGlow.value.copy(sky.direct).multiplyScalar(sky.power*.115*day*(1-cloudy*.3));
  sky.exposure=(1.0+sky.night*.75+storm*.16)*(ACTIVE_MAP?.exposure??1);
 }
 const focus=()=>game.events?.spectator&&game.events.target?.alive?game.events.target.pos:BattleVehicles.current(game.player)?.group.position||game.player.pos;
 const texel=new V3(),sx=new V3(),sy=new V3();
 // Sombra acompanha o jogador em passos de um texel: sem tremor nas bordas.
 function placeSun(sun,p){
  {
   const h=p.y-arenaMeshHeight(p.x,p.z);
   const high=h>(game.highShadow310?65:80);
   if(high){game.highShadow310=true;sun.shadow.needsUpdate=false;return}
   if(game.highShadow310){game.highShadow310=false;sun.shadow.needsUpdate=true}
  }
  const R=Math.min(32,quality.shadowRange*.46),size=sun.shadow.mapSize.x,step=2*R/size,d=sky.light;
  const cam=sun.shadow.camera;if(cam.right!==R){Object.assign(cam,{left:-R,right:R,top:R,bottom:-R,near:112,far:259});cam.updateProjectionMatrix();}
  sx.crossVectors(UP,d).normalize();sy.crossVectors(d,sx).normalize();
  const f=forwardVec(game.camYaw,0);texel.set(p.x+f.x*R*.42,arenaMeshHeight(p.x,p.z)*.5+p.y*.5,p.z+f.z*R*.42);
  const a=Math.round(texel.dot(sx)/step)*step,b=Math.round(texel.dot(sy)/step)*step,c=texel.dot(d);
  texel.set(0,0,0).addScaledVector(sx,a).addScaledVector(sy,b).addScaledVector(d,c);
  sun.target.position.copy(texel);sun.position.copy(texel).addScaledVector(d,190);sun.target.updateMatrixWorld();
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;
  if(++shadowTick%Math.max(3,quality.shadowEvery)===0)sun.shadow.needsUpdate=true;
 }
 // ---------- qualidade ----------
 const PRESETS={
  muitobaixo:{shadows:'off',ao:'off',bloom:'off',rays:'off',msaa:'off',envmap:'off',vegetation:'low',particles:'low',textures:'low',distance:60,sharp:'off',dynres:'on',water:'low'},
  baixo:{shadows:'low',ao:'off',bloom:'on',rays:'off',msaa:'off',envmap:'on',vegetation:'low',particles:'low',textures:'low',distance:70,sharp:'off',dynres:'on',water:'low'},
  medio:{shadows:'low',ao:'off',bloom:'on',rays:'on',msaa:'2',envmap:'on',vegetation:'normal',particles:'normal',textures:'normal',distance:85,sharp:'on',dynres:'on',water:'high'},
  alto:{shadows:'normal',ao:'on',bloom:'on',rays:'on',msaa:'4',envmap:'on',vegetation:'normal',particles:'normal',textures:'high',distance:100,sharp:'on',dynres:'on',water:'high'},
  ultra:{shadows:'ultra',ao:'on',bloom:'on',rays:'on',msaa:'4',envmap:'on',vegetation:'high',particles:'high',textures:'high',distance:100,sharp:'on',dynres:'off',water:'high'}
 };
 const quality={env:true,shadowRange:60,shadowEvery:1};
 function sync(){
  const g=FortzoneSettings.get;
  quality.env=g('envmap')==='on';quality.ao=g('ao')==='on';quality.bloom=g('bloom')==='on';quality.rays=g('rays')==='on';quality.sharp=g('sharp')==='on';quality.blur=g('motionblur')==='on';
  const s=g('msaa')==='off'?0:Number(g('msaa'));if(s!==quality.samples){quality.samples=s;dropTargets();}
  quality.shadowRange={off:40,low:42,normal:62,ultra:85}[g('shadows')]||60;quality.shadowEvery={low:3,normal:1,ultra:1}[g('shadows')]||4;
  const sun=game?.events?.sun;if(sun?.castShadow){const n={low:512,normal:1024,ultra:2048}[g('shadows')];if(n&&sun.shadow.mapSize.x!==n){sun.shadow.mapSize.setScalar(n);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true;}}
 }
 // ---------- cadeia de pós-processamento ----------
 const supported=renderer.capabilities.isWebGL2&&!!renderer.extensions.get('EXT_color_buffer_float');
 let T=null,tw=0,th=0;
 const cam2=new THREE.OrthographicCamera(-1,1,1,-1,0,1),tri=new THREE.BufferGeometry();
 tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const quad=new THREE.Mesh(tri);quad.frustumCulled=false;const quadScene=new THREE.Scene();quadScene.add(quad);
 const pass=(fragment,uniforms)=>new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;\n'+fragment});
 const U=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]));
 const depthGLSL='uniform sampler2D tDepth;uniform vec2 nf;float lin(vec2 u){float z=texture2D(tDepth,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
 const mAO=pass(depthGLSL+`uniform vec2 px,proj;uniform float seed;
  vec3 at(vec2 u){float z=lin(u);return vec3((u*2.-1.)*proj*z,-z);}
  void main(){
   float z=lin(vUv);if(z>170.){gl_FragColor=vec4(1.);return;}
   vec3 p=at(vUv),r=at(vUv+vec2(px.x,0.)),l=at(vUv-vec2(px.x,0.)),u=at(vUv+vec2(0.,px.y)),d=at(vUv-vec2(0.,px.y));
   vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(p.z-d.z)?u-p:p-d;
   vec3 n=normalize(cross(dx,dy));
   float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,occ=0.;
   float R=mix(.62,1.5,clamp(z/40.,0.,1.)),s=clamp(R/z/proj.y*.5,.004,.14);
   for(int i=0;i<10;i++){
    float f=(float(i)+.5)/10.,t=a+float(i)*2.4;
    vec3 q=at(vUv+vec2(cos(t)*proj.y/proj.x,sin(t))*s*sqrt(f))-p;
    float len=length(q)+1e-4;
    occ+=max(0.,dot(n,q)/len-.09)*smoothstep(R*1.5,R*.2,len);
   }
   gl_FragColor=vec4(clamp(1.-occ*.26,0.,1.),0.,0.,1.);
  }`,U({tDepth:null,nf:new THREE.Vector2(),px:new THREE.Vector2(),proj:new THREE.Vector2(),seed:0}));
 const mBlurAO=pass(depthGLSL+`uniform sampler2D tA;uniform vec2 dir;void main(){float z=lin(vUv),s=0.,w=0.;
   for(int i=-3;i<=3;i++){vec2 u=vUv+dir*float(i);float k=exp(-float(i*i)*.16)*step(abs(lin(u)-z),.05*z+.12);s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(s/max(w,.001));}`,U({tDepth:null,nf:new THREE.Vector2(),tA:null,dir:new THREE.Vector2()}));
 const mBright=pass(`uniform sampler2D tC;uniform vec2 px;uniform float cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=min(texture2D(tC,vUv+o*px).rgb,vec3(24.));c+=s/(1.+max(s.r,max(s.g,s.b))*.12);}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(cut,cut+1.3,l),1.);}`,U({tC:null,px:new THREE.Vector2(),cut:1.15}));
 const mDown=pass(`uniform sampler2D tC;uniform vec2 px;void main(){vec3 c=texture2D(tC,vUv).rgb*4.;c+=texture2D(tC,vUv+px).rgb+texture2D(tC,vUv-px).rgb+texture2D(tC,vUv+vec2(px.x,-px.y)).rgb+texture2D(tC,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`,U({tC:null,px:new THREE.Vector2()}));
 const mUp=pass(`uniform sampler2D tC;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(tC,vUv+vec2(cos(a),sin(a))*px*1.6).rgb;}gl_FragColor=vec4((c/8.)*k,1.);}`,U({tC:null,px:new THREE.Vector2(),k:1}));mUp.blending=THREE.AdditiveBlending;mUp.transparent=true;
 const mRays=pass(`uniform sampler2D tC,tDepth;uniform vec2 sunUv;uniform float k;void main(){vec2 d=(sunUv-vUv)/14.;vec2 u=vUv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 s=vec3(0.);float w=1.;
   for(int i=0;i<14;i++){if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&texture2D(tDepth,u).r>.99999)s+=min(texture2D(tC,u).rgb,vec3(3.2))*w;u+=d;w*=.93;}
   gl_FragColor=vec4(s/14.*k*exp(-length(sunUv-vUv)*2.4),1.);}`,U({tC:null,tDepth:null,sunUv:new THREE.Vector2(),k:1}));
 const mFinal=pass(depthGLSL+`uniform sampler2D tC,tAO,tB,tR;uniform vec2 px;uniform float exposure,useAO,useB,useR,sharp,night,time,hurt,blurK,nvg;uniform mat4 reproj;
  vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
   x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
  void main(){
   vec3 c=texture2D(tC,vUv).rgb;
   if(blurK>0.){float z=texture2D(tDepth,vUv).r;vec4 h=reproj*vec4(vec3(vUv,z)*2.-1.,1.);vec2 v=clamp((vUv-(h.xy/h.w*.5+.5))*blurK,-.022,.022);
    if(lin(vUv)>2.2){for(int i=1;i<6;i++)c+=texture2D(tC,vUv-v*float(i)/5.).rgb;c/=6.;}}
   if(sharp>0.){vec3 n=(texture2D(tC,vUv+vec2(px.x,0.)).rgb+texture2D(tC,vUv-vec2(px.x,0.)).rgb+texture2D(tC,vUv+vec2(0.,px.y)).rgb+texture2D(tC,vUv-vec2(0.,px.y)).rgb)*.25;
    vec3 q=c-n;c=max(c+clamp(q,-.16*(n+.05),.16*(n+.05))*sharp,0.);}
   if(useAO>0.){float o=texture2D(tAO,vUv).r;float l=clamp(dot(c,vec3(.33))*.7,0.,1.);c*=mix(vec3(o),vec3(1.),l*.35);}
   if(useB>0.)c+=texture2D(tB,vUv).rgb*.085;
   if(useR>0.)c+=texture2D(tR,vUv).rgb;
   c=aces(c*exposure*1.32);
   c=pow(c,vec3(1./2.2));
   // Correção: sombras frias, luzes levemente quentes, contraste em S suave.
   float l=dot(c,vec3(.299,.587,.114));
   c=mix(c,c*c*(3.-2.*c),.20);
   c+=mix(vec3(-.006,.001,.012),vec3(.013,.005,-.012),smoothstep(.15,.85,l));
   c=mix(vec3(l),c,mix(1.03,.80,night));
   vec2 q=vUv-.5;c*=1.-dot(q,q)*.42;
   if(nvg>0.){float g=dot(c,vec3(.45,.6,.25))*1.5;c=vec3(.16,1.,.34)*g*(1.-dot(q,q)*1.5)+fract(sin(dot(vUv+time,vec2(12.9,78.2)))*43758.)*.035;}
   c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
   gl_FragColor=vec4(c,1.);
  }`,U({tC:null,tAO:null,tB:null,tR:null,tDepth:null,nf:new THREE.Vector2(),px:new THREE.Vector2(),exposure:1,useAO:0,useB:0,useR:0,sharp:0,night:0,time:0,hurt:0,blurK:0,nvg:0,reproj:new THREE.Matrix4()}));
 function rt(w,h,opt={}){return new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,...opt});}
 function dropTargets(){if(!T)return;for(const t of T.all){t.depthTexture?.dispose();t.dispose();}T=null;}
 const size=new THREE.Vector2();
 function targets(){
  renderer.getDrawingBufferSize(size);const w=Math.max(2,Math.floor(size.x*dyn.scale)),h=Math.max(2,Math.floor(size.y*dyn.scale));
  if(T&&tw===w&&th===h)return T;
  dropTargets();tw=w;th=h;
  const depth=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);depth.minFilter=depth.magFilter=THREE.NearestFilter;
  const main=rt(w,h,{depthBuffer:true,depthTexture:depth,samples:quality.samples||0});
  const aoA=rt(w/2,h/2),aoB=rt(w/2,h/2),bloom=[4,8,16,32].map(k=>rt(w/k,h/k)),rays=rt(w/4,h/4);
  T={main,aoA,aoB,bloom,rays,all:[main,aoA,aoB,...bloom,rays]};return T;
 }
 function run(material,target){quad.material=material;renderer.setRenderTarget(target);renderer.render(quadScene,cam2);}
 // Escala dinâmica: reduz apenas a resolução 3D, o HUD continua nítido.
 const dyn={scale:1,ema:16,wait:0,slow:0,stable:0};
 function dynamic(ms){
  if(FortzoneSettings.get('dynres')!=='on'){dyn.scale=1;dyn.slow=dyn.stable=dyn.wait=0;dyn.ema=16;return;}
  if(!(ms>0&&ms<1500)||document.hidden)return;
  const goal=1000/Math.min(50,Number(FortzoneSettings.get('fpslimit'))||50);
  dyn.ema+=(Math.min(ms,125)-dyn.ema)*.12;
  dyn.slow=ms>goal*1.15?dyn.slow+1:0;
  dyn.stable=dyn.ema<goal*.87?dyn.stable+ms:0;
  dyn.wait=Math.max(0,dyn.wait-ms);
  if(!dyn.wait&&dyn.slow>=5&&dyn.ema>goal*1.16&&dyn.scale>.58){
   dyn.scale=Math.max(.58,dyn.scale-(dyn.ema>goal*2?.16:.08));dyn.wait=900;dyn.slow=0;
  }else if(!dyn.wait&&dyn.stable>3500&&dyn.scale<1){
   dyn.scale=Math.min(1,dyn.scale+.06);dyn.wait=3000;dyn.stable=0;
  }
 }
 const sunPos=new V3(),viewProj=new THREE.Matrix4(),lastVP=new THREE.Matrix4(),inv=new THREE.Matrix4();let hadLast=false;
 function render(scene,cam,ms=16){
  dynamic(ms);
  if(!supported||FortzoneSettings.get('post')==='off'){
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=sky.exposure*.86;renderer.setRenderTarget(null);renderer.render(scene,cam);return;
  }
  renderer.toneMapping=THREE.NoToneMapping;
  const t=targets(),d=t.main.depthTexture;renderer.setRenderTarget(t.main);renderer.render(scene,cam);const info={...renderer.info.render};
  const nf=[cam.near,cam.far],P=[Math.tan(cam.fov*Math.PI/360)*cam.aspect,Math.tan(cam.fov*Math.PI/360)];
  const auto=renderer.autoClear;renderer.autoClear=false;const f=mFinal.uniforms;
  f.useAO.value=0;if(quality.ao){
   Object.assign(mAO.uniforms.tDepth,{value:d});mAO.uniforms.nf.value.set(...nf);mAO.uniforms.px.value.set(1/tw,1/th);mAO.uniforms.proj.value.set(...P);run(mAO,t.aoA);
   mBlurAO.uniforms.tDepth.value=d;mBlurAO.uniforms.nf.value.set(...nf);mBlurAO.uniforms.tA.value=t.aoA.texture;mBlurAO.uniforms.dir.value.set(2/tw,0);run(mBlurAO,t.aoB);
   mBlurAO.uniforms.tA.value=t.aoB.texture;mBlurAO.uniforms.dir.value.set(0,2/th);run(mBlurAO,t.aoA);f.tAO.value=t.aoA.texture;f.useAO.value=1;
  }
  f.useB.value=0;if(quality.bloom){
   mBright.uniforms.tC.value=t.main.texture;mBright.uniforms.px.value.set(1.4/tw,1.4/th);mBright.uniforms.cut.value=1.1/Math.max(.4,sky.exposure);run(mBright,t.bloom[0]);
   for(let i=1;i<4;i++){mDown.uniforms.tC.value=t.bloom[i-1].texture;mDown.uniforms.px.value.set(1/t.bloom[i-1].width,1/t.bloom[i-1].height);run(mDown,t.bloom[i]);}
   for(let i=3;i>0;i--){mUp.uniforms.tC.value=t.bloom[i].texture;mUp.uniforms.px.value.set(1/t.bloom[i].width,1/t.bloom[i].height);run(mUp,t.bloom[i-1]);}
   f.tB.value=t.bloom[0].texture;f.useB.value=1;
  }
  f.useR.value=0;if(quality.rays&&sky.night<.3){
   sunPos.copy(cam.position).addScaledVector(sky.sun,1000).project(cam);const ahead=cam.getWorldDirection(new V3()).dot(sky.sun);
   if(ahead>.12&&sky.elev>-2){const m=mRays.uniforms;m.tC.value=t.main.texture;m.tDepth.value=d;m.sunUv.value.set(sunPos.x*.5+.5,sunPos.y*.5+.5);m.k.value=.17*smooth(ahead)*(1-skyUniforms.gloom.value);run(mRays,t.rays);f.tR.value=t.rays.texture;f.useR.value=1;}
  }
  viewProj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  f.blurK.value=0;if(quality.blur&&hadLast){f.reproj.value.copy(lastVP).multiply(inv.copy(viewProj).invert());f.blurK.value=.55;}
  lastVP.copy(viewProj);hadLast=true;
  f.tC.value=t.main.texture;f.tDepth.value=d;f.nf.value.set(...nf);f.px.value.set(1/tw,1/th);f.exposure.value=sky.exposure;f.sharp.value=quality.sharp?.75:0;f.night.value=sky.night;f.time.value=(performance.now()%1000)/1000;f.nvg.value=game?.fz2Nvg?1:0;
  run(mFinal,null);renderer.autoClear=auto;api.info=info;
 }
 // Render the independent optical projection directly into the physical rear glass.
 let opticalTarget=null,opticalCamera=null,weaponCamera=null,weaponScene=null,viewLights=null;
 function opticalLens(scene,cam,zoom,view){
  if(!view?.optical?.lens)return;
  const size=renderer.getSize(new THREE.Vector2()),side=Math.min(size.x,size.y)*.53;
  const resolution=Math.max(256,Math.min(768,Math.ceil(side*renderer.getPixelRatio())));
  if(!opticalTarget){opticalCamera=new THREE.PerspectiveCamera();opticalTarget=new THREE.WebGLRenderTarget(resolution,resolution,{type:THREE.HalfFloatType,depthBuffer:true});}
  if(Math.abs(opticalTarget.width-resolution)>64)opticalTarget.setSize(resolution,resolution);
  opticalCamera.copy(cam);opticalCamera.aspect=1;
  const glass=view.optical.lens,center=glass.getWorldPosition(new V3()),edge=glass.localToWorld(new V3(view.optical.radius,0,0));
  const distance=Math.max(.02,center.distanceTo(cam.position)),shown=Math.min(.8,Math.max(.2,center.distanceTo(edge)/distance/Math.tan(cam.fov*Math.PI/360)));
  opticalCamera.fov=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*shown/Math.max(1,zoom))*180/Math.PI;opticalCamera.updateProjectionMatrix();opticalCamera.updateMatrixWorld(true);
  const auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,visible=view.group.visible;
  try{
   view.group.visible=false;renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;renderer.toneMapping=THREE.NoToneMapping;
   renderer.setRenderTarget(opticalTarget);renderer.render(scene,opticalCamera);
   if(glass.material.map!==opticalTarget.texture){glass.material.map=opticalTarget.texture;glass.material.needsUpdate=true;}
  }finally{view.group.visible=visible;renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;}
 }
 function scopedFrame(scene,cam,ms,zoom,view){
  opticalLens(scene,cam,zoom,view);
  if(!weaponScene){
   weaponScene=new THREE.Scene();weaponCamera=new THREE.PerspectiveCamera();
   viewLights=[new THREE.HemisphereLight(0xdceaff,0x6b675e,1.35),new THREE.DirectionalLight(0xfff2d4,2.0),new THREE.DirectionalLight(0xb8d8ff,.63)];
   viewLights[1].position.set(3,7,-4);viewLights[2].position.set(-3,2,4);weaponScene.add(...viewLights);
  }
  // The world keeps its original near/far range and all scene effects.
  const group=view.group,parent=group.parent,auto=renderer.autoClear,tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,shadow=renderer.shadowMap.autoUpdate;
  group.visible=false;
  try{render(scene,cam,ms);}finally{group.visible=true;}
  weaponScene.environment=scene.environment;weaponCamera.copy(cam);weaponCamera.near=.012;weaponCamera.far=12;weaponCamera.updateProjectionMatrix();weaponCamera.updateMatrixWorld(true);
  try{
   weaponScene.add(group);renderer.setRenderTarget(null);renderer.clearDepth();renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=sky.exposure*.86;
   renderer.render(weaponScene,weaponCamera);
  }finally{parent.add(group);renderer.autoClear=auto;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.shadowMap.autoUpdate=shadow;}
 }
 const smooth=v=>{v=clamp1(v);return v*v*(3-2*v);};
 // ---------- vento nas árvores ----------
 const windClock={value:0},windForce={value:.5},leafGlow={value:new C()};
 // Para onde o vento sopra. Gira devagar em fz2-weather.
 const windDir={value:new THREE.Vector2(.86,.51)};
 // Luz que atravessa as folhas: evita copas pretas na contraluz.
 const leafLight=s=>{s.uniforms.fzGlow=leafGlow;s.fragmentShader='uniform vec3 fzGlow;\n'+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*fzGlow;');};
 function windy(material,scale=1){
  if(material.userData.fz2Wind)return material;material.userData.fz2Wind=true;
  const prior=material.onBeforeCompile;
  material.onBeforeCompile=(s,r)=>{prior?.call(material,s,r);s.uniforms.fzWind=windClock;s.uniforms.fzForce=windForce;leafLight(s);
   s.uniforms.fzDir=windDir;
   // 2.4.8: o balanco estava em 4 cm no alto de uma arvore de 8 m -- escrito,
   // mas invisivel. Agora a amplitude da para ver, a rajada atravessa o mapa
   // em vez de todas as arvores balancarem juntas, e a direcao vem do tempo.
   s.vertexShader='uniform float fzWind,fzForce;\nuniform vec2 fzDir;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     vec2 fzXZ=instanceMatrix[3].xz;
     float fzP=dot(fzXZ,vec2(.13,.17))+fzWind*1.35,fzH=max(position.y,0.);
     // Rajada: onda lenta e larga andando na direcao do vento.
     float fzG=.58+.42*sin(fzWind*.37-dot(fzXZ,fzDir)*.021);
     float fzS=(sin(fzP)+.45*sin(fzP*2.3+fzH*2.)+.22*sin(fzP*5.1+position.x*7.))*fzForce*fzG*${scale.toFixed(4)};
     transformed.xz+=fzS*fzH*fzDir;
     vec2 away=fzXZ-cameraPosition.xz;
     transformed.xz+=away*max(0.,1.-length(away)/1.65)*fzH*.44*step(.14,${scale.toFixed(4)});
    #endif`);};
  material.customProgramCacheKey=()=>'fz2-wind2-'+scale+(prior?.toString().length||0);
  material.needsUpdate=true;return material;
 }
 const api={alvo:()=>supported&&FortzoneSettings.get('post')!=='off'?targets().main:null,sky,skyUniforms,skyGLSL,atmosphere,render,opticalLens,scopedFrame,get opticalCamera(){return opticalCamera},sync,noiseTexture,windy,leafLight,windClock,windForce,windDir,setHour,PRESETS,dyn,quality,supported,info:null,focus,
  get envTexture(){return env?.texture}};
 return api;
})();
window.FZ2Render=FZ2Render;

