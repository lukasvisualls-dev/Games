/* 2.5: estampas das armas.
   Antes a skin so puxava 28% da cor por cima da textura do modelo: de longe,
   todas as skins eram a mesma arma cinza. Agora cada skin tem um desenho,
   pintado no material em cima da textura original -- o relevo, os riscos e as
   sombras da arma continuam aparecendo por baixo da tinta.
   E um programa de shader so para todas; o que muda sao os valores. */
const FZ2Estampas=(()=>{
 // tipo: 0 lisa, 1 camuflada, 2 digital, 3 colmeia, 4 tigre, 5 carbono,
 // 6 circuito, 7 gasta, 8 marmore, 9 estilhaco, 10 onca
 // [tipo, escala, metal, aspereza, brilho proprio, terceira cor]
 const PADRAO={
  neon:[6,1,.35,.4,.9],sand:[1,1,.1,.8,0,0x6f5c40],arctic:[2,1,.1,.7,0,0xe8eef2],night:[9,1,.3,.5,0,0x55b4d6],rust:[7,1,.35,.75,0,0x2a1a14],
  urban:[2,1,.15,.7,0,0x8b8f97],carbono:[5,1,.45,.35,0],tatico:[0,1,.2,.75,0],artico:[1,1,.1,.7,0,0xb9c4cd],tempestade:[1,1,.1,.8,0,0xd9bd8a],
  selva:[1,1,.08,.85,0,0x7a6a45],obsidiana:[8,1,.55,.2,.12],carmesim:[4,1,.5,.35,0],meianoite:[9,1,.45,.35,0,0x0a1526],guerra:[2,1,.15,.75,0,0x2c2f33],
  ferrugem:[7,1,.3,.85,0,0x9c5a2c],fantasma:[8,1,.2,.45,.25],titanio:[5,1.4,.85,.3,0],ouro:[8,.8,1,.22,0,0xf4d47c],delta21:[1,1,.08,.85,0,0x59603f],
  abismo21:[3,1,.4,.4,0],oxido21:[7,1,.5,.6,0,0x3a231b],cinza21:[2,1,.1,.8,0,0x9a9ca6],aurora:[8,1,.4,.25,.3],expedicao22:[1,1,.08,.85,0,0x3b472f],
  ceramica22:[3,1,.05,.3,0],laton22:[7,1,.85,.35,0,0x5c4322],solar24:[4,1,.3,.4,0],mar24:[8,1,.2,.35,0],violeta24:[9,1,.35,.35,0,0x3f1f6b],
  neve24:[1,1.2,.05,.75,0,0xaebccb],brasa23:[6,1,.3,.5,.8],marfim23:[8,1,.05,.35,0],jade23:[8,1,.15,.25,0],lilas23:[9,1,.3,.4,0,0x8f86c9],oceano22:[1,1,.2,.5,0,0x2f6272],
  tigre25:[4,1,.12,.5,0],onca25:[10,1,.08,.6,0],colmeia25:[3,1,.35,.4,0],estilhaco25:[9,1,.2,.4,0,0xc0392b],magma25:[7,1,.2,.7,1.4,0xffb04a],
  circuito25:[6,1,.4,.35,1.1],marmore25:[8,.9,.08,.25,0],mata25:[2,.9,.06,.85,0,0x7c7a4c]};
 const SHADER=`
uniform vec3 uTintaA,uTintaB,uTintaC;uniform vec4 uEstampa;varying vec3 vPintura;varying vec3 vPinturaN;
float eR(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float eV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eR(i),eR(i+vec2(1,0)),f.x),mix(eR(i+vec2(0,1)),eR(i+vec2(1,1)),f.x),f.y);}
float eF(vec2 p){return eV(p)*.55+eV(p*2.1+7.3)*.3+eV(p*4.3+3.1)*.15;}
vec4 estampa(vec2 p){
 float t=uEstampa.x;vec3 A=uTintaA,B=uTintaB,C=uTintaC;float luz=0.;
 if(t<.5)return vec4(A,0.);
 if(t<1.5){float a=eF(p*13.),b=eF(p*17.+31.);vec3 c=mix(A,B,smoothstep(.51,.54,a));c=mix(c,C,smoothstep(.56,.59,b));return vec4(c,0.);}
 if(t<2.5){vec2 q=floor(p*78.)/78.;float a=eF(q*14.),b=eF(q*18.+19.);vec3 c=mix(A,B,step(.52,a));c=mix(c,C,step(.57,b));return vec4(c,0.);}
 if(t<3.5){vec2 q=p*34.;vec2 s=vec2(1.,1.732);vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=q-g;g=abs(g);float d=.5-max(dot(g,s*.5),g.x);
  vec3 c=mix(A,A*1.35+.02,eR(id)*.8);c=mix(c,B,step(.86,eR(id+4.)));return vec4(mix(B,c,smoothstep(.03,.07,d)),0.);}
 if(t<4.5){float w=eF(p*6.)*1.9;float s=sin(p.x*62.+p.y*21.+w*5.);float e=smoothstep(.15,.42,s+eV(p*vec2(9.,26.))*.7-.42);return vec4(mix(A,B,e),0.);}
 if(t<5.5){vec2 q=p*150.;float k=mod(floor(q.x)+floor(q.y),2.);vec2 f=fract(q);float r=k<.5?sin(f.x*3.1416):sin(f.y*3.1416);return vec4(mix(A*.55,B,r*.8),0.);}
 if(t<6.5){vec2 q=p*26.;vec2 i=floor(q),f=fract(q);float r=eR(i);float l=r<.35?abs(f.y-.5):r<.7?abs(f.x-.5):abs(f.x+f.y-1.)*.7;
  float n=length(f-.5);float m=1.-smoothstep(.035,.07,l);m=max(m,step(.8,r)*(1.-smoothstep(.12,.16,n)));m*=step(.32,eV(i*.31+5.));return vec4(mix(A,B,m),m);}
 if(t<7.5){float a=eF(p*11.),b=eF(p*38.);float g=smoothstep(.46,.60,a*.72+b*.32);vec3 c=mix(A,B,g);float v=smoothstep(.035,.0,abs(a*.72+b*.32-.52));c=mix(c,C,v*.85);return vec4(c,v);}
 if(t<8.5){float n=eF(p*7.);float v=abs(sin(p.x*17.+p.y*31.+n*11.));v=pow(1.-v,5.);float f=pow(1.-abs(sin(p.y*47.-p.x*29.+n*17.)),9.)*.6;vec3 c=mix(A,mix(A,C,.5),eV(p*5.));return vec4(mix(c,B,clamp(v+f,0.,1.)),v);}
 if(t<9.5){vec2 q=p*15.;q+=vec2(q.y*.5,0.);vec2 i=floor(q),f=fract(q);float k=f.x+f.y>1.?1.:0.;float r=eR(i+k*17.3);vec3 c=r<.42?A:r<.74?B:C;return vec4(c*(.86+.28*eR(i+k*3.)),0.);}
 vec2 q=p*24.+eV(p*20.)*.5;vec2 i=floor(q),f=fract(q)-.5;f+=(vec2(eR(i),eR(i+9.))-.5)*.35;float a=atan(f.y,f.x);float d=length(f)*(1.+.22*sin(a*3.+eR(i)*6.));
 float anel=smoothstep(.17,.20,d)*(1.-smoothstep(.31,.35,d))*step(-.72,sin(a*2.+eR(i+3.)*6.));vec3 c=mix(A,A*.62,(1.-smoothstep(.15,.19,d)));return vec4(mix(c,B,anel),0.);
}
vec4 pintura(){vec3 n=abs(normalize(vPinturaN));n=pow(n,vec3(6.));n/=n.x+n.y+n.z;vec4 r=vec4(0.);
 if(n.z>.02)r+=estampa(vPintura.xy)*n.z;if(n.y>.02)r+=estampa(vPintura.xz+.37)*n.y;if(n.x>.02)r+=estampa(vPintura.zy+.71)*n.x;return r;}
`;
 const chave=()=>'estampa25';
 function pinta(m){
  const d=m.userData.estampa;if(!d||!m.map)return m;
  // As cores da paleta sao de tela (sRGB); o material trabalha em luz linear.
  const cor=h=>new THREE.Color(h).convertSRGBToLinear(),u={uTintaA:{value:cor(d.a)},uTintaB:{value:cor(d.b)},uTintaC:{value:cor(d.c)},uEstampa:{value:new THREE.Vector4(d.tipo,d.metal,d.aspero,d.brilho)},uPasso:{value:d.passo}};
  m.color.setHex(0xffffff);
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader='uniform float uPasso;varying vec3 vPintura;varying vec3 vPinturaN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPintura=position*uPasso;vPinturaN=normal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SHADER)
    .replace('#include <map_fragment>',`#include <map_fragment>
vec4 tinta=pintura();
{float claro=dot(diffuseColor.rgb,vec3(.3,.59,.11)),medio=dot(texture2D(map,vUv,5.).rgb,vec3(.3,.59,.11));
 float relevo=clamp((claro+.006)/(medio+.006),.3,1.8);
 // Riscos ate o metal: onde a textura e bem mais clara do que em volta.
 float risco=smoothstep(1.75,2.6,(claro+.006)/(medio+.006));
 diffuseColor.rgb=mix(tinta.rgb*mix(1.,relevo,.8),diffuseColor.rgb*1.2,risco*.7);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,uEstampa.z,.75);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,uEstampa.y,.85);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(uEstampa.x>6.5&&uEstampa.x<7.5?uTintaC:uTintaB)*tinta.a*uEstampa.w;');
  };
  m.customProgramCacheKey=chave;return m;
 }
 const prontos=new Map();
 /* Material pintado. Um por (material, skin): dez bots com a mesma skin e a
    mesma arma dividem o mesmo material. */
 function material(base,skin,paint,passo){
  const pal=BATTLE_COSMETIC_PALETTES[battleCosmeticId(skin)],k=[base.uuid,skin,paint,passo.toFixed(4)].join('/');
  if(prontos.has(k))return prontos.get(k);
  const p=PADRAO[skin]||[0,1,.2,.7,0],hex=i=>parseInt(paint.slice(i,i+6),16);
  const m=base.clone();
  m.userData.estampa={a:paint?hex(0):pal.body,b:paint?hex(6):pal.detail,c:paint?hex(12):p[5]??new THREE.Color(pal.body).lerp(new THREE.Color(pal.detail),.5).getHex(),
   tipo:p[0],passo:passo*p[1],metal:p[2],aspero:p[3],brilho:p[4]};
  if(paint&&skin==='original')m.userData.estampa.tipo=1;
  if(!m.map){m.color.setHex(m.userData.estampa.a);prontos.set(k,m);return m;}
  prontos.set(k,pinta(m));return m;
 }
 // Copia de um material pintado: clone() do three perde o gancho do shader.
 const copia=m=>pinta(m.clone());
 return {material,copia,PADRAO};
})();
