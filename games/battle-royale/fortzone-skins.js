/* FORTZONE — catálogo cosmético separado dos níveis de equipamento.
 * Adicione uma entrada {id,label,colors} à categoria correspondente; a interface
 * é gerada a partir deste catálogo. A aparência padrão de cada nível é
 * preservada quando a skin "original" está selecionada.
 * colors: paleta RGB [principal, secundária, detalhe] (o número de canais
 * efetivamente utilizado depende da categoria). Não altera atributos do jogo.
 */
window.FORTZONE_SKINS = {
  shirt: [
    {id:'original',label:'Verde oliva',colors:[0x526248,0x7f8d70]},
    {id:'vanguard',label:'Vanguarda FZ',colors:[0x070708,0xffc02a]},
    {id:'sand',label:'Areia',colors:[0xad946f,0x806e51]},
    {id:'blue',label:'Azul tático',colors:[0x3b596e,0x8095a1]},
    {id:'graphite',label:'Grafite',colors:[0x4b4c50,0x7a7c83]},
    {id:'tactical',label:'Operação Noturna',colors:[0x22272c,0x46515a]},
    {id:'wine',label:'Vinho',colors:[0x764242,0xa26561]}
  ],
  pants: [
    {id:'original',label:'Verde escuro',colors:[0x343a34,0x28322a]},
    {id:'vanguard',label:'Vanguarda FZ',colors:[0x060606,0xffc02a]},
    {id:'sand',label:'Areia',colors:[0x988361,0x746143]},
    {id:'black',label:'Preto',colors:[0x292c30,0x191b1f]},
    {id:'tactical',label:'Operação Noturna',colors:[0x262b30,0x414a52]},
    {id:'blue',label:'Azul tático',colors:[0x354d61,0x253846]}
  ],
  gloves: [
    {id:'original',label:'Preto',colors:[0x24282a,0x3a4043,0x151a1c]},
    {id:'vanguard',label:'Vanguarda FZ',colors:[0x181819,0xffc02a]},
    {id:'tactical',label:'Operação Noturna',colors:[0x292e34,0x48535b,0x161a20]},
    {id:'forest',label:'Verde',colors:[0x46523c,0x647452,0x232b21]},
    {id:'sand',label:'Areia',colors:[0x947655,0xb19a78,0x4c4132]},
    {id:'rust',label:'Ferrugem',colors:[0x88432f,0xb76b42,0x513128]}
  ],
  boots: [
    {id:'original',label:'Preto',colors:[0x24292a,0x111516,0x393e3e]},
    {id:'vanguard',label:'Vanguarda FZ',colors:[0x050505,0xffc02a]},
    {id:'tactical',label:'Operação Noturna',colors:[0x252b31,0x151a1e,0x414c54]},
    {id:'forest',label:'Verde',colors:[0x48523b,0x20271e,0x677350]},
    {id:'sand',label:'Areia',colors:[0x9d825f,0x52422d,0xbb9e72]},
    {id:'rust',label:'Marrom',colors:[0x6c422d,0x2c221c,0x9a6442]}
  ],
  helmet: [],
  vest: [],
  pack: [],
  weapon: [
    {id:'original',label:'Original',colors:[0x37434a,0x192126,0x282f2a]},
    {id:'arctic',label:'Ártica',colors:[0xb5c8d1,0x506e7d,0x283840]},
    {id:'night',label:'Noite',colors:[0x46566f,0x202535,0x222b42]},
    {id:'rust',label:'Ferrugem',colors:[0xb96337,0x532f29,0x713c31]}
  ],
  parachute: [
    {id:'original',label:'Verde e preto',colors:[0x536646,0x232c24,0x97a17d]},
    {id:'arctic',label:'Ártica',colors:[0xc7d9e6,0x486980,0xecf4fa]},
    {id:'night',label:'Noite azul',colors:[0x2b4268,0x182338,0x55b4d6]},
    {id:'rust',label:'Ferrugem',colors:[0xb76432,0x873a2e,0xe5ab64]}
  ]
};

