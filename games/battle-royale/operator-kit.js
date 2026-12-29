const OperatorKit=(()=>{
 const roster={};
 const variants={};
 const models={...variants,...roster};
 const sets={
  shirt:['Blusas','Patrulha|Floresta|Expedição|Motociclista|Resgate|Alpina|Urbana|Pulso|Moletom|Jaqueta de couro|Flanela xadrez|Camiseta marinheiro|Camisa de combate|Corta-vento|Multicam|Camisa de time'],
  pants:['Calças','Cargo|Mata|Deserto|Couro|Oficina|Neve|Jeans|Circuito|Jeans lavado|Couro preto|Jogger|Tática com joelheira|Multicam|Alfaiataria|Dois tons|Jeans rasgado'],
  shorts:['Bermudas','Carga|Trilha|Saara|Rua|Corrida|Maré|Índigo|Vento'],
  boots:['Botas','Assalto|Caminhada|Dunas|Estrada|Bombeiro|Geleira|Patrulha|Anoitecer'],
  shoes:['Sapatos','Couro|Lona|Trilha|Social|Corrida|Quadra|Skate|Urbano'],
  slides:['Chinelos','Grafite|Selva|Corda|Café|Coral|Gelo|Oceano|Lima'],
  gloves:['Luvas','Carbono|Folhagem|Areia|Estrada|Rali|Nórdica|Resgate|Laser'],
  hat:['Chapéus','Sertão|Pescador|Explorador|Aba curta|Safári|Inverno|Bosque|Chuva'],
  cap:['Bonés','Base|Selva|Trilha|Corrida|Equipe|Polar|Oceano|Rua'],
  band:['Faixas e tiaras','Trança|Folhas|Turbante|Cetim|Bandana|Tiara|Atlética|Reflexo'],
  glasses:['Óculos','Aviador|Trilha|Dourado|Circular|Esportivo|Neve|Marinho|Futurista'],
  mask:['Máscaras','Fumaça|Bosque|Duna|Estrada|Brasa|Gelo|Náutica|Neon'],
  earrings:['Brincos','Aro|Esmeralda|Ouro|Ônix|Rubi|Pérola|Safira|Cristal'],
  makeup:['Maquiagem','Grafite|Oliva|Bronze|Ameixa|Carmim|Rosé|Marinho|Violeta']
 };
 const colors=[[0x303945,0x8596a2],[0x47533c,0xa7b084],[0xb1936a,0xf0c384],[0x382c29,0xbc8663],[0x952e2c,0xff995c],[0xd5dee4,0x819cad],[0x324c69,0x8fb3dc],[0x20202b,0x23ecd8]];
 // 2.5: as oito pecas novas de cada tipo tem desenho e cor proprios (o numero
 // da peca escolhe o corte no shader de operator-surface.js).
 const proprias={
  shirt:{8:[0x34373c,0xd4d2cb],9:[0x1f1b19,0xa29a90],10:[0x8a2723,0x16171a],11:[0xe4e1d8,0x22324a],12:[0x3c4039,0x8c8364],13:[0x20262c,0xb9502c],14:[0x8d8060,0x55603f],15:[0xeceae4,0xa8272b]},
  pants:{8:[0x3d5677,0xa3b9d0],9:[0x1c1a19,0x5a544d],10:[0x232529,0xe6e4de],11:[0x4e4b40,0x1b1c1e],12:[0x8d8060,0x55603f],13:[0x2f3238,0x656a73],14:[0x24272c,0x6b7179],15:[0x4a6386,0xbccbda]}};
 const slots={shirt:['shirt'],pants:['pants','shorts'],boots:['boots','shoes','slides'],gloves:['gloves'],headwear:['hat','cap','band'],glasses:['glasses'],mask:['mask'],earrings:['earrings'],makeup:['makeup']};
 const labels=['Blusa','Calça ou bermuda','Calçado','Luvas','Cabeça','Óculos','Máscara','Brincos','Maquiagem'];
 const rows={},extra=Object.keys(slots).slice(4);
 for(const [kind,types] of Object.entries(slots)){
  rows[kind]=types.flatMap(type=>sets[type][1].split('|').map((label,i)=>({id:type+(i+1),type,i,label,colors:proprias[type]?.[i]||colors[i]})));
 }
 const fieldSets=[['Delta',0x394834,0x978965],['Abismo',0x163747,0x77aca9],['Óxido',0x773b2b,0xb79f84],['Concreto',0x565e69,0xabb0b5],['Brasa',0x782627,0xffaf58],['Marfim',0xede1c4,0x394550],['Jade',0x127463,0xd4bc79],['Neblina',0x514574,0xc3bfef]];
 fieldSets.forEach(([label,main,detail],j)=>{
  for(const k of ['shirt','pants','boots','gloves','headwear','mask']){
   const type=k==='headwear'?'cap':k;
   rows[k].push({type,i:[1,6,3,5,2,0,4,7][j],id:'campo'+j+type,label:'Campo · '+label,colors:[['boots','gloves','mask'].includes(k)?0x292b2e:main,detail]});
  }
 });
 // Conjuntos prontos com as pecas novas.
 const rua=[['Motoqueiro',9,9,'boots4','gloves4','','glasses1'],['Lenhador',10,8,'boots2','gloves2','cap2',''],['Marinheiro',11,13,'shoes1','gloves1','band1','glasses4'],['Operador',12,11,'boots1','gloves1','cap1','glasses5'],
  ['Montanha',13,14,'boots6','gloves6','cap6','glasses6'],['Multicam',14,12,'boots3','gloves3','hat3',''],['Rua',8,10,'shoes7','gloves1','cap8',''],['Torcida',15,15,'shoes6','gloves7','cap5','']];
 function pronto(n){const [,s,p,boots,gloves,head,glasses]=rua[n];return {clothesMask:15,shirtSkin:'shirt'+(s+1),pantsSkin:'pants'+(p+1),bootsSkin:boots,glovesSkin:gloves,headwearSkin:head,maskSkin:'',glassesSkin:glasses};}
 function get(k,v){return rows[k]?.find(r=>r.id===v);}
 function validate(p,out){for(const k of extra)out[k+'Skin']=get(k,p?.[k+'Skin'])?.id||'';return out;}
 function mount(pref,changed){
  const root=document.createElement('section');root.className='operator-kit';
  root.innerHTML='<header><strong></strong><span>GRÁTIS</span></header><div class="operator-looks"></div><div class="operator-options"></div>';
  document.getElementById('characterChoices').after(root);
  const looks=root.querySelector('.operator-looks'),opts=root.querySelector('.operator-options');
  for(const [i,k] of [...Object.keys(slots),'hair'].entries()){
   const l=document.createElement('label'),select=document.createElement('select');
   l.append(labels[i]||'Cor do cabelo',select);select.dataset.field=k;
   select.onchange=()=>{
    const bit=FORTZONE_CLOTHES.indexOf(k);
    if(bit!==-1)pref.clothesMask=select.value?pref.clothesMask|(1<<bit):pref.clothesMask&~(1<<bit);
    pref[k+'Skin']=select.value||(bit!==-1?'original':'');changed();
   };
   opts.append(l);
  }
  function sync(){
   root.hidden=true;
   for(const s of opts.querySelectorAll('select')){
    const k=s.dataset.field,bit=FORTZONE_CLOTHES.indexOf(k);
    if(!s.options.length){
     if(k!=='hair')s.add(new Option(bit<0?'Sem acessório':'Base do modelo',''));
     for(const type of slots[k]||[]){
      const group=document.createElement('optgroup');group.label=sets[type][0];
      for(const e of rows[k].filter(x=>x.type===type))group.append(new Option(e.label,e.id));
      s.append(group);
     }
     for(const e of k==='hair'?FORTZONE_HAIR:bit>=0?FORTZONE_SKINS[k]:[])s.add(new Option(e.label,e.id));
    }
    s.value=bit>=0&&!(pref.clothesMask&(1<<bit))?'':pref[k+'Skin'];
   }
  }
  return sync;
 }
 return {roster,models,variants,rows,validate,get,mount,pronto,prontos:rua.length,extra};
})();
