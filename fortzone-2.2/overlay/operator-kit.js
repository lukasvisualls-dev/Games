/* Independent Rocketbox cast. Only fixed identifiers travel on the wire. */
const OperatorKit=(()=>{
 const roster={
  'soldier-caio':{file:'caio',name:'Caio',description:'Masculino · reconhecimento',hair:'black',looks:['Sentinela','Cerrado','Patrulha de praia','Serra fria','Linha de frente']},
  'soldier-ren':{file:'ren',name:'Ren',description:'Masculino · exploração',hair:'black',looks:['Asfalto','Equipe de resgate','Costa sul','Incursão','Travessia']},
  'soldier-lia':{file:'lia',name:'Lia',description:'Feminino · patrulha',hair:'original',looks:['Vanguarda','Horizonte','Pista livre','Noite polar','Operação cobre']},
  'soldier-nara':{file:'nara',name:'Nara',description:'Feminino · resgate',hair:'blond',looks:['Dunas','Orla','Neblina','Comando','Black Neon']}
 };
 // A single selectable slot, two immutable model IDs on disk and on the wire.
 const variants={
  'soldier-kiqm':{file:'kiqm',name:'Principal',description:'Experimental · Masculino',hair:'brown',looks:['Oliva','Arena','Trilha','Alpino','Urbano']},
  'soldier-kiqf':{file:'kiqf',name:'Principal',description:'Experimental · Feminino',hair:'brown',looks:['Oliva','Arena','Trilha','Alpino','Urbano']}
 };
 const models={...variants,...roster};
 const sets={
  shirt:['Blusas','Patrulha|Floresta|Expedição|Motociclista|Resgate|Alpina|Urbana|Pulso'],
  pants:['Calças','Cargo|Mata|Deserto|Couro|Oficina|Neve|Jeans|Circuito'],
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
 const slots={shirt:['shirt'],pants:['pants','shorts'],boots:['boots','shoes','slides'],gloves:['gloves'],headwear:['hat','cap','band'],glasses:['glasses'],mask:['mask'],earrings:['earrings'],makeup:['makeup']};
 const labels=['Blusa','Calça ou bermuda','Calçado','Luvas','Cabeça','Óculos','Máscara','Brincos','Maquiagem'];
 const rows={},extra=Object.keys(slots).slice(4);
 for(const [kind,types] of Object.entries(slots)){
  rows[kind]=types.flatMap(type=>sets[type][1].split('|').map((label,i)=>({id:type+(i+1),type,i,label,colors:colors[i]})));
 }
 const fieldSets=[['Delta',0x394834,0x978965],['Abismo',0x163747,0x77aca9],['Óxido',0x773b2b,0xb79f84],['Concreto',0x565e69,0xabb0b5]];
 fieldSets.forEach(([label,main,detail],j)=>{
  for(const k of ['shirt','pants','boots','gloves','headwear','mask']){
   const type=k==='headwear'?'cap':k;
   rows[k].push({type,i:[1,6,3,5][j],id:'campo'+j+type,label:'Campo · '+label,colors:[['boots','gloves','mask'].includes(k)?0x292b2e:main,detail]});
  }
 });
 function get(k,v){return rows[k]?.find(r=>r.id===v);}
 function validate(p,out){for(const k of extra)out[k+'Skin']=get(k,p?.[k+'Skin'])?.id||'';return out;}
 function outfit(id,n){
  const a=Object.hasOwn(variants,id)?(id.endsWith("f")?5:4):Object.keys(roster).indexOf(id);
  const i=[[0,1,2,5,4],[3,4,6,0,1],[6,2,4,5,3],[2,6,5,1,7],[1,2,0,5,6],[1,2,0,5,6]][a][n],pick=(type,offset=0)=>type+(1+(i+offset)%8);
  const summer=n===(a===3?1:2),head=a>=2&&a!==4?['band','hat','cap','band','cap'][n]:['cap','hat','cap','hat','cap'][n];
  return {clothesMask:15,shirtSkin:pick('shirt'),pantsSkin:a>=4&&n===0?'pants1':pick(summer?'shorts':'pants',n===0&&a===1?5:n===0&&a===3?0:a%2),bootsSkin:a>=4&&n===0?'boots1':pick(summer?(a===2?'shoes':'slides'):n===1?'shoes':'boots'),glovesSkin:pick('gloves',n===0?(8-i):a),
   headwearSkin:n?pick(head):'',maskSkin:n===3?pick('mask'):'',glassesSkin:n===1||n===4?pick('glasses'):'',
   earringsSkin:a>=2&&a!==4?pick('earrings',a):'',makeupSkin:a>=2&&a!==4?pick('makeup',1):''};
 }
 function defaults(id){
  const a=models[id];return a?{...outfit(id,0),hairSkin:a.hair,appearance:id==='soldier-kiqm'?fortzoneEncode({beard:45,cheeks:16,shoulder:24}):'',emote:variants[id]?'dance':'signal'}:{};
 }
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
   const actor=models[pref.characterId];root.hidden=!actor;if(!actor)return;
   root.querySelector('strong').textContent=actor.name+' · 9 conjuntos';
   looks.replaceChildren();
   [...actor.looks,...fieldSets.map(x=>x[0])].forEach((title,n)=>{
    const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.outfit=n;
    const set=n<5?outfit(pref.characterId,n):{...outfit(pref.characterId,0),clothesMask:15,
     ...Object.fromEntries(['shirt','pants','gloves','boots','mask','headwear'].map(k=>[k+'Skin','campo'+(n-5)+(k==='headwear'?'cap':k)]))};
    b.setAttribute('aria-pressed',String(Object.entries(set).every(([key,val])=>pref[key]===val)));
    b.onclick=()=>{Object.assign(pref,set);changed();};looks.append(b);
   });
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
 return {roster,models,variants,defaults,rows,validate,get,mount,outfit,extra};
})();
