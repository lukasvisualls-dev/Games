/* Original FORTZONE free-pass catalogue, shared by server and client. */
(function(root,factory){
 const config=factory();if(typeof module==='object'&&module.exports)module.exports=config;else root.FortzoneSeasonConfig=config;
})(typeof globalThis==='object'?globalThis:this,function(){
 const themes=[
  ['Carbono',0x242d36,0x597788],['Jade',0x294c45,0x85b7a1],['Cobre',0x75513f,0xd79161],
  ['Névoa',0x65737e,0xb9c9d2],['Duna Lunar',0x827450,0xc8ba88],['Violeta',0x483c64,0xa28cce],
  ['Maré',0x284b62,0x75a9c7],['Ônix',0x202329,0x8a9ca7],['Oliva',0x53613b,0xa8ae72],
  ['Granito',0x575c60,0xacb0b2],['Aurora Boreal',0x275b62,0x73d0af],['Basalto',0x4d4343,0xc29182],
  ['Alvorada',0x77604e,0xe6bd87],['Cobalto',0x36466f,0x819acb],['Aço',0x6a757f,0xc9dade],
  ['Lótus',0x624357,0xc68da7],['Horizonte',0x254e57,0xe3b66d]
 ];
 const categories=[['gloves','Luvas'],['shirt','Blusa'],['boots','Botas'],['backpack','Mochila visual'],['parachute','Paraquedas'],['badge','Emblema']];
 const rewards=Array.from({length:100},(_,i)=>{
  const [theme,primary,accent]=themes[Math.floor(i/6)], [kind,label]=categories[i%6];
  return Object.freeze({level:i+1,id:'fz-s01-'+String(i+1).padStart(3,'0'),kind,name:label+' · '+theme,colors:Object.freeze([primary,accent,0x20242a])});
 });
 const missions=Object.freeze([
  Object.freeze({id:'daily-matches',period:'daily',metric:'matches',target:2,xp:200,label:'Complete 2 partidas'}),
  Object.freeze({id:'daily-kills',period:'daily',metric:'kills',target:5,xp:200,label:'Faça 5 eliminações'}),
  Object.freeze({id:'weekly-matches',period:'weekly',metric:'matches',target:10,xp:1000,label:'Complete 10 partidas'}),
  Object.freeze({id:'weekly-kills',period:'weekly',metric:'kills',target:25,xp:1000,label:'Faça 25 eliminações'})
 ]);
 return Object.freeze({id:'fz-s01',days:60,levels:100,xpPerLevel:500,rewards:Object.freeze(rewards),missions});
});