// Original FORTZONE collections; these designs deliberately use distinct visual motifs.
window.FORTZONE_GEAR_COLLECTIONS=[
 {id:'original',label:'Operacional',rarity:'Comum',colors:null,detail:'Cor e formato padrão de cada nível'},
 {id:'night',label:'Eclipse',rarity:'Rara',colors:[0x202c3d,0x456a86,0x101923],detail:'Azul noturno e placas grafite'},
 {id:'desert',label:'Dunas',rarity:'Rara',colors:[0xb09a70,0x806544,0x332c26],detail:'Tecido areia e costuras escuras'},
 {id:'arctic',label:'Glacial',rarity:'Épica',colors:[0xa4c6d5,0x39788d,0x243d54],detail:'Gelo, aço e azul-petróleo'},
 {id:'ember',label:'Brasa',rarity:'Épica',colors:[0x8d3125,0xe58639,0x2d2425],detail:'Vermelho queimado e cobre'},
 {id:'aurora',label:'Aurora',rarity:'Lendária',colors:[0x315b54,0x64d5a5,0x153a39],detail:'Verde esmeralda e detalhes luminosos'},
 {id:'voltage',label:'Voltagem',rarity:'Lendária',colors:[0x2a284e,0xaf85eb,0x252033],detail:'Violeta e detalhes lavanda'},
 {id:'sandstorm',label:'Tempestade',rarity:'Épica',colors:[0x695331,0xe5c376,0x252a2d],detail:'Bronze, dourado e preto fosco'},
 {id:'ocean',label:'Abissal',rarity:'Rara',colors:[0x1d5265,0x5f96a4,0x142832],detail:'Azul profundo e detalhes oceânicos'}
];
for(const kind of ['helmet','vest','pack'])window.FORTZONE_SKINS[kind]=window.FORTZONE_GEAR_COLLECTIONS.map(entry=>({...entry}));
const FORTZONE_CLOTHES=['shirt','pants','gloves','boots'];
const FORTZONE_GEAR_KINDS=['helmet','vest','backpack'];
const FORTZONE_HAIR=[{id:'original',label:'Castanho',colors:[0x3e2b23]},{id:'black',label:'Preto',colors:[0x241f20]},{id:'blond',label:'Loiro',colors:[0xaa824c]},{id:'red',label:'Ruivo',colors:[0x9c5131]},{id:'silver',label:'Grisalho',colors:[0x86858b]}];
function fortzoneSkin(kind,value){const rows=kind==='hair'?FORTZONE_HAIR:window.FORTZONE_SKINS[kind==='backpack'?'pack':kind];return (typeof OperatorKit!=='undefined'&&OperatorKit.get(kind,value))||rows?.find(s=>s.id===value)||rows?.[0];}
// Canonical, versioned scalar wire format. Fixed keys, no remote textures,
// mesh data or game attributes. The empty string is the original operator.
const FZ_TRAITS={
 face:['Rosto','Pele','Olhos','Bochechas','Mandíbula','Queixo','Ponte nasal','Ponta do nariz','Narinas','Lábios','Orelhas','Sobrancelhas','Barba','Sardas','Cabelo','Ondulação'],
 body:['Corpo','Pescoço','Ombros','Tórax','Cintura','Quadril','Braços','Antebraços','Pulsos','Palmas','Dedos','Coxas','Panturrilhas','Tornozelos','Pés','Dedos dos pés']
};
const FZ_KEYS=['tone','eyes','cheeks','jaw','chin','bridge','nose','nostrils','lips','ears','brow','beard','freckles','hair','curl','neck','shoulder','chest','waist','hip','arm','fore','wrist','palm','finger','thigh','calf','ankle','foot','toe'];
function fortzoneProfile(value){
 const valid=typeof value==='string'&&value.length===FZ_KEYS.length*2+2&&/^a1[0-9a-f]+$/.test(value);
 return Object.fromEntries(FZ_KEYS.map((k,i)=>[k,valid?Math.max(k==="beard"||k==="freckles"?0:-100,Math.min(100,parseInt(value.slice(2+i*2,4+i*2),16)-100)):0]));
}
function fortzoneEncode(p){
 let changed=false;
 const data=FZ_KEYS.map(k=>{
  const n=Number.isFinite(p?.[k])?Math.max(k==="beard"||k==="freckles"?0:-100,Math.min(100,Math.round(p[k]))):0;
  if(n)changed=true;return (100+n).toString(16).padStart(2,'0');
 });
 return changed?'a1'+data.join(''):'';
}
function fortzoneTone(value){
 const t=value/100;
 return t<0?[1+.86*t,1+.91*t,1+.93*t]:[1+.52*t,1+.75*t,1+.87*t];
}

function fortzoneCosmetics(p){const out={appearance:fortzoneEncode(fortzoneProfile(p?.appearance)),clothesMask:Number.isInteger(p?.clothesMask)&&p.clothesMask>=0&&p.clothesMask<=15?p.clothesMask:15};for(const kind of [...FORTZONE_CLOTHES,'hair'])out[kind+'Skin']=fortzoneSkin(kind,p?.[kind+'Skin']).id;for(const kind of FORTZONE_GEAR_KINDS)for(let l=1;l<=3;l++)out[kind+'Skin'+l]=fortzoneSkin(kind,p?.[kind+'Skin'+l]).id;return typeof OperatorKit==='undefined'?out:OperatorKit.validate(p,out);}
function fortzoneGearSkin(p,kind,level){return fortzoneSkin(kind,p?.[kind+'Skin'+level]).id;}
