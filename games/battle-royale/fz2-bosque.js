/* 2.5: todas as arvores e moitas do mapa.
   As 27 arvores do pacote so apareciam a menos de 59 m, dezesseis de cada; dali
   em diante o que se via era o pinheiro antigo de cartolina, em todo o mapa.
   Agora a mesma arvore existe nas duas distancias: de perto, o modelo inteiro;
   de longe, uma foto dele tirada de tres lados e de cima, guardada num atlas so.
   As fotos sao desenhadas por quadras de 256 m que nunca mudam, entao andar pelo
   mapa nao custa nada, e o mapa todo pode ter arvore ate o horizonte. */
const FZ2Bosque=(()=>{
 const T=THREE,TAU=Math.PI*2,COLS=8,LINHAS=16,QUADRA=256,CELA=40,LIMITE=56;
 const id=n=>'fz25arv'+String(n).padStart(2,'0');
 // Quem nasce onde. O numero e o da arvore no pacote.
 const LISTAS={
  copa:[28,4,14,8,6,3,5,4,7,14,8,19,2,6,20],        // mata de folha larga
  copaAlta:[28,4,8,6,3,7,5,2,14],
  baixa:[19,20,19,5,14],
  rara:[15,17,16],
  conifera:[29,12,13,12,1,13,10,12,9,13,11,12],     // serra
  neve:[12,13,12,1,12,10,24,12,13,11,12,16],
  seca:[11,17,11,16,19,18],                      // deserto
  tropical:[4,14,6,8,3,15,7],
  moita:[23,21,27,23,26,21,27,22,23,25],
  moitaSeca:[26,25,26,16],
 };
 const ESTICA={9:1.2,13:1.15,20:1.3,21:1.25,24:1.5,19:1.5};
 // Vento, neve e distancias valem para os dois desenhos.
 const faixa={value:new T.Vector4(64,1000,170,34)},neve={value:0};
 let atlas=null,tamanhos=[],pintadas=false;

 // Duas arvores do pacote vinham de primavera, com a copa branca e rosa, e no
 // meio do verde pareciam textura faltando. Ganham o tom das outras.
 function acerta(models){
  if(pintadas)return;pintadas=true;
  for(const [n,r,g,b] of [[20,.22,.30,.08],[22,.24,.33,.09],[25,.42,.40,.07]]){
   const m=models[id(n)];if(!m)continue;
   for(const p of m.parts){
    if(!/leaves|needle/i.test(p.material.name))continue;
    const c=p.geometry.attributes.color;let soma=0;
    for(let i=0;i<c.count;i++)soma+=c.getX(i)+c.getY(i)+c.getZ(i);
    const meio=soma/c.count||1;
    for(let i=0;i<c.count;i++){const k=.45+.55*(c.getX(i)+c.getY(i)+c.getZ(i))/meio;c.setXYZ(i,r*k,g*k,b*k);}
    c.needsUpdate=true;
   }
  }
 }
 const NEVE_GLSL='vec3 fzNevar(vec3 c,float cima){return mix(c,vec3(.80,.86,.94),clamp(cima,0.,1.)*uNeve);}';
 function materialPerto(m){
  if(m.userData.bosque)return m;m.userData.bosque=true;
  const antes=m.onBeforeCompile,chave=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{antes?.call(m,s,r);s.uniforms.uNeve=neve;
   s.vertexShader='varying float fzCima;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    fzCima=abs(normalize(objectNormal).y);`);
   s.fragmentShader='varying float fzCima;uniform float uNeve;\n'+NEVE_GLSL+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb=fzNevar(diffuseColor.rgb,smoothstep(.22,.85,fzCima)*.8);`);};
  m.customProgramCacheKey=()=>'bosque/'+(chave?chave.call(m):'');
  m.needsUpdate=true;return m;
 }
 // ---------- fotos ----------
 function fotografa(models,renderer){
  if(atlas)return;
  const LADO=FortzoneSettings.get('vegetation')==='low'?128:256;
  atlas=new T.WebGLRenderTarget(COLS*LADO,LINHAS*LADO,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:true});
  atlas.texture.anisotropy=4;
  const cena=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,0,.01,200),mats=[];
  const velho={alvo:renderer.getRenderTarget(),auto:renderer.autoClear,cor:renderer.getClearColor(new T.Color()),alfa:renderer.getClearAlpha(),sombra:renderer.shadowMap.enabled};
  renderer.shadowMap.enabled=false;renderer.autoClear=false;renderer.setClearColor(0,0);
  // Fundo transparente mas verde: o filtro de distancia mistura a borda da folha
  // com ele, e preto deixaria um contorno sujo em volta de cada arvore.
  const fundo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tom:{value:new T.Vector3()}},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 tom;void main(){gl_FragColor=vec4(tom,0.);}'}));
  fundo.frustumCulled=false;fundo.renderOrder=-1;cena.add(fundo);
  renderer.setRenderTarget(atlas);renderer.clear();
  for(let n=1;n<=29;n++){
   const m=models[id(n)];tamanhos[n]=null;if(!m)continue;
   const raio=Math.max(m.size.x,m.size.z)*.54,alt=m.size.y;tamanhos[n]={raio,alt};
   const g=new T.Group();fundo.material.uniforms.tom.value.set(.36,.30,.24);
   for(const p of m.parts){
    const folha=/leaves|needle/i.test(p.material.name);
    if(folha){const c=p.geometry.attributes.color,s=[0,0,0];for(let i=0;i<c.count;i+=7){s[0]+=c.getX(i);s[1]+=c.getY(i);s[2]+=c.getZ(i);}
     fundo.material.uniforms.tom.value.set(...s.map(v=>Math.pow(v*7/c.count*.42,1/2.2)));}
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{mapa:{value:p.material.map},corte:{value:folha?.32:0},ganho:{value:folha?1:.78},alt:{value:alt},raio:{value:raio}},vertexColors:true,
     vertexShader:'varying vec2 u;varying vec3 c,n,p;void main(){u=uv;c=color;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
     // So a cor e a sombra de dentro da copa; sol e ceu entram na hora.
     fragmentShader:`varying vec2 u;varying vec3 c,n,p;uniform sampler2D mapa;uniform float corte,alt,raio,ganho;
      void main(){vec4 t=texture2D(mapa,u);if(t.a<corte)discard;
       float fora=clamp(length(vec3(p.x,(p.y-alt*.6)*.8,p.z))/max(raio,alt*.42),0.,1.);
       float s=(.52+.48*fora)*(.80+.28*abs(normalize(n).y));
       gl_FragColor=vec4(pow(max(t.rgb*c*s*ganho,0.),vec3(1./2.2)),1.);}`});
    mats.push(mat);const o=new T.Mesh(p.geometry,mat);o.matrixAutoUpdate=false;o.matrix.copy(p.transform);o.frustumCulled=false;g.add(o);
   }
   cena.add(g);
   for(let v=0;v<4;v++){
    const q=(n-1)*4+v,x=(q%COLS)*LADO,y=Math.floor(q/COLS)*LADO;
    if(v<3){const a=v*Math.PI/3;Object.assign(cam,{left:-raio,right:raio,top:alt,bottom:0});cam.up.set(0,1,0);cam.position.set(Math.sin(a)*90,0,Math.cos(a)*90);cam.lookAt(0,0,0);}
    else{Object.assign(cam,{left:-raio,right:raio,top:raio,bottom:-raio});cam.up.set(0,0,-1);cam.position.set(0,90,0);cam.lookAt(0,0,0);}
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    atlas.viewport.set(x,y,LADO,LADO);atlas.scissor.set(x,y,LADO,LADO);atlas.scissorTest=true;
    renderer.setRenderTarget(atlas);renderer.render(cena,cam);
   }
   cena.remove(g);
  }
  atlas.viewport.set(0,0,COLS*LADO,LINHAS*LADO);atlas.scissor.copy(atlas.viewport);atlas.scissorTest=false;
  // Uma ultima passada vazia sobre o alvo inteiro para refazer os mipmaps.
  renderer.setRenderTarget(atlas);renderer.render(new T.Scene(),cam);
  renderer.setRenderTarget(velho.alvo);renderer.setClearColor(velho.cor,velho.alfa);renderer.autoClear=velho.auto;renderer.shadowMap.enabled=velho.sombra;
  for(const m of mats)m.dispose();fundo.geometry.dispose();fundo.material.dispose();
 }
 let longe=null;
 function materialLonge(){
  if(longe)return longe;
  const m=longe=new T.MeshLambertMaterial({alphaTest:.5,side:T.DoubleSide});m.name='Bosque de longe';
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uFotos:{value:atlas.texture},uFaixa:faixa,uNeve:neve,uVento:FZ2Render.windClock,uForca:FZ2Render.windForce,uRumo:FZ2Render.windDir});
   FZ2Render.leafLight(s);
   s.vertexShader=`attribute vec4 aLugar,aForma;attribute vec3 aTom;uniform vec4 uFaixa;uniform float uVento,uForca;uniform vec2 uRumo;
    varying vec2 vFoto;varying vec3 vTom;varying float vSome,vAlto;
    vec3 fzPonto,fzNormal;
    void fzMonta(){
     // O three so manda cameraPosition para alguns materiais, e este nao e um
     // deles: a posicao de quem olha sai da matriz de visao.
     vec3 cam=-transpose(mat3(viewMatrix))*viewMatrix[3].xyz-aLugar.xyz;float d=length(cam);bool moita=aForma.w>.5;
     float perto=moita?uFaixa.w:uFaixa.x,fim=moita?uFaixa.z:uFaixa.y;
     vSome=smoothstep(perto*.80,perto*.96,d)*(1.-smoothstep(fim*.86,fim,d));
     float desce=clamp(cam.y/max(d,.01),-1.,1.),deitado=position.z;
     float topo=smoothstep(.70,.88,desce);vSome*=deitado>.5?topo:1.-topo;
     vec3 frente=normalize(vec3(cam.x,0.,cam.z)+vec3(1e-4,0.,0.)),lado=vec3(frente.z,0.,-frente.x);
     float n=aForma.z*4.,h=aLugar.w,l=aForma.x;vec2 q=vec2(position.x*.5+.5,position.y);
     if(deitado>.5){
      vec2 g=vec2(position.x,1.-2.*position.y)*l;float c=cos(aForma.y),z=sin(aForma.y);
      fzPonto=aLugar.xyz+vec3(g.x*c+g.y*z,h*.62,g.y*c-g.x*z);fzNormal=vec3(0.,1.,0.);n+=3.;
     }else{
      float k=mod(floor((atan(frente.x,frente.z)-aForma.y)/1.0471976+.5),6.);
      if(k>2.5){k-=3.;q.x=1.-q.x;}n+=k;
      vec3 sobe=normalize(vec3(0.,1.,0.)-frente*max(desce,0.)*.55);
      fzPonto=aLugar.xyz+lado*position.x*l+sobe*position.y*h;
      fzNormal=normalize(lado*position.x*.75+vec3(0.,.35+.75*position.y,0.)+frente*.55);
      float fase=dot(aLugar.xz,vec2(.13,.17))+uVento*1.35;
      fzPonto.xz+=(sin(fase)+.45*sin(fase*2.3))*uForca*.055*h*.5*position.y*uRumo;
     }
     if(vSome<=.004||h<=0.)fzPonto=vec3(0.,-9999.,0.);
     vAlto=position.y;vTom=aTom*2.;
     q=clamp(q,.012,.988);vFoto=(vec2(mod(n,${COLS}.),floor(n/${COLS}.))+q)/vec2(${COLS}.,${LINHAS}.);
    }
    `+s.vertexShader.replace('#include <beginnormal_vertex>','fzMonta();vec3 objectNormal=fzNormal;').replace('#include <begin_vertex>','vec3 transformed=fzPonto;');
   s.fragmentShader='uniform sampler2D uFotos;uniform float uNeve;varying vec2 vFoto;varying vec3 vTom;varying float vSome,vAlto;\n'+NEVE_GLSL+'\n'+s.fragmentShader
    .replace('#include <map_fragment>',`
     vec4 foto=texture2D(uFotos,vFoto);
     // Longe, a media da folha com o vazio cai abaixo do corte e a arvore
     // some; o ganho pela distancia segura a copa cheia.
     vec2 tx=vFoto*vec2(textureSize(uFotos,0));float nivel=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));
     diffuseColor.a=foto.a*(1.+nivel*.34);
     diffuseColor.rgb*=pow(foto.rgb,vec3(2.2))*vTom*vec3(.80,.86,.84);
     diffuseColor.rgb=fzNevar(diffuseColor.rgb,(.10+.62*vAlto)*smoothstep(.30,.56,foto.g));
     float fzGrao=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(vSome<fzGrao*.98+.01)discard;`)
    // Frente e verso sao a mesma foto: a normal nao se inverte.
    .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
  };
  m.customProgramCacheKey=()=>'fz2-bosque-longe';return m;
 }
 // ---------- plantio ----------
 const cor=new T.Color(),branco=new T.Color(1,1,1),aux=new T.Color();
 function cria({scene,models,renderer}){
  acerta(models);
  for(let n=1;n<=29;n++)for(const p of models[id(n)]?.parts||[])materialPerto(p.material);
  fotografa(models,renderer);
  const todos=[],celas=new Map(),malhas=new Map(),quadras=[];let vez=0;
  const matriz=new T.Matrix4(),giro=new T.Quaternion(),eixo=new T.Euler(),onde=new T.Vector3(),escala=new T.Vector3();
  neve.value=0;
  /* especie: numero do pacote. h: altura em metros. largo: 1 = proporcao dela.
     tom: cor hexadecimal de referencia; so inclina a cor, nao pinta. */
  function planta(n,x,y,z,h,{largo=1,yaw=0,tom=0,moita=false,inclina=0}={}){
   const t=tamanhos[n];if(!t)return null;
   const e=h/t.alt,k=vez++;
   eixo.set(Math.sin(k*2.7)*inclina,yaw,Math.cos(k*4.1)*inclina,'YXZ');giro.setFromEuler(eixo);
   const s={x,y,z,h,n,yaw,moita,larg:t.raio*e*largo,mat:new T.Matrix4().compose(onde.set(x,y,z),giro,escala.set(e*largo,e,e*largo)),gone:false};
   s.bounds=new T.Sphere(new T.Vector3(x,y+h*.5,z),Math.hypot(h*.5,s.larg)+.5);
   // Nenhuma igual a outra: um pouco mais clara, mais escura, mais amarela.
   const luz=.86+.26*((k*.61803)%1);cor.copy(branco);
   if(tom){aux.setHex(tom);const m=(aux.r+aux.g+aux.b)/3||1;cor.lerp(aux.multiplyScalar(1/m),.34);}
   s.cor=[Math.min(1.9,cor.r*luz*(1+.07*Math.sin(k*1.9))),Math.min(1.9,cor.g*luz),Math.min(1.9,cor.b*luz*(1-.06*Math.sin(k*1.9)))];
   todos.push(s);
   const c=Math.floor(x/CELA)+4096*Math.floor(z/CELA);if(!celas.has(c))celas.set(c,[]);celas.get(c).push(s);
   return s;
  }
  // Escolhe na lista do bioma pela posicao, para nascer igual em todo aparelho.
  // Com altura, pula quem precisaria ser esticado demais: o ramo de um cedro de
  // 7 m levado a 14 m vira folha de bananeira.
  const escolhe=(lista,x,z,h=0)=>{const l=LISTAS[lista],k=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453),i=Math.floor((k%1)*l.length);
   let melhor=l[i],folga=0;
   for(let j=0;j<l.length;j++){const n=l[(i+j)%l.length],t=tamanhos[n];if(!t)continue;const f=t.alt*(ESTICA[n]||1.7);if(f>=h)return n;if(f>folga){folga=f;melhor=n;}}
   return melhor;};
  const conifera=(lista='conifera')=>(x,y,z,w,h,_d,yaw=0,tom=0)=>planta(escolhe(lista,x,z,h),x,y,z,h,{largo:Math.min(1.25,.8+.3*(w/h)),yaw,tom,inclina:.025});
  const moita=(lista='moita')=>(x,y,z,w,h,_d,yaw=0,tom=0)=>planta(escolhe(lista,x,z),x,y+.02,z,h*1.12,{largo:Math.min(1.35,Math.max(.8,.78*w/h)),yaw:yaw*1.7,tom,moita:true});
  function some(s){
   if(!s||s.gone)return;s.gone=true;
   if(s.quadra){s.quadra.setW(s.vaga,0);s.quadra.needsUpdate=true;}
  }
  function fecha(){
   const grupos=new Map(),mat=materialLonge();
   for(const s of todos){const k=Math.floor(s.x/QUADRA)+4096*Math.floor(s.z/QUADRA)+(game?.lab&&s.moita ? .5:0);if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(s);}
   const pos=new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0,-1,0,1,1,0,1,1,1,1,-1,1,1],3),nor=new T.Float32BufferAttribute(new Array(8).fill([0,1,0]).flat(),3);
   for(const lista of grupos.values()){
    const n=lista.length,g=new T.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    g.setAttribute('position',pos);g.setAttribute('normal',nor);
    const lugar=new T.InstancedBufferAttribute(new Float32Array(n*4),4),forma=new T.InstancedBufferAttribute(new Float32Array(n*4),4),tom=new T.InstancedBufferAttribute(new Uint8Array(n*3),3,true);
    const caixa=new T.Box3();let arvores=false;
    lista.forEach((s,i)=>{
     lugar.setXYZW(i,s.x,s.y,s.z,s.h);forma.setXYZW(i,s.larg,s.yaw,s.n-1,s.moita?1:0);
     tom.array.set(s.cor.map(v=>Math.round(v*127.5)),i*3);s.quadra=lugar;s.vaga=i;caixa.union(s.bounds.getBoundingBox(new T.Box3()));if(!s.moita)arvores=true;
    });
    g.setAttribute('aLugar',lugar);g.setAttribute('aForma',forma);g.setAttribute('aTom',tom);g.instanceCount=n;
    g.boundingBox=caixa;g.boundingSphere=caixa.getBoundingSphere(new T.Sphere());
    const o=new T.Mesh(g,mat);o.name='Bosque · quadra';o.userData.sharedBattleMaterial=true;o.matrixAutoUpdate=false;o.visible=false;scene.add(o);
    if(game?.lab)o.userData.lab308=arvores?'trees':'grass';quadras.push({o,arvores,c:g.boundingSphere});
   }
   const usadas=new Set(todos.map(s=>s.n));
   for(const n of usadas){
    const partes=models[id(n)].parts.map(p=>{
     const o=new T.InstancedMesh(p.geometry,p.material,LIMITE);o.count=0;o.visible=false;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
     o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(LIMITE*3).fill(1),3);
     o.name='Bosque · arvore';o.userData.sharedBattleGeometry=o.userData.sharedBattleMaterial=true;scene.add(o);return {o,m:p.transform};
    });
    malhas.set(n,{partes,vistos:[],n:0});
   }
  }
  const perto=[];
  // A cada poucos metros andados: quem pode aparecer inteiro e que quadras ver.
  function anda(p){
   const q=FortzoneSettings.get('vegetation')||'normal';
   faixa.value.set(q==='low'?46:q==='high'?74:62,p.high?3000:q==='low'?800:q==='high'?1900:1450,q==='low'?155:q==='high'?330:250,q==='low'?24:34);
   for(const b of quadras){const d=Math.hypot(b.c.center.x-p.x,b.c.center.z-p.z)-b.c.radius;b.o.visible=d<(b.arvores?faixa.value.y:faixa.value.z);}
   perto.length=0;if(p.high)return;
   const R=faixa.value.x*zoomMax+14,r2=R*R;
   for(let i=Math.floor((p.x-R)/CELA);i<=Math.floor((p.x+R)/CELA);i++)for(let j=Math.floor((p.z-R)/CELA);j<=Math.floor((p.z+R)/CELA);j++){
    const l=celas.get(i+4096*j);if(!l)continue;
    for(const s of l){const d=(s.x-p.x)**2+(s.z-p.z)**2;if(!s.gone&&d<(s.moita?105*105:r2)){s.d=d;perto.push(s);}}
   }
   perto.sort((a,b)=>a.d-b.d);
  }
  // Com luneta, a foto de 256 pontos ficaria do tamanho da tela: o modelo
  // inteiro passa a valer mais longe, so no pedaco que a lente mostra.
  const zoomMax=4.2;let baseX=0;
  function olha(frustum){
   for(const g of malhas.values())g.n=0;
   const cam=camera.position,zoom=Math.min(zoomMax,Math.max(1,Math.tan(.61)/Math.tan((typeof scopeOpticalFov==='function'&&typeof game!=='undefined'&&game?scopeOpticalFov():camera.fov)*Math.PI/360)*.95));
   if(!baseX||zoom!==baseX){baseX=zoom;}
   const base=FortzoneSettings.get('vegetation')==='low'?46:FortzoneSettings.get('vegetation')==='high'?74:62;
   faixa.value.x=base*zoom;faixa.value.w=(FortzoneSettings.get('vegetation')==='low'?24:34)*Math.min(zoom,2.65);
   const lim=faixa.value.x**2,limM=faixa.value.w**2;
   for(const s of perto){if(game?.lab?.g&&!(s.moita?game.lab.grass:game.lab.trees))continue;
    if(s.gone)continue;
    const d=(s.x-cam.x)**2+(s.y-cam.y)**2+(s.z-cam.z)**2;
    if(d>(s.moita?limM:lim))continue;
    // Atras de quem olha, a arvore ainda faz sombra na frente dele.
    if(frustum&&(d>30*30||s.moita)&&!frustum.intersectsSphere(s.bounds))continue;
    const g=malhas.get(s.n);if(g.n>=LIMITE)continue;
    if(g.vistos[g.n]!==s){g.vistos[g.n]=s;for(const p of g.partes){p.o.setMatrixAt(g.n,matriz.multiplyMatrices(s.mat,p.m));p.o.instanceColor.setXYZ(g.n,...s.cor);p.mudou=true;}}
    g.n++;
   }
   for(const g of malhas.values())for(const p of g.partes){
    p.o.count=g.n;p.o.visible=g.n>0;
    if(p.mudou){p.o.instanceMatrix.needsUpdate=p.o.instanceColor.needsUpdate=true;p.mudou=false;}
   }
  }
  return {planta,escolhe,conifera,moita,some,fecha,anda,olha,todos,quadras,nevar:v=>{neve.value=v;}};
 }
 return {cria,LISTAS,id,faixa,get atlas(){return atlas;}};
})();
