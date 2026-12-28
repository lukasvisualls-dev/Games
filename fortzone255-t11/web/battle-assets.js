// Bundled licensed models only. Downloads and checksums are resolved at build time.
const BattleAssets={scans:[],error:null,realism:{},normalizations:{},playableWeapons:new Map()};
window.BattleAssets=BattleAssets;
BattleAssets.ready=(async()=>{
 // 2.4.8: a biblioteca de animacao entra junto com os operadores. Se o
 // arquivo faltar, OperatorAnim fica desligado e o procedural segue sozinho.
 OperatorAnim?.load?.();
 await Promise.all([KinemIQ.load(),AnimePilot.load()]).catch(e=>{
  console.error('Não foi possível carregar os operadores externos',e);BattleAssets.error='Confira a instalação dos operadores e das animações.';
 });
 if(AnimePilot.ready)BattleAssets.realism[AnimePilot.id]=true;
})();
BattleAssets.solidAt=BattleAssets.blockedAt=()=>false;
BattleAssets.ceilingAt=()=>Infinity;
BattleAssets.walkContacts=()=>new Map();
BattleAssets.canWalk=()=>true;
function buildImportedCharacter(id){
 if(id===AnimePilot.id)return AnimePilot.create();
 throw Error('Personagem desconhecido');
}
