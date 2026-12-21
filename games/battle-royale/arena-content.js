// Original game layouts, not extracted/copied from online model viewers.
const BATTLE_BOTS=75;
const BATTLE_MAPS={
 costa:{name:'Costa Boreal',size:8000,description:'8 × 8 km · 26 localidades, estuário e ilha sul. Arte 3D e materiais · Poly Haven, CC0.',theme:'costa',color:'#56857b'},
};
const BATTLE_CHARACTERS={...OperatorKit.roster};
const BATTLE_COSMETIC_PALETTES=Object.freeze({original:{name:'Original',body:0x2b2f36,detail:0x4a5058,cloth:0x6e4a26,canopy:0x3fa7ff,stripe:0xdcecff,vehicle:0xffffff},neon:{name:'Black Neon',body:0x152534,detail:0x22cdeb,cloth:0x263b50,canopy:0x172635,stripe:0x22d6ff,vehicle:0x449fca},sand:{name:'Deserto',body:0x998568,detail:0xd0b78a,cloth:0x5d5143,canopy:0xc4a77a,stripe:0x6b5844,vehicle:0xc9ab7b},arctic:{name:'Glacial',body:0xb5c8d1,detail:0x506e7d,cloth:0x283840,canopy:0xc7d9e6,stripe:0x486980,vehicle:0xb5c8d1},night:{name:'Eclipse',body:0x46566f,detail:0x202535,cloth:0x222b42,canopy:0x2b4268,stripe:0x55b4d6,vehicle:0x46566f},rust:{name:'Brasa',body:0xb96337,detail:0x532f29,cloth:0x713c31,canopy:0xb76432,stripe:0xe5ab64,vehicle:0xb96337},urban:{name:'Urbano',body:0x34363e,detail:0xc74943,cloth:0x454951,canopy:0x353942,stripe:0xd95144,vehicle:0xdc6059}});
function battleCosmeticId(value){return Object.hasOwn(BATTLE_COSMETIC_PALETTES,value)?value:'original';}
function battleCosmetics(value){const p=value&&typeof value==='object'?value:{};return {...fortzoneCosmetics(p),weaponSkin:battleCosmeticId(p.weaponSkin),weaponPaint:typeof p.weaponPaint==='string'&&/^[a-f0-9]{18}$/i.test(p.weaponPaint)?p.weaponPaint:'',gliderSkin:battleCosmeticId(p.gliderSkin),vehicleSkin:battleCosmeticId(p.vehicleSkin),emote:['wave','hands','dance','signal','halt','rally','flex'].includes(p.emote)?p.emote:'wave'};}
function battlePreferences(){let p;try{p=JSON.parse(localStorage.getItem('br3d_setup')||'{}');}catch{}return {mapId:Object.hasOwn(BATTLE_MAPS,p?.mapId)?p.mapId:'costa',characterId:Object.hasOwn(BATTLE_CHARACTERS,p?.characterId)?p.characterId:'soldier-caio',...battleCosmetics(p?.characterId||p?.shirtSkin?p:{...p,shirtSkin:'vanguard',pantsSkin:'vanguard',glovesSkin:'vanguard',bootsSkin:'vanguard'})};}
let ACTIVE_MAP=BATTLE_MAPS.costa,activeMapId='costa',MAP_ROADS=[],arenaHeightCache=null;
function selectBattleMap(){
  arenaHeightCache=null;WORLD_SIZE=ACTIVE_MAP.size;HALF_WORLD=WORLD_SIZE/2;
  const coast=FortzoneCoast.layout();
  CITIES.splice(0,CITIES.length,...coast.towns);MOUNTAINS.splice(0,MOUNTAINS.length,...coast.mountains);
  MAP_ROADS=coast.roads;return;
 }
function arenaBaseHeight(x,z){return FortzoneCoast.height(x,z);}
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
 if(!shoulder)return y;
 // Minimal pavement lift on dry ground; only water crossings need a deck.
 return y+(Math.max(y+.04,1.44)-y)*shoulder;
}
function arenaHeight(x,z){return arenaGroundBase(x,z);}
function arenaRoadHeight(x,z){return arenaGroundBase(x,z)+.025;}

function buildBattleMapTexture(){
 const cv=document.createElement('canvas');cv.width=cv.height=160;const ctx=cv.getContext('2d'),image=ctx.createImageData(160,160);
 for(let z=0;z<160;z++)for(let x=0;x<160;x++){const wx=(x/160-.5)*WORLD_SIZE,wz=(z/160-.5)*WORLD_SIZE,h=arenaBaseHeight(wx,wz),c=h<0?[45,99,125]:activeMapId==='serra'&&wx>0?[172,153,112]:h>50?[107,111,102]:[62,105,79],at=(z*160+x)*4;image.data.set([...c,255],at);}
 ctx.putImageData(image,0,0);const to=v=>(v/WORLD_SIZE+.5)*160;ctx.strokeStyle='#b3b29a';ctx.lineWidth=1;
 for(const {a,b}of MAP_ROADS){ctx.beginPath();ctx.moveTo(to(a.x),to(a.z));ctx.lineTo(to(b.x),to(b.z));ctx.stroke();}
 if(activeMapId==='serra'){ctx.fillStyle='#b2b6b3';for(const s of BattleAssets.scans)ctx.fillRect(to(s.x-s.width/2),to(s.z-s.depth/2),Math.max(1,s.width/WORLD_SIZE*160),Math.max(1,s.depth/WORLD_SIZE*160));}
 return cv;
}
