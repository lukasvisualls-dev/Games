// Each slot stores a palette index. Zero preserves the original shader.
const PilotStyle=(()=>{
 const catalog={
 hair:[['Azul original',0x293460],['Dourado',0xffbf36],['Rosa',0xff68ae],['Lavanda',0xb694ff],['Cobre',0xe46732]],
 eyes:[['Azul original',0x567bdb],['Esmeralda',0x29bc88],['Âmbar',0xf19a21],['Violeta',0xa76bff],['Castanho',0x884635]],
 shirt:[['Original',0x30354a],['Coral',0xe74054],['Turquesa',0x1da888],['Lilás',0xb690f3],['Pérola',0xf1eee3]],
 pants:[['Original',0x283447],['Jeans',0x427eb4],['Vinho',0x942e57],['Oliva',0x66723d],['Areia',0xdabb89]],
 boots:[['Original',0x222436],['Caramelo',0xad6033],['Neve',0xeeeeef],['Cereja',0xcb2941],['Azul aço',0x487598]],
 gloves:[['Original',0x32364a],['Grafite',0x17191e],['Rosa',0xec66aa],['Dourado',0xe7ae39],['Gelo',0xd0e6ec]],
 skin:[['Original',0xffdfc9],['Dourada',0xda995f],['Morena',0x93573b]]
 };
 function clean(p){
 const out={pilotCoat:p?.pilotCoat!==false};
 for(const k in catalog){const i=p?.['pilot_'+k];out['pilot_'+k]=Number.isInteger(i)&&i>=0&&i<catalog[k].length?i:0}
 return out
 }
 function bind(model){
 const u={};for(const key in catalog)u['fz_'+key]={value:new THREE.Vector4()};
 const headers=Object.keys(u).map(n=>'uniform vec4 '+n+';').join('\n')+'\n';
 for(const name of ['Face','Hair','Torso','Legs']){
 const m=model.getObjectByName(name).material;
 Object.assign(m.uniforms,u);
 const parts=name==='Legs'||name==='Torso';
 if(parts)m.vertexShader='varying float fzPart;\n'+m.vertexShader.replace(/void main\(\)\s*\{/,s=>s+'fzPart='+(name==='Legs'?'position.y':'abs(position.x)')+';');
 const which={Torso:'fzPart>.24?fz_gloves:fz_shirt',Legs:'fzPart<.39?fz_boots:fz_pants',Hair:'fz_hair',Face:'vec4(0.)'}[name];
 m.fragmentShader=headers+(parts?'varying float fzPart;\n':'')+m.fragmentShader
 .replace('// The pupil,','c=mix(c,fz_eyes.rgb*(.14+1.65*dot(c,vec3(.26,.50,.24))),fz_eyes.a);\n    // The pupil,')
 .replace('gl_FragColor = vec4(c, 1.0);',`
 vec4 toneFZ=${which};
 float lumFZ=sqrt(max(0.,dot(c,vec3(.3,.59,.11))));
 c=mix(c,toneFZ.rgb*(.13+2.55*lumFZ),toneFZ.a*(1.-skin)*.93);
 ${name==='Torso'||name==='Face'?'c=mix(c,c*fz_skin.rgb,skin*fz_skin.a);':''}
 gl_FragColor=vec4(c,1.0);`);
 }
 return p=>{
 const v=clean(p);
 for(const k in catalog){
 const i=v['pilot_'+k],c=new THREE.Color(catalog[k][i][1]);
 u['fz_'+k].value.set(c.r,c.g,c.b,i?1:0);
 }
 for(const n of ['Coat','Coat outline']){const mesh=model.getObjectByName(n);if(mesh)mesh.visible=v.pilotCoat}
 };
 }
 /* 3.1: fardas dos bots. Antes cada bot era pintado de uma cor so, do pescoco ao
    pe. Agora sao pecas separadas, com camuflagem discreta no tecido, e nos modos de
    equipe a camisa carrega o tom do time. Ordem: cabelo, camisa, calca, bota, luva. */
 const FARDAS=[
  [0x2b1d14,0x59603f,0x4a4b36,0x2a221b,0x24261f],[0x15161a,0x3b4148,0x2a2e34,0x17181a,0x1b1d20],
  [0x6b4a2c,0x9a8460,0x7d6a4a,0x4a3826,0x3a3026],[0x3a2417,0x46586a,0x2f3843,0x201c1a,0x22272d],
  [0x8c7346,0x6d7a55,0x8a7857,0x3b2c20,0x2c2c26],[0x101114,0x23262a,0x3a3d40,0x141414,0x2a2a2c],
  [0x4f2f1c,0x7a4b3a,0x3c3f42,0x2a201a,0x26221f],[0x24190f,0x7e8488,0x565b60,0x2b2c2e,0x33363a],
  [0xa58a5a,0x3e5548,0x5c5440,0x33281e,0x23271f],[0x1b1512,0x8a7a5c,0x4c5238,0x2e241a,0x2b2a22],
  [0x5a3a22,0x545047,0x6a5d46,0x201d1a,0x1f1f1d],[0x2c2c30,0x5d6b72,0x7a7566,0x38302a,0x2d3235]];
 const TIMES=[0x33608f,0x94433a];
 function farda(model,index){
  const cores=FARDAS[index%FARDAS.length].map(h=>new THREE.Color(h)),u={bCabelo:{value:cores[0]},bCamisa:{value:cores[1]},bCalca:{value:cores[2]},bBota:{value:cores[3]},bLuva:{value:cores[4]},bCamu:{value:index%3===1?0:.34}};
  const camisa=cores[1].clone();
  model.traverse(m=>{
   if(/^Coat|^Pistol/.test(m.name))m.visible=false;
   if(!['Hair','Torso','Legs'].includes(m.name))return;
   const mat=m.material;Object.assign(mat.uniforms,u);
   mat.vertexShader='varying vec3 bPos;\n'+mat.vertexShader.replace(/void main\(\)\s*\{/,s=>s+'bPos=position;');
   const peca={Hair:'bCabelo',Torso:'mix(bCamisa,bLuva,step(.24,abs(bPos.x)))',Legs:'mix(bBota,bCalca,step(.39,bPos.y))'}[m.name];
   mat.fragmentShader='uniform vec3 bCabelo,bCamisa,bCalca,bBota,bLuva;uniform float bCamu;varying vec3 bPos;\n'+mat.fragmentShader.replace('gl_FragColor = vec4(c, 1.0);',`
    vec3 pano=${peca};float luzB=sqrt(max(0.,dot(c,vec3(.3,.59,.11))));
    ${m.name==='Hair'?'':`vec3 bq=bPos*15.;float mancha=sin(bq.x*1.3+sin(bq.y*1.1)*1.7)+sin(bq.y*1.6+sin(bq.z*1.4+2.)*1.5)+sin(bq.z*1.2+bq.x*.7);
    pano*=1.-bCamu*smoothstep(.35,.55,mancha)+bCamu*.45*smoothstep(.95,1.2,-mancha);`}
    c=mix(c,pano*(.24+1.55*luzB),(1.-skin)*.92);gl_FragColor=vec4(c,1.);`);
  });
  return time=>{if(time===0||time===1)camisa.setHex(TIMES[time]).lerp(new THREE.Color(FARDAS[index%FARDAS.length][1]),.16);else camisa.setHex(FARDAS[index%FARDAS.length][1]);cores[1].copy(camisa);};
 }
 return {clean,catalog,bind,farda};
})();
