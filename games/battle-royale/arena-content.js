// Original game layouts, not extracted/copied from online model viewers.
const BATTLE_BOTS=75;
const BATTLE_MAPS={
 costa:{name:'Costa Boreal',size:8000,description:'8 × 8 km · 26 localidades, estuário e ilha sul.',theme:'costa',color:'#56857b'},
};
const BATTLE_CHARACTERS={'anime-pilot':{name:'Anime Pilot',description:'Personagem original de Andrew DiZenzo · movimentos próprios · MIT'}};
const BATTLE_COSMETIC_PALETTES=Object.freeze({original:{name:'Original',body:0x2b2f36,detail:0x4a5058,cloth:0x6e4a26,canopy:0x3fa7ff,stripe:0xdcecff,vehicle:0xffffff},neon:{name:'Black Neon',body:0x152534,detail:0x22cdeb,cloth:0x263b50,canopy:0x172635,stripe:0x22d6ff,vehicle:0x449fca},sand:{name:'Deserto',body:0x998568,detail:0xd0b78a,cloth:0x5d5143,canopy:0xc4a77a,stripe:0x6b5844,vehicle:0xc9ab7b},arctic:{name:'Glacial',body:0xb5c8d1,detail:0x506e7d,cloth:0x283840,canopy:0xc7d9e6,stripe:0x486980,vehicle:0xb5c8d1},night:{name:'Eclipse',body:0x46566f,detail:0x202535,cloth:0x222b42,canopy:0x2b4268,stripe:0x55b4d6,vehicle:0x46566f},rust:{name:'Brasa',body:0xb96337,detail:0x532f29,cloth:0x713c31,canopy:0xb76432,stripe:0xe5ab64,vehicle:0xb96337},urban:{name:'Urbano',body:0x34363e,detail:0xc74943,cloth:0x454951,canopy:0x353942,stripe:0xd95144,vehicle:0xdc6059},...Object.fromEntries([['carbono','Fibra de Carbono',0x1c1f22,0x3a4046],['tatico','Preto Tático',0x191a1b,0x2c2e30],['artico','Branco Ártico',0xdfe4e8,0x8fa0ad],['tempestade','Tempestade do Deserto',0xb8935c,0x6c5232],['selva','Camuflagem de Selva',0x46552f,0x262f1d],['obsidiana','Obsidiana',0x120f1b,0x4b3a78],['carmesim','Aço Carmesim',0x6e1418,0x1b1b1d],['meianoite','Azul Meia-noite',0x122440,0x3f7fc4],['guerra','Guerra Urbana',0x55595d,0xc2551f],['ferrugem','Sobrevivente Enferrujado',0x7a4325,0x3a2a20],['fantasma','Fantasma',0x9fb3bd,0x30e0c8],['titanio','Titânio',0x8d9296,0xc9ced2],['ouro','Elite Dourada',0xc8962a,0x2a2015],['delta21','Delta • Musgo',0x364433,0xc4b987],['abismo21','Abismo • Petróleo',0x123342,0x65b7ad],['oxido21','Óxido • Cobre',0x753c29,0xe4ad79],['cinza21','Cinza • Concreto',0x626677,0xd4d6cf],['aurora','Aurora',0x2fb6a6,0xb04ad0],['expedicao22','Expedição',0x58684a,0xb29b6c],['ceramica22','Cerâmica Polar',0xb8c7ca,0x243746],['laton22','Latão Antigo',0x937343,0x362b27],['solar24','Sol de cobre',0xe65c27,0x23262d],['mar24','Maré alta',0x198c9e,0xfbe3b9],['violeta24','Ametista',0x7140aa,0xecd28d],['neve24','Geada',0xe5ecef,0x2c465b],['brasa23','Brasa',0x782627,0xffaf58],['marfim23','Marfim',0xede1c4,0x394550],['jade23','Jade',0x127463,0xd4bc79],['lilas23','Neblina',0x514574,0xc3bfef],['oceano22','Mar Profundo',0x183b48,0x73a9a8],['tigre25','Tigre',0xd8782c,0x17110d],['onca25','Onça-pintada',0xc6974c,0x1c130d],['colmeia25','Colmeia',0x1f2328,0xdfa428],['estilhaco25','Estilhaço',0xd6dadf,0x20293a],['magma25','Magma',0x1a1412,0x3b1a10],['circuito25','Circuito',0x0d1a21,0x2fe0c0],['marmore25','Mármore',0xe8e5df,0x63615f],['mata25','Mata digital',0x4d5b33,0x20271a]].map(([id,name,body,detail])=>[id,{name,body,detail,cloth:body,canopy:body,stripe:detail,vehicle:body}]))});
function battleCosmeticId(value){return Object.hasOwn(BATTLE_COSMETIC_PALETTES,value)?value:'original';}
function battleCosmetics(value){const p=value&&typeof value==='object'?value:{};return {...fortzoneCosmetics(p),...PilotStyle.clean(p),weaponSkin:battleCosmeticId(p.weaponSkin),weaponPaint:typeof p.weaponPaint==='string'&&/^[a-f0-9]{18}$/i.test(p.weaponPaint)?p.weaponPaint:'',gliderSkin:battleCosmeticId(p.gliderSkin),vehicleSkin:battleCosmeticId(p.vehicleSkin),emote:['wave','hands','dance','signal','halt','rally','flex'].includes(p.emote)?p.emote:'wave'};}
function battlePreferences(){let p;try{p=JSON.parse(localStorage.getItem('br3d_setup')||'{}');}catch{}return {mapId:Object.hasOwn(BATTLE_MAPS,p?.mapId)?p.mapId:'costa',characterId:Object.hasOwn(BATTLE_CHARACTERS,p?.characterId)?p.characterId:'anime-pilot',...battleCosmetics(p)};}
let ACTIVE_MAP=BATTLE_MAPS.costa,activeMapId='costa',MAP_ROADS=[],arenaHeightCache=null;
function selectBattleMap(id=activeMapId){
  activeMapId=Object.hasOwn(BATTLE_MAPS,id)?id:'costa';ACTIVE_MAP=BATTLE_MAPS[activeMapId];FortzoneCoast.use(activeMapId);
  arenaHeightCache=null;WORLD_SIZE=ACTIVE_MAP.size;HALF_WORLD=WORLD_SIZE/2;
  const coast=FortzoneCoast.layout();
  CITIES.splice(0,CITIES.length,...coast.towns);MOUNTAINS.splice(0,MOUNTAINS.length,...coast.mountains);
  MAP_ROADS=coast.roads;return;
 }
