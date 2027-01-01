/* FORTZONE 2.5 · fachadas e silhuetas das casas.
 * As paredes usavam a mesma foto de tijolo descascado, so com a cor trocada:
 * de longe, todas pareciam a mesma casa. Aqui a parede e pintada no shader em
 * quatro acabamentos (reboco, tabua, tijolo pintado e tijolo a vista), com
 * barrado no rodape. Um programa so para todos, sem textura nova. */
const FZ2Casas=(()=>{
 // [tipo, cor, barrado]  tipo: 0 reboco · 1 tabua · 2 tijolo pintado · 3 tijolo a vista
 const LISTA=[
  [0,0xd8b26a,0x6d7a80],[1,0x6d93ab],[2,0x8fb3ae],[0,0xd9b77c,0x7d4f36],[1,0x7f97a4],
  [3,0xb98a72],[0,0xc98f70,0xe5d9c4],[1,0xd0a955],[2,0x86a68f],[0,0x9db3a2,0xe3dfd0],
  [1,0x8c9c80],[0,0x8fabbc,0xe8e4da],[2,0xc9ab86],[1,0xa8604c],[3,0x9a8778],[0,0xc9795f,0x6b4334]
 ];
 const GLSL_CHAO='uniform vec3 corParede,corBarra;uniform float tipoParede,altoBarra;varying vec3 vMundo;varying vec3 vFace;';
 function fachadas(mats){
  const tijolo=mats[3],pedra=mats[2];
  return LISTA.map(([tipo,cor,barra])=>{
   const m=new THREE.MeshStandardMaterial({map:tijolo.map,normalMap:tijolo.normalMap,roughnessMap:pedra.roughnessMap,roughness:.93,side:THREE.DoubleSide});
   const forca=[0,0,.55,.85][tipo];m.normalScale=new THREE.Vector2(forca,forca);
   const u={corParede:{value:new THREE.Color(cor)},corBarra:{value:new THREE.Color(barra??cor)},tipoParede:{value:tipo},altoBarra:{value:barra?8.06:-1e4}};
   // O r149 entrega a cor em sRGB crua; a conta do shader e linear.
   u.corParede.value.convertSRGBToLinear();u.corBarra.value.convertSRGBToLinear();
   m.userData.fachada=true;m.userData.tipoFachada=tipo;
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    shader.vertexShader='varying vec3 vMundo;varying vec3 vFace;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
     #ifdef USE_INSTANCING
      q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
     #endif
     vMundo=(modelMatrix*q).xyz;vFace=abs(normalize(n));
     // Planta unica no mundo: o tijolo e a tabua atravessam as pecas da parede
     // sem emenda, em vez de recomecar em cada peitoril.
     vUv=(vFace.y>.6?vMundo.xz:vec2(vFace.x>.5?vMundo.z:vMundo.x,vMundo.y))/2.7;}`);
    shader.fragmentShader=GLSL_CHAO+`
     float acaso(float n){return fract(sin(n*91.345)*47453.5453);}\n`+shader.fragmentShader
     .replace('#include <map_fragment>',`
      vec3 foto=texture2D(map,vUv).rgb;float luz=dot(foto,vec3(.3,.6,.1));
      bool pe=vFace.y<.6;vec3 tinta=pe&&vMundo.y<altoBarra?corBarra:corParede;
      // A borda do barrado tem um filete mais claro.
      if(pe)tinta=mix(tinta,vec3(.82,.79,.72),(1.-smoothstep(.02,.035,abs(vMundo.y-altoBarra)))*.7);
      float mancha=texture2D(roughnessMap,vUv*.41).g,fina=texture2D(roughnessMap,vUv*2.3).g;
      float escorre=texture2D(roughnessMap,vec2(vUv.x*1.9,vUv.y*.13)).g;
      vec3 parede=tinta*(.80+.26*mancha+.10*(fina-.5))*(1.-.22*smoothstep(.52,.86,escorre));
      if(tipoParede>.5&&tipoParede<1.5&&pe){
       float fy=vMundo.y/.205,larg=fwidth(fy),f=fract(fy),perto=1.-smoothstep(.22,.75,larg);
       float risco=smoothstep(0.,.09+larg,f)*(1.-.55*smoothstep(.93-larg,1.,f));
       parede=tinta*(.86+.16*acaso(floor(fy)))*(.90+.18*(fina-.4))*mix(.90,mix(.40,1.,risco),perto);
      }else if(tipoParede>1.5&&tipoParede<2.5)parede*=.70+.95*luz;
      else if(tipoParede>2.5)parede=foto*mix(vec3(1.25),tinta*2.4,.62);
      diffuseColor.rgb=parede;`)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(tipoParede>.5&&tipoParede<1.5&&vFace.y<.6){
       float fy=vMundo.y/.205,perto=1.-smoothstep(.22,.75,fwidth(fy));
       normal=normalize(normal-(viewMatrix*vec4(0.,1.,0.,0.)).xyz*.20*perto*faceDirection);
      }`);
   };
   m.customProgramCacheKey=()=>'fz2-fachada';
   return m;
  });
 }

 /* Detalhes de fora, em volta de uma casa ja erguida. Tudo por cima do que
    existe: nada encosta no caminho da porta nem na rua.
    a = {x,y,z,f,w,d,H,h,up,rise,pitch,semente,parede,telha,moldura,porta} */
 function enfeita(env,a){
  const {piece,solid,wedge,trim,slate}=env,{x,y,z,f,w,d,H,h,up,rise,pitch,semente:s,parede,telha,moldura}=a,S=[-1,1];
  const poe=(m,X,Y,Z,W,B,D,rx=0,rz=0,forma)=>forma?piece(m,x+X,y+Y,z+f*Z,W,B,D,f*rx,0,rz,forma):piece(m,x+X,y+Y,z+f*Z,W,B,D,f*rx,0,rz);
  const bate=(X,Y,Z,W,B,D,extra)=>solid(x+X,y+Y,z+f*Z,W,B,D,extra);
  const noTelhado=Z=>rise-Math.abs(Z)*Math.tan(pitch);
  const caso=s%8;
  /* Duas aguas viradas para a rua: meia largura g, altura q, frente em Z0 e
     fundo onde a cumeeira encontra o telhado principal. */
  function frontao(X,base,Z0,g,q){
   const topo=base+q,fundo=Math.max(0,(rise+H-topo)/Math.tan(pitch)),L=Z0+.34-fundo,ang=Math.atan2(q,g),lado=g/Math.cos(ang)+.34;
   if(L<.6)return;
   for(const k of S)poe(telha,X+k*(lado*.5)*Math.cos(ang),topo-(lado*.5)*Math.sin(ang)+.07,Z0+.34-L/2,lado,.13,L,0,-k*ang);
   poe(slate,X,topo+.1,Z0+.34-L/2,.2,.13,L);
   piece(parede,x+X,y+base,z+f*Z0,g*2,q,1,0,0,0,wedge);
   const teto=bate(X,base,Z0+.17-L/2,g*2,q,L,{supportOnly:true});
   teto.surfaceY=XX=>y+topo+.14-Math.abs(XX-(x+X))*q/g;
  }
  if(caso===1||caso===6){
   // Frontao largo no meio da fachada, com janelinha redonda de sotao.
   const g=Math.min(2.7,w*.44),q=Math.min(rise*.86,g*.72);
   frontao(0,H+.06,d+.30,g,q);
   poe(trim,0,H+.06+q*.40,d+.33,.86,.62,.08);poe(slate,0,H+.06+q*.40,d+.36,.68,.46,.07);poe(trim,0,H+.06+q*.40,d+.39,.05,.46,.05);
  }else if(caso===3||caso===7){
   // Duas mansardas pequenas na agua da frente.
   for(const k of S){
    const X=k*w*.46,Z0=d-.95,hz=noTelhado(Z0),alt=.72,q=.42,g=.86,topo=H+hz+alt;
    if(topo+q>H+rise+.1)continue;
    const fundo=Math.max(0,(rise-hz-alt)/Math.tan(pitch)),L=Z0-fundo;
    poe(parede,X,H+hz+alt/2-.1,Z0-L/2,g*2-.18,alt+.24,L);
    bate(X,H+hz-.1,Z0-L/2,g*2-.18,alt+.2,L);
    poe(trim,X,H+hz+alt/2,Z0+.03,.92,.66,.07);poe(slate,X,H+hz+alt/2,Z0+.06,.76,.52,.06);poe(trim,X,H+hz+alt/2,Z0+.085,.045,.52,.05);
    frontao(X,topo,Z0,g,q);
   }
  }else if(caso===4&&up===1){
   // Platibanda: a fachada sobe reta e esconde o telhado, com cornija.
   const q=Math.min(1.5,rise*.62+.2),Z0=d+.47;
   poe(parede,0,H+q/2-.12,Z0,2*w+1.06,q+.24,.2);bate(0,H-.12,Z0,2*w+1.06,q+.24,.22);
   poe(parede,0,H-.14,d+.24,2*w+1.0,.12,.46);
   poe(trim,0,H+q+.03,Z0,2*w+1.24,.12,.36);poe(trim,0,H-.17,Z0+.02,2*w+1.12,.09,.27);
   poe(parede,0,H+q+.28,Z0,2.5,.42,.2);poe(trim,0,H+q+.52,Z0,2.68,.09,.34);
  }else if(caso===5){
   // Caixa-d'agua azul num cavalete de tijolo, atras da cumeeira.
   const X=w*.5,Z=-d*.42,Y=H+noTelhado(Z);
   for(const k of S)poe(slate,X+k*.42,Y+.14,Z,.13,.62,.9);
   piece(env.azul??=env.color(0x2f6fa8),x+X,y+Y+.83,z+f*Z,.62,.78,.62,0,0,0,env.cilindro??=new THREE.CylinderGeometry(1,.86,1,18));
   piece(env.azul,x+X,y+Y+1.26,z+f*Z,.66,.1,.66,0,0,0,env.cilindro);
   bate(X,Y-.1,Z,1.24,1.42,1.24);
  }
  // Toldos coloridos sobre as janelas do terreo.
  const vao=a.janela;
  if(vao&&s%3===1&&caso!==4){
   const cor=[0x2f5d62,0xb5533c,0x3f5f8a,0x7a8450,0xc79a3c][(s>>2)%5];
   for(const k of S){poe(cor,k*vao.x,vao.alto+.30,d+.55,vao.larg+.42,.045,.98,.50);poe(cor,k*vao.x,vao.alto+.02,d+.97,vao.larg+.42,.17,.03);}
  }
  // Jardineira com flores.
  if(vao&&s%4===2){
   const flor=[0xb8433a,0xd8a23a,0xc9d0d4,0x8a4f86][(s>>3)%4];
   for(const k of S){
    poe(moldura,k*vao.x,vao.baixo-.2,d+.27,vao.larg*.86,.2,.27);
    for(let j=-3;j<=3;j++){poe(0x4c6b34,k*vao.x+j*vao.larg*.115,vao.baixo-.02,d+.27,.2,.2,.2,j*.9,j);poe(flor,k*vao.x+j*vao.larg*.115+.03,vao.baixo+.09,d+.30,.09,.08,.09,j,j*.7);}
   }
  }
  // Ar-condicionado e parabolica, do lado contrario ao do jardim.
  if(s%5<2){poe(0xd7d8d2,-w-.22,h*(up-1)+2.32,-d*.52,.34,.56,.84);poe(slate,-w-.40,h*(up-1)+2.32,-d*.52+.1,.03,.42,.46);}
  if(s%5===3){const Z=-d*.18,Y=H+noTelhado(Z);poe(slate,-w*.42,Y+.45,Z,.06,1.1,.06);piece(0xd9dbd8,x-w*.42,y+Y+1.02,z+f*(Z+.12),.52,.09,.52,1.15,s,0,env.prato??=new THREE.CylinderGeometry(1,.55,1,16));}
 }
 return {LISTA,fachadas,enfeita};
})();
window.FZ2Casas=FZ2Casas;
