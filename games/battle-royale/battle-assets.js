// Bundled licensed models only. Downloads and checksums are resolved at build time.
const BattleAssets={scans:[],error:null,realism:{},normalizations:{},playableWeapons:new Map()};
window.BattleAssets=BattleAssets;
BattleAssets.ready=(async()=>{
 await Promise.all([FortzoneHuman.load(),OperatorSurface.load().then(entries=>Object.assign(BattleAssets.realism,entries)).catch(e=>{
  console.error('Não foi possível carregar os operadores externos',e);BattleAssets.error='Confira a instalação dos quatro operadores.';
 })]);
})();
BattleAssets.solidAt=BattleAssets.blockedAt=()=>false;
BattleAssets.ceilingAt=()=>Infinity;
BattleAssets.walkContacts=()=>new Map();
BattleAssets.canWalk=()=>true;
function buildImportedCharacter(id){
 if(!Object.hasOwn(OperatorKit.roster,id))throw Error('Operador inválido: '+id);
 return BattleMotion.articulate(OperatorMotion.create(id));
}