function arenaBaseHeight(x,z){const y=FortzoneCoast.height(x,z);
 if(typeof game==='undefined'||!game?.training||activeMapId!=='costa')return y;
 const t=Math.max(0,Math.min(1,Math.max(Math.abs(x)-140,Math.min(Math.abs(z-CAMP_SOUTH),Math.abs(z-CAMP_NORTH))-100)/85));
 return 13+(y-13)*t*t*(3-2*t);}
function arenaMeshHeight(x,z){
 const step=WORLD_SIZE/400,gx=(x+HALF_WORLD)/step,gz=(z+HALF_WORLD)/step,ix=Math.floor(gx),iz=Math.floor(gz),fx=gx-ix,fz=gz-iz,x0=ix*step-HALF_WORLD,z0=iz*step-HALF_WORLD;
 if(!arenaHeightCache)arenaHeightCache=new Float64Array(401*401).fill(NaN);
 const sample=(i,j)=>{if(i<0||j<0||i>400||j>400)return arenaBaseHeight(i*step-HALF_WORLD,j*step-HALF_WORLD);const k=j*401+i;let v=arenaHeightCache[k];if(!Number.isFinite(v)){v=arenaBaseHeight(i*step-HALF_WORLD,j*step-HALF_WORLD);arenaHeightCache[k]=v;}return v;};
 const a=sample(ix,iz),b=sample(ix+1,iz),c=sample(ix,iz+1),d=sample(ix+1,iz+1);
 return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);
}
// Shared road and shoulder surface. A bridge remains elevated over water,
 // but its land approaches merge gradually into the surrounding terrain.
function arenaRoadDistance(x,z){return FortzoneCoast.roadDistance(x,z);}
function arenaGroundBase(x,z){
 const y=arenaMeshHeight(x,z),d=arenaRoadDistance(x,z);
 const shoulder=1-smooth01(clamp01((d-5)/7));
 if(ACTIVE_MAP.flatRoads)return y;
 if(!shoulder)return y;
 // Minimal pavement lift on dry ground; only water crossings need a deck.
 return y+(Math.max(y+.04,1.44)-y)*shoulder;
}
function arenaHeight(x,z){return arenaGroundBase(x,z);}
function arenaRoadHeight(x,z){return arenaGroundBase(x,z)+.025;}

function buildBattleMapTexture(){
 const cv=document.createElement('canvas');cv.width=cv.height=512;const ctx=cv.getContext('2d'),image=ctx.createImageData(512,512);
 for(let z=0;z<512;z++)for(let x=0;x<512;x++){const wx=(x/512-.5)*WORLD_SIZE,wz=(z/512-.5)*WORLD_SIZE,h=arenaBaseHeight(wx,wz),c=h<0?[32,63,70]:activeMapId==='costa'&&CostaNature.region(wx,wz).snow>.6?[214,228,239]:activeMapId==='costa'&&CostaNature.region(wx,wz).lava>.6?[97,53,39]:activeMapId==='costa'&&CostaNature.region(wx,wz).forest>.6?[45,83,46]:activeMapId==='serra'&&wx>0?[172,153,112]:h>50?[118,113,90]:[84,96,63],at=(z*512+x)*4;image.data.set([...c,255],at);}
 ctx.putImageData(image,0,0);
 return cv;
}
