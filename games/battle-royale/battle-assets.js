// Bundled licensed models only. Downloads and checksums are resolved at build time.
const BattleAssets={scans:[],error:null,realism:{},normalizations:{},playableWeapons:new Map()};
window.BattleAssets=BattleAssets;
BattleAssets.ready=(async()=>{
 await Promise.all([KinemIQ.load(),OperatorSurface.load()]).then(([,models])=>models).then(entries=>Object.assign(BattleAssets.realism,entries)).catch(e=>{
  console.error('Não foi possível carregar os operadores externos',e);BattleAssets.error='Confira a instalação dos operadores e das animações.';
 });
})();
BattleAssets.solidAt=BattleAssets.blockedAt=()=>false;
BattleAssets.ceilingAt=()=>Infinity;
BattleAssets.walkContacts=()=>new Map();
BattleAssets.canWalk=()=>true;
function buildImportedCharacter(id){
 if(!Object.hasOwn(OperatorKit.models,id))throw Error('Operador inválido: '+id);
 if(OperatorKit.variants[id])return OperatorMotion.create(id);
 return BattleMotion.articulate(OperatorMotion.create(id));
}
