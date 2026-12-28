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
 return {clean,catalog,bind};
})();
